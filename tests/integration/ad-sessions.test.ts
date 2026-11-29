/**
 * AQ3 — reward session + SSV completion trên PGlite.
 * Không phụ thuộc GPT hay Google thật — chỉ kiểm giao thức server.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { migrate } from '../../src/server/db/migrate'
import { ensurePlayer } from '../../src/server/repo/players'
import {
  completeSsvSession,
  openRewardSession,
  tokenForSession,
} from '../../src/server/repo/ad-sessions'
import { consumeReward } from '../../src/server/repo/ad-rewards'
import { freshDb, type TestDb } from '../helpers/pglite'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const MIGRATIONS_DIR = path.join(repoRoot, 'db/migrations')
const P = '22222222-3333-4444-8555-666666666666'

let ctx: TestDb

beforeEach(async () => {
  ctx = await freshDb()
  await migrate(ctx.db, MIGRATIONS_DIR)
  await ensurePlayer(ctx.db, P)
})

afterEach(async () => ctx.close())

describe('reward session', () => {
  it('mở session trả tfat=0 cho người lớn, tfat=2 (TEEN) cho minor', async () => {
    const adult = await openRewardSession(ctx.db, P, false)
    expect(adult.tfat).toBe(0)
    expect(adult.sessionId).toMatch(/^[A-Za-z0-9_-]{43}$/)

    const minor = await openRewardSession(ctx.db, P, true)
    expect(minor.tfat).toBe(2)
  })

  it('trước SSV callback ⇒ KHÔNG có token', async () => {
    const s = await openRewardSession(ctx.db, P, false)
    expect(await tokenForSession(ctx.db, P, s.sessionId)).toBeNull()
  })

  it('SSV callback phát token 1 lần; retry KHÔNG phát token thứ 2', async () => {
    const s = await openRewardSession(ctx.db, P, false)
    const first = await completeSsvSession(ctx.db, s.sessionId, 'reward-token-1')
    expect(first.ok).toBe(true)
    expect(first.token).toBe('reward-token-1')
    expect(await tokenForSession(ctx.db, P, s.sessionId)).toBe('reward-token-1')

    const retry = await completeSsvSession(ctx.db, s.sessionId, 'another-token')
    expect(retry.ok).toBe(false)
    expect(retry.error).toBe('already_done')
    expect(await tokenForSession(ctx.db, P, s.sessionId)).toBe('reward-token-1')

    // Token thật đổi được hint, token giả thì không.
    const game = '33333333-4444-4555-8666-777777777777'
    const { rows } = await ctx.db.query<{ id: string }>(
      `INSERT INTO games (room_id, black_player, white_player, rule_set, opening_rule, board_size)
       VALUES (NULL, $1, NULL, 'vn', 'none', 15) RETURNING id`,
      [P],
    )
    expect(await consumeReward(ctx.db, P, 'reward-token-1', rows[0]?.id ?? '')).toBe(true)
    expect(await consumeReward(ctx.db, P, 'another-token', rows[0]?.id ?? '')).toBe(false)
  })

  it('nhiều callback cùng lúc ⇒ CHỈ 1 token, 1 row reward (row lock)', async () => {
    const s = await openRewardSession(ctx.db, P, false)
    const results = await Promise.all(
      Array.from({ length: 5 }, (_, i) =>
        completeSsvSession(ctx.db, s.sessionId, `concurrent-token-${i}`),
      ),
    )
    expect(results.filter((r) => r.ok)).toHaveLength(1)
    expect(results.filter((r) => r.error === 'already_done')).toHaveLength(4)

    const { rows } = await ctx.db.query<{ count: number }>(
      `SELECT count(*)::int AS count FROM ad_rewards WHERE player_id = $1`,
      [P],
    )
    expect(rows[0]?.count).toBe(1)
    expect(await tokenForSession(ctx.db, P, s.sessionId)).toBe(
      results.find((r) => r.ok)?.token ?? null,
    )
  })

  it('session không tồn tại ⇒ không phát token', async () => {
    expect((await completeSsvSession(ctx.db, 'no-such-session', 'x')).error).toBe('not_found')
  })

  it('người khai báo minor ⇒ SSV vẫn không phát reward (NFR-C2)', async () => {
    await ctx.db.query('INSERT INTO consents (player_id, is_minor) VALUES ($1, true)', [P])
    const s = await openRewardSession(ctx.db, P, true)
    const result = await completeSsvSession(ctx.db, s.sessionId, 'minor-token')
    expect(result.ok).toBe(false)
    expect(result.error).toBe('minor')
    expect(await tokenForSession(ctx.db, P, s.sessionId)).toBeNull()
  })

  it('vượt cap 3 reward/ngày ⇒ SSV đánh dấu xong nhưng không phát token', async () => {
    for (let i = 0; i < 3; i += 1) {
      const s = await openRewardSession(ctx.db, P, false)
      const r = await completeSsvSession(ctx.db, s.sessionId, `token-${i}`)
      expect(r.ok).toBe(true)
    }
    const over = await openRewardSession(ctx.db, P, false)
    expect(over.remaining).toBe(0)
    expect((await completeSsvSession(ctx.db, over.sessionId, 'over')).error).toBe('cap')
    expect(await tokenForSession(ctx.db, P, over.sessionId)).toBeNull()
  })
})
