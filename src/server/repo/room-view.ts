/**
 * Chuyển row DB sang các dạng nhìn thấy được của phòng — thuần, không SQL.
 * Tách khỏi `room-lookup.ts` để test unit không cần PGlite (I3: repo vẫn là
 * nơi duy nhất chạy SQL; file này KHÔNG chạy SQL).
 */

import { replay } from '../../core/rules/engine'
import { isImplementedRuleset } from '../../core/rules/rulesets'
import type { RulesetId } from '../../core/rules/types'
import type { BoardSize, GameState } from '../../shared/types'
import type { SeriesInfo } from '../../shared/series'
import { MoveLogCorruptError } from '../../core/rules/notation'

export interface RoomInfo {
  readonly id: string
  readonly code: string
  readonly mode: string
  readonly ruleSet: string
  readonly openingRule: string
  readonly boardSize: BoardSize
  readonly status: string
  /** `rooms.turn_seconds` — 0 = tắt, 15/30/60 = số giây mỗi lượt. */
  readonly turnSeconds: number
  /** `rooms.best_of` — 1 = ván đơn, 3 = Bo3, 5 = Bo5. */
  readonly bestOf: number
}

export interface GameInfo {
  readonly id: string
  readonly roomId: string | null
  readonly ruleSet: string
  readonly openingRule: string
  readonly boardSize: BoardSize
  readonly moveLog: string
  readonly status: string
  readonly isAi: boolean
  /** Mốc nước đi cuối (epoch ms) — `null` khi chưa đi nước nào. */
  readonly lastMoveAtMs: number | null
  /** `games.started_at` (epoch ms) — mốc gốc cho lượt đầu tiên. */
  readonly startedAtMs: number | null
  /**
   * Đủ 2 ghế chưa (`black_player` + `white_player` đều có). Ván riêng mới
   * nhận 1 ghế của người tạo đang chờ đối thủ ⇒ `false`: KHÔNG có đồng hồ
   * lượt (predicate trong `repo/timeout.ts` cũng đòi đủ 2 người).
   */
  readonly bothSeated: boolean
}

export type RoomView =
  | { readonly kind: 'waiting'; readonly room: RoomInfo }
  | {
      readonly kind: 'playing'
      readonly room: RoomInfo
      readonly state: GameState
      /**
       * Đối thủ là AI (`games.is_ai`).
       *
       * ── Vì sao phải đi tới client (sửa 2026-12-09) ─────────────────────────
       * `createAiGame` tạo phòng với `mode: 'realtime'` — GIỐNG HỆT phòng PvP,
       * nên `mode` không phân biệt được. Không có trường này thì client không
       * cách nào biết đang đấu với AI: `LiveRoom` chỉ bật được cờ `isAi` từ
       * handler `play_ai` của chính nó, mà handler đó chỉ chạm tới sau
       * `match_timeout`. Đường chính — `quick-play` → `matched` → `join` — KHÔNG
       * BAO GIỜ đi qua đó, nên banner "Đang chơi với AI — AI đang suy nghĩ…"
       * (story 4-5 D3) không hiện và mọi `ai_thinking` server gửi xuống bị bỏ
       * đi vô ích.
       *
       * `is_ai` là boolean, KHÔNG phải UUID ⇒ không vi phạm bất biến
       * "`roomId` bị cấm, `gameId` được phép".
       */
      readonly isAi: boolean
      /**
       * Hạn lượt trên đồng hồ server (epoch ms) — `null` khi không có đồng hồ
       * (tắt, ván AI, đánh theo lượt). Client KHÔNG dùng trực tiếp giá trị này
       * để đếm vì đồng hồ máy người chơi có thể lệch; dùng `turnRemainingMs`.
       */
      readonly turnDeadlineMs: number | null
      /**
       * Thời gian còn lại của lượt (ms) tính tại thời điểm dựng view. Đây là
       * thứ client dùng để tự đếm ngược (`Date.now() + remaining`) nên không
       * phụ thuộc múi/độ lệch đồng hồ máy.
       */
      readonly turnRemainingMs: number | null
      /**
       * Trạng thái đấu loạt (Bo3/Bo5). `null` khi `rooms.best_of = 1` hoặc
       * chưa đủ 2 người thật. Màu `black`/`white` tính theo ván NEO = ván mới
       * nhất (chính là ván đang chơi / vừa xong người xem đang thấy).
       */
      readonly series: SeriesInfo | null
    }
  | {
      readonly kind: 'finished'
      readonly room: RoomInfo
      readonly state?: GameState
      /** Status TỪ DB (`games.status`) — nguồn sự thật cho kết quả. */
      readonly gameStatus?: string
      /** Trạng thái đấu loạt tại ván vừa xong — xem `playing.series`. */
      readonly series: SeriesInfo | null
    }
  | { readonly kind: 'not_found' }
  | { readonly kind: 'expired' }
  | { readonly kind: 'unsupported_rule'; readonly room: RoomInfo }
  | { readonly kind: 'corrupt_log'; readonly room: RoomInfo }

/**
 * Dựng `GameState` từ row. Gọi `replay` ở SERVER (I1) — client chỉ nhận state.
 * Trả `null` cho 2 trường hợp đặc biệt thay vì ném: rule chưa implement hoặc
 * log hỏng. Route sẽ biến thành banner tiếng Việt (F-04 AC3), không 500 trần.
 */
export function toGameState(game: GameInfo): GameState | 'unsupported_rule' | 'corrupt_log' {
  if (!isImplementedRuleset(game.ruleSet as RulesetId)) return 'unsupported_rule'
  if (game.openingRule !== 'none') return 'unsupported_rule'
  try {
    return replay(game.moveLog, game.ruleSet as Parameters<typeof replay>[1], game.boardSize)
  } catch (err) {
    if (err instanceof MoveLogCorruptError) return 'corrupt_log'
    throw err
  }
}

/**
 * Hạn lượt (epoch ms) của ván đang chơi — `null` khi không áp dụng.
 *
 * ── Vì sao chỉ realtime PvP ────────────────────────────────────────────────
 * Ván AI: không có người thứ hai để hết giờ, AI luôn trả lời trong ~80ms.
 * Đánh theo lượt (`correspondence`): ván lưu nhiều ngày, người chơi rời tab
 * là bình thường — đồng hồ 15/30/60 giây sẽ giết ván ngay lập tức.
 * Chưa đủ 2 ghế (`bothSeated=false`): phòng riêng vừa mở chỉ có người tạo
 * ngồi chờ đối thủ — không được đếm giờ khi chưa có ai đánh.
 * Điều kiện phải khớp CHÍNH XÁC predicate trong `server/repo/timeout.ts`.
 */
export function turnDeadlineFor(
  room: Pick<RoomInfo, 'mode' | 'turnSeconds'>,
  game: Pick<GameInfo, 'isAi' | 'lastMoveAtMs' | 'startedAtMs' | 'bothSeated'>,
): number | null {
  if (room.mode !== 'realtime' || room.turnSeconds <= 0 || game.isAi || !game.bothSeated) {
    return null
  }
  const base = game.lastMoveAtMs ?? game.startedAtMs
  if (base === null) return null
  return base + room.turnSeconds * 1000
}

/**
 * View SAU một nước đi đã commit — dựng từ `state` mà `commitMove` trả về
 * (đã replay + validate ở server) thay vì SELECT rồi replay lại `move_log` lần
 * nữa (tối ưu 2026-12-18).
 *
 * Chỉ giữ nguyên `room` + `isAi` từ view trước; trạng thái ván lấy từ `status`
 * vừa ghi DB. `previous` không có `room` (not_found/expired) thì trả nguyên —
 * không xảy ra trên đường đi nước hợp lệ, nhưng không bịa ra room.
 *
 * ── Đồng hồ lượt ───────────────────────────────────────────────────────────
 * Nước vừa commit đã ghi `last_move_at = now()` ⇒ lượt kế tiếp bắt đầu lại
 * đủ `turn_seconds`. Hạn mới tính từ `nowMs` truyền vào (mặc định Date.now())
 * thay vì SELECT lại DB — lệch vài ms với `now()` của DB là không đáng kể.
 */
export function viewAfterMove(
  previous: RoomView,
  state: GameState,
  status: string,
  nowMs: number = Date.now(),
): RoomView {
  if (!('room' in previous)) return previous
  const previousSeries = previous.kind === 'playing' || previous.kind === 'finished'
    ? previous.series
    : null
  if (status === 'playing') {
    const isAi = previous.kind === 'playing' ? previous.isAi : false
    const active = previous.room.mode === 'realtime' && previous.room.turnSeconds > 0 && !isAi
    return {
      kind: 'playing',
      room: previous.room,
      state,
      isAi,
      turnDeadlineMs: active ? nowMs + previous.room.turnSeconds * 1000 : null,
      turnRemainingMs: active ? previous.room.turnSeconds * 1000 : null,
      // Nước đi giữa ván không đổi tỉ số loạt. Ván vừa xong ⇒ client tải lại
      // trang kết quả SSR (series mới được tính từ DB), nên giữ nguyên giá trị
      // cũ ở đây là đủ cho đường đi nước.
      series: previousSeries,
    }
  }
  return { kind: 'finished', room: previous.room, state, gameStatus: status, series: previousSeries }
}

/** Quyết định view cuối cùng từ room + game đang chơi. Không đụng DB. */
export function viewFor(
  room: RoomInfo | null,
  game: GameInfo | null,
  nowMs: number = Date.now(),
  series: SeriesInfo | null = null,
): RoomView {
  if (room === null) return { kind: 'not_found' }

  // ── Vì sao 'finished' KHÔNG còn bị coi là 'expired' ──────────────────────
  // Từ 2026-12-03 phòng được đóng (`rooms.status='finished'`) ngay khi ván cuối
  // kết thúc, để `idx_rooms_code_active` nhả mã — trước đó mã phòng KHÔNG BAO
  // GIỜ được tái sử dụng (900.000 mã cạn dần dù phòng đã xong từ lâu).
  //
  // Nhưng nếu 'finished' ánh xạ sang `expired` thì người chơi mở lại link sẽ
  // thấy banner "phòng đã hết hạn" thay vì bàn cuối + kết quả + nút "Đấu lại":
  // F-18 AC1/AC2 chết. Vì vậy quyết định dựa trên TRẠNG THÁI VÁN trước, và chỉ
  // phòng 'finished' KHÔNG có ván nào mới là phòng đã đóng.
  if (room.status === 'expired') return { kind: 'expired' }

  if (game !== null) {
    if (game.status === 'playing') {
      const state = toGameState(game)
      if (state === 'unsupported_rule') return { kind: 'unsupported_rule', room }
      if (state === 'corrupt_log') return { kind: 'corrupt_log', room }
      const turnDeadlineMs = turnDeadlineFor(room, game)
      return {
        kind: 'playing',
        room,
        state,
        isAi: game.isAi,
        turnDeadlineMs,
        turnRemainingMs:
          turnDeadlineMs === null ? null : Math.max(0, turnDeadlineMs - nowMs),
        series,
      }
    }
    // Ván đã kết thúc: vẫn dựng state để client hiện bàn cuối + kết quả.
    // Không có state ⇒ người đi nước quyết định không bao giờ thấy mình thắng.
    const finalState = toGameState(game)
    return typeof finalState === 'string'
      ? { kind: 'finished', room, gameStatus: game.status, series }
      : { kind: 'finished', room, state: finalState, gameStatus: game.status, series }
  }

  // Phòng đã đóng mà chưa từng có ván (vd. hủy trước khi ai vào).
  if (room.status === 'finished') return { kind: 'expired' }

  return { kind: 'waiting', room }
}
