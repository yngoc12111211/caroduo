/**
 * WebSocket gateway — story 1-1 (ping/pong + shutdown) → story 4-1 (auth + hydrate).
 *
 * ── DB là nguồn sự thật (D2) ──────────────────────────────────────────────
 * `join` luôn gọi `buildRoomView(db, code)` — SELECT + replay move_log ở server.
 * Registry RAM chỉ caches subscribers để broadcast, KHÔNG phải state authority.
 * Restart gateway ⇒ registry rỗng nhưng ván vẫn hydrate đúng (Gap G1).
 *
 * ── Không ghi DB (D5) ─────────────────────────────────────────────────────
 * Join không tạo game, không update disconnected_at, không append move_log.
 * Move handler là story 4-2.
 */

import { createServer, type Server as HttpServer } from 'node:http'
import type { Duplex } from 'node:stream'
import { WebSocket, WebSocketServer } from 'ws'

import { getDb } from '../db/pool'
import type { Db } from '../db/types'
import { buildRoomView, findGamePlayers, findGameSeatsForChat, findRoomForCode } from '../repo/room-lookup'
import {
  commitMove,
  findPlayingGameForRoom,
  MoveError,
} from '../repo/moves'
import { calibratedMove } from '../../core/ai/calibration'
import { applyMoveForSpec } from '../../core/rules/engine'
import { encodeMove } from '../../core/rules/notation'
import { RULESETS, type ImplementedRulesetId } from '../../core/rules/rulesets'
import type { GameState, Position } from '../../shared/types'
import { createAiPool, type AiPool } from '../ai/pool'
import { commitAiMove, createAiGame, isAiGame } from '../repo/ai-games'
import { applyGameFinished } from '../repo/game-finish'
import { resignGame } from '../repo/resign'
import { viewAfterMove, type RoomView } from '../repo/room-view'
import { expireTimedOutGames, type TimeoutOutcome } from '../repo/timeout'
import { PlayerDeletedError } from '../repo/players'
import { expireStaleRooms, abandonEmptyGame, abandonStaleGames } from '../repo/rooms'
import { recordRequest } from '../repo/metrics'
import { LogEvent, logJson, maskIp } from '../log'
import { installServerErrorTracking } from '../error-report'
import {
  DISCONNECT_GRACE_MS,
  claimDisconnectWin,
  clearDisconnected,
  getDisconnectState,
  graceRemainingMs,
  markDisconnected,
  reconcileOnStartup,
  sweepAbandonedGames,
} from '../repo/disconnects'
import { createMatchRoom, playerStats } from '../repo/matches'
import { roomRateStatus } from '../repo/room-rate-limit'
import { createSessionConfig, type SessionConfig } from '../session'
import { authenticateUpgrade, rejectUpgrade } from './auth'
import {
  MATCH_TIMEOUT_MS,
  MatchQueue,
  type QueueEntry,
} from './match-queue'
import { MoveRateLimiter } from './move-rate-limit'
import {
  parseClientMessage,
  sendJson,
  type ServerMessage,
} from './protocol'
import { RoomRegistry } from './registry'
import { toWireView } from './wire-view'

const DEFAULT_PORT = 3001
const DEFAULT_HOST = '0.0.0.0'

/**
 * Trần kích thước MỘT message WS (byte).
 *
 * ── Vì sao phải đặt tường minh (sửa 2026-12-06) ────────────────────────────
 * `new WebSocketServer({ noServer: true })` dùng `maxPayload` MẶC ĐỊNH của
 * `ws` = **100 MB** (đo bằng `wss.options.maxPayload`). Container production
 * có 2 GB RAM; `ws` đệm nguyên frame rồi handler gọi `data.toString()` và
 * `JSON.parse` ⇒ một message 50 MB chiếm ~150 MB. Vài socket song song là
 * hết RAM và cả gateway chết — mất mọi ván đang chơi, không chỉ một người.
 *
 * Message hợp lệ LỚN NHẤT hiện tại là `{type:'move',col,row,expectedMoveCount}`
 * ≈ 60 byte. 64 KB dư 1000 lần, kể cả khi protocol sau này thêm metadata.
 *
 * `ws` trả 1009 (Message Too Big) và đóng socket — đúng hành vi mong muốn:
 * client lỗi lập trình thì mất kết nối, không kéo sập server.
 */
const MAX_MESSAGE_BYTES = 64 * 1024

/**
 * Chat nhanh: 6 câu / 10 giây / playerId.
 *
 * ── Vì sao không dùng chung hạn mức nước đi (10 câu / 5 giây) ──────────────
 * Nước đi là diễn biến ván; chat chỉ là bày tỏ. 10 câu mỗi 5 giây đủ để một
 * người spam kín màn hình đối thủ (bong bóng chat hiện 6 giây) mà không đi
 * nước nào. Sáu câu trong 10 giây vẫn thoải mái cho một ván 2–3 phút.
 */
export const CHAT_LIMIT = 6
export const CHAT_WINDOW_MS = 10_000

export interface GatewayDeps {
  readonly db: Db
  readonly config: SessionConfig
  readonly port: number
  readonly host?: string
  /** Injectable cho test timeout 15s (4-4). */
  readonly matchTimeoutMs?: number
  /** Injectable cho test random màu Đen/Trắng (4-4). */
  readonly randomInt?: (max: number) => number
  /** Injectable cho test sinh mã phòng (4-4). */
  readonly codeGenerator?: () => number
  /** Injectable cửa sổ rate limit move (4-6) — test dùng window dài để không reset. */
  readonly moveRateLimitWindowMs?: number
  /** Grace trước khi cho "Nhận thắng" (5-2) — mặc định 60s. */
  readonly disconnectGraceMs?: number
  /** Chu kỳ sweep ván bỏ hoang (5-2) — mặc định 60s; test có thể tăng để tắt. */
  readonly sweepIntervalMs?: number
  /** Ngưỡng tự xử thắng (5-2) — mặc định 10 phút. */
  readonly disconnectAbandonMs?: number
  /** Đóng socket im lặng quá lâu (T3) — mặc định 5 phút. Injectable cho test. */
  readonly idleTimeoutMs?: number
  /**
   * Chu kỳ quét hết giờ lượt (turn timer 15/30/60s) — mặc định 1000ms.
   * Injectable để test không phải chờ 1 giây.
   */
  readonly turnSweepIntervalMs?: number
  /**
   * Tính nước AI (6-3). Production truyền pool worker ⇒ AI chạy ngoài main
   * thread (Gap G3). Test/không truyền ⇒ gọi `calibratedMove` inline (6-5,
   * tất định, không spawn thread). Trả `null` khi bàn đầy/ván kết thúc.
   */
  readonly aiCompute?: (
    state: GameState,
    ruleset: ImplementedRulesetId,
  ) => Promise<Position | null>
}

export interface GatewayHandle {
  readonly wss: WebSocketServer
  readonly httpServer: HttpServer
  readonly registry: RoomRegistry
  close(): Promise<void>
}

function log(message: string, ...rest: unknown[]): void {
  console.log(`[ws] ${message}`, ...rest)
}

function logError(message: string, ...rest: unknown[]): void {
  console.error(`[ws] ${message}`, ...rest)
}

/**
 * NFR-O1 — ghi event nghiệp vụ dạng JSON một dòng. message/err cho phép caller
 * giữ log text cũ (đọc qua `docker logs`) trong khi structured event phục vụ
 * parse/alert. `context` tự bổ sung gameId/playerId/code/ms/errType.
 */
function logEvent(
  event: string,
  context: {
    readonly level?: 'info' | 'warn' | 'error'
    readonly gameId?: string | null
    readonly playerId?: string | null
    readonly code?: string | null
    readonly ms?: number
    readonly message?: string
    readonly err?: unknown
    readonly extra?: Readonly<Record<string, string | number | boolean | null | undefined>>
  } = {},
): void {
  const errMessage = context.err instanceof Error ? context.err.message : undefined
  logJson(context.level ?? 'info', event, {
    ...(context.gameId === undefined ? {} : { gameId: context.gameId }),
    ...(context.playerId === undefined ? {} : { playerId: context.playerId }),
    ...(context.code === undefined ? {} : { code: context.code }),
    ...(context.ms === undefined ? {} : { ms: context.ms }),
    ...(context.message === undefined ? {} : { message: context.message }),
    ...(errMessage === undefined ? {} : { err: errMessage }),
    ...context.extra,
  })
}

function broadcast(entry: { readonly players: Map<string, WebSocket> }, payload: ServerMessage): void {
  for (const socket of entry.players.values()) sendJson(socket, payload)
}

function moveErrorMessage(code: string, reason: string | undefined): string {
  switch (code) {
    case 'MOVE_REJECTED': {
      const detail =
        reason === 'not_your_turn'
          ? 'Chưa tới lượt của bạn.'
          : reason === 'occupied'
            ? 'Ô này đã có quân.'
            : reason === 'out_of_bounds'
              ? 'Nước đi ngoài bàn.'
              : 'Ván đã kết thúc.'
      return `Nước đi bị từ chối: ${detail}`
    }
    case 'MOVE_CONFLICT':
      return 'Có nước đi khác vừa được ghi. Bàn sẽ được đồng bộ lại.'
    case 'NOT_A_PLAYER':
      return 'Bạn không phải người chơi trong ván này.'
    case 'GAME_NOT_STARTED':
      return 'Ván này chưa bắt đầu.'
    case 'GAME_OVER':
      return 'Ván đã kết thúc.'
    case 'CORRUPT_LOG':
      return 'Dữ liệu ván bị lỗi, không ghi được nước.'
    case 'MOVE_RATE_LIMITED':
      return 'Gửi quá nhiều nước đi. Vui lòng chờ vài giây.'
    default:
      return 'Không ghi được nước đi.'
  }
}

/**
 * Tạo gateway — injectable để test E2E không cần Docker (D6).
 * Không tự gọi `main()`; caller quyết định lifecycle.
 */
export async function createGateway(deps: GatewayDeps): Promise<GatewayHandle> {
  const host = deps.host ?? DEFAULT_HOST
  const registry = new RoomRegistry()
  /** code → gameId đang chơi; chỉ cache, join lại hydrate từ DB (4-1 D2). */
  const gameIds = new Map<string, string>()
  /** Hàng đợi ghép trận (4-4) — RAM, 1 instance. */
  const matchQueue = new MatchQueue()
  /**
   * playerId → đang xử lý lệnh `match` (từ lúc nhận tới lúc có kết quả).
   *
   * ── Vì sao cần cờ này (sửa 2026-12-02) ────────────────────────────────────
   * Nhánh `match` có nhiều `await` (playerStats, createMatchRoom, buildRoomView)
   * trước khi gọi `registry.attach`. Hai lệnh `match` từ cùng một socket chạy
   * CHỒNG nhau trong các khoảng await đó, nên kiểm `registry` không đủ: cả hai
   * đều thấy "chưa vào bàn", rồi mỗi handler `takePair` lấy một đối thủ khác.
   *
   * Đo 2026-12-02 với 200 socket: người thứ ba bị ghép với một người đang chơi
   * ở bàn khác và ngồi chờ tới hết grace — "bàn ma" một người.
   *
   * Cờ được đặt NGAY, đồng bộ, không await ⇒ chỉ một lệnh `match` chạy tại một
   * thời điểm cho mỗi player, đúng như ý đồ "mỗi người chỉ tìm một ván".
   */
  const matchInFlight = new Set<string>()
  /** playerId → timeout handle; clear khi cancel/close/matched. */
  const timeouts = new Map<string, ReturnType<typeof setTimeout>>()
  /** gameId → AI reply timer; nước người mới hủy timer cũ (4-5 D4). */
  const aiTimers = new Map<string, ReturnType<typeof setTimeout>>()
  /** F-20 AC3 — 10 move / 5s / playerId, RAM. */
  const moveLimiter = new MoveRateLimiter(deps.moveRateLimitWindowMs)
  /** Chat nhanh — 6 câu / 10s / playerId, RAM (cùng lớp cửa sổ trượt). */
  const chatLimiter = new MoveRateLimiter(CHAT_WINDOW_MS, undefined, CHAT_LIMIT)
  const graceMs = deps.disconnectGraceMs ?? DISCONNECT_GRACE_MS
  /** Idle timeout: đóng kết nối không có message > 5 phút (T3). */
  const idleTimeoutMs = deps.idleTimeoutMs ?? 5 * 60 * 1000
  const lastSeen = new Map<WebSocket, number>()
  /** T3/PRD R5 — 1 kết nối WS / playerId. Connection mới thay thế cũ. */
  const playerSockets = new Map<string, WebSocket>()
  /**
   * `gameId` → những playerId ĐÃ đóng socket của mình trong ván này (tiến trình
   * hiện tại).
   *
   * ── Vì sao cần (sửa 2026-12-13) ───────────────────────────────────────────
   * `games.disconnected_player` là MỘT ô: cả hai cùng đóng tab thì người đóng
   * sau không ghi được. Người đóng TRƯỚC quay lại ⇒ `clearDisconnected` xoá nốt
   * ô duy nhất ⇒ DB sạch trong khi đối thủ đã biến mất: không "Nhận thắng",
   * không WCM/leaderboard, `sweepAbandonedGames` không đụng (`disconnected_at`
   * NULL) ⇒ ván treo `playing` tới `expireStaleRooms` (7 ngày).
   *
   * ── Vì sao KHÔNG chỉ dựa `playerSockets.has(peer) === false` ──────────────
   * Sau restart gateway, KHÔNG ai có socket ⇒ "không có socket" chỉ chứng minh
   * họ CHƯA kết nối lại, không chứng minh họ đã rời ván (tests/integration/
   * ws-restart.test.ts AC5). Chỉ đánh dấu khi ta ĐÃ THẤY socket của họ đóng
   * trong chính tiến trình này ⇒ bằng chứng thật, không suy đoán.
   */
  const gonePlayers = new Map<string, Set<string>>()
  /** Trần RAM: ván bị bỏ đi không bao giờ được dọn bởi chính nó. */
  const MAX_TRACKED_GONE_GAMES = 500

  /** Ghi nhận "player này đã rời ván" trong tiến trình hiện tại (bounded). */
  function markGone(gameId: string, playerId: string): void {
    let players = gonePlayers.get(gameId)
    if (players === undefined) {
      if (gonePlayers.size >= MAX_TRACKED_GONE_GAMES) {
        const oldest = gonePlayers.keys().next().value
        if (oldest !== undefined) gonePlayers.delete(oldest)
      }
      players = new Set()
      gonePlayers.set(gameId, players)
    }
    players.add(playerId)
  }

  /** Người này quay lại ⇒ bằng chứng "đã rời" của họ hết giá trị. */
  function clearGone(gameId: string, playerId: string): void {
    const players = gonePlayers.get(gameId)
    if (players === undefined) return
    players.delete(playerId)
    if (players.size === 0) gonePlayers.delete(gameId)
  }

  /** Gửi `peer_disconnected` tới mọi người trong phòng trừ người vừa rớt. */
  function notifyPeerDisconnected(code: string): void {
    broadcast(registry.get(code) ?? { players: new Map() }, {
      type: 'peer_disconnected',
      graceMs,
    })
  }

  /**
   * Một socket chỉ được thuộc MỘT phòng — gỡ khỏi phòng cũ trước khi gắn mới.
   *
   * ── Lỗi gốc (sửa 2026-12-06) ─────────────────────────────────────────────
   * `join` có gỡ khỏi phòng cũ, nhưng `play_ai` và `match` thì không: chúng chỉ
   * gọi `registry.attach(newCode, ...)`. `RoomRegistry` là Map của Map nên cho
   * phép CÙNG một socket nằm trong nhiều entry, không báo gì.
   *
   * Hệ quả đo được (tests/integration/ws-room-switch.test.ts): sau `play_ai`
   * hai lần trên cùng socket, `registry.findCode(socket)` duyệt Map theo thứ tự
   * chèn ⇒ trả phòng CŨ NHẤT. Mọi lệnh sau đó dùng mã đó:
   *   - `move` ⇒ nước đi ghi vào VÁN CỦA PHÒNG CŨ trong khi màn hình vẽ phòng
   *     mới. Người chơi thấy quân mình biến mất, đối thủ cũ thấy nước từ trời.
   *   - `claim_win` / `leave` ⇒ tác động lên phòng cũ.
   *   - `close` ⇒ chỉ detach phòng cũ; entry phòng mới giữ socket CHẾT vĩnh
   *     viễn (phòng không bao giờ rỗng ⇒ `peer_joined` báo sai số người).
   *
   * `keep` dùng cho `join`: vào lại CÙNG phòng thì không gỡ (attach thay thế).
   * Trả mã phòng vừa gỡ để caller quyết định dọn cache `gameIds`.
   */
  function detachFromOtherRoom(
    socket: WebSocket,
    playerId: string,
    keep: string | null,
  ): string | null {
    const previousCode = registry.findCode(socket)
    if (previousCode === null || previousCode === keep) return null
    if (!registry.detach(previousCode, playerId, socket)) return null
    broadcast(registry.get(previousCode) ?? { players: new Map() }, {
      type: 'peer_left',
      count: registry.count(previousCode),
    })
    return previousCode
  }

  /**
   * Quên `gameIds` của một phòng khi phòng đó KHÔNG còn socket nào.
   *
   * ── Vì sao không xoá ngay khi một socket đóng ─────────────────────────────
   * `gameIds` là cache theo MÃ PHÒNG và dùng CHUNG cho cả hai người chơi. Xoá
   * khi một người đóng tab sẽ làm người còn lại nhận `GAME_NOT_STARTED` dù ván
   * đang chạy. Chỉ xoá khi phòng rỗng, hoặc khi client đã được báo `game_over`.
   */
  function forgetGameIdIfRoomEmpty(code: string): void {
    if (registry.get(code) === undefined) gameIds.delete(code)
  }

  /**
   * Rời hàng đợi ghép trận + huỷ timer `match_timeout` của mình.
   *
   * ── Lỗi gốc (sửa 2026-12-06) ──────────────────────────────────────────────
   * Chỉ `match_cancel` và `close` gỡ entry khỏi `matchQueue`. `play_ai` và
   * `join` thì không, nên người chơi rời hàng đợi bằng cách MỞ MỘT PHÒNG KHÁC
   * vẫn để lại entry "ma" giữ `socket` của mình. Khi người khác bấm "Ghép người
   * thật", `takePair` chọn entry ma ⇒ tạo ván PvP và `registry.attach` kéo
   * người chơi ra khỏi ván AI (hoặc phòng của bạn bè) giữa chừng. Hai bên đều
   * thấy "đã ghép" nhưng một bên đang ở bàn khác — họ thấy quân cờ của người lạ
   * xuất hiện trên bàn mình.
   *
   * Đo được: `tests/integration/ws-room-switch.test.ts` (2 test đỏ trước bản sửa).
   *
   * Timer cũng phải huỷ: nếu không, 15s sau người đang chơi AI nhận
   * `match_timeout` và client bật banner "Không tìm thấy đối thủ" giữa ván AI.
   */
  function leaveMatchQueue(playerId: string): void {
    const timer = timeouts.get(playerId)
    if (timer !== undefined) clearTimeout(timer)
    timeouts.delete(playerId)
    matchQueue.remove(playerId)
  }

  /**
   * "Ý định phòng" hiện tại của mỗi người chơi — chặn race giữa hai lệnh.
   *
   * ── Vì sao cần ────────────────────────────────────────────────────────────
   * Nhánh `match` có nhiều `await` (playerStats, createMatchRoom, buildRoomView).
   * Trong khoảng đó người chơi có thể gửi `play_ai` hoặc `join` (đổi ý, bấm nhầm,
   * hoặc mạng lag làm client gửi lại). Nếu không kiểm, `match` vẫn chạy tới
   * `registry.attach` và kéo người chơi khỏi phòng họ vừa mở.
   *
   * `matchInFlight` không đủ: nó chỉ chặn hai lệnh `match` chồng nhau, không
   * biết người chơi đã đổi ý sang phòng khác.
   */
  const roomIntent = new Map<string, number>()

  function bumpIntent(playerId: string): number {
    const next = (roomIntent.get(playerId) ?? 0) + 1
    roomIntent.set(playerId, next)
    return next
  }

  /**
   * Trả một đối thủ VỪA bị `takePair` lấy ra về lại hàng đợi, kèm phần thời gian
   * chờ còn lại.
   *
   * ── Vì sao phải là một hàm, không viết tại chỗ ────────────────────────────
   * `takePair` GỠ entry khỏi queue ngay. Mọi nhánh thoát sau đó mà không hoàn
   * tất việc tạo bàn đều phải trả lại — bỏ sót một nhánh là người chơi đó biến
   * mất khỏi hệ thống: không trong queue, không nhận được tin gì, hết 15s chỉ
   * thấy "không tìm thấy đối thủ".
   */
  function returnPeerToQueue(peer: QueueEntry): void {
    if (peer.socket.readyState !== WebSocket.OPEN) {
      matchQueue.remove(peer.playerId)
      return
    }
    matchQueue.add(peer)
    sendJson(peer.socket, { type: 'match_queued', position: matchQueue.size })
    const elapsed = Date.now() - peer.enqueuedAt
    const limit = deps.matchTimeoutMs ?? MATCH_TIMEOUT_MS
    const previous = timeouts.get(peer.playerId)
    if (previous !== undefined) clearTimeout(previous)
    const timer = setTimeout(() => {
      timeouts.delete(peer.playerId)
      if (!matchQueue.remove(peer.playerId)) return
      sendJson(peer.socket, { type: 'match_timeout' })
    }, Math.max(0, limit - elapsed))
    timeouts.set(peer.playerId, timer)
  }

  /**
   * Ghi hệ quả của một ván ĐÃ kết thúc: leaderboard tuần + WCM + cờ bất thường
   * + đóng phòng. Ủy quyền cho `applyGameFinished` (một cửa duy nhất, dùng
   * chung với route REST của phòng đánh theo lượt).
   *
   * ── Vì sao phải là MỘT hàm ────────────────────────────────────────────────
   * Trước 2026-12-03 ba lời gọi này chỉ tồn tại ở nhánh thắng 5 quân. Hai đường
   * kết thúc còn lại — "Nhận thắng" (`claim_win`) và sweep 10 phút — chỉ
   * broadcast `game_over` rồi thôi. Đo được: thắng do đối thủ rớt KHÔNG tăng
   * `leaderboard_weekly`, và vì không có job backfill cho leaderboard nên số
   * liệu đó mất vĩnh viễn (F-08 AC2 / F-18 AC4).
   *
   * Không `await` — kết quả ván không được phụ thuộc vào việc ghi số liệu.
   */
  function recordFinishedGame(
    gameId: string,
    winner: 'black' | 'white' | 'draw',
    playerId: string | null,
  ): void {
    void applyGameFinished(deps.db, gameId, winner)
      .then((effects) => {
        if (effects.flags > 0) {
          logEvent('suspicious.rapid_win_streak', {
            level: 'warn', gameId, playerId,
            extra: { flags: effects.flags },
          })
        }
      })
      .catch((err: unknown) => {
        logError('applyGameFinished failed:', err instanceof Error ? err.message : String(err))
      })
  }

  /**
   * Xử thắng cho người còn lại + broadcast `game_over` (đối thủ rớt hoặc xin thua).
   *
   * `reason = 'disconnect'` dùng cho `claim_win` / sweep; `'resign'` dùng khi
   * người chơi chủ động xin thua — cả hai đều đi qua MỘT cửa hệ quả là
   * `applyGameFinished` để không bỏ sót leaderboard/WCM/đóng phòng.
   */
  async function finishByForfeit(
    code: string,
    winner: 'black' | 'white',
    gameId: string,
    reason: 'disconnect' | 'resign',
  ): Promise<void> {
    const view = await buildRoomView(deps.db, code)
    const entry = registry.get(code)
    if (entry !== undefined) entry.view = view
    gameIds.delete(code)
    broadcast(registry.get(code) ?? { players: new Map() }, {
      type: 'game_over',
      code,
      winner,
      reason,
    })
    log(`game over by ${reason}:`, code, winner, gameId)
    logEvent(LogEvent.GAME_ENDED, {
      gameId, code, extra: { reason, winner },
    })
    // Bug #1 (sửa 2026-12-03): nhánh này trước đây KHÔNG ghi leaderboard/WCM.
    recordFinishedGame(gameId, winner, null)
  }

  /** `code` phòng đang có ván `gameId` trong cache RAM — `null` nếu không ai mở. */
  function liveCodeForGame(gameId: string): string | null {
    for (const [code, id] of gameIds.entries()) {
      if (id === gameId) return code
    }
    return null
  }

  /**
   * Xử một ván vừa HẾT GIỜ LƯỢT: cập nhật view phòng đang mở, broadcast
   * `game_over reason='timeout'`, rồi ghi sổ/đóng phòng qua cửa chung.
   *
   * Phòng không còn socket sống (gateway restart / phòng vãng khách): không có
   * gì để broadcast nhưng VẪN phải gọi `recordFinishedGame` — nếu không ván
   * `playing` đã bị UPDATE thành `white_win/black_win` sẽ không bao giờ đóng
   * phòng (`idx_rooms_code_active` giữ mã) và không vào leaderboard/WCM.
   */
  async function finishByTimeout(outcome: TimeoutOutcome): Promise<void> {
    const liveCode = liveCodeForGame(outcome.gameId)
    if (liveCode !== null) {
      let view: RoomView | null = null
      try {
        view = await buildRoomView(deps.db, liveCode)
      } catch (err) {
        logError('timeout buildRoomView failed:', err instanceof Error ? err.message : String(err))
      }
      const entry = registry.get(liveCode)
      if (entry !== undefined && view !== null) entry.view = view
      gameIds.delete(liveCode)
      broadcast(registry.get(liveCode) ?? { players: new Map() }, {
        type: 'game_over',
        code: liveCode,
        winner: outcome.winner,
        reason: 'timeout',
      })
      log(`game over by timeout:`, liveCode, outcome.winner, outcome.gameId)
    } else {
      log('timed out game without live room:', outcome.gameId, outcome.code)
    }
    logEvent(LogEvent.GAME_ENDED, {
      gameId: outcome.gameId,
      code: liveCode ?? outcome.code,
      extra: { reason: 'timeout', winner: outcome.winner, live: liveCode !== null },
    })
    recordFinishedGame(outcome.gameId, outcome.winner, null)
  }

  /**
   * Quét hết giờ lượt — chạy định kỳ trong gateway (và một lần lúc startup).
   *
   * `expireTimedOutGames` là UPDATE nguyên tử: mỗi ván hết giờ chỉ được trả về
   * ĐÚNG MỘT lần dù interval có chạy chồng. Cờ `turnSweepRunning` chặn hai
   * lượt quét chồng nhau khi DB chậm để thứ tự broadcast không đảo.
   */
  const turnSweepIntervalMs = Math.max(50, deps.turnSweepIntervalMs ?? 1000)
  let turnSweepRunning = false
  async function sweepTimedOutGames(): Promise<void> {
    if (turnSweepRunning) return
    turnSweepRunning = true
    try {
      const outcomes = await expireTimedOutGames(deps.db, new Date())
      for (const outcome of outcomes) {
        try {
          await finishByTimeout(outcome)
        } catch (err) {
          logError('finishByTimeout failed:', err instanceof Error ? err.message : String(err))
        }
      }
    } catch (err) {
      logError('expireTimedOutGames failed:', err instanceof Error ? err.message : String(err))
    } finally {
      turnSweepRunning = false
    }
  }
  const turnSweepTimer = setInterval(() => {
    void sweepTimedOutGames()
  }, turnSweepIntervalMs)
  turnSweepTimer.unref()

  // F-08 AC4 — sweep 10 phút. `unref` để không giữ process sống (1-1 shutdown).
  const sweepIntervalMs = deps.sweepIntervalMs ?? 60_000
  const sweepTimer = setInterval(() => {
    void sweepAbandonedGames(deps.db, Date.now(), deps.disconnectAbandonMs)
      .then(async (outcomes) => {
        for (const outcome of outcomes) {
          const code = [...gameIds.entries()]
            .find(([, id]) => id === outcome.gameId)?.[0]
          if (code !== undefined) {
            await finishByForfeit(code, outcome.winner, outcome.gameId, 'disconnect')
          } else {
            // Bug #1 nhánh 2 (sửa 2026-12-03): phòng không còn socket sống —
            // điển hình là process vừa restart, registry rỗng. Trước đây nhánh
            // này chỉ log rồi BỎ QUA, nên ván bị sweep cũng không vào
            // leaderboard/WCM và phòng không bao giờ đóng (mã phòng giữ mãi).
            // Không có gì để broadcast, nhưng ghi sổ + đóng phòng thì vẫn phải.
            log('swept abandoned game without live room:', outcome.gameId)
            recordFinishedGame(outcome.gameId, outcome.winner, null)
          }
        }
      })
      .catch((err: unknown) => logError('sweep failed:', err instanceof Error ? err.message : String(err)))
  }, sweepIntervalMs)
  sweepTimer.unref()

  // F-03 AC4 — phòng trống quá hạn phải được hủy để nhả mã phòng.
  //
  // Bug #3 (sửa 2026-12-03): `expireStaleRooms` đã tồn tại từ story 3-2 nhưng
  // KHÔNG có caller nào trong production — chỉ test nhắc tới. Hệ quả: phòng
  // "Đang chờ đối thủ" không ai vào nằm mãi ở `waiting`, và partial unique
  // index `idx_rooms_code_active` giữ mã đó VĨNH VIỄN (900.000 mã cạn dần).
  //
  // Chạy in-process (không phụ thuộc cron ngoài) với chu kỳ 10 phút — phòng chỉ
  // hết hạn sau 30 phút nên quét dày hơn không cần thiết. Có `scripts/rooms-job.mjs`
  // cho ai muốn chạy bằng cron và cho trường hợp gateway không chạy.
  //
  // 2026-12-03: cùng nhịp này gọi thêm `abandonStaleGames`. Đo trên DB thật có
  // 108 ván `playing` kẹt vĩnh viễn — 51 realtime thiếu người chơi, 45 ván AI,
  // 12 correspondence thiếu người. `expireStaleRooms` chỉ đụng phòng `waiting`
  // KHÔNG có ván, nên nhóm này không có đường nào được dọn. Hệ quả kép: giữ mã
  // phòng vĩnh viễn + dashboard hiện "đang chơi" mãi.
  const expireTimer = setInterval(() => {
    void expireStaleRooms(deps.db, new Date())
      .then((result) => {
        if (result.expired > 0) log('expired stale waiting rooms:', result.expired)
      })
      .catch((err: unknown) => {
        logError('expireStaleRooms failed:', err instanceof Error ? err.message : String(err))
      })

    void abandonStaleGames(deps.db, new Date())
      .then((result) => {
        if (result.abandoned > 0) {
          log('abandoned stuck games:', result.abandoned, 'rooms closed:', result.roomsClosed)
        }
      })
      .catch((err: unknown) => {
        logError('abandonStaleGames failed:', err instanceof Error ? err.message : String(err))
      })
  }, 10 * 60_000)
  expireTimer.unref()

  // T3 — đóng kết nối idle > 5 phút (không gửi/ping message).
  const idleSweepTimer = setInterval(() => {
    const now = Date.now()
    for (const [socket, seenAt] of lastSeen) {
      if (now - seenAt > idleTimeoutMs) {
        try {
          socket.close(4008, 'Idle timeout')
        } catch {
          socket.terminate()
        }
      }
    }
    // Dọn lastSeen cho socket đã đóng/terminated.
    for (const socket of lastSeen.keys()) {
      if (socket.readyState !== WebSocket.OPEN && socket.readyState !== WebSocket.CONNECTING) {
        lastSeen.delete(socket)
      }
    }
  }, Math.min(sweepIntervalMs, 60_000))
  idleSweepTimer.unref()

  const httpServer: HttpServer = createServer((req, res) => {
    if (req.url === '/health') {
      res.writeHead(200, { 'content-type': 'application/json' })
      res.end(JSON.stringify({ status: 'ok', uptime: process.uptime() }))
      return
    }
    res.writeHead(404, { 'content-type': 'text/plain' })
    res.end('Not found')
  })

  const wss = new WebSocketServer({ noServer: true, maxPayload: MAX_MESSAGE_BYTES })

  httpServer.on('upgrade', (request, socket: Duplex, head) => {
    const auth = authenticateUpgrade(request, deps.config)
    if (!auth.ok || auth.playerId === null) {
      // NFR-O1 `error.*`: chỉ log 2 octet đầu IP (architecture — không PII đầy).
      logEvent('error.upgrade_rejected', {
        level: 'warn',
        extra: {
          status: auth.status,
          ip: maskIp(request.socket.remoteAddress) ?? null,
          reason: !auth.ok ? 'bad_cookie' : 'missing_player',
        },
      })
      rejectUpgrade(socket, auth.status)
      return
    }
    wss.handleUpgrade(request, socket, head, (ws) => {
      wss.emit('connection', ws, request, auth.playerId)
    })
  })

  wss.on('connection', (socket: WebSocket, _request: unknown, playerId: string) => {
    const previousSocket = playerSockets.get(playerId)
    if (previousSocket !== undefined && previousSocket !== socket) {
      // Dọn state gắn với socket cũ; connection mới sẽ tự join/queue lại.
      matchQueue.remove(playerId)
      const oldTimer = timeouts.get(playerId)
      if (oldTimer !== undefined) clearTimeout(oldTimer)
      timeouts.delete(playerId)
      previousSocket.terminate()
    }
    playerSockets.set(playerId, socket)
    log('client connected, total =', wss.clients.size)
    lastSeen.set(socket, Date.now())

    socket.on('message', async (data) => {
      lastSeen.set(socket, Date.now())
      const parsed = parseClientMessage(data.toString())
      if (!parsed.ok) {
        sendJson(socket, { type: 'error', code: parsed.code, message: parsed.message })
        return
      }

      const message = parsed.message
      if (message.type === 'ping') {
        sendJson(socket, { type: 'pong', ts: Date.now() })
        return
      }

      if (message.type === 'leave') {
        const code = registry.findCode(socket)
        if (code === null) {
          sendJson(socket, { type: 'error', code: 'NOT_IN_ROOM', message: 'Bạn chưa vào phòng nào.' })
          return
        }
        if (registry.detach(code, playerId, socket)) {
          broadcast(registry.get(code) ?? { players: new Map() }, {
            type: 'peer_left',
            count: registry.count(code),
          })
        }
        return
      }

      if (message.type === 'move') {
        const moveStartedAt = Date.now()
        const recordMove = (status: number): void => {
          recordRequest({
            route: 'ws:move',
            status,
            durationMs: Date.now() - moveStartedAt,
            atMs: Date.now(),
          })
        }
        // F-20 AC3 — đếm TRƯỚC mọi validate (D2): nước sai lượt cũng tiêu quota.
        if (!moveLimiter.check(playerId)) {
          sendJson(socket, {
            type: 'error',
            code: 'MOVE_RATE_LIMITED',
            message: 'Gửi quá nhiều nước đi. Vui lòng chờ vài giây.',
          })
          recordMove(429)
          return
        }
        const code = registry.findCode(socket)
        if (code === null) {
          sendJson(socket, {
            type: 'error', code: 'NOT_IN_ROOM', message: 'Vào phòng trước khi đi nước.',
          })
          recordMove(400)
          return
        }
        const gameId = gameIds.get(code) ?? null
        if (gameId === null) {
          sendJson(socket, {
            type: 'error', code: 'GAME_NOT_STARTED', message: 'Ván này chưa bắt đầu.',
          })
          recordMove(409)
          return
        }
        try {
          const result = await commitMove(deps.db, {
            gameId,
            playerId,
            col: message.col,
            row: message.row,
            expectedMoveCount: message.expectedMoveCount,
          })
          const entry = registry.get(code)
          if (entry !== undefined) {
            // Snapshot RAM từ state `commitMove` VỪA trả về — trước đây gọi
            // `buildRoomView` (SELECT phòng+ván + replay toàn bộ `move_log`)
            // thêm lần nữa sau MỖI nước đi chỉ để cập nhật snapshot/log.
            entry.view = viewAfterMove(entry.view, result.state, result.status)
          }
          const movePayload: ServerMessage = {
            type: 'move',
            code,
            col: result.col,
            row: result.row,
            player: result.player,
            moveNumber: result.moveNumber,
            outcome: result.outcome,
          }
          broadcast(registry.get(code) ?? { players: new Map() }, movePayload)
          // Dùng encodeMove (I3) để log khớp move_log — KHÔNG tự +1 ở đây.
          logEvent(LogEvent.MOVE_ACCEPTED, {
            gameId, playerId, code,
            ms: Date.now() - moveStartedAt,
            extra: {
              move: encodeMove(
                { row: result.row, col: result.col },
                result.state.boardSize,
              ),
              moveCount: result.moveNumber,
            },
          })

          // AI trả lời sau 80ms (4-5 D4). Hủy timer cũ nếu human vừa đi nước
          // mới — chỉ AI nước cuối cùng được tính.
          //
          // `result.outcome === 'continue'` là điều kiện BẮT BUỘC: nếu nước vừa
          // rồi kết thúc ván (human thắng/hòa) thì AI không được đi nữa, và
          // cũng không được báo "đang suy nghĩ" cho một ván đã xong.
          if (result.outcome === 'continue' && await isAiGame(deps.db, gameId)) {
            const previousTimer = aiTimers.get(gameId)
            if (previousTimer !== undefined) clearTimeout(previousTimer)
            const aiTimer = setTimeout(() => {
              aiTimers.delete(gameId)
              void (async () => {
                try {
                  const fresh = await buildRoomView(deps.db, code)
                  if (fresh.kind !== 'playing') return
                  /**
                   * Người chơi còn ở phòng này không?
                   *
                   * `aiTimers` khoá theo `gameId`, nên timer của ván CŨ vẫn sống
                   * sau khi `play_ai` mở ván MỚI (khoá khác). Không kiểm thì AI
                   * vẫn đi nước vào ván đã bị bỏ và broadcast theo MÃ PHÒNG CŨ —
                   * mã đó có thể đã bị phòng khác dùng lại, nên người lạ nhận
                   * nước đi "ma" của ván họ không tham gia.
                   *
                   * Kiểm theo `players.has(playerId)` chứ KHÔNG theo socket: khi
                   * mạng chập chờn, client reconnect bằng socket MỚI và join lại
                   * cùng phòng — lúc đó AI vẫn phải trả lời, nếu không ván treo
                   * ở lượt Trắng và người chơi phải F5.
                   */
                  if (registry.get(code)?.players.has(playerId) !== true) return
                  const ruleset: ImplementedRulesetId =
                    RULESETS[fresh.room.ruleSet as ImplementedRulesetId] !== undefined
                      ? fresh.room.ruleSet as ImplementedRulesetId
                      : 'vn'
                  /**
                   * `ai_thinking` phải đi TRƯỚC khi tính (sửa 2026-12-06).
                   *
                   * Lỗi gốc: broadcast nằm SAU `await aiCompute`, nên client chỉ
                   * nhận nó đúng một nhịp trước `move` của AI — "AI đang suy
                   * nghĩ" nhấp nháy một frame. Trong lúc AI THẬT SỰ tính (bàn 19
                   * vài trăm ms tới vài giây), người chơi thấy bàn đứng im, tưởng
                   * app treo. Đo: tests/integration/ws-ai-thinking.test.ts.
                   */
                  broadcast(registry.get(code) ?? { players: new Map() }, { type: 'ai_thinking' })
                  // 6-3: AI chạy qua `aiCompute` (production = pool worker ngoài
                  // main thread, Gap G3). Không truyền ⇒ fallback inline.
                  /**
                   * `aiCompute` reject KHÔNG được làm treo ván (sửa 2026-12-06).
                   *
                   * Worker chết giữa ván (OOM trên bàn 19, native crash, hoặc
                   * `AiPoolClosedError` lúc shutdown) khiến promise reject. Bản
                   * trước để `catch` ngoài chỉ `logError` ⇒ không nước đi, không
                   * message: người chơi đã thấy "AI đang suy nghĩ…" nên nó quay
                   * MÃI MÃI, mọi nước sau đó bị `not_your_turn`. Chỉ F5 thoát.
                   *
                   * `calibratedMove` chính là hàm worker chạy — chạy inline tuy
                   * chậm hơn trên main thread nhưng ĐÚNG. Một nước hơi chậm tốt
                   * hơn một ván treo. Đo: tests/integration/ws-ai-fallback.test.ts.
                   */
                  const choice = deps.aiCompute === undefined
                    ? calibratedMove(fresh.state, { ruleset }).move
                    : await deps.aiCompute(fresh.state, ruleset).catch((err: unknown) => {
                        logError(
                          'AI compute failed, rơi về inline:',
                          err instanceof Error ? err.message : String(err),
                        )
                        return calibratedMove(fresh.state, { ruleset }).move
                      })
                  if (choice === null) return
                  const spec = RULESETS[fresh.room.ruleSet as ImplementedRulesetId] ?? RULESETS.vn
                  if (spec === undefined) return
                  const simulated = applyMoveForSpec(fresh.state, {
                    ...choice,
                    player: fresh.state.turn,
                  }, spec)
                  if (!simulated.ok) return
                  const status = simulated.outcome === 'draw' ? 'draw'
                    : simulated.outcome === 'win'
                      ? (fresh.state.turn === 'black' ? 'black_win' : 'white_win')
                      : 'playing'
                  const committed = await commitAiMove(deps.db, {
                    gameId,
                    col: choice.col,
                    row: choice.row,
                    boardSize: fresh.state.boardSize,
                    expectedMoveCount: fresh.state.moves.length,
                    status,
                  })
                  if (!committed) return
                  const aiPayload: ServerMessage = {
                    type: 'move', code,
                    col: choice.col, row: choice.row,
                    player: fresh.state.turn,
                    moveNumber: fresh.state.moves.length + 1,
                    outcome: simulated.outcome,
                  }
                  broadcast(registry.get(code) ?? { players: new Map() }, aiPayload)
                  if (simulated.outcome !== 'continue') {
                    const aiWinner = simulated.outcome === 'draw' ? 'draw' : fresh.state.turn
                    broadcast(registry.get(code) ?? { players: new Map() }, {
                      type: 'game_over', code,
                      winner: aiWinner,
                      reason: simulated.outcome === 'draw' ? 'draw' : 'five',
                    })
                    // 2026-12-03: nhánh này trước đây chỉ broadcast rồi thôi ⇒
                    // phòng ván AI KHÔNG BAO GIỜ được đóng, giữ mã vĩnh viễn
                    // (`idx_rooms_code_active`). Ván AI không tính leaderboard/
                    // WCM nhưng `applyGameFinished` tự lọc bằng `AI_EXCLUDED`;
                    // phần đóng phòng thì vẫn phải chạy.
                    recordFinishedGame(gameId, aiWinner, null)
                  }
                } catch (err) {
                  logError('AI reply failed:', err instanceof Error ? err.message : String(err))
                }
              })()
            }, 80)
            aiTimers.set(gameId, aiTimer)
          }

          if (result.outcome !== 'continue') {
            const winner = result.outcome === 'draw' ? 'draw' : result.player
            broadcast(registry.get(code) ?? { players: new Map() }, {
              type: 'game_over',
              code,
              winner,
              reason: result.outcome === 'draw' ? 'draw' : 'five',
            })
            logEvent(LogEvent.GAME_ENDED, {
              gameId, playerId, code,
              ms: Date.now() - moveStartedAt,
              extra: { reason: result.outcome === 'draw' ? 'draw' : 'five', winner },
            })
            // 7-1/7-2/F-20 AC4 — dùng CHUNG với nhánh disconnect (bug #1).
            recordFinishedGame(gameId, winner, playerId)
          }
          recordMove(200)
        } catch (err) {
          if (err instanceof MoveError) {
            sendJson(socket, {
              type: 'error',
              code: err.info.code,
              message: moveErrorMessage(err.info.code, err.info.reason),
              ...(err.info.reason === undefined ? {} : { reason: err.info.reason }),
            })
            recordMove(400)
            logEvent(LogEvent.MOVE_REJECTED, {
              level: 'warn', gameId, playerId, code,
              ms: Date.now() - moveStartedAt,
              message: err.info.code,
              extra: {
                ...(err.info.reason === undefined ? {} : { reason: err.info.reason }),
              },
            })
          } else {
            logError('move commit failed:', err instanceof Error ? err.message : String(err))
            logEvent('error.move_commit', {
              level: 'error', gameId, playerId, code, err,
              ms: Date.now() - moveStartedAt,
            })
            sendJson(socket, {
              type: 'error', code: 'INVALID_MESSAGE', message: 'Không ghi được nước đi. Thử lại.',
            })
            recordMove(500)
          }
        }
        return
      }

      if (message.type === 'claim_win') {
        const code = registry.findCode(socket)
        if (code === null) {
          sendJson(socket, {
            type: 'error', code: 'NOT_IN_ROOM', message: 'Bạn chưa vào phòng nào.',
          })
          return
        }
        const gameId = gameIds.get(code) ?? null
        if (gameId === null) {
          sendJson(socket, {
            type: 'error', code: 'GAME_NOT_STARTED', message: 'Ván này chưa bắt đầu.',
          })
          return
        }
        try {
          const claim = await claimDisconnectWin(deps.db, gameId, playerId, graceMs)
          if (!claim.ok) {
            sendJson(socket, {
              type: 'error',
              code: claim.reason === 'too_early' ? 'CLAIM_TOO_EARLY' : 'CLAIM_REJECTED',
              message: claim.reason === 'too_early'
                ? 'Chưa đủ 60 giây kể từ khi đối thủ mất kết nối.'
                : 'Không thể nhận thắng lúc này — đối thủ vẫn đang chơi.',
              reason: claim.reason,
            })
            return
          }
          await finishByForfeit(code, claim.winner, gameId, 'disconnect')
        } catch (err) {
          logError('claim_win failed:', err instanceof Error ? err.message : String(err))
          sendJson(socket, {
            type: 'error', code: 'INVALID_MESSAGE', message: 'Không nhận được thắng. Thử lại.',
          })
        }
        return
      }

      if (message.type === 'resign') {
        const code = registry.findCode(socket)
        if (code === null) {
          sendJson(socket, {
            type: 'error', code: 'NOT_IN_ROOM', message: 'Bạn chưa vào phòng nào.',
          })
          return
        }
        let gameId = gameIds.get(code) ?? null
        if (gameId === null) {
          // `gameIds` bị xoá khi ván kết thúc ⇒ người bấm xin thua đúng lúc
          // đối thủ thắng (hoặc ván vừa được dọn) phải nhận "Ván đã kết thúc",
          // không phải "Ván này chưa bắt đầu". Phân biệt bằng DB.
          let over: boolean
          try {
            const view = await buildRoomView(deps.db, code)
            if (view.kind === 'playing') {
              gameId = await findPlayingGameForRoom(deps.db, view.room.id)
              if (gameId !== null) gameIds.set(code, gameId)
            }
            over = view.kind === 'finished' || view.kind === 'expired'
          } catch (err) {
            logError('resign lookup failed:', err instanceof Error ? err.message : String(err))
            sendJson(socket, {
              type: 'error', code: 'INVALID_MESSAGE', message: 'Không xin thua được. Thử lại.',
            })
            return
          }
          if (gameId === null) {
            sendJson(socket, over
              ? { type: 'error', code: 'GAME_OVER', message: 'Ván đã kết thúc.' }
              : { type: 'error', code: 'GAME_NOT_STARTED', message: 'Ván này chưa bắt đầu.' })
            return
          }
        }
        try {
          const resigned = await resignGame(deps.db, gameId, playerId)
          if (!resigned.ok) {
            const failure =
              resigned.error === 'not_a_player'
                ? { code: 'NOT_A_PLAYER' as const, message: 'Bạn không phải người chơi trong ván này.' }
                : resigned.error === 'game_over'
                  ? { code: 'GAME_OVER' as const, message: 'Ván đã kết thúc.' }
                  : { code: 'GAME_NOT_STARTED' as const, message: 'Ván này chưa bắt đầu.' }
            sendJson(socket, { type: 'error', code: failure.code, message: failure.message })
            return
          }
          // Ván AI: hủy timer để AI không đi thêm nước nào sau khi human xin thua.
          const aiTimer = aiTimers.get(gameId)
          if (aiTimer !== undefined) {
            clearTimeout(aiTimer)
            aiTimers.delete(gameId)
          }
          await finishByForfeit(code, resigned.winner, gameId, 'resign')
        } catch (err) {
          logError('resign failed:', err instanceof Error ? err.message : String(err))
          sendJson(socket, {
            type: 'error', code: 'INVALID_MESSAGE', message: 'Không xin thua được. Thử lại.',
          })
        }
        return
      }

      if (message.type === 'chat') {
        const code = registry.findCode(socket)
        if (code === null) {
          sendJson(socket, {
            type: 'error', code: 'NOT_IN_ROOM', message: 'Bạn chưa vào phòng nào.',
          })
          return
        }
        // Đếm TRƯỚC validate DB: spam câu hợp lệ vào phòng vắng cũng tiêu quota.
        if (!chatLimiter.check(playerId)) {
          sendJson(socket, {
            type: 'error',
            code: 'CHAT_RATE_LIMITED',
            message: 'Bạn gửi chat quá nhanh. Chờ vài giây nhé.',
          })
          return
        }
        let gameId = gameIds.get(code) ?? null
        try {
          if (gameId === null) {
            // `gameIds` bị xoá khi ván kết thúc ⇒ phân biệt "đã xong" với
            // "chưa bắt đầu" bằng DB, cùng cách nhánh `resign` làm: nói "Ván
            // này chưa bắt đầu" với người vừa thua là câu sai.
            const view = await buildRoomView(deps.db, code)
            if (view.kind === 'playing') {
              gameId = await findPlayingGameForRoom(deps.db, view.room.id)
              if (gameId !== null) gameIds.set(code, gameId)
            }
            if (gameId === null) {
              const over = view.kind === 'finished' || view.kind === 'expired'
              sendJson(socket, over
                ? { type: 'error', code: 'GAME_OVER', message: 'Ván đã kết thúc.' }
                : { type: 'error', code: 'GAME_NOT_STARTED', message: 'Ván này chưa bắt đầu.' })
              return
            }
          }
          const seats = await findGameSeatsForChat(deps.db, gameId)
          if (seats === null) {
            sendJson(socket, {
              type: 'error', code: 'GAME_OVER', message: 'Ván đã kết thúc.',
            })
            return
          }
          if (seats.isAi) {
            // Không có người ở đầu bên kia — UI đã ẩn nút chat trong ván AI.
            sendJson(socket, {
              type: 'error', code: 'INVALID_MESSAGE', message: 'Không chat được trong ván với AI.',
            })
            return
          }
          const color: 'black' | 'white' | null =
            seats.black === playerId ? 'black' : seats.white === playerId ? 'white' : null
          if (color === null) {
            // Khán giả đọc được chat nhưng không gửi được (cùng lý do như xin thua).
            sendJson(socket, {
              type: 'error', code: 'NOT_A_PLAYER', message: 'Bạn không phải người chơi trong ván này.',
            })
            return
          }
          // Đổi phòng trong lúc chờ DB ⇒ câu chat không được rơi sang phòng cũ.
          if (registry.findCode(socket) !== code) return
          broadcast(registry.get(code) ?? { players: new Map() }, {
            type: 'chat',
            code,
            id: message.id,
            player: color,
          })
        } catch (err) {
          logError('chat failed:', err instanceof Error ? err.message : String(err))
          sendJson(socket, {
            type: 'error', code: 'INVALID_MESSAGE', message: 'Không gửi được chat. Thử lại.',
          })
        }
        return
      }

      if (message.type === 'play_ai') {
        /**
         * Rời hàng đợi ghép trận + chốt "ý định phòng" NGAY, TRƯỚC mọi `await`.
         *
         * ── Lỗi gốc (sửa 2026-12-06) ──────────────────────────────────────────
         * Bản sửa trước gọi hai hàm này SAU `roomRateStatus` (một `await` DB),
         * nên entry trong `matchQueue` vẫn sống suốt thời gian tra quota.
         * `join` làm đúng (rời queue trước `await`), `play_ai` thì không —
         * cùng một thao tác, hai đường vào, chỉ một đường được sửa.
         *
         * Hệ quả: người chơi bấm "Chơi với AI", trong lúc server tra DB thì
         * người khác bấm "Ghép người thật" ⇒ `takePair` nhặt entry của họ ⇒
         * tạo bàn PvP và `registry.attach` kéo họ sang bàn người lạ. Ván AI vừa
         * tạo treo `playing` một mình. Đo bằng
         * `tests/integration/ws-room-switch.test.ts` (test đỏ trước bản sửa).
         *
         * `bumpIntent` cũng phải đặt ở đây: nếu một lệnh `match` đang chạy dở
         * (đang `await`), nó thấy số ý định cũ ⇒ tự bỏ ngang thay vì kéo người
         * chơi ra khỏi ván AI vừa mở.
         */
        bumpIntent(playerId)
        leaveMatchQueue(playerId)
        try {
          /**
           * F-20 AC2 — chặn bot tạo phòng qua WS.
           *
           * Dùng nhóm ngưỡng "hệ thống tạo hộ" (`SYSTEM_ROOM_RATE_LIMIT`, 120),
           * KHÔNG dùng ngưỡng 20 phòng mời bạn: người luyện AI 30 phút rất dễ
           * vượt 20 ván, và mỗi ván AI là một phòng mới. Chặn ở 20 sẽ biến tính
           * năng luyện tập thành lỗi.
           */
          const quota = await roomRateStatus(deps.db, playerId, 'ai')
          if (quota.limited) {
            logEvent('room.rate_limited', {
              level: 'warn', playerId, extra: { via: 'play_ai', count: quota.count },
            })
            sendJson(socket, {
              type: 'error',
              code: 'ROOM_RATE_LIMITED',
              message: 'Bạn đã chơi quá nhiều ván trong 1 giờ. Thử lại sau ít phút.',
            })
            return
          }
          const game = await createAiGame(deps.db, {
            humanId: playerId,
            ruleSet: message.ruleSet,
            boardSize: message.boardSize,
            codeGenerator: deps.codeGenerator,
          })
          gameIds.set(game.code, game.gameId)
          const view = await buildRoomView(deps.db, game.code)
          if (view.kind !== 'playing') throw new Error('AI room không hydrate được')
          // Nhả phòng cũ TRƯỚC khi gắn phòng mới — xem `detachFromOtherRoom`.
          // Không còn socket nào ở phòng cũ thì quên luôn `gameIds` của nó.
          const abandoned = detachFromOtherRoom(socket, playerId, game.code)
          if (abandoned !== null) forgetGameIdIfRoomEmpty(abandoned)
          registry.attach(game.code, playerId, socket, view)
          logEvent(LogEvent.GAME_STARTED, {
            gameId: game.gameId, playerId, code: game.code,
            extra: { isAi: true },
          })
          sendJson(socket, { type: 'matched', code: game.code, color: game.color })
          sendJson(socket, { type: 'snapshot', code: game.code, view: toWireView(view) })
        } catch (err) {
          // Đã "Xóa dữ liệu của tôi" mà vẫn dùng cookie cũ ⇒ không mở ván mới
          // dưới mã đã chết. Socket ở lại nhưng client sẽ nhận mã mới khi
          // điều hướng lại (middleware thấy cookie hết hạn).
          if (err instanceof PlayerDeletedError) {
            sendJson(socket, {
              type: 'error',
              code: 'PLAYER_DELETED',
              message: 'Mã ẩn danh này đã được xoá. Tải lại trang để nhận mã mới.',
            })
            return
          }
          logError('play_ai failed:', err instanceof Error ? err.message : String(err))
          sendJson(socket, {
            type: 'error', code: 'INVALID_MESSAGE', message: 'Không bắt đầu được ván AI. Thử lại.',
          })
        }
        return
      }

      if (message.type === 'match' || message.type === 'match_cancel') {
        if (message.type === 'match_cancel') {
          const timer = timeouts.get(playerId)
          if (timer !== undefined) clearTimeout(timer)
          timeouts.delete(playerId)
          matchQueue.remove(playerId)
          sendJson(socket, { type: 'match_cancelled' })
          return
        }

        /**
         * ── Chặn double-tap: cờ đồng bộ, đặt TRƯỚC mọi `await` ────────────
         *
         * Nhánh này có nhiều `await` (playerStats, createMatchRoom,
         * buildRoomView) TRƯỚC khi `registry.attach`. Hai lệnh `match` từ cùng
         * một socket chạy chồng trong các khoảng await đó. Kiểm `registry`
         * không đủ vì lúc đó cả hai đều thấy "chưa vào bàn", rồi mỗi handler
         * `takePair` lấy một đối thủ khác ⇒ người chơi ở 2 bàn.
         *
         * Đo 2026-12-02 với 200 socket: người thứ ba bị ghép với một người
         * đang chơi ở bàn khác, ngồi chờ tới hết grace — "bàn ma" một người.
         *
         * `matchInFlight` được đặt ngay, không await ⇒ chỉ một lệnh `match`
         * chạy tại một thời điểm cho mỗi player. Bỏ lặng lẽ, không báo lỗi:
         * người dùng chỉ bấm hai lần, họ không cần thấy thông báo.
         */
        if (matchInFlight.has(playerId)) {
          logEvent('match.ignored', {
            level: 'warn', playerId, extra: { reason: 'duplicate_match' },
          })
          return
        }
        matchInFlight.add(playerId)
        /**
         * Chốt "ý định phòng" NGAY, trước mọi `await`. Nếu trong lúc chờ DB mà
         * người chơi gửi `play_ai`/`join`, `bumpIntent` làm số này cũ ⇒ ta bỏ
         * ngang thay vì kéo họ ra khỏi phòng họ vừa mở (xem `roomIntent`).
         */
        const intentAtStart = bumpIntent(playerId)

        /**
         * Khai báo NGOÀI `try` để khối `catch` biết ai đã bị gỡ khỏi queue.
         * Nếu để trong `try`, `catch` không cứu được đối thủ khi tạo bàn hỏng.
         */
        let opponent: QueueEntry | null = null
        try {
          /**
           * F-20 AC2 — chặn bot ghép trận, CHUNG bộ đếm với `play_ai`.
           *
           * Bấm "Chơi ngay" 25 lần/giờ là bình thường (mỗi ván 2–3 phút), nên
           * áp ngưỡng 20 phòng mời bạn ở đây sẽ chặn đúng người dùng thật ngay
           * tại F-10 — tính năng chính của sản phẩm. `ai` và `match` đếm chung
           * để trần thật đúng bằng `SYSTEM_ROOM_RATE_LIMIT`, không gấp đôi.
           */
          const quota = await roomRateStatus(deps.db, playerId, 'match')
          if (quota.limited) {
            logEvent('room.rate_limited', {
              level: 'warn', playerId, extra: { via: 'match', count: quota.count },
            })
            sendJson(socket, {
              type: 'error',
              code: 'ROOM_RATE_LIMITED',
              message: 'Bạn đã chơi quá nhiều ván trong 1 giờ. Thử lại sau ít phút.',
            })
            return
          }
          const stats = await playerStats(deps.db, playerId)
          /**
           * Đổi ý trong lúc tra DB ⇒ bỏ ngang TRƯỚC `takePair`. Nếu kiểm sau,
           * ta đã lấy mất một đối thủ khỏi queue rồi mới bỏ ⇒ người đó bị treo.
           */
          if (roomIntent.get(playerId) !== intentAtStart) return
          const entry: QueueEntry = {
            playerId,
            socket,
            wins: stats.wins,
            losses: stats.losses,
            enqueuedAt: Date.now(),
            ruleSet: message.ruleSet,
            boardSize: message.boardSize,
          }

          /**
           * `now` để mặc định (Date.now()) — truyền `entry.enqueuedAt` làm
           * `selfWaitingMs` luôn bằng 0, che mất logic nới ngưỡng.
           */
          opponent = matchQueue.takePair(entry)

          /**
           * F-20 AC2 — đối thủ trong queue cũng phải còn quota.
           *
           * `createMatchRoom` ghi `created_by` = người vào queue TRƯỚC (đối
           * thủ), nên nếu họ đã cạn 20 phòng/giờ mà vẫn nằm trong queue thì
           * mỗi lần người khác bấm "Chơi ngay" lại tạo thêm một phòng dưới tên
           * họ — quota bị lách qua đường ghép trận, đúng lỗ đã sửa cho
           * `play_ai`/`match` phía trên nhưng ở phía ĐỐI THỦ.
           *
           * Người hết quota bị gỡ khỏi queue (họ không tạo được phòng nào
           * nữa) và nhận báo lỗi; ta thử người kế tiếp. Vòng lặp dừng khi
           * queue hết hoặc tìm được người còn quota.
           */
          while (opponent !== null) {
            const peerQuota = await roomRateStatus(deps.db, opponent.playerId, 'match')
            if (!peerQuota.limited) break
            logEvent('room.rate_limited', {
              level: 'warn',
              playerId: opponent.playerId,
              extra: { via: 'match_queued_peer', count: peerQuota.count },
            })
            const peerTimer = timeouts.get(opponent.playerId)
            if (peerTimer !== undefined) clearTimeout(peerTimer)
            timeouts.delete(opponent.playerId)
            sendJson(opponent.socket, {
              type: 'error',
              code: 'ROOM_RATE_LIMITED',
              message: 'Bạn đã chơi quá nhiều ván trong 1 giờ. Thử lại sau ít phút.',
            })
            opponent = matchQueue.takePair(entry)
          }

          if (opponent === null) {
            /**
             * Đổi ý trong lúc tra DB (đã gửi `play_ai`/`join`)? Không vào queue —
             * nếu không, entry ma lại nằm chờ và kéo người chơi khỏi phòng họ
             * vừa mở.
             */
            if (roomIntent.get(playerId) !== intentAtStart) return
            matchQueue.add(entry)
            sendJson(socket, { type: 'match_queued', position: matchQueue.size })
            /**
             * PHẢI clear timer cũ trước khi set timer mới.
             *
             * `matchQueue.add` đã ghi đè entry trùng playerId, nhưng `timeouts`
             * là Map riêng nên handle cũ vẫn sống. Bấm "Chơi ngay" hai lần
             * (mạng lag, hoặc "Tiếp tục chờ" sau khi đã queued) ⇒ timer thứ
             * nhất bắn `match_timeout` sớm hơn mốc 15s tính từ lần bấm cuối.
             * Đo 2026-12-02: bấm lại lúc 400ms với timeout 600ms ⇒ timeout
             * tới ở 200ms thay vì 600ms.
             */
            const stale = timeouts.get(playerId)
            if (stale !== undefined) clearTimeout(stale)
            const timer = setTimeout(() => {
              timeouts.delete(playerId)
              if (!matchQueue.remove(playerId)) return
              sendJson(socket, { type: 'match_timeout' })
            }, deps.matchTimeoutMs ?? MATCH_TIMEOUT_MS)
            timeouts.set(playerId, timer)
            return
          }

          // Có đối thủ → clear timer của cả 2, gỡ entry của self nếu còn sót.
          const selfTimer = timeouts.get(playerId)
          if (selfTimer !== undefined) clearTimeout(selfTimer)
          timeouts.delete(playerId)
          const peerTimer = timeouts.get(opponent.playerId)
          if (peerTimer !== undefined) clearTimeout(peerTimer)
          timeouts.delete(opponent.playerId)
          matchQueue.remove(playerId)

          // playerA LUÔN là người vào queue trước (opponent) — random color
          // nhất quán với thứ tự ghép, test injectable được (4-4 AC4).
          if (roomIntent.get(playerId) !== intentAtStart) {
            returnPeerToQueue(opponent)
            return
          }
          const match = await createMatchRoom(deps.db, {
            playerA: opponent.playerId,
            playerB: playerId,
            ruleSet: message.ruleSet,
            boardSize: message.boardSize,
            randomInt: deps.randomInt,
            codeGenerator: deps.codeGenerator,
          })
          gameIds.set(match.room.code, match.gameId)

          const view = await buildRoomView(deps.db, match.room.code)
          if (view.kind !== 'playing') throw new Error('matched room không hydrate được')
          /**
           * Kiểm SAU `buildRoomView` (await cuối) — đây là chỗ race thật: toàn bộ
           * thời gian tra DB + tạo bàn, người chơi có thể đã bấm "Chơi với AI".
           * Bàn vừa tạo phải bị đóng, nếu không nó treo `playing` vĩnh viễn và
           * đối thủ bị treo chờ người không bao giờ tới.
           */
          if (roomIntent.get(playerId) !== intentAtStart) {
            await abandonEmptyGame(deps.db, match.gameId)
            returnPeerToQueue(opponent)
            return
          }
          logEvent(LogEvent.GAME_STARTED, {
            gameId: match.gameId, playerId, code: match.room.code,
            extra: { isAi: false, opponentPlayerId: opponent.playerId },
          })

          for (const [who, ws] of [[playerId, socket], [opponent.playerId, opponent.socket]] as const) {
            const color = who === match.blackPlayer ? 'black' : 'white'
            // Nhả phòng cũ trước — "Tiếp tục chờ"/"Chơi với AI" trên cùng socket
            // của `LiveRoom` từng làm socket thuộc 2 phòng (xem
            // `detachFromOtherRoom`). Với người vừa bấm, `keep` chính là phòng
            // mới nên chỉ đối thủ (đang đứng ở bàn khác) mới thật sự bị gỡ.
            const abandoned = detachFromOtherRoom(ws, who, match.room.code)
            if (abandoned !== null) {
              forgetGameIdIfRoomEmpty(abandoned)
              logEvent('room.left_for_match', {
                level: 'warn', playerId: who, code: abandoned,
                extra: { newCode: match.room.code },
              })
            }
            registry.attach(match.room.code, who, ws, view)
            sendJson(ws, { type: 'matched', code: match.room.code, color })
            sendJson(ws, { type: 'peer_joined', count: registry.count(match.room.code) })
            sendJson(ws, { type: 'snapshot', code: match.room.code, view: toWireView(view) })
          }
        } catch (err) {
          /**
           * Tạo bàn thất bại sau khi ĐÃ ghép: đối thủ đã bị `takePair` gỡ khỏi
           * queue từ trước, nên nếu chỉ báo lỗi cho người vừa bấm thì đối thủ
           * bị bỏ rơi hoàn toàn — không trong queue, không nhận tin gì, ngồi
           * chờ hết timeout rồi thấy "không tìm thấy đối thủ". Đo 2026-12-02:
           * đối thủ nhận `null` (không tin nào).
           *
           * Đưa đối thủ TRỞ LẠI QUEUE kèm thời điểm chờ gốc (giữ nguyên vị thế
           * ưu tiên) và bật lại timeout theo phần thời gian còn lại. Họ đang
           * chờ thật, nên vẫn có cơ hội ghép với người khác.
           */
          logError('match failed:', err instanceof Error ? err.message : String(err))
          sendJson(socket, {
            type: 'error',
            code: err instanceof PlayerDeletedError ? 'PLAYER_DELETED' : 'INVALID_MESSAGE',
            message: err instanceof PlayerDeletedError
              ? 'Mã ẩn danh này đã được xoá. Tải lại trang để nhận mã mới.'
              : 'Ghép trận thất bại. Thử lại.',
          })

          if (opponent !== null) {
            /**
             * Bản sao `const` cho closure bên dưới: `opponent` là `let` nên
             * TypeScript không giữ được narrowing `!== null` bên trong
             * `setTimeout` (closure chạy sau, biến có thể đã đổi).
             */
            const peer = opponent
            // Chỉ đưa lại queue nếu socket đối thủ còn sống.
            if (peer.socket.readyState === WebSocket.OPEN) {
              matchQueue.add(peer)
              sendJson(peer.socket, { type: 'match_queued', position: matchQueue.size })

              const elapsed = Date.now() - peer.enqueuedAt
              const limit = deps.matchTimeoutMs ?? MATCH_TIMEOUT_MS
              const remaining = Math.max(0, limit - elapsed)
              const previous = timeouts.get(peer.playerId)
              if (previous !== undefined) clearTimeout(previous)
              const timer = setTimeout(() => {
                timeouts.delete(peer.playerId)
                if (!matchQueue.remove(peer.playerId)) return
                sendJson(peer.socket, { type: 'match_timeout' })
              }, remaining)
              timeouts.set(peer.playerId, timer)
            } else {
              // Đối thủ đã rớt — không giữ entry chết trong queue.
              matchQueue.remove(peer.playerId)
            }
          }
        } finally {
          /**
           * Giải phóng cờ ở MỌI nhánh (ghép xong, vào queue, lỗi, throw).
           *
           * Dùng `finally` chứ không đặt tay từng chỗ: thiếu một nhánh là người
           * chơi đó KHÔNG BAO GIỜ ghép được nữa trong suốt phiên — hỏng im lặng
           * mà chỉ đúng người đó thấy, và tải lại trang mới hết.
           */
          matchInFlight.delete(playerId)
        }
        return
      }

      // join — hydrate TỪ DB (D2), không tin RAM.
      try {
        /**
         * Vào một phòng cụ thể = rời hàng đợi ghép trận (xem `leaveMatchQueue`).
         * `bumpIntent` đặt TRƯỚC `await` để nhánh `match` đang chạy dở nhận ra
         * người chơi đã đổi ý và không kéo họ đi.
         */
        bumpIntent(playerId)
        leaveMatchQueue(playerId)

        const view = await buildRoomView(deps.db, message.code)
        if (view.kind === 'not_found') {
          sendJson(socket, {
            type: 'error',
            code: 'ROOM_NOT_FOUND',
            message: 'Không tìm thấy phòng. Kiểm tra lại mã.',
          })
          return
        }

        let pendingPeerDisconnected: number | null = null
        if (view.kind === 'playing') {
          const gameId = await findPlayingGameForRoom(deps.db, view.room.id)
          if (gameId !== null) {
            gameIds.set(message.code, gameId)
            // 5-2 — chính người này quay lại ⇒ xoá dấu rớt của họ.
            await clearDisconnected(deps.db, gameId, playerId)
            /**
             * ── Đối thủ ĐÃ rời ván mà chưa ai đánh dấu rớt ─────────────────
             * `games.disconnected_player` chỉ giữ ĐƯỢC MỘT người. Khi cả hai
             * cùng đóng tab, người đóng sau không được ghi (ô đã bị người trước
             * chiếm); nếu người đóng TRƯỚC là người quay lại, `clearDisconnected`
             * xoá nốt dấu duy nhất ⇒ DB sạch trong khi đối thủ đã biến mất.
             * Hệ quả đo được trong trình duyệt: mở lại `/r/<mã>` sau khi đối
             * thủ bỏ đi chỉ thấy ván "đang chơi" — không có "Nhận thắng",
             * không WCM/leaderboard, sweep 10 phút cũng không đụng vì
             * `disconnected_at` NULL ⇒ ván treo tới `expireStaleRooms` (7 ngày).
             *
             * Chỉ đánh dấu khi `gonePlayers` đã thấy socket của đối thủ đóng
             * trong tiến trình này. Không dùng "không có socket" làm bằng chứng:
             * sau restart gateway chưa ai kết nối, đánh dấu khi đó là OAN
             * (ws-restart.test.ts AC5). Đối thủ quay lại sẽ tự xoá dấu bằng
             * `clearDisconnected`. Ván AI có `white_player = NULL` ⇒ `peerId`
             * null; correspondence không có khái niệm rớt mạng ⇒ bỏ qua.
             */
            if (view.room.mode !== 'correspondence') {
              const seats = await findGamePlayers(deps.db, view.room.id)
              const peerId = seats === null
                ? null
                : seats.black === playerId
                  ? seats.white
                  : seats.white === playerId
                    ? seats.black
                    : null
              const peerGone = peerId !== null && gonePlayers.get(gameId)?.has(peerId) === true
              clearGone(gameId, playerId)
              if (peerGone && peerId !== null) {
                await markDisconnected(deps.db, gameId, peerId)
              }
            } else {
              clearGone(gameId, playerId)
            }
            // 5-3 D2/D3 — đối thủ vẫn đang rớt ⇒ báo với grace CÒN LẠI,
            // không reset về 60s (sau restart gateway không có event close nào).
            const state = await getDisconnectState(deps.db, gameId)
            if (state?.disconnectedPlayer !== null && state?.disconnectedPlayer !== undefined &&
                state.disconnectedPlayer !== playerId && state.disconnectedAtMs !== null) {
              pendingPeerDisconnected = graceRemainingMs(state.disconnectedAtMs, Date.now(), graceMs)
            }
          }
        } else {
          gameIds.delete(message.code)
        }

        const previousCode = detachFromOtherRoom(socket, playerId, message.code)
        if (previousCode !== null) forgetGameIdIfRoomEmpty(previousCode)

        const replaced = registry.attach(message.code, playerId, socket, view)
        replaced?.terminate()

        logEvent(LogEvent.ROOM_JOINED, {
          playerId, code: message.code,
          ...(gameIds.get(message.code) === undefined
            ? {}
            : { gameId: gameIds.get(message.code) ?? null }),
          extra: { kind: view.kind, replaced: replaced !== undefined },
        })
        sendJson(socket, { type: 'snapshot', code: message.code, view: toWireView(view) })
        broadcast(registry.get(message.code) ?? { players: new Map() }, {
          type: 'peer_joined',
          count: registry.count(message.code),
        })
        if (pendingPeerDisconnected !== null) {
          sendJson(socket, {
            type: 'peer_disconnected',
            graceMs: pendingPeerDisconnected,
          })
        }
      } catch (err) {
        logError('join hydrate failed:', err instanceof Error ? err.message : String(err))
        sendJson(socket, {
          type: 'error',
          code: 'INVALID_MESSAGE',
          message: 'Không đọc được phòng. Thử lại nhé.',
        })
      }
    })

    socket.on('error', (err) => logError('socket error:', err.message))

    socket.on('close', (code) => {
      lastSeen.delete(socket)
      const isReplaced = playerSockets.get(playerId) !== socket
      if (!isReplaced) {
        playerSockets.delete(playerId)
        const timer = timeouts.get(playerId)
        if (timer !== undefined) clearTimeout(timer)
        timeouts.delete(playerId)
        matchQueue.remove(playerId)
        /**
         * Dọn `roomIntent` của socket ĐÃ CHẾT.
         *
         * `roomIntent` khoá theo playerId và sống suốt vòng đời gateway; mỗi
         * playerId mới (ẩn danh trình duyệt, bot quét link `/r/<mã>`) lại thêm
         * một entry. Không xoá thì RAM tăng theo lượng truy cập chứ không theo
         * số người dùng thật.
         *
         * Chỉ xoá khi socket này là socket HIỆN TẠI của playerId: nếu nó bị thay
         * bởi kết nối mới (T3/PRD R5), phiên mới đang cần state đó.
         *
         * KHÔNG reset `moveLimiter` ở đây: quota 10 nước/5s mà xoá được bằng
         * cách đóng rồi mở lại socket thì vô dụng (kẻ spam chỉ cần reconnect).
         * Rò rỉ của limiter đã bị chặn bằng `MAX_TRACKED_MOVE_KEYS`.
         */
        roomIntent.delete(playerId)
      }

      const roomCode = registry.findCode(socket)
      if (roomCode !== null && registry.detach(roomCode, playerId, socket)) {
        /**
         * Đọc `gameIds` TRƯỚC khi dọn cache: người rời CUỐI CÙNG làm phòng rỗng,
         * và `forgetGameIdIfRoomEmpty` xoá entry ngay dưới đây. Đọc sau thì đúng
         * người đó không bao giờ được đánh dấu rớt (đã sửa 2026-12-13 cùng nhánh
         * `join` đánh dấu lại đối thủ vắng mặt).
         */
        const gameIdAtClose = gameIds.get(roomCode) ?? null
        // Người chơi rời phòng ⇒ nếu phòng KHÔNG còn ai, cache `gameIds` của mã
        // đó là rác vĩnh viễn (Map theo mã phòng, không bao giờ tự xoá). Phòng
        // còn người thì KHÔNG được xoá — họ vẫn cần `gameId` để đi nước.
        forgetGameIdIfRoomEmpty(roomCode)
        // Socket bị thay bởi kết nối mới cùng playerId (T3/PRD R5): dọn registry
        // để tránh stale socket/count, nhưng KHÔNG mark disconnected/peer_left
        // vì phiên mới còn sống — client mới sẽ join lại.
        if (!isReplaced) {
          const gameId = gameIdAtClose
          if (gameId !== null) {
            /**
             * Ghi vào `gonePlayers` TRƯỚC (đồng bộ): `markDisconnected` bên dưới
             * trả `false` khi ô `disconnected_player` đã bị người khác chiếm —
             * đúng ca "cả hai cùng đóng tab". Không ghi thì người quay lại sau
             * không có bằng chứng nào để đánh dấu đối thủ (xem `gonePlayers`).
             */
            markGone(gameId, playerId)
            // 5-4 D4 — correspondence cho phép đóng tab giữa ván; KHÔNG mark rớt.
            void findRoomForCode(deps.db, roomCode)
              .then((room) => {
                if (room?.mode === 'correspondence') return
                return markDisconnected(deps.db, gameId, playerId).then((marked) => {
                  if (marked) {
                    logEvent(LogEvent.PLAYER_DISCONNECTED, {
                      gameId, playerId, code: roomCode,
                      extra: { graceMs },
                    })
                    notifyPeerDisconnected(roomCode)
                  }
                })
              })
              .catch((err: unknown) => {
                logError('markDisconnected failed:', err instanceof Error ? err.message : String(err))
              })
          }
          broadcast(registry.get(roomCode) ?? { players: new Map() }, {
            type: 'peer_left',
            count: registry.count(roomCode),
          })
        }
      }
      log(isReplaced ? 'replaced socket closed, code =' : 'client disconnected, code =', code, ', total =', wss.clients.size)
    })
  })

  httpServer.on('error', (err: NodeJS.ErrnoException) => {
    if (err.code === 'EADDRINUSE') logError(`port ${deps.port} đã bị chiếm.`)
    else logError('http server error:', err.message)
  })

  // Gap G2 (5-3 D1) — reconcile TRƯỚC listen: client join ngay sau restart
  // phải thấy trạng thái đúng, và crash-loop không được treo ván mãi.
  try {
    const reconciled = await reconcileOnStartup(
      deps.db,
      Date.now(),
      deps.disconnectAbandonMs,
    )
    if (reconciled.length > 0) {
      log('reconciled abandoned games on startup:', reconciled.length)
      // Bug #1 nhánh 3 (sửa 2026-12-03): reconcile lúc start cũng là một đường
      // kết thúc ván — trước đây chỉ log, không ghi leaderboard/WCM, không đóng
      // phòng. Registry luôn rỗng ở đây nên không thể broadcast; chỉ ghi sổ.
      for (const outcome of reconciled) {
        recordFinishedGame(outcome.gameId, outcome.winner, null)
      }
    }
  } catch (err) {
    logError('startup reconcile failed:', err instanceof Error ? err.message : String(err))
  }

  // Ván hết giờ lượt trong lúc gateway tắt: xử TRƯỚC listen. Registry còn
  // rỗng nên đường này chỉ ghi DB + gọi `recordFinishedGame` (đóng phòng,
  // leaderboard, WCM), không broadcast.
  await sweepTimedOutGames()

  await new Promise<void>((resolve, reject) => {
    httpServer.once('error', reject)
    httpServer.listen(deps.port, host, () => {
      httpServer.off('error', reject)
      log(`listening on ${host}:${deps.port}`)
      resolve()
    })
  })

  let closed = false
  return {
    wss,
    httpServer,
    registry,
    close: async () => {
      if (closed) return
      closed = true
      for (const timer of timeouts.values()) clearTimeout(timer)
      timeouts.clear()
      clearInterval(sweepTimer)
      clearInterval(idleSweepTimer)
      clearInterval(expireTimer)
      clearInterval(turnSweepTimer)
      matchQueue.clear()
      lastSeen.clear()
      playerSockets.clear()
      for (const timer of aiTimers.values()) clearTimeout(timer)
      aiTimers.clear()
      for (const client of wss.clients) client.terminate()
      await new Promise<void>((resolve) => wss.close(() => resolve()))
      await new Promise<void>((resolve) => httpServer.close(() => resolve()))
    },
  }
}

function main(): void {
  // NFR-O2 — error tracking server. Chỉ cài khi chạy thật (main), KHÔNG cài
  // trong createGateway để test integration không chiếm process handlers.
  installServerErrorTracking(
    (event, fields) => logJson('error', event, fields),
    { exitOnFatal: () => process.exit(1) },
  )

  const config = createSessionConfig()
  const port = Number(process.env.PORT ?? DEFAULT_PORT)
  const host = process.env.HOST ?? DEFAULT_HOST

  // 6-3 Gap G3: AI chạy trong pool 2 worker NGOÀI main thread ⇒ 3 ván AI cùng
  // lúc không chặn move PvP (NFR-P3 p95 < 200ms).
  const aiPool: AiPool = createAiPool({ size: 2 })
  const aiCompute = (state: GameState, ruleset: ImplementedRulesetId): Promise<Position | null> =>
    aiPool.compute({ state, ruleset }).then((result) => result.move)

  createGateway({ db: getDb(), config, port, host, aiCompute }).then((handle) => {
    let shuttingDown = false
    function shutdown(signal: string): void {
      if (shuttingDown) return
      shuttingDown = true
      log(`nhận ${signal}, đang shutdown...`)
      void handle.close()
        .then(() => aiPool.close())
        .then(() => process.exit(0))
      setTimeout(() => {
        logError('shutdown quá 5s, ép thoát.')
        process.exit(1)
      }, 5000).unref()
    }
    process.on('SIGTERM', () => shutdown('SIGTERM'))
    process.on('SIGINT', () => shutdown('SIGINT'))
  }).catch((err: unknown) => {
    logError('gateway failed to start:', err)
    process.exit(1)
  })
}

// Chỉ chạy main khi file được thực thi trực tiếp (node dist/server/ws/gateway.js).
// `require.main` tồn tại trong CommonJS (tsconfig.server module: commonjs).
if (require.main === module) main()
