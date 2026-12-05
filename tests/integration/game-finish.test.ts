/**
 * Hồi quy 2026-12-03 — `applyGameFinished` là cửa DUY NHẤT ghi hệ quả kết thúc ván.
 *
 * ── Lỗi gốc (bug #1 + #3) ─────────────────────────────────────────────────
 * Ba việc "ghi sổ" (leaderboard tuần, WCM, cờ bất thường) chỉ được gọi ở nhánh
 * thắng 5 quân của gateway. Ba đường kết thúc khác — "Nhận thắng" khi đối thủ
 * rớt, sweep 10 phút, và REST `/moves` của phòng đánh theo lượt — không gọi.
 * Vì leaderboard KHÔNG có job backfill, số liệu đó mất vĩnh viễn (F-08 AC2 /
 * F-18 AC4).
 *
 * Kèm theo: `rooms.status` không bao giờ thành `'finished'` (mọi UPDATE chỉ set
 * `'playing'`), nên partial index `idx_rooms_code_active` giữ mã phòng MÃI MÃI
 * — 900.000 mã cạn dần dù phòng đã xong từ lâu.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { migrate } from '../../src/server/db/migrate'
import { ensurePlayer } from '../../src/server/repo/players'
import { createRoom, expireStaleRooms } from '../../src/server/repo/rooms'
import { applyGameFinished, finishRoomForGame } from '../../src/server/repo/game-finish'
import { createRematch } from '../../src/server/repo/rematch'
import { buildRoomView } from '../../src/server/repo/room-lookup'
import { freshDb, type TestDb } from '../helpers/pglite'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const MIGRATIONS_DIR = path.join(repoRoot, 'db/migrations')
const A = '8f14e45f-ea1b-4c3d-9f2a-1b6c4d8e0a11'
const B = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee'

let ctx: TestDb
let seq = 0
let roomId: string
let gameId: string

/** Tạo phòng + ván PvP đang chơi (A = Đen, B = Trắng). */
async function seed(options: { isAi?: boolean; status?: string } = {}): Promise<void> {
  const room = await createRoom(ctx.db, {
    mode: 'realtime',
    ruleSet: 'vn',
    opening: 'none',
    boardSize: 15,
    creatorId: A,
    codeGenerator: () => (400_000 + (++seq % 1000)),
  })
  roomId = room.id
  const status = options.status ?? 'playing'
  const { rows } = await ctx.db.query<{ id: string }>(
    `INSERT INTO games
       (room_id, black_player, white_player, rule_set, board_size, status, started_at, ended_at, is_ai, end_reason)
     VALUES ($1, $2, $3, 'vn', 15, $4, now(),
             CASE WHEN $4 IN ('black_win','white_win','draw','abandoned') THEN now() ELSE NULL END,
             $5, $6)
     RETURNING id`,
    [room.id, A, options.isAi === true ? null : B, status, options.isAi === true,
      status === 'black_win' ? 'disconnect' : null],
  )
  gameId = rows[0]?.id ?? ''
  await ctx.db.query("UPDATE rooms SET status = 'playing' WHERE id = $1", [room.id])
}

async function roomStatus(): Promise<string> {
  const { rows } = await ctx.db.query<{ status: string }>(
    'SELECT status FROM rooms WHERE id = $1',
    [roomId],
  )
  return rows[0]?.status ?? ''
}

beforeEach(async () => {
  ctx = await freshDb()
  await migrate(ctx.db, MIGRATIONS_DIR)
  await ensurePlayer(ctx.db, A)
  await ensurePlayer(ctx.db, B)
})

afterEach(async () => {
  await ctx.close()
})

describe('applyGameFinished — ghi sổ ván kết thúc', () => {
  it('ván PvP thắng ⇒ leaderboard + WCM + đóng phòng', async () => {
    await seed({ status: 'black_win' })
    const effects = await applyGameFinished(ctx.db, gameId, 'black')

    expect(effects).toMatchObject({ leaderboard: true, wcm: true, roomClosed: true })

    const lb = await ctx.db.query<{ wins: number; games: number }>(
      'SELECT wins, games FROM leaderboard_weekly WHERE player_id = $1',
      [A],
    )
    expect(lb.rows[0]).toMatchObject({ wins: 1, games: 1 })

    const wcm = await ctx.db.query<{ matches: number }>('SELECT matches FROM wcm_daily')
    expect(wcm.rows[0]?.matches).toBe(1)

    expect(await roomStatus()).toBe('finished')
  })

  it('ván hòa ⇒ cả hai bên có 1 ván, không ai thắng', async () => {
    await seed({ status: 'draw' })
    const effects = await applyGameFinished(ctx.db, gameId, 'draw')
    expect(effects).toMatchObject({ leaderboard: true, wcm: true, roomClosed: true })

    const rows = await ctx.db.query<{ player_id: string; wins: number; games: number }>(
      'SELECT player_id, wins, games FROM leaderboard_weekly ORDER BY player_id',
    )
    expect(rows.rows).toHaveLength(2)
    for (const row of rows.rows) expect(row).toMatchObject({ wins: 0, games: 1 })
  })

  it('ván AI ⇒ KHÔNG đụng leaderboard/WCM (F-14 AC4 / F-11 AC2)', async () => {
    await seed({ status: 'black_win', isAi: true })
    const effects = await applyGameFinished(ctx.db, gameId, 'black')

    expect(effects).toMatchObject({ leaderboard: false, wcm: false })
    // Nhưng phòng vẫn phải đóng — mã phòng của ván AI cũng cần được nhả.
    expect(effects.roomClosed).toBe(true)
    expect(await roomStatus()).toBe('finished')

    const lb = await ctx.db.query('SELECT 1 FROM leaderboard_weekly')
    expect(lb.rows).toHaveLength(0)
    const wcm = await ctx.db.query('SELECT 1 FROM wcm_daily')
    expect(wcm.rows).toHaveLength(0)
  })

  it('gọi 2 lần ⇒ không cộng đôi', async () => {
    await seed({ status: 'black_win' })
    await applyGameFinished(ctx.db, gameId, 'black')
    const second = await applyGameFinished(ctx.db, gameId, 'black')

    // `roomClosed` false ở lần 2 chứng minh UPDATE có điều kiện `status='playing'`.
    expect(second.roomClosed).toBe(false)
    const lb = await ctx.db.query<{ wins: number }>(
      'SELECT wins FROM leaderboard_weekly WHERE player_id = $1',
      [A],
    )
    expect(lb.rows[0]?.wins).toBe(1)
  })

  it('ván còn chơi ⇒ không ghi gì, phòng vẫn playing', async () => {
    await seed({ status: 'playing' })
    const effects = await applyGameFinished(ctx.db, gameId, 'black')
    expect(effects).toMatchObject({ leaderboard: false, wcm: false, roomClosed: false })
    expect(await roomStatus()).toBe('playing')
  })
})

describe('finishRoomForGame — nhả mã phòng', () => {
  it('chỉ đóng phòng đang playing', async () => {
    await seed({ status: 'black_win' })
    expect(await finishRoomForGame(ctx.db, gameId)).toBe(true)
    expect(await finishRoomForGame(ctx.db, gameId)).toBe(false)
  })

  it('phòng finished ⇒ mã được tái sử dụng cho phòng mới', async () => {
    await seed({ status: 'black_win' })
    const code = (await ctx.db.query<{ code: string }>(
      'SELECT code FROM rooms WHERE id = $1', [roomId],
    )).rows[0]?.code ?? ''
    await finishRoomForGame(ctx.db, gameId)

    // Trước khi đóng phòng, câu INSERT này sẽ vi phạm partial unique index
    // `idx_rooms_code_active` ⇒ `room_code_exhausted`.
    const again = await createRoom(ctx.db, {
      mode: 'realtime', ruleSet: 'vn', opening: 'none', boardSize: 15,
      creatorId: A, codeGenerator: () => Number(code),
    })
    expect(again.code).toBe(code)
    expect(again.id).not.toBe(roomId)
  })

  it('mã được tái sử dụng ⇒ view trả PHÒNG MỚI, không phải phòng đã đóng', async () => {
    await seed({ status: 'black_win' })
    const code = (await ctx.db.query<{ code: string }>(
      'SELECT code FROM rooms WHERE id = $1', [roomId],
    )).rows[0]?.code ?? ''
    await finishRoomForGame(ctx.db, gameId)
    await createRoom(ctx.db, {
      mode: 'realtime', ruleSet: 'vn', opening: 'none', boardSize: 15,
      creatorId: A, codeGenerator: () => Number(code),
    })

    const view = await buildRoomView(ctx.db, code)
    expect(view.kind).toBe('waiting')
    if (view.kind !== 'waiting') throw new Error('expected waiting')
    expect(view.room.id).not.toBe(roomId)
  })

  it('phòng finished nhưng CÓ ván ⇒ view là finished (bàn cuối + Đấu lại), không phải expired', async () => {
    await seed({ status: 'black_win' })
    await finishRoomForGame(ctx.db, gameId)

    const view = await buildRoomView(ctx.db, (await ctx.db.query<{ code: string }>(
      'SELECT code FROM rooms WHERE id = $1', [roomId],
    )).rows[0]?.code ?? '')
    expect(view.kind).toBe('finished')
    if (view.kind !== 'finished') throw new Error('expected finished')
    expect(view.gameStatus).toBe('black_win')
  })

  it('rematch mở lại phòng ⇒ status về playing', async () => {
    await seed({ status: 'black_win' })
    await finishRoomForGame(ctx.db, gameId)
    expect(await roomStatus()).toBe('finished')

    const code = (await ctx.db.query<{ code: string }>(
      'SELECT code FROM rooms WHERE id = $1', [roomId],
    )).rows[0]?.code ?? ''
    const result = await createRematch(ctx.db, code, A)
    expect(result.ok).toBe(true)
    expect(await roomStatus()).toBe('playing')
  })

  /**
   * Hồi quy 2026-12-05 — phòng đang có ván MỚI chơi thì KHÔNG được đóng.
   *
   * `recordFinishedGame` trong gateway là `void applyGameFinished(...)` (cố ý
   * không await — kết quả ván không phụ thuộc việc ghi sổ). Nghĩa là lời gọi
   * của ván CŨ có thể chạy xong SAU khi hai người đã bấm "Đấu lại" và ván MỚI
   * đã ở trạng thái `playing`.
   *
   * `finishRoomForGame` cũ chỉ kiểm `rooms.status='playing'` nên lời gọi trễ đó
   * đóng sập phòng của ván đang chơi: partial unique index `idx_rooms_code_active`
   * nhả mã, phòng khác chiếm mã, rồi `currentRoomIdForCode` trỏ sang phòng mới
   * ⇒ gợi ý / replay / SSE của người đang chơi nhảy sang bàn người khác.
   *
   * `abandonStaleGames` và `expireStaleRooms` đều đã có guard
   * `NOT EXISTS (... status='playing')`; cửa này thiếu.
   */
  it('Đấu lại rồi gọi lại cho ván CŨ ⇒ phòng vẫn playing (không đóng sập ván mới)', async () => {
    await seed({ status: 'black_win' })
    await applyGameFinished(ctx.db, gameId, 'black')
    expect(await roomStatus()).toBe('finished')

    const code = (await ctx.db.query<{ code: string }>(
      'SELECT code FROM rooms WHERE id = $1', [roomId],
    )).rows[0]?.code ?? ''
    const rematch = await createRematch(ctx.db, code, A)
    expect(rematch.ok).toBe(true)
    expect(await roomStatus()).toBe('playing')

    // Lời gọi TRỄ của ván cũ (fire-and-forget ở gateway) chạy sau khi đã đấu lại.
    const late = await applyGameFinished(ctx.db, gameId, 'black')
    expect(late.roomClosed).toBe(false)
    expect(await roomStatus()).toBe('playing')

    const playing = await ctx.db.query<{ n: number }>(
      "SELECT count(*)::int AS n FROM games WHERE room_id = $1 AND status = 'playing'",
      [roomId],
    )
    expect(playing.rows[0]?.n).toBe(1)
  })
})

describe('expireStaleRooms — không đụng phòng đã có ván', () => {
  it('phòng playing quá hạn vẫn không bị expire', async () => {
    await seed({ status: 'playing' })
    await ctx.db.query("UPDATE rooms SET expires_at = now() - interval '1 hour' WHERE id = $1", [roomId])
    const result = await expireStaleRooms(ctx.db, new Date())
    expect(result.expired).toBe(0)
    expect(await roomStatus()).toBe('playing')
  })

  it('phòng finished không bị expire lần nữa', async () => {
    await seed({ status: 'black_win' })
    await finishRoomForGame(ctx.db, gameId)
    await ctx.db.query("UPDATE rooms SET expires_at = now() - interval '1 hour' WHERE id = $1", [roomId])
    const result = await expireStaleRooms(ctx.db, new Date())
    expect(result.expired).toBe(0)
    expect(await roomStatus()).toBe('finished')
  })
})
