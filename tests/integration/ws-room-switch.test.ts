/**
 * Một socket = MỘT phòng. `play_ai` / `match` phải nhả phòng cũ trước khi gắn
 * phòng mới, giống `join` đã làm.
 *
 * ── Lỗi gốc (đo 2026-12-06) ───────────────────────────────────────────────
 * `join` có gỡ subscriber khỏi phòng cũ (`previousCode` → `registry.detach`),
 * nhưng `play_ai` và `match` chỉ gọi `registry.attach(newCode, ...)` rồi thôi.
 * `RoomRegistry` cho phép CÙNG một socket nằm trong nhiều entry phòng, nên sau
 * hai lệnh tạo phòng trên cùng socket, socket thuộc cả phòng A và phòng B.
 *
 * `registry.findCode(socket)` duyệt `Map` theo thứ tự chèn ⇒ trả phòng CŨ NHẤT.
 * Mọi lệnh sau đó dùng mã phòng này:
 *   - `move`  ⇒ tra `gameIds.get(code)` ra ván A ⇒ nước đi ghi vào VÁN SAI
 *               trong khi màn hình đang vẽ bàn B (người chơi thấy quân mình
 *               biến mất, đối thủ thấy nước đi từ trên trời rơi xuống).
 *   - `leave` / `claim_win` ⇒ tác động lên phòng A.
 *   - `close`  ⇒ chỉ detach phòng A; entry phòng B giữ socket đã chết VĨNH VIỄN
 *               (registry room không bao giờ rỗng ⇒ rò rỉ + `peer_joined` báo
 *               sai số người).
 *
 * Đường người dùng thật: đang chờ đối thủ trong phòng A (banner `match_timeout`
 * hiện "Chơi với AI"), bấm "Chơi với AI" ⇒ `play_ai` trên CÙNG socket của
 * `LiveRoom`.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { WebSocket } from 'ws'

import { migrate } from '../../src/server/db/migrate'
import type { Db } from '../../src/server/db/types'
import { ensurePlayer } from '../../src/server/repo/players'
import { createGateway, type GatewayHandle } from '../../src/server/ws/gateway'
import { COOKIE_NAME, createSessionConfig, signPlayerId } from '../../src/server/session'
import type { ServerMessage } from '../../src/server/ws/protocol'
import { freshDb, type TestDb } from '../helpers/pglite'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const MIGRATIONS_DIR = path.join(repoRoot, 'db/migrations')
const CONFIG = createSessionConfig({
  NODE_ENV: 'test',
  COOKIE_HMAC_SECRET: 'dev-secret-at-least-32-bytes-long-caroduo-2026',
})
const HUMAN = '4b9d1c2a-7f38-4a51-8c6e-2d5f9a0b3c71'
const OTHER = 'd2e5f8a1-3b47-4c69-9e02-7a1c5b8d4f30'

let ctx: TestDb
let gateway: GatewayHandle
let baseUrl: string
let seq = 0

function connect(): Promise<WebSocket> {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(baseUrl, {
      headers: { Cookie: `${COOKIE_NAME}=${signPlayerId(CONFIG, HUMAN)}` },
    })
    ws.once('open', () => resolve(ws))
    ws.once('error', reject)
  })
}

function connectAs(playerId: string): Promise<WebSocket> {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(baseUrl, {
      headers: { Cookie: `${COOKIE_NAME}=${signPlayerId(CONFIG, playerId)}` },
    })
    ws.once('open', () => resolve(ws))
    ws.once('error', reject)
  })
}

function send(ws: WebSocket, payload: unknown): void {
  ws.send(JSON.stringify(payload))
}

function waitFor(ws: WebSocket, type: string, timeoutMs = 3000): Promise<ServerMessage> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      ws.off('message', onMessage)
      reject(new Error(`không nhận ${type} trong ${timeoutMs}ms`))
    }, timeoutMs)
    function onMessage(data: Buffer) {
      const message = JSON.parse(data.toString()) as ServerMessage
      if (message.type !== type) return
      clearTimeout(timer)
      ws.off('message', onMessage)
      resolve(message)
    }
    ws.on('message', onMessage)
  })
}

/** Đợi tin `matched` rồi trả mã phòng — dùng cho play_ai / match. */
async function matchedCode(ws: WebSocket, payload: unknown): Promise<string> {
  const wait = waitFor(ws, 'matched')
  send(ws, payload)
  const message = await wait
  if (message.type !== 'matched') throw new Error('expected matched')
  return message.code
}

async function close(ws: WebSocket | undefined): Promise<void> {
  if (ws === undefined || ws.readyState === WebSocket.CLOSED) return
  await new Promise<void>((resolve) => {
    ws.once('close', () => resolve())
    ws.close()
  })
}

/** Số nước đã ghi trong `games` của một mã phòng. */
async function moveCountOf(code: string): Promise<number | null> {
  const { rows } = await ctx.db.query<{ move_count: number }>(
    `SELECT g.move_count
       FROM games g JOIN rooms r ON r.id = g.room_id
      WHERE r.code = $1 ORDER BY g.started_at DESC LIMIT 1`,
    [code],
  )
  return rows[0]?.move_count ?? null
}

beforeEach(async () => {
  ctx = await freshDb()
  await migrate(ctx.db, MIGRATIONS_DIR)
  await ensurePlayer(ctx.db, HUMAN)
  await ensurePlayer(ctx.db, OTHER)
  seq = 0
  gateway = await createGateway({
    db: ctx.db, config: CONFIG, port: 0, host: '127.0.0.1',
    codeGenerator: () => ++seq % 1_000_000,
  })
  const address = gateway.httpServer.address()
  if (address === null || typeof address === 'string') throw new Error('no address')
  baseUrl = `ws://127.0.0.1:${address.port}`
})

afterEach(async () => {
  await gateway.close()
  await ctx.close()
})

describe('socket chỉ thuộc một phòng', () => {
  it('play_ai lần 2 phải nhả phòng cũ khỏi registry', async () => {
    const ws = await connect()
    try {
      const first = await matchedCode(ws, { type: 'play_ai', ruleSet: 'vn', boardSize: 15 })
      expect(gateway.registry.get(first)).toBeDefined()

      const second = await matchedCode(ws, { type: 'play_ai', ruleSet: 'vn', boardSize: 15 })
      expect(second).not.toBe(first)

      // Phòng cũ KHÔNG được còn giữ socket này — nếu còn, người vào phòng cũ
      // thấy "2 người trong phòng" dù phòng trống.
      expect(gateway.registry.get(first)).toBeUndefined()
      expect(gateway.registry.get(second)?.players.size).toBe(1)
    } finally {
      await close(ws)
    }
  })

  it('move sau khi đổi phòng ghi vào VÁN CỦA PHÒNG MỚI, không phải phòng cũ', async () => {
    const ws = await connect()
    try {
      const first = await matchedCode(ws, { type: 'play_ai', ruleSet: 'vn', boardSize: 15 })
      const second = await matchedCode(ws, { type: 'play_ai', ruleSet: 'vn', boardSize: 15 })

      const move = waitFor(ws, 'move')
      send(ws, { type: 'move', col: 7, row: 7, expectedMoveCount: 0 })
      const moved = await move
      if (moved.type !== 'move') throw new Error('expected move')
      // Tin `move` phải mang mã phòng MỚI.
      expect(moved.code).toBe(second)

      expect(await moveCountOf(second)).toBe(1)
      // Phòng cũ phải còn nguyên 0 nước — không được nhận nước đi "ma".
      expect(await moveCountOf(first)).toBe(0)
    } finally {
      await close(ws)
    }
  })

  /**
   * Timer AI của ván CŨ (80ms) không được đi nước sau khi người chơi đã sang
   * phòng khác. Khoá `aiTimers` là `gameId` nên timer ván cũ không bị huỷ bởi
   * `play_ai` mới — chỉ có kiểm thành viên phòng mới chặn được.
   *
   * Hệ quả nếu thiếu kiểm: `commitAiMove` ghi nước vào ván cũ (hợp lệ — ván đó
   * vẫn `playing`), rồi `broadcast` theo MÃ PHÒNG CŨ. Mã phòng được nhả khi
   * phòng `finished`, nên người lạ vừa nhận mã đó sẽ thấy quân trắng xuất hiện
   * trên bàn mình.
   */
  it('timer AI của ván cũ KHÔNG đi nước sau khi người chơi đổi phòng', async () => {
    const ws = await connect()
    try {
      const first = await matchedCode(ws, { type: 'play_ai', ruleSet: 'vn', boardSize: 15 })
      // Đi 1 nước ⇒ AI hẹn trả lời sau 80ms.
      const humanMove = waitFor(ws, 'move')
      send(ws, { type: 'move', col: 7, row: 7, expectedMoveCount: 0 })
      await humanMove

      // Sang phòng MỚI ngay, trước khi timer 80ms kịp bắn.
      const second = await matchedCode(ws, { type: 'play_ai', ruleSet: 'vn', boardSize: 15 })
      expect(second).not.toBe(first)

      // Chờ quá 80ms rồi kiểm ván cũ.
      await new Promise((resolve) => setTimeout(resolve, 300))
      expect(await moveCountOf(first)).toBe(1) // chỉ nước của người, KHÔNG có nước AI
    } finally {
      await close(ws)
    }
  })

  it('đóng socket sau khi đổi phòng không để lại subscriber chết', async () => {
    const ws = await connect()
    const first = await matchedCode(ws, { type: 'play_ai', ruleSet: 'vn', boardSize: 15 })
    const second = await matchedCode(ws, { type: 'play_ai', ruleSet: 'vn', boardSize: 15 })
    await close(ws)

    // Chờ handler `close` chạy xong (detach là async gián tiếp qua promise).
    await new Promise((resolve) => setTimeout(resolve, 50))

    expect(gateway.registry.get(first)).toBeUndefined()
    expect(gateway.registry.get(second)).toBeUndefined()
  })
})

/**
 * ── Lỗi "ghost queue" (đo 2026-12-06) ───────────────────────────────────────
 * `match` ghi entry vào `matchQueue` và trả về. Sau đó người chơi có thể:
 *   - bấm "Chơi với AI" trên banner `match_timeout` ⇒ `play_ai`
 *   - mở link phòng khác ⇒ `join`
 *   - bấm "Tiếp tục chờ" ⇒ `match` (đã tự `add` lại, không sao)
 *
 * Chỉ `match_cancel` và `close` gỡ entry khỏi queue. `play_ai` và `join` thì
 * KHÔNG ⇒ entry "ma" tiếp tục nằm trong hàng đợi với `socket` cũ. Khi một
 * người khác bấm "Ghép người thật", `takePair` chọn entry ma, tạo ván PvP và
 * `registry.attach` kéo người chơi ra khỏi ván AI (hoặc phòng bạn bè) giữa
 * chừng. Cả hai thấy "đã ghép" nhưng người chơi đang ở một bàn khác.
 *
 * Nặng hơn: người chơi KHÔNG hề bấm gì cả — họ chỉ chơi AI, nhưng bị ném sang
 * bàn PvP bất ngờ, thấy quân cờ của người lạ.
 */
describe('ra khỏi queue khi mở phòng khác', () => {
  it('play_ai sau khi đang chờ ghép ⇒ người khác KHÔNG bị ghép vào mình', async () => {
    const me = await connect()
    const other = await connectAs(OTHER)
    try {
      const queued = waitFor(me, 'match_queued')
      send(me, { type: 'match', ruleSet: 'vn', boardSize: 15 })
      await queued

      // Bấm "Chơi với AI" từ banner match_timeout (đường người dùng thật).
      const aiCode = await matchedCode(me, { type: 'play_ai', ruleSet: 'vn', boardSize: 15 })

      // Người khác bấm "Ghép người thật" — nếu entry ma còn, họ bị ghép với me.
      send(other, { type: 'match', ruleSet: 'vn', boardSize: 15 })
      const otherGot = await Promise.race([
        waitFor(other, 'matched', 1200).then((m) => m).catch(() => null),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 1200)),
      ])
      expect(otherGot).toBeNull()

      // me phải còn nguyên ở phòng AI.
      expect(gateway.registry.get(aiCode)?.players.size).toBe(1)
      const stillAi = waitFor(me, 'move')
      send(me, { type: 'move', col: 7, row: 7, expectedMoveCount: 0 })
      const moved = await stillAi
      if (moved.type !== 'move') throw new Error('expected move')
      expect(moved.code).toBe(aiCode)
    } finally {
      await close(me)
      await close(other)
    }
  })

  it('join phòng khác khi đang chờ ghép ⇒ cũng phải rời queue', async () => {
    const host = await connectAs(OTHER)
    const me = await connect()
    let roomCode = ''
    try {
      // OTHER tạo phòng qua play_ai rồi mời HUMAN vào phòng khác.
      roomCode = await matchedCode(host, { type: 'play_ai', ruleSet: 'vn', boardSize: 15 })

      const queued = waitFor(me, 'match_queued')
      send(me, { type: 'match', ruleSet: 'vn', boardSize: 15 })
      await queued

      const snapshot = waitFor(me, 'snapshot')
      send(me, { type: 'join', code: roomCode })
      await snapshot

      const third = await connectAs('f1f1f1f1-1111-4222-8333-444444444444')
      try {
        const thirdGot = await Promise.race([
          (async () => {
            send(third, { type: 'match', ruleSet: 'vn', boardSize: 15 })
            return waitFor(third, 'matched', 1200)
          })().catch(() => null),
          new Promise<null>((resolve) => setTimeout(() => resolve(null), 1200)),
        ])
        expect(thirdGot).toBeNull()
      } finally {
        await close(third)
      }
    } finally {
      await close(host)
      await close(me)
    }
  })
})

/**
 * ── Race "chưa kịp rời queue" (đo 2026-12-06) ───────────────────────────────
 * Bản sửa ở trên gọi `leaveMatchQueue` trong `play_ai`, nhưng đặt nó SAU
 * `roomRateStatus` (một `await` DB). Entry trong `matchQueue` vì thế vẫn sống
 * suốt thời gian tra quota — `join` thfi không (nó rời queue NGAY, trước mọi
 * `await`).
 *
 * Hệ quả: người chơi bấm "Chơi với AI" xong, trong lúc server tra DB, người
 * khác bấm "Ghép người thật" ⇒ `takePair` nhặt entry của họ ⇒ tạo bàn PvP và
 * `registry.attach` kéo họ sang bàn người lạ. Ván AI vừa tạo nằm `playing` một
 * mình, và người chơi thấy quân cờ của người lạ xuất hiện trên bàn mình.
 *
 * Test giữ `play_ai` đúng tại `await` quota bằng một "cửa chặn" để không phụ
 * thuộc tốc độ máy.
 */
describe('play_ai phải rời queue TRƯỚC khi chờ DB', () => {
  it('người khác KHÔNG ghép được vào mình trong lúc play_ai đang tra quota', async () => {
    await gateway.close()

    /**
     * `openGate` khởi tạo bằng hàm rỗng thay vì `null`: gán `resolve` bên trong
     * executor của Promise KHÔNG được TypeScript tính vào control-flow, nên nếu
     * khai `(() => void) | null` thì sau `new Promise(...)` nó vẫn bị thu hẹp về
     * `null` và `openGate?.()` báo TS2349 ("type 'never' has no call
     * signatures"). Hàm rỗng gọi trước khi mở cửa là no-op đúng như mong đợi.
     */
    let openGate: () => void = () => undefined
    let gatePromise: Promise<void> | null = null
    /** Chỉ chặn ĐÚNG MỘT query quota đầu tiên của HUMAN. */
    let gateUsed = false
    /** Chỉ chặn query quota của HUMAN (người đang gọi `play_ai`). */
    const slowDb: Db = {
      query: async <T>(sql: string, params?: unknown[]) => {
        const isTarget = gatePromise !== null && !gateUsed &&
          sql.includes('created_via = ANY') && params?.[0] === HUMAN
        if (isTarget) {
          gateUsed = true
          await gatePromise
        }
        return ctx.db.query<T>(sql, params)
      },
      exec: (sql) => ctx.db.exec(sql),
      transaction: (fn) => ctx.db.transaction(fn),
    }

    gateway = await createGateway({
      db: slowDb, config: CONFIG, port: 0, host: '127.0.0.1',
      codeGenerator: () => ++seq % 1_000_000,
    })
    const address = gateway.httpServer.address()
    if (address === null || typeof address === 'string') throw new Error('no address')
    baseUrl = `ws://127.0.0.1:${address.port}`

    const me = await connect()
    const other = await connectAs(OTHER)
    try {
      // me đang chờ ghép.
      const queued = waitFor(me, 'match_queued')
      send(me, { type: 'match', ruleSet: 'vn', boardSize: 15 })
      await queued

      // Bịt cửa để `play_ai` dừng đúng tại `await roomRateStatus`.
      gatePromise = new Promise<void>((resolve) => { openGate = resolve })
      send(me, { type: 'play_ai', ruleSet: 'vn', boardSize: 15 })
      // Cho handler kịp chạy tới `await`.
      await new Promise((resolve) => setTimeout(resolve, 100))

      // Người khác bấm "Ghép người thật" trong lúc me đang kẹt trong `await`.
      send(other, { type: 'match', ruleSet: 'vn', boardSize: 15 })
      const otherMatched = await Promise.race([
        waitFor(other, 'matched', 600).then(() => true).catch(() => false),
        new Promise<boolean>((resolve) => setTimeout(() => resolve(false), 700)),
      ])
      expect(otherMatched).toBe(false)

      // Mở cửa để `play_ai` chạy tiếp và dọn dẹp sạch.
      openGate()
      gatePromise = null
    } finally {
      openGate()
      await close(me)
      await close(other)
    }
  })
})

/**
 * ── Trần kích thước message (đo 2026-12-06) ────────────────────────────────
 * `new WebSocketServer({ noServer: true })` dùng `maxPayload` MẶC ĐỊNH của
 * `ws` = 100 MB. Server self-hosted 2 GB RAM, một client gửi vài chục MB JSON
 * là đủ để `data.toString()` + `JSON.parse` cấp phát gấp đôi, và một kẻ xấu
 * gửi song song nhiều socket là hết RAM.
 *
 * Message hợp lệ lớn nhất là `{type:'move',...}` ≈ 60 byte; `join` ≈ 20 byte.
 * 64 KB là dư thừa 1000 lần cho mọi trường hợp dùng thật, kể cả client tương
 * lai gửi kèm metadata.
 */
describe('trần kích thước message', () => {
  it('socket bị đóng khi gửi payload vượt trần, không chỉ bị từ chối', async () => {
    const ws = await connect()
    const closed = new Promise<number>((resolve) => ws.once('close', (code) => resolve(code)))
    // 200 KB — lớn hơn trần 64 KB nhưng nhỏ hơn mặc định 100 MB.
    ws.send('x'.repeat(200_000))
    const code = await Promise.race([
      closed,
      new Promise<number>((resolve) => setTimeout(() => resolve(-1), 2000)),
    ])
    // `ws` đóng bằng 1009 (message too big). Nếu -1 thì socket vẫn mở ⇒ hở.
    expect(code).toBe(1009)
  })

  it('payload hợp lệ vẫn đi qua bình thường', async () => {
    const ws = await connect()
    try {
      const pong = waitFor(ws, 'pong')
      send(ws, { type: 'ping' })
      expect((await pong).type).toBe('pong')
    } finally {
      await close(ws)
    }
  })
})
