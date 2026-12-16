/**
 * F-20 AC4 — đánh dấu pattern bất thường, KHÔNG tự ban.
 * Kịch bản: 20 thắng liên tiếp trong < 5 phút ⇒ 1 cờ; có 1 thua ở giữa ⇒
 * không cờ; ván AI / draw ⇒ không cờ; thắng do disconnect (claim_win thật)
 * ⇒ CÓ cờ (vá 2026-12-16); gọi lại ⇒ dedup.
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { migrate } from '../../src/server/db/migrate'
import { ensurePlayer } from '../../src/server/repo/players'
import { createRoom } from '../../src/server/repo/rooms'
import {
  flagSuspiciousWinStreak,
  recentSuspiciousFlags,
} from '../../src/server/repo/suspicious'
import { commitMove } from '../../src/server/repo/moves'
import { claimDisconnectWin, markDisconnected } from '../../src/server/repo/disconnects'
import { freshDb, type TestDb } from '../helpers/pglite'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const MIGRATIONS_DIR = path.join(repoRoot, 'db/migrations')
const P = '11111111-2222-4333-8444-555555555555'
const O = '22222222-3333-4444-8555-666666666666'

let ctx: TestDb
let seq = 0

async function addGame(opts: {
  readonly winner: 'black' | 'white' | 'draw'
  readonly endReason?: string
  readonly isAi?: boolean
  readonly endedAt: Date
}): Promise<string> {
  const room = await createRoom(ctx.db, {
    mode: 'correspondence', ruleSet: 'vn', opening: 'none', boardSize: 15,
    creatorId: P, codeGenerator: () => ++seq % 1_000_000,
  })
  const status = opts.winner === 'draw' ? 'draw'
    : opts.winner === 'black' ? 'black_win' : 'white_win'
  const { rows } = await ctx.db.query<{ id: string }>(
    `INSERT INTO games (room_id, black_player, white_player, rule_set, opening_rule,
                        board_size, status, end_reason, is_ai, move_log, move_count, ended_at)
     VALUES ($1, $2, $3, 'vn', 'none', 15, $4, $5, $6, 'D08C08E08I08F08A01G08B01H08', 9, $7)
     RETURNING id`,
    [room.id, P, opts.isAi === true ? null : O, status,
      opts.endReason ?? 'five', opts.isAi === true, opts.endedAt.toISOString()],
  )
  const id = rows[0]?.id
  if (id === undefined) throw new Error(' game insert failed')
  // trigger I6 cho phép append, KHÔNG cho ghi đè move_log — insert trực tiếp ở trên OK.
  return id
}

beforeEach(async () => {
  ctx = await freshDb()
  await migrate(ctx.db, MIGRATIONS_DIR)
  await ensurePlayer(ctx.db, P)
  await ensurePlayer(ctx.db, O)
  seq = 0
})

afterEach(async () => ctx.close())

describe('F-20 AC4 — rapid win streak', () => {
  it('20 thắng liên tiếp trong < 5 phút ⇒ 1 cờ, KHÔNG tự ban', async () => {
    const start = Date.parse('2026-12-01T10:00:00.000Z')
    let last = ''
    for (let i = 0; i < 20; i += 1) {
      last = await addGame({ winner: 'black', endedAt: new Date(start + i * 1000) })
    }
    const flags = await flagSuspiciousWinStreak(ctx.db, last, new Date(start + 19_000))
    expect(flags).toHaveLength(1)
    expect(flags[0]).toMatchObject({ gameId: last, playerId: P, winStreak: 20 })
    // Không tự ban: player vẫn active, không có cột punishment.
    const { rows } = await ctx.db.query<{ deleted_at: string | null }>(
      'SELECT deleted_at FROM players WHERE id = $1', [P],
    )
    expect(rows[0]?.deleted_at).toBeNull()
    expect((await recentSuspiciousFlags(ctx.db)).length).toBe(1)
  })

  it('có 1 thua ở giữa ⇒ KHÔNG cờ', async () => {
    const start = Date.parse('2026-12-01T10:00:00.000Z')
    let last = ''
    for (let i = 0; i < 20; i += 1) {
      last = await addGame({
        winner: i === 10 ? 'white' : 'black',
        endedAt: new Date(start + i * 1000),
      })
    }
    expect(await flagSuspiciousWinStreak(ctx.db, last, new Date(start + 19_000))).toEqual([])
    expect((await recentSuspiciousFlags(ctx.db)).length).toBe(0)
  })

  it('ván AI KHÔNG cờ; thắng do disconnect CÓ cờ (vá lỗ farm 2026-12-16)', async () => {
    const start = Date.parse('2026-12-01T10:00:00.000Z')
    const aiGame = await addGame({ winner: 'black', isAi: true, endedAt: new Date(start) })
    expect(await flagSuspiciousWinStreak(ctx.db, aiGame, new Date(start))).toEqual([])

    // 20 thắng bằng disconnect trong < 5 phút: trước đây `flagSuspiciousWinStreak`
    // lọc `end_reason = 'five'` nên chuỗi này KHÔNG bao giờ có cờ (farm 2 cookie).
    let last = ''
    for (let i = 0; i < 20; i += 1) {
      last = await addGame({
        winner: 'black',
        endReason: 'disconnect',
        endedAt: new Date(start + 1000 + i * 1000),
      })
    }
    const flags = await flagSuspiciousWinStreak(ctx.db, last, new Date(start + 20_000))
    expect(flags).toHaveLength(1)
    expect(flags[0]).toMatchObject({ gameId: last, playerId: P, winStreak: 20 })
  })

  it('chuỗi trộn 19 thắng 5 quân + 1 thắng disconnect ⇒ có cờ', async () => {
    const start = Date.parse('2026-12-01T10:00:00.000Z')
    let last = ''
    for (let i = 0; i < 19; i += 1) {
      last = await addGame({ winner: 'black', endedAt: new Date(start + i * 1000) })
    }
    last = await addGame({
      winner: 'black', endReason: 'disconnect', endedAt: new Date(start + 19_000),
    })
    const flags = await flagSuspiciousWinStreak(ctx.db, last, new Date(start + 19_000))
    expect(flags).toHaveLength(1)
    expect(flags[0]).toMatchObject({ gameId: last, playerId: P, winStreak: 20 })
  })

  it('thắng do disconnect đi qua claimDisconnectWin thật vẫn sinh cờ ở ván thứ 20', async () => {
    const start = Date.parse('2026-12-01T10:00:00.000Z')
    for (let i = 0; i < 19; i += 1) {
      await addGame({ winner: 'black', endedAt: new Date(start + i * 1000) })
    }
    const room = await createRoom(ctx.db, {
      mode: 'realtime', ruleSet: 'vn', opening: 'none', boardSize: 15,
      creatorId: P, codeGenerator: () => 900_002,
    })
    const { rows } = await ctx.db.query<{ id: string }>(
      `INSERT INTO games (room_id, black_player, white_player, rule_set, opening_rule,
                          board_size, status, started_at)
       VALUES ($1, $2, $3, 'vn', 'none', 15, 'playing', now()) RETURNING id`,
      [room.id, P, O],
    )
    const gameId = rows[0]?.id ?? ''
    expect(await markDisconnected(ctx.db, gameId, O)).toBe(true)
    expect(await claimDisconnectWin(ctx.db, gameId, P, 0)).toEqual({ ok: true, winner: 'black' })
    await ctx.db.query('UPDATE games SET ended_at = $2 WHERE id = $1', [
      gameId, new Date(start + 20_000).toISOString(),
    ])

    const flags = await flagSuspiciousWinStreak(ctx.db, gameId, new Date(start + 20_000))
    expect(flags).toHaveLength(1)
    expect(flags[0]).toMatchObject({ gameId, playerId: P, winStreak: 20 })
  })

  it('gọi lại cùng ván ⇒ dedup, vẫn 1 cờ', async () => {
    const start = Date.parse('2026-12-01T10:00:00.000Z')
    let last = ''
    for (let i = 0; i < 20; i += 1) {
      last = await addGame({ winner: 'black', endedAt: new Date(start + i * 1000) })
    }
    const at = new Date(start + 19_000)
    expect(await flagSuspiciousWinStreak(ctx.db, last, at)).toHaveLength(1)
    expect(await flagSuspiciousWinStreak(ctx.db, last, at)).toEqual([])
    expect((await recentSuspiciousFlags(ctx.db)).length).toBe(1)
  })

  it('19 thắng liên tiếp ⇒ CHƯA đủ ngưỡng 20', async () => {
    const start = Date.parse('2026-12-01T10:00:00.000Z')
    let last = ''
    for (let i = 0; i < 19; i += 1) {
      last = await addGame({ winner: 'black', endedAt: new Date(start + i * 1000) })
    }
    expect(await flagSuspiciousWinStreak(ctx.db, last, new Date(start + 18_000))).toEqual([])
  })

  /**
   * Hồi quy 2026-12-03 (bug #2) — đường THẬT từ `commitMove` tới F-20 AC4.
   *
   * Test trên INSERT thẳng `end_reason='five'` vào DB, nên nó xanh kể cả khi
   * production không bao giờ ghi cột đó (đó chính là bug #2). Bài học: test một
   * module đọc dữ liệu mà KHÔNG test bên ghi dữ liệu sẽ luôn xanh.
   *
   * Ở đây ván cuối được tạo bằng `commitMove` thật (5 quân liền), rồi mới hỏi
   * `flagSuspiciousWinStreak`. Nếu `commitMove` quên `end_reason`, chuỗi này
   * đứt và không có cờ nào.
   */
  it('chuỗi thắng đi qua commitMove thật (không INSERT tay) vẫn sinh cờ', async () => {
    const start = Date.parse('2026-12-01T10:00:00.000Z')
    const endedAt = new Date(start)
    // 19 ván "nền" — dựng trực tiếp cho nhanh, đây không phải phần đang kiểm.
    for (let i = 1; i < 20; i += 1) {
      await addGame({ winner: 'black', endedAt: new Date(start + i * 1000) })
    }

    // Ván thứ 20: đi qua `commitMove` thật, có ended_at lùi về `endedAt`.
    const room = await createRoom(ctx.db, {
      mode: 'realtime', ruleSet: 'vn', opening: 'none', boardSize: 15,
      creatorId: P, codeGenerator: () => 900_001,
    })
    const { rows } = await ctx.db.query<{ id: string }>(
      `INSERT INTO games (room_id, black_player, white_player, rule_set, opening_rule,
                          board_size, status, started_at)
       VALUES ($1, $2, $3, 'vn', 'none', 15, 'playing', now()) RETURNING id`,
      [room.id, P, O],
    )
    const gameId = rows[0]?.id ?? ''
    // Đen đi 5 quân liền hàng 7, Trắng xen kẽ — mọi bước qua `commitMove`.
    const blackCols = [3, 4, 5, 6, 7]
    let expected = 0
    for (let i = 0; i < 5; i += 1) {
      await commitMove(ctx.db, {
        gameId, playerId: P, col: blackCols[i] ?? 0, row: 7, expectedMoveCount: expected++,
      })
      if (i < 4) {
        await commitMove(ctx.db, {
          gameId, playerId: O, col: i, row: 0, expectedMoveCount: expected++,
        })
      }
    }
    // `ended_at` do commitMove ghi bằng now(); lùi về cùng cửa sổ 5 phút.
    await ctx.db.query('UPDATE games SET ended_at = $2 WHERE id = $1', [
      gameId, new Date(start + 20_000).toISOString(),
    ])

    const flags = await flagSuspiciousWinStreak(ctx.db, gameId, new Date(start + 20_000))
    expect(flags).toHaveLength(1)
    expect(flags[0]).toMatchObject({ gameId, playerId: P, winStreak: 20 })
  })
})
