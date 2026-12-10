/**
 * `abandonStaleGames` — dọn ván "kẹt vĩnh viễn" (sửa 2026-12-03).
 *
 * ── Vì sao cần (đo trên DB thật) ───────────────────────────────────────────
 *   51 ván realtime PvP thiếu `white_player`  ← creator mở link một mình, đóng tab
 *   45 ván AI                                  ← `sweepAbandonedGames` loại thẳng `is_ai`
 *   12 ván correspondence thiếu người          ← không có khái niệm "rớt mạng"
 *
 * Cả ba nhóm không có đường nào kết thúc ⇒ phòng giữ `status='playing'` ⇒
 * `idx_rooms_code_active` giữ mã VĨNH VIỄN, và dashboard hiện ván "đang chơi"
 * mãi mãi.
 *
 * Rủi ro của hàm này là NGƯỢC LẠI: đóng nhầm ván đang chơi thật. Các test dưới
 * đây dồn vào nhánh đó.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { migrate } from '../../src/server/db/migrate'
import { ensurePlayer } from '../../src/server/repo/players'
import { createRoom, abandonStaleGames, expireStaleRooms } from '../../src/server/repo/rooms'
import { joinRoomSeat } from '../../src/server/repo/room-seat'
import { STALE_AFTER_DAYS } from '../../src/shared/game-list'
import { freshDb, type TestDb } from '../helpers/pglite'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const MIGRATIONS_DIR = path.join(repoRoot, 'db/migrations')
const A = '8f14e45f-ea1b-4c3d-9f2a-1b6c4d8e0a11'
const B = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee'

const DAY_MS = 24 * 60 * 60 * 1000
const NOW = new Date('2026-12-03T10:00:00.000Z')

let ctx: TestDb
let seq = 0

interface Seeded {
  readonly roomId: string
  readonly gameId: string
}

async function seed(options: {
  readonly mode?: 'realtime' | 'correspondence'
  readonly isAi?: boolean
  readonly black?: string | null
  readonly white?: string | null
  readonly ageMs?: number
  readonly lastMoveAgeMs?: number | null
  readonly roomStatus?: string
}): Promise<Seeded> {
  const room = await createRoom(ctx.db, {
    mode: options.mode ?? 'realtime', ruleSet: 'vn', opening: 'none', boardSize: 15,
    creatorId: A, codeGenerator: () => 700_000 + (++seq),
  })
  const startedAt = new Date(NOW.getTime() - (options.ageMs ?? 0)).toISOString()
  const lastMoveAt = options.lastMoveAgeMs === null
    ? null
    : new Date(NOW.getTime() - (options.lastMoveAgeMs ?? options.ageMs ?? 0)).toISOString()
  const { rows } = await ctx.db.query<{ id: string }>(
    `INSERT INTO games (room_id, black_player, white_player, rule_set, opening_rule,
                        board_size, status, started_at, last_move_at, is_ai)
     VALUES ($1, $2, $3, 'vn', 'none', 15, 'playing', $4, $5, $6)
     RETURNING id`,
    [
      room.id,
      options.black === undefined ? A : options.black,
      options.white === undefined ? B : options.white,
      startedAt, lastMoveAt, options.isAi === true,
    ],
  )
  await ctx.db.query('UPDATE rooms SET status = $2 WHERE id = $1', [
    room.id, options.roomStatus ?? 'playing',
  ])
  return { roomId: room.id, gameId: rows[0]?.id ?? '' }
}

async function gameStatus(gameId: string): Promise<string> {
  const { rows } = await ctx.db.query<{ status: string }>(
    'SELECT status FROM games WHERE id = $1', [gameId],
  )
  return rows[0]?.status ?? ''
}

async function roomStatus(roomId: string): Promise<string> {
  const { rows } = await ctx.db.query<{ status: string }>(
    'SELECT status FROM rooms WHERE id = $1', [roomId],
  )
  return rows[0]?.status ?? ''
}

beforeEach(async () => {
  ctx = await freshDb()
  await migrate(ctx.db, MIGRATIONS_DIR)
  for (const id of [A, B]) await ensurePlayer(ctx.db, id)
})

afterEach(async () => {
  await ctx.close()
})

const STALE = (STALE_AFTER_DAYS + 1) * DAY_MS

describe('abandonStaleGames — nhóm kẹt vĩnh viễn', () => {
  it('ván PvP thiếu Trắng quá 7 ngày ⇒ abandoned + đóng phòng', async () => {
    const { roomId, gameId } = await seed({ white: null, ageMs: STALE })
    const result = await abandonStaleGames(ctx.db, NOW)

    expect(result).toEqual({ abandoned: 1, roomsClosed: 1 })
    expect(await gameStatus(gameId)).toBe('abandoned')
    expect(await roomStatus(roomId)).toBe('finished')
  })

  it('ván AI quá 7 ngày ⇒ abandoned (sweep cũ loại thẳng is_ai)', async () => {
    const { roomId, gameId } = await seed({ isAi: true, white: null, ageMs: STALE })
    const result = await abandonStaleGames(ctx.db, NOW)

    expect(result.abandoned).toBe(1)
    expect(await gameStatus(gameId)).toBe('abandoned')
    expect(await roomStatus(roomId)).toBe('finished')
  })

  it('ván correspondence thiếu người quá 7 ngày ⇒ abandoned', async () => {
    const { roomId, gameId } = await seed({
      mode: 'correspondence', white: null, ageMs: STALE,
    })
    const result = await abandonStaleGames(ctx.db, NOW)
    expect(result.abandoned).toBe(1)
    expect(await gameStatus(gameId)).toBe('abandoned')
    expect(await roomStatus(roomId)).toBe('finished')
  })
})

describe('abandonStaleGames — KHÔNG đụng ván đang chơi thật', () => {
  it('ván PvP đủ 2 người, mới bắt đầu ⇒ giữ nguyên', async () => {
    const { roomId, gameId } = await seed({ ageMs: 60_000 })
    const result = await abandonStaleGames(ctx.db, NOW)
    expect(result).toEqual({ abandoned: 0, roomsClosed: 0 })
    expect(await gameStatus(gameId)).toBe('playing')
    expect(await roomStatus(roomId)).toBe('playing')
  })

  it('ván PvP đủ 2 người cũ 30 ngày ⇒ vẫn giữ (đánh theo lượt hợp lệ)', async () => {
    const { gameId } = await seed({ mode: 'correspondence', ageMs: 30 * DAY_MS })
    const result = await abandonStaleGames(ctx.db, NOW)
    expect(result.abandoned).toBe(0)
    expect(await gameStatus(gameId)).toBe('playing')
  })

  it('ván AI bắt đầu 30 ngày trước nhưng VỪA đi nước ⇒ giữ', async () => {
    // Mốc hoạt động cuối là `last_move_at`, không phải `started_at`. Ván AI
    // LUÔN lọt điều kiện "kẹt" (is_ai = true), nên đây là chỗ duy nhất kiểm
    // được rằng người chơi đang chơi thật thì không bị dọn.
    const { gameId } = await seed({
      isAi: true, white: null, ageMs: 30 * DAY_MS, lastMoveAgeMs: 60_000,
    })
    const result = await abandonStaleGames(ctx.db, NOW)
    expect(result.abandoned).toBe(0)
    expect(await gameStatus(gameId)).toBe('playing')
  })

  it('ván correspondence bắt đầu 30 ngày trước, chưa đi nước, thiếu người ⇒ giữ? KHÔNG, dọn', async () => {
    // Ván thiếu người + không ai đi nước nào trong 30 ngày ⇒ chắc chắn bỏ hoang.
    const { gameId } = await seed({
      mode: 'correspondence', white: null, ageMs: 30 * DAY_MS, lastMoveAgeMs: null,
    })
    const result = await abandonStaleGames(ctx.db, NOW)
    expect(result.abandoned).toBe(1)
    expect(await gameStatus(gameId)).toBe('abandoned')
  })

  it('ván thiếu người nhưng MỚI tạo ⇒ giữ (chờ người vào)', async () => {
    const { gameId } = await seed({ white: null, ageMs: 5 * 60_000 })
    const result = await abandonStaleGames(ctx.db, NOW)
    expect(result.abandoned).toBe(0)
    expect(await gameStatus(gameId)).toBe('playing')
  })

  it('ván AI thiếu người nhưng MỚI tạo ⇒ giữ (người chơi đang chơi)', async () => {
    const { gameId } = await seed({ isAi: true, white: null, ageMs: 10 * 60_000 })
    const result = await abandonStaleGames(ctx.db, NOW)
    expect(result.abandoned).toBe(0)
    expect(await gameStatus(gameId)).toBe('playing')
  })
})

describe('abandonStaleGames — biên và idempotent', () => {
  it('đúng ngưỡng 7 ngày ⇒ CHƯA dọn (điều kiện là < cutoff)', async () => {
    const { gameId } = await seed({ white: null, ageMs: STALE_AFTER_DAYS * DAY_MS })
    const result = await abandonStaleGames(ctx.db, NOW)
    expect(result.abandoned).toBe(0)
    expect(await gameStatus(gameId)).toBe('playing')
  })

  it('chạy 2 lần ⇒ lần hai không làm gì', async () => {
    await seed({ white: null, ageMs: STALE })
    const first = await abandonStaleGames(ctx.db, NOW)
    const second = await abandonStaleGames(ctx.db, NOW)
    expect(first.abandoned).toBe(1)
    expect(second).toEqual({ abandoned: 0, roomsClosed: 0 })
  })

  it('phòng còn ván KHÁC đang chơi ⇒ không đóng phòng', async () => {
    const { roomId } = await seed({ white: null, ageMs: STALE })
    // Đấu lại tạo ván mới đang chơi thật trong cùng phòng.
    await ctx.db.query(
      `INSERT INTO games (room_id, black_player, white_player, rule_set, opening_rule,
                          board_size, status, started_at, last_move_at)
       VALUES ($1, $2, $3, 'vn', 'none', 15, 'playing', $4, $4)`,
      [roomId, B, A, new Date(NOW.getTime() - 60_000).toISOString()],
    )
    const result = await abandonStaleGames(ctx.db, NOW)
    expect(result.abandoned).toBe(1)
    expect(result.roomsClosed).toBe(0)
    expect(await roomStatus(roomId)).toBe('playing')
  })

  it('giải phóng mã phòng ⇒ phòng mới dùng lại mã được', async () => {
    const { roomId } = await seed({ white: null, ageMs: STALE })
    const { rows } = await ctx.db.query<{ code: string }>(
      'SELECT code FROM rooms WHERE id = $1', [roomId],
    )
    const code = rows[0]?.code ?? ''

    await abandonStaleGames(ctx.db, NOW)

    // Trước đó INSERT này vi phạm `idx_rooms_code_active`.
    const again = await createRoom(ctx.db, {
      mode: 'realtime', ruleSet: 'vn', opening: 'none', boardSize: 15,
      creatorId: A, codeGenerator: () => Number(code),
    })
    expect(again.code).toBe(code)
    expect(again.id).not.toBe(roomId)
  })
})

describe('abandonStaleGames + expireStaleRooms không giẫm nhau', () => {
  it('phòng waiting quá hạn vẫn do expireStaleRooms xử lý', async () => {
    const room = await createRoom(ctx.db, {
      mode: 'realtime', ruleSet: 'vn', opening: 'none', boardSize: 15,
      creatorId: A, codeGenerator: () => 799_999,
    })
    await ctx.db.query("UPDATE rooms SET expires_at = $2 WHERE id = $1", [
      room.id, new Date(NOW.getTime() - 60 * 60_000).toISOString(),
    ])
    expect((await abandonStaleGames(ctx.db, NOW)).abandoned).toBe(0)
    expect((await expireStaleRooms(ctx.db, NOW)).expired).toBe(1)
  })
})

describe('expireStaleRooms — ván tạo rồi bỏ đi (F-03 AC4)', () => {
  it('phòng playing + ván THIẾU người chơi quá 30 phút ⇒ đóng + nhả mã', async () => {
    // `joinRoomSeat` đẩy phòng sang 'playing' ngay khi creator mở link một mình,
    // nên nhánh `WHERE status='waiting'` không bao giờ chạm tới nó. Đo trên DB
    // thật: 164 phòng realtime như vậy quá hạn 30 phút mà vẫn giữ mã.
    const { roomId, gameId } = await seed({ white: null, ageMs: 5 * 60_000 })
    await ctx.db.query("UPDATE rooms SET expires_at = $2 WHERE id = $1", [
      roomId, new Date(NOW.getTime() - 60_000).toISOString(),
    ])

    const result = await expireStaleRooms(ctx.db, NOW)
    expect(result.expired).toBe(1)
    expect(await gameStatus(gameId)).toBe('abandoned')
    expect(await roomStatus(roomId)).toBe('finished')

    // Mã phải dùng lại được — đây là mục đích thật của F-03 AC4.
    const { rows } = await ctx.db.query<{ code: string }>(
      'SELECT code FROM rooms WHERE id = $1', [roomId],
    )
    const again = await createRoom(ctx.db, {
      mode: 'realtime', ruleSet: 'vn', opening: 'none', boardSize: 15,
      creatorId: A, codeGenerator: () => Number(rows[0]?.code),
    })
    expect(again.id).not.toBe(roomId)
  })

  it('ván AI quá 30 phút KHÔNG bị đụng (người chơi có thể quay lại)', async () => {
    const { roomId, gameId } = await seed({ isAi: true, white: null, ageMs: 5 * 60_000 })
    await ctx.db.query("UPDATE rooms SET expires_at = $2 WHERE id = $1", [
      roomId, new Date(NOW.getTime() - 60_000).toISOString(),
    ])
    expect((await expireStaleRooms(ctx.db, NOW)).expired).toBe(0)
    expect(await gameStatus(gameId)).toBe('playing')
    expect(await roomStatus(roomId)).toBe('playing')
  })

  it('ván ĐỦ 2 người quá 30 phút KHÔNG bị đụng (đang chơi thật)', async () => {
    const { roomId, gameId } = await seed({ ageMs: 5 * 60_000 })
    await ctx.db.query("UPDATE rooms SET expires_at = $2 WHERE id = $1", [
      roomId, new Date(NOW.getTime() - 60_000).toISOString(),
    ])
    expect((await expireStaleRooms(ctx.db, NOW)).expired).toBe(0)
    expect(await gameStatus(gameId)).toBe('playing')
  })

  it('ván thiếu người nhưng CHƯA quá expires_at ⇒ giữ (đang chờ đối thủ)', async () => {
    const { roomId, gameId } = await seed({ white: null, ageMs: 60_000 })
    // `expires_at` mặc định của schema tính theo giờ THẬT, còn `NOW` của test
    // là mốc cố định — phải đặt tường minh, nếu không phép so sánh vô nghĩa.
    await ctx.db.query("UPDATE rooms SET expires_at = $2 WHERE id = $1", [
      roomId, new Date(NOW.getTime() + 20 * 60_000).toISOString(),
    ])
    expect((await expireStaleRooms(ctx.db, NOW)).expired).toBe(0)
    expect(await gameStatus(gameId)).toBe('playing')
  })

  it('phòng còn ván KHÁC đang chơi ⇒ không đóng phòng', async () => {
    const { roomId } = await seed({ white: null, ageMs: 5 * 60_000 })
    await ctx.db.query("UPDATE rooms SET expires_at = $2 WHERE id = $1", [
      roomId, new Date(NOW.getTime() - 60_000).toISOString(),
    ])
    await ctx.db.query(
      `INSERT INTO games (room_id, black_player, white_player, rule_set, opening_rule,
                          board_size, status, started_at, last_move_at)
       VALUES ($1, $2, $3, 'vn', 'none', 15, 'playing', now(), now())`,
      [roomId, A, B],
    )
    expect((await expireStaleRooms(ctx.db, NOW)).expired).toBe(0)
    expect(await roomStatus(roomId)).toBe('playing')
  })

  it('ván CORRESPONDENCE thiếu người quá 30 phút KHÔNG bị đụng (F-09 AC2/AC3)', async () => {
    // Hồi quy 2026-12-09: nhánh `stuck` (thêm 2026-12-03) áp ngưỡng 30 phút lên
    // CẢ ván đánh theo lượt. Người tạo phòng correspondence mở link một mình
    // (`white_player = NULL`) là hành vi BÌNH THƯỜNG, nên ván bị giết trước khi
    // bạn của họ kịp mở link — trái F-09 AC2 ("sau 24 giờ vẫn chơi tiếp") và
    // AC3 (7 ngày), trái D5 của story 5-4.
    const { roomId, gameId } = await seed({
      mode: 'correspondence', white: null, ageMs: 5 * 60_000,
    })
    await ctx.db.query("UPDATE rooms SET expires_at = $2 WHERE id = $1", [
      roomId, new Date(NOW.getTime() - 60_000).toISOString(),
    ])

    expect((await expireStaleRooms(ctx.db, NOW)).expired).toBe(0)
    expect(await gameStatus(gameId)).toBe('playing')
    expect(await roomStatus(roomId)).toBe('playing')

    // Vẫn vào ngồi được — đây mới là thứ người dùng thật sự cần.
    const seat = await joinRoomSeat(ctx.db, {
      code: (await ctx.db.query<{ code: string }>('SELECT code FROM rooms WHERE id = $1', [roomId]))
        .rows[0]?.code ?? '',
      mode: 'correspondence',
      playerId: B,
      joinerIsBlack: false,
    })
    expect(seat?.gameId).toBe(gameId)
  })

  it('ván CORRESPONDENCE thiếu người quá 24 giờ / 7 ngày vẫn không bị expire', async () => {
    // AC2 + AC3 tính bằng giờ, không bằng phút — kiểm cả hai mốc.
    for (const hours of [24, 24 * 7 - 1]) {
      const { roomId, gameId } = await seed({
        mode: 'correspondence', white: null, ageMs: 60_000,
      })
      await ctx.db.query("UPDATE rooms SET expires_at = $2 WHERE id = $1", [
        roomId, new Date(NOW.getTime() - 60 * 60_000).toISOString(),
      ])
      const later = new Date(NOW.getTime() + hours * 60 * 60_000)
      expect((await expireStaleRooms(ctx.db, later)).expired).toBe(0)
      expect(await gameStatus(gameId)).toBe('playing')
    }
  })

  it('ván CORRESPONDENCE thiếu người vẫn được abandonStaleGames dọn sau 7 ngày', async () => {
    // Nửa còn lại của bất biến: KHÔNG expire sớm, nhưng KHÔNG được rò rỉ mã
    // phòng vĩnh viễn. Nhóm này rơi vào `abandonStaleGames` theo mốc hoạt động
    // thật (`last_move_at`) + 7 ngày.
    const { roomId, gameId } = await seed({
      mode: 'correspondence', white: null, ageMs: STALE,
    })
    await ctx.db.query("UPDATE rooms SET expires_at = $2 WHERE id = $1", [
      roomId, new Date(NOW.getTime() - 60_000).toISOString(),
    ])
    expect((await expireStaleRooms(ctx.db, NOW)).expired).toBe(0)
    expect(await gameStatus(gameId)).toBe('playing')

    expect((await abandonStaleGames(ctx.db, NOW)).abandoned).toBe(1)
    expect(await gameStatus(gameId)).toBe('abandoned')
    expect(await roomStatus(roomId)).toBe('finished')
  })
})
