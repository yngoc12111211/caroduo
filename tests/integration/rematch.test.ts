/**
 * F-18 AC2 — "Đấu lại" trong cùng phòng, đổi bên đi trước.
 * Kịch bản: ván xong ⇒ participant tạo ván mới với màu hoán vị; spectator bị
 * từ chối; bấm 2 lần chỉ có 1 ván; ván đang chơi thì trả ván đó; AI/PvP sai
 * mode bị chặn; player đã anonymize không tạo được.
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { migrate } from '../../src/server/db/migrate'
import { createRoom } from '../../src/server/repo/rooms'
import { ensurePlayer } from '../../src/server/repo/players'
import { createRematch, rematchStatus } from '../../src/server/repo/rematch'
import { freshDb, type TestDb } from '../helpers/pglite'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const MIGRATIONS_DIR = path.join(repoRoot, 'db/migrations')
const A = '11111111-2222-4333-8444-555555555555'
const B = '22222222-3333-4444-8555-666666666666'
const C = '33333333-4444-4555-8666-777777777777'

let ctx: TestDb
let seq = 0

async function makeRoom(opts: {
  readonly mode?: 'realtime' | 'correspondence'
  readonly opening?: 'none' | 'swap2'
  readonly isAi?: boolean
  readonly status?: string
}): Promise<{ code: string; roomId: string; gameId: string }> {
  const room = await createRoom(ctx.db, {
    mode: opts.mode ?? 'realtime',
    ruleSet: 'vn',
    opening: opts.opening ?? 'none',
    boardSize: 15,
    creatorId: A,
    codeGenerator: () => {
      seq = (seq + 1) % 1_000_000
      return seq
    },
  })
  const status = opts.status ?? 'black_win'
  // Trong production, phòng có ván luôn ở status 'playing' (room-seat/matches
  // UPDATE). Ván kết thúc chỉ đổi games.status — room vẫn 'playing'.
  await ctx.db.query("UPDATE rooms SET status = 'playing' WHERE id = $1", [room.id])
  const { rows } = await ctx.db.query<{ id: string }>(
    `INSERT INTO games (room_id, black_player, white_player, rule_set, opening_rule,
                        board_size, status, end_reason, is_ai, move_log, move_count, ended_at)
     VALUES ($1, $2, $3, 'vn', $4, 15, $5, 'five', $6, 'D08C08E08I08F08A01G08B01H08', 9,
            CASE WHEN $5 = 'playing' THEN NULL ELSE now() END)
     RETURNING id`,
    [room.id, A, opts.isAi === true ? null : B, opts.opening ?? 'none', status, opts.isAi === true],
  )
  const gameId = rows[0]?.id
  if (gameId === undefined) throw new Error('insert finished game failed')
  return { code: room.code, roomId: room.id, gameId }
}

beforeEach(async () => {
  ctx = await freshDb()
  await migrate(ctx.db, MIGRATIONS_DIR)
  await ensurePlayer(ctx.db, A)
  await ensurePlayer(ctx.db, B)
  await ensurePlayer(ctx.db, C)
  seq = 0
})

afterEach(async () => ctx.close())

describe('F-18 AC2 — rematch', () => {
  it('participant tạo ván mới CÙNG PHÒNG, đổi bên (B trước thay A)', async () => {
    const { code, roomId, gameId } = await makeRoom({})
    const outcome = await createRematch(ctx.db, code, A)
    expect(outcome.ok).toBe(true)
    if (!outcome.ok) return
    expect(outcome.result).toMatchObject({ code, mode: 'realtime', created: true })

    const { rows } = await ctx.db.query<{
      id: string
      black: string
      white: string
      rule_set: string
      board_size: number
      status: string
    }>(
      `SELECT id, black_player AS black, white_player AS white, rule_set,
              board_size, status FROM games WHERE id = $1`,
      [outcome.result.gameId],
    )
    const next = rows[0]
    expect(next).toMatchObject({
      black: B, white: A, rule_set: 'vn', board_size: 15, status: 'playing',
    })
    expect(next?.id).not.toBe(gameId)

    // Ván cũ vẫn nằm lại phòng — lịch sử không bị xoá.
    const { rows: all } = await ctx.db.query<{ count: number }>(
      'SELECT count(*)::int AS count FROM games WHERE room_id = $1', [roomId],
    )
    expect(all[0]?.count).toBe(2)
  })

  it('idempotent: bấm 2 lần chỉ có 1 ván mới', async () => {
    const { code, roomId } = await makeRoom({})
    const first = await createRematch(ctx.db, code, A)
    const second = await createRematch(ctx.db, code, B)
    expect(first.ok && second.ok).toBe(true)
    if (!first.ok || !second.ok) return
    expect(second.result.created).toBe(false)
    expect(second.result.gameId).toBe(first.result.gameId)
    const { rows } = await ctx.db.query<{ count: number }>(
      "SELECT count(*)::int AS count FROM games WHERE room_id = $1 AND status = 'playing'",
      [roomId],
    )
    expect(rows[0]?.count).toBe(1)
  })

  it('spectator bị từ chối, không tạo ván', async () => {
    const { code, roomId } = await makeRoom({})
    const outcome = await createRematch(ctx.db, code, C)
    expect(outcome).toEqual({ ok: false, error: 'not_a_player' })
    const { rows } = await ctx.db.query<{ count: number }>(
      'SELECT count(*)::int AS count FROM games WHERE room_id = $1', [roomId],
    )
    expect(rows[0]?.count).toBe(1)
  })

  it('player đã anonymize bị từ chối', async () => {
    const { code } = await makeRoom({})
    await ctx.db.query('UPDATE players SET deleted_at = now() WHERE id = $1', [A])
    const outcome = await createRematch(ctx.db, code, A)
    expect(outcome).toEqual({ ok: false, error: 'not_a_player' })
  })

  it('ván AI: đấu lại tạo ván AI MỚI cùng phòng, người chơi vẫn Đen', async () => {
    /**
     * Luồng solo là đường rơi chính ("Đánh với AI" ở trang chủ): sau mỗi ván
     * người chơi phải bấm lại được ngay. Trước 2026-12-13 nhánh này trả
     * `no_finished_game` ⇒ chỉ còn "Tạo phòng mới" (form 4 lựa chọn).
     */
    const { code, roomId, gameId } = await makeRoom({ isAi: true })
    const outcome = await createRematch(ctx.db, code, A)
    expect(outcome.ok).toBe(true)
    if (!outcome.ok) return
    expect(outcome.result).toMatchObject({ code, created: true })

    const { rows } = await ctx.db.query<{
      black: string | null
      white: string | null
      is_ai: boolean
      status: string
      move_count: number
      move_log: string
    }>(
      `SELECT black_player AS black, white_player AS white, is_ai, status,
              move_count, move_log FROM games WHERE id = $1`,
      [outcome.result.gameId],
    )
    const next = rows[0]
    // Không hoán vị được: ghế Trắng là máy, không có player row.
    expect(next).toMatchObject({
      black: A, white: null, is_ai: true, status: 'playing',
      move_count: 0, move_log: '',
    })
    expect(outcome.result.gameId).not.toBe(gameId)

    // Phòng phải mở lại: ván cũ kết thúc đã đóng phòng (`finished`).
    const room = await ctx.db.query<{ status: string }>(
      'SELECT status FROM rooms WHERE id = $1', [roomId],
    )
    expect(room.rows[0]?.status).toBe('playing')
  })

  it('ván AI: bấm 2 lần chỉ có 1 ván mới (idempotent)', async () => {
    const { code, roomId } = await makeRoom({ isAi: true })
    const first = await createRematch(ctx.db, code, A)
    const second = await createRematch(ctx.db, code, A)
    expect(first.ok && second.ok).toBe(true)
    if (!first.ok || !second.ok) return
    expect(second.result.created).toBe(false)
    expect(second.result.gameId).toBe(first.result.gameId)
    const { rows } = await ctx.db.query<{ count: number }>(
      "SELECT count(*)::int AS count FROM games WHERE room_id = $1 AND status = 'playing'",
      [roomId],
    )
    expect(rows[0]?.count).toBe(1)
  })

  it('ván AI: người khác bấm "Đấu lại" bị từ chối', async () => {
    const { code, roomId } = await makeRoom({ isAi: true })
    expect(await createRematch(ctx.db, code, C))
      .toEqual({ ok: false, error: 'not_a_player' })
    const { rows } = await ctx.db.query<{ count: number }>(
      'SELECT count(*)::int AS count FROM games WHERE room_id = $1', [roomId],
    )
    expect(rows[0]?.count).toBe(1)
  })

  it('ván AI trong phòng "đánh theo lượt" bị chặn (mode sai)', async () => {
    const { code } = await makeRoom({ isAi: true, mode: 'correspondence' })
    expect(await createRematch(ctx.db, code, A))
      .toEqual({ ok: false, error: 'bad_mode' })
  })

  it('swap2 / phòng không có ván xong ⇒ từ chối', async () => {
    const swap = await makeRoom({ opening: 'swap2' })
    expect(await createRematch(ctx.db, swap.code, A))
      .toEqual({ ok: false, error: 'unsupported_opening' })
    const playing = await makeRoom({ status: 'playing' })
    expect(await createRematch(ctx.db, playing.code, A))
      .toEqual({ ok: false, error: 'no_finished_game' })
  })

  it('status báo ván mới cho client đang ở màn hình kết quả', async () => {
    const { code, gameId } = await makeRoom({})
    expect(await rematchStatus(ctx.db, code)).toMatchObject({
      gameId, status: 'finished',
    })
    const outcome = await createRematch(ctx.db, code, A)
    if (!outcome.ok) throw new Error('rematch failed')
    expect(await rematchStatus(ctx.db, code)).toMatchObject({
      gameId: outcome.result.gameId, status: 'playing',
    })
    expect(await rematchStatus(ctx.db, '999999')).toBeNull()
  })
})
