/**
 * Turn timer — hết giờ mỗi lượt (15/30/60 giây) ghi `end_reason='timeout'`.
 *
 * Bất biến:
 *  - Chỉ ván realtime PvP đủ 2 ghế, phòng có `turn_seconds > 0`, ván chưa xong
 *    mới bị xử. Ván AI / correspondence / tắt đồng hồ / thiếu người ⇒ không đụng.
 *  - Hạn lượt = COALESCE(last_move_at, started_at) + turn_seconds. Nước đi mới
 *    ghi `last_move_at` ⇒ đẩy hạn lên đủ `turn_seconds` (commitMove trước sweep
 *    thì thắng race).
 *  - `move_count` chẵn ⇒ tới lượt Đen ⇒ Trắng thắng; lẻ ⇒ Đen thắng.
 *  - `ended_at` = đúng `now` truyền vào; UPDATE nguyên tử nên quét lần hai
 *    không trả lại outcome cũ.
 *  - Qua `applyGameFinished`: leaderboard + WCM + đóng phòng (ván PvP).
 *  - "Đấu lại" kế thừa `turn_seconds` (UPDATE room giữ nguyên row) và ván mới
 *    bắt đầu lại đồng hồ.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { migrate } from '../../src/server/db/migrate'
import { ensurePlayer } from '../../src/server/repo/players'
import { createRoom } from '../../src/server/repo/rooms'
import { commitMove } from '../../src/server/repo/moves'
import { applyGameFinished } from '../../src/server/repo/game-finish'
import { createRematch } from '../../src/server/repo/rematch'
import { expireTimedOutGame, expireTimedOutGames } from '../../src/server/repo/timeout'
import { joinRoomSeat } from '../../src/server/repo/room-seat'
import { buildRoomView } from '../../src/server/repo/room-lookup'
import type { TurnSeconds } from '../../src/shared/room-options'
import { freshDb, type TestDb } from '../helpers/pglite'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const MIGRATIONS_DIR = path.join(repoRoot, 'db/migrations')
const A = '8f14e45f-ea1b-4c3d-9f2a-1b6c4d8e0a11'
const B = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee'

let ctx: TestDb
let seq = 0

interface SeedOptions {
  readonly mode?: 'realtime' | 'correspondence'
  readonly turnSeconds?: TurnSeconds
  readonly isAi?: boolean
  readonly missingWhite?: boolean
  readonly moveCount?: number
  readonly startedAgoMs?: number
  /** `null`/vắng = chưa đi nước nào (`last_move_at` NULL). */
  readonly lastMoveAgoMs?: number | null
}

interface Seeded {
  readonly roomId: string
  readonly gameId: string
  readonly code: string
}

async function seed(options: SeedOptions = {}): Promise<Seeded> {
  const nowMs = Date.now()
  const code = String(400_000 + (++seq % 100_000)).padStart(6, '0')
  const room = await createRoom(ctx.db, {
    mode: options.mode ?? 'realtime',
    ruleSet: 'vn',
    opening: 'none',
    boardSize: 15,
    turnSeconds: options.turnSeconds ?? 15,
    creatorId: A,
    codeGenerator: () => Number(code),
  })
  const isAi = options.isAi === true
  const white = isAi || options.missingWhite === true ? null : B
  const startedAt = new Date(nowMs - (options.startedAgoMs ?? 20_000))
  const lastMoveAt =
    options.lastMoveAgoMs === undefined || options.lastMoveAgoMs === null
      ? null
      : new Date(nowMs - options.lastMoveAgoMs)
  const inserted = await ctx.db.query<{ id: string }>(
    `INSERT INTO games
       (room_id, black_player, white_player, rule_set, board_size, status,
        started_at, last_move_at, move_count, is_ai)
     VALUES ($1, $2, $3, 'vn', 15, 'playing', $4, $5, $6, $7)
     RETURNING id`,
    [room.id, A, white, startedAt, lastMoveAt, options.moveCount ?? 0, isAi],
  )
  const gameId = inserted.rows[0]?.id ?? ''
  await ctx.db.query("UPDATE rooms SET status = 'playing' WHERE id = $1", [room.id])
  return { roomId: room.id, gameId, code }
}

function ms(value: Date | string | null): number | null {
  if (value === null) return null
  return new Date(value).getTime()
}

async function gameRow(gameId: string) {
  const { rows } = await ctx.db.query<{
    status: string
    end_reason: string | null
    ended_at: Date | string | null
    move_count: number
  }>(
    'SELECT status, end_reason, ended_at, move_count FROM games WHERE id = $1',
    [gameId],
  )
  return rows[0]
}

async function roomRow(roomId: string) {
  const { rows } = await ctx.db.query<{ status: string; turn_seconds: number }>(
    'SELECT status, turn_seconds FROM rooms WHERE id = $1',
    [roomId],
  )
  return rows[0]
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

describe('expireTimedOutGames — UPDATE nguyên tử', () => {
  it('move_count chẵn (0 nước) ⇒ Trắng thắng, end_reason=timeout, ended_at=now', async () => {
    const { gameId, code } = await seed({ turnSeconds: 15, startedAgoMs: 20_000, moveCount: 0 })
    const now = new Date()
    const outcomes = await expireTimedOutGames(ctx.db, now)
    expect(outcomes).toEqual([{ gameId, code, winner: 'white' }])

    const row = await gameRow(gameId)
    expect(row?.status).toBe('white_win')
    expect(row?.end_reason).toBe('timeout')
    expect(ms(row?.ended_at ?? null)).toBe(now.getTime())
    expect(row?.move_count).toBe(0)
  })

  it('move_count lẻ ⇒ Đen thắng', async () => {
    const { gameId } = await seed({ turnSeconds: 15, startedAgoMs: 20_000, moveCount: 1 })
    const outcomes = await expireTimedOutGames(ctx.db, new Date())
    expect(outcomes).toEqual([{ gameId, code: expect.any(String), winner: 'black' }])
    expect((await gameRow(gameId))?.status).toBe('black_win')
  })

  it('chưa hết hạn ⇒ không đụng tới ván', async () => {
    const { gameId } = await seed({ turnSeconds: 15, startedAgoMs: 5_000 })
    expect(await expireTimedOutGames(ctx.db, new Date())).toEqual([])
    const row = await gameRow(gameId)
    expect(row?.status).toBe('playing')
    expect(row?.end_reason).toBeNull()
    expect(row?.ended_at).toBeNull()
  })

  it('có last_move_at ⇒ tính hạn từ nước cuối, không phải started_at', async () => {
    const seeded = await seed({ turnSeconds: 15, startedAgoMs: 100_000, lastMoveAgoMs: 5_000 })
    expect(await expireTimedOutGames(ctx.db, new Date())).toEqual([])
    expect((await gameRow(seeded.gameId))?.status).toBe('playing')

    // Đẩy nước cuối lùi 16 giây trước ⇒ quá hạn 15 giây.
    await ctx.db.query(
      'UPDATE games SET last_move_at = $1 WHERE id = $2',
      [new Date(Date.now() - 16_000), seeded.gameId],
    )
    const outcomes = await expireTimedOutGames(ctx.db, new Date())
    expect(outcomes).toEqual([{ gameId: seeded.gameId, code: seeded.code, winner: 'white' }])
  })

  it('turn_seconds = 0 (tắt) ⇒ không bao giờ hết giờ', async () => {
    const { gameId } = await seed({ turnSeconds: 0, startedAgoMs: 10_000_000 })
    expect(await expireTimedOutGames(ctx.db, new Date())).toEqual([])
    expect((await gameRow(gameId))?.status).toBe('playing')
  })

  it('correspondence (dù cột có số) ⇒ không áp đồng hồ', async () => {
    const { gameId } = await seed({
      mode: 'correspondence', turnSeconds: 30, startedAgoMs: 10_000_000,
    })
    expect(await expireTimedOutGames(ctx.db, new Date())).toEqual([])
    expect((await gameRow(gameId))?.status).toBe('playing')
  })

  it('ván AI ⇒ không áp đồng hồ', async () => {
    const { gameId } = await seed({ isAi: true, turnSeconds: 15, startedAgoMs: 10_000_000 })
    expect(await expireTimedOutGames(ctx.db, new Date())).toEqual([])
    expect((await gameRow(gameId))?.status).toBe('playing')
  })

  it('PvP thiếu 1 người (white_player NULL) ⇒ không áp đồng hồ', async () => {
    const { gameId } = await seed({
      missingWhite: true, turnSeconds: 15, startedAgoMs: 10_000_000,
    })
    expect(await expireTimedOutGames(ctx.db, new Date())).toEqual([])
    expect((await gameRow(gameId))?.status).toBe('playing')
  })

  it('ván đã kết thúc ⇒ giữ nguyên kết quả cũ, không ghi đè timeout', async () => {
    const { gameId } = await seed({ turnSeconds: 15, startedAgoMs: 10_000_000, moveCount: 1 })
    await ctx.db.query(
      `UPDATE games SET status = 'black_win', end_reason = 'five', ended_at = now() WHERE id = $1`,
      [gameId],
    )
    expect(await expireTimedOutGames(ctx.db, new Date())).toEqual([])
    const row = await gameRow(gameId)
    expect(row?.status).toBe('black_win')
    expect(row?.end_reason).toBe('five')
  })

  it('quét lần hai ⇒ không trả lại ván đã timeout', async () => {
    const { gameId } = await seed({ turnSeconds: 15, startedAgoMs: 20_000 })
    expect(await expireTimedOutGames(ctx.db, new Date())).toHaveLength(1)
    expect(await expireTimedOutGames(ctx.db, new Date())).toEqual([])
    expect((await gameRow(gameId))?.status).toBe('white_win')
  })

  it('quá hạn đúng biên: 15 giây tròn ⇒ hết giờ, 14.9 giây ⇒ chưa', async () => {
    const base = Date.now()
    const { gameId } = await seed({
      turnSeconds: 15, startedAgoMs: 15_000, moveCount: 0,
    })
    // Dùng đúng mốc started_at trong DB thay vì lệch vài ms của seed.
    const { rows } = await ctx.db.query<{ started_at: Date | string }>(
      'SELECT started_at FROM games WHERE id = $1', [gameId],
    )
    const started = ms(rows[0]?.started_at ?? null) ?? base
    expect(await expireTimedOutGames(ctx.db, new Date(started + 14_900))).toEqual([])
    expect(await expireTimedOutGames(ctx.db, new Date(started + 15_000))).toEqual([
      { gameId, code: expect.any(String), winner: 'white' },
    ])
  })

  it('nhiều ván cùng hết giờ ⇒ trả đủ outcome trong một lần quét', async () => {
    const first = await seed({ turnSeconds: 15, startedAgoMs: 20_000 })
    const second = await seed({ turnSeconds: 30, startedAgoMs: 40_000, moveCount: 1 })
    const outcomes = await expireTimedOutGames(ctx.db, new Date())
    expect(outcomes).toHaveLength(2)
    expect(outcomes).toEqual(expect.arrayContaining([
      { gameId: first.gameId, code: first.code, winner: 'white' },
      { gameId: second.gameId, code: second.code, winner: 'black' },
    ]))
  })
})

describe('expireTimedOutGame — theo từng ván', () => {
  it('chỉ xử đúng ván được hỏi', async () => {
    const first = await seed({ turnSeconds: 15, startedAgoMs: 20_000 })
    const second = await seed({ turnSeconds: 15, startedAgoMs: 20_000 })
    const outcome = await expireTimedOutGame(ctx.db, first.gameId, new Date())
    expect(outcome).toEqual({ gameId: first.gameId, code: first.code, winner: 'white' })
    expect((await gameRow(first.gameId))?.status).toBe('white_win')
    expect((await gameRow(second.gameId))?.status).toBe('playing')

    // Quét toàn cục sau đó mới chạm ván thứ hai.
    expect(await expireTimedOutGames(ctx.db, new Date())).toEqual([
      { gameId: second.gameId, code: second.code, winner: 'white' },
    ])
  })

  it('chưa hết hạn / ván không tồn tại ⇒ null', async () => {
    const { gameId } = await seed({ turnSeconds: 15, startedAgoMs: 5_000 })
    expect(await expireTimedOutGame(ctx.db, gameId, new Date())).toBeNull()
    expect(
      await expireTimedOutGame(ctx.db, '00000000-0000-4000-8000-000000000000', new Date()),
    ).toBeNull()
  })
})

describe('race với nước đi — commitMove trước sweep thắng', () => {
  it('nước đi hợp lệ đẩy last_move_at ⇒ ván chưa hết giờ dù đã quá hạn cũ', async () => {
    const { gameId } = await seed({ turnSeconds: 15, startedAgoMs: 20_000, moveCount: 0 })
    const moved = await commitMove(ctx.db, {
      gameId, playerId: A, col: 7, row: 7, expectedMoveCount: 0,
    })
    expect(moved.status).toBe('playing')

    expect(await expireTimedOutGames(ctx.db, new Date())).toEqual([])
    expect((await gameRow(gameId))?.status).toBe('playing')

    // Hạn mới tính từ last_move_at vừa ghi (now()): 14s sau chưa hết, 15.1s sau hết.
    const { rows } = await ctx.db.query<{ last_move_at: Date | string | null }>(
      'SELECT last_move_at FROM games WHERE id = $1', [gameId],
    )
    const lastMove = ms(rows[0]?.last_move_at ?? null)
    if (lastMove === null) throw new Error('expected last_move_at')
    expect(await expireTimedOutGames(ctx.db, new Date(lastMove + 14_000))).toEqual([])
    // move_count = 1 (lẻ) ⇒ tới lượt Trắng ⇒ Đen thắng.
    expect(await expireTimedOutGames(ctx.db, new Date(lastMove + 15_100))).toEqual([
      { gameId, code: expect.any(String), winner: 'black' },
    ])
  })
})

describe('phòng riêng 1 ghế chờ đối thủ — đồng hồ chưa chạy', () => {
  it('mới có người tạo (white_player NULL) ⇒ view KHÔNG có hạn; đủ ghế mới bắt đầu lại đủ giờ', async () => {
    const { gameId, code } = await seed({
      turnSeconds: 15, startedAgoMs: 60_000, missingWhite: true, moveCount: 0,
    })

    // Chờ bạn 60 giây: vẫn không có đồng hồ và sweep không được xử thua.
    const waiting = await buildRoomView(ctx.db, code)
    expect(waiting.kind).toBe('playing')
    if (waiting.kind !== 'playing') throw new Error('expected playing')
    expect(waiting.turnDeadlineMs).toBeNull()
    expect(waiting.turnRemainingMs).toBeNull()
    expect(await expireTimedOutGames(ctx.db, new Date())).toEqual([])

    // Người thứ 2 nhận ghế trống ⇒ started_at đặt lại now() ⇒ đủ 15 giây.
    const seat = await joinRoomSeat(ctx.db, { code, mode: 'realtime', playerId: B })
    expect(seat?.gameId).toBe(gameId)
    expect(seat?.whitePlayer).toBe(B)

    const fresh = await buildRoomView(ctx.db, code)
    expect(fresh.kind).toBe('playing')
    if (fresh.kind !== 'playing') throw new Error('expected playing')
    expect(fresh.turnDeadlineMs).not.toBeNull()
    expect(fresh.turnRemainingMs).toBeGreaterThan(14_000)
    expect(fresh.turnRemainingMs).toBeLessThanOrEqual(15_000)

    // Ngay sau khi đủ ghế: chưa hết giờ; sau 15 giây mới xử Trắng thắng.
    const now = Date.now()
    expect(await expireTimedOutGames(ctx.db, new Date(now))).toEqual([])
    expect(await expireTimedOutGames(ctx.db, new Date(now + 16_000))).toEqual([
      { gameId, code, winner: 'white' },
    ])
  })

  it('ván 1 ghế không được trả outcome (thiếu white_player)', async () => {
    const { gameId } = await seed({
      turnSeconds: 15, startedAgoMs: 60_000, missingWhite: true,
    })
    expect(await expireTimedOutGame(ctx.db, gameId, new Date())).toBeNull()
  })
})

describe('hệ quả qua applyGameFinished', () => {
  it('Trắng thắng do Đen hết giờ ⇒ leaderboard đúng + WCM + đóng phòng', async () => {
    const { gameId, roomId } = await seed({
      turnSeconds: 15, startedAgoMs: 20_000, moveCount: 0,
    })
    const [outcome] = await expireTimedOutGames(ctx.db, new Date())
    if (outcome === undefined) throw new Error('expected outcome')
    expect(outcome.winner).toBe('white')

    const effects = await applyGameFinished(ctx.db, outcome.gameId, outcome.winner)
    expect(effects).toMatchObject({ leaderboard: true, wcm: true, roomClosed: true })
    expect((await roomRow(roomId))?.status).toBe('finished')

    const lb = await ctx.db.query<{ player_id: string; wins: number; games: number }>(
      'SELECT player_id, wins, games FROM leaderboard_weekly ORDER BY player_id',
    )
    expect(lb.rows.find((r) => r.player_id === B)).toMatchObject({ wins: 1, games: 1 })
    expect(lb.rows.find((r) => r.player_id === A)).toMatchObject({ wins: 0, games: 1 })
    const wcm = await ctx.db.query<{ matches: number }>('SELECT matches FROM wcm_daily')
    expect(wcm.rows[0]?.matches).toBe(1)
  })

  it('Đen thắng do Trắng hết giờ (move_count lẻ) ⇒ leaderboard cộng cho Đen', async () => {
    const { gameId, roomId } = await seed({
      turnSeconds: 15, startedAgoMs: 20_000, moveCount: 1,
    })
    const [outcome] = await expireTimedOutGames(ctx.db, new Date())
    if (outcome === undefined) throw new Error('expected outcome')
    expect(outcome.winner).toBe('black')

    const effects = await applyGameFinished(ctx.db, outcome.gameId, outcome.winner)
    expect(effects).toMatchObject({ leaderboard: true, wcm: true, roomClosed: true })
    expect((await roomRow(roomId))?.status).toBe('finished')

    const lb = await ctx.db.query<{ player_id: string; wins: number; games: number }>(
      'SELECT player_id, wins, games FROM leaderboard_weekly ORDER BY player_id',
    )
    expect(lb.rows.find((r) => r.player_id === A)).toMatchObject({ wins: 1, games: 1 })
    expect(lb.rows.find((r) => r.player_id === B)).toMatchObject({ wins: 0, games: 1 })
  })
})

describe('Đấu lại — kế thừa turn_seconds', () => {
  it('ván mới cùng phòng giữ turn_seconds và đồng hồ đặt lại từ started_at mới', async () => {
    const { gameId, roomId, code } = await seed({
      turnSeconds: 30, startedAgoMs: 40_000, moveCount: 0,
    })
    const [outcome] = await expireTimedOutGames(ctx.db, new Date())
    if (outcome === undefined) throw new Error('expected outcome')
    await applyGameFinished(ctx.db, outcome.gameId, outcome.winner)
    expect((await roomRow(roomId))?.status).toBe('finished')

    const rematch = await createRematch(ctx.db, code, A)
    expect(rematch.ok).toBe(true)
    if (!rematch.ok) throw new Error('expected rematch ok')

    // UPDATE rooms SET status='playing' giữ nguyên row ⇒ turn_seconds còn 30.
    const room = await roomRow(roomId)
    expect(room).toEqual({ status: 'playing', turn_seconds: 30 })

    // Ván mới started_at = now() ⇒ 1 giây sau chưa hết hạn (hạn 30 giây).
    expect(await expireTimedOutGames(ctx.db, new Date(Date.now() + 1_000))).toEqual([])
    const fresh = await gameRow(rematch.result.gameId)
    expect(fresh?.status).toBe('playing')
    expect(fresh?.ended_at).toBeNull()
    // Ván cũ vẫn giữ kết quả timeout.
    expect((await gameRow(gameId))?.end_reason).toBe('timeout')
  })
})
