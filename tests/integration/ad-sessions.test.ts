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
  deriveRewardToken,
  openRewardSession,
  purgeExpiredSessions,
  tokenForSession,
} from '../../src/server/repo/ad-sessions'
import { consumeReward } from '../../src/server/repo/ad-rewards'
import { AD_SESSION_TTL_MS } from '../../src/shared/ads'
import { freshDb, type TestDb } from '../helpers/pglite'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const MIGRATIONS_DIR = path.join(repoRoot, 'db/migrations')
const P = '22222222-3333-4444-8555-666666666666'
const SECRET = 'test-secret-at-least-32-bytes-long-caroduo-2026'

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
    expect(await tokenForSession(ctx.db, P, s.sessionId, SECRET)).toBeNull()
  })

  it('SSV callback cấp reward 1 lần; retry KHÔNG cấp lần 2', async () => {
    const s = await openRewardSession(ctx.db, P, false)
    const first = await completeSsvSession(ctx.db, s.sessionId, SECRET)
    expect(first.ok).toBe(true)
    expect(first.token).toBe(deriveRewardToken(s.sessionId, SECRET))
    expect(await tokenForSession(ctx.db, P, s.sessionId, SECRET)).toBe(first.token)

    const retry = await completeSsvSession(ctx.db, s.sessionId, SECRET)
    expect(retry.ok).toBe(false)
    expect(retry.error).toBe('already_done')
    // Retry trả CÙNG token (derive) — không cấp reward mới.
    expect(retry.token).toBe(first.token)

    // Token thật đổi được hint, token giả thì không.
    const { rows } = await ctx.db.query<{ id: string }>(
      `INSERT INTO games (room_id, black_player, white_player, rule_set, opening_rule, board_size)
       VALUES (NULL, $1, NULL, 'vn', 'none', 15) RETURNING id`,
      [P],
    )
    const gameId = rows[0]?.id ?? ''
    expect(await consumeReward(ctx.db, P, first.token ?? '', gameId)).toBe(true)
    expect(await consumeReward(ctx.db, P, 'another-token', gameId)).toBe(false)
  })

  it('DB KHÔNG lưu token plaintext — chỉ hash + cờ reward_issued', async () => {
    const s = await openRewardSession(ctx.db, P, false)
    const result = await completeSsvSession(ctx.db, s.sessionId, SECRET)
    const token = result.token ?? ''

    const sessions = await ctx.db.query<Record<string, unknown>>(
      'SELECT * FROM ad_reward_sessions',
    )
    expect(JSON.stringify(sessions.rows)).not.toContain(token)

    const rewards = await ctx.db.query<{ token_hash: string }>('SELECT token_hash FROM ad_rewards')
    expect(rewards.rows[0]?.token_hash).not.toBe(token)
    expect(rewards.rows[0]?.token_hash).toMatch(/^[0-9a-f]{64}$/)
  })

  it('nhiều callback cùng lúc ⇒ CHỈ 1 reward, 1 row reward (row lock)', async () => {
    const s = await openRewardSession(ctx.db, P, false)
    const results = await Promise.all(
      Array.from({ length: 5 }, () => completeSsvSession(ctx.db, s.sessionId, SECRET)),
    )
    expect(results.filter((r) => r.ok)).toHaveLength(1)
    expect(results.filter((r) => r.error === 'already_done')).toHaveLength(4)

    const { rows } = await ctx.db.query<{ count: number }>(
      `SELECT count(*)::int AS count FROM ad_rewards WHERE player_id = $1`,
      [P],
    )
    expect(rows[0]?.count).toBe(1)
  })

  it('session không tồn tại ⇒ không cấp reward', async () => {
    expect((await completeSsvSession(ctx.db, 'no-such-session', SECRET)).error).toBe('not_found')
  })

  it('người khai báo minor ⇒ SSV vẫn không cấp reward (NFR-C2)', async () => {
    await ctx.db.query('INSERT INTO consents (player_id, is_minor) VALUES ($1, true)', [P])
    const s = await openRewardSession(ctx.db, P, true)
    const result = await completeSsvSession(ctx.db, s.sessionId, SECRET)
    expect(result.ok).toBe(false)
    expect(result.error).toBe('minor')
    expect(await tokenForSession(ctx.db, P, s.sessionId, SECRET)).toBeNull()
  })

  it('vượt cap 3 reward/ngày ⇒ session đánh dấu xong nhưng không cấp token', async () => {
    for (let i = 0; i < 3; i += 1) {
      const s = await openRewardSession(ctx.db, P, false)
      const r = await completeSsvSession(ctx.db, s.sessionId, SECRET)
      expect(r.ok).toBe(true)
    }
    const over = await openRewardSession(ctx.db, P, false)
    expect(over.remaining).toBe(0)
    expect((await completeSsvSession(ctx.db, over.sessionId, SECRET)).error).toBe('cap')
    expect(await tokenForSession(ctx.db, P, over.sessionId, SECRET)).toBeNull()
  })

  it('session quá hạn ⇒ không cấp reward', async () => {
    const s = await openRewardSession(ctx.db, P, false)
    await ctx.db.query(
      `UPDATE ad_reward_sessions
          SET created_at = now() - ($2::int * interval '1 millisecond')
        WHERE session_id = $1`,
      [s.sessionId, AD_SESSION_TTL_MS + 1000],
    )
    expect((await completeSsvSession(ctx.db, s.sessionId, SECRET)).error).toBe('expired')
  })

  it('purgeExpiredSessions chỉ xoá session CHƯA xong và quá hạn', async () => {
    const fresh = await openRewardSession(ctx.db, P, false)
    const stale = await openRewardSession(ctx.db, P, false)
    await ctx.db.query(
      `UPDATE ad_reward_sessions
          SET created_at = now() - ($2::int * interval '1 millisecond')
        WHERE session_id = $1`,
      [stale.sessionId, AD_SESSION_TTL_MS + 1000],
    )
    expect(await purgeExpiredSessions(ctx.db)).toBe(1)

    const { rows } = await ctx.db.query<{ session_id: string }>(
      'SELECT session_id FROM ad_reward_sessions',
    )
    expect(rows.map((r) => r.session_id)).toEqual([fresh.sessionId])
  })
})
