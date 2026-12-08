/**
 * Story 7-5 — rewarded ads core (F-16 AC2/AC3/AC4/AC5) trên PGlite.
 * Không phụ thuộc ad network: chỉ kiểm giao thức server reward → hint.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { migrate } from '../../src/server/db/migrate'
import { ensurePlayer } from '../../src/server/repo/players'
import { createRoom } from '../../src/server/repo/rooms'
import {
  consumeReward,
  hashToken,
  issueReward,
  rewardStatus,
} from '../../src/server/repo/ad-rewards'
import { hintForFinishedGame } from '../../src/server/repo/ad-hints'
import { AD_DAILY_CAP } from '../../src/shared/ads'
import { freshDb, type TestDb } from '../helpers/pglite'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const MIGRATIONS_DIR = path.join(repoRoot, 'db/migrations')
const P = '11111111-2222-4333-8444-555555555555'

let ctx: TestDb
let seq = 0

async function makeFinishedRoom(): Promise<string> {
  const room = await createRoom(ctx.db, {
    mode: 'correspondence', ruleSet: 'vn', opening: 'none', boardSize: 15,
    creatorId: P, codeGenerator: () => ++seq % 1_000_000,
  })
  const moveLog = 'D08C08E08I08F08A01G08B01H08'
  await ctx.db.query(
    `INSERT INTO games (room_id, black_player, white_player, rule_set, opening_rule,
                        board_size, move_log, move_count, status, ended_at)
     VALUES ($1, $2, NULL, 'vn', 'none', 15, $3, 9, 'black_win', now())`,
    [room.id, P, moveLog],
  )
  return room.code
}

beforeEach(async () => {
  ctx = await freshDb()
  await migrate(ctx.db, MIGRATIONS_DIR)
  await ensurePlayer(ctx.db, P)
  seq = 0
})

afterEach(async () => ctx.close())

describe('7-5 AC2/AC4 — cấp token có cap, dùng một lần', () => {
  it('provider tắt ⇒ KHÔNG cấp token, báo đúng `disabled` không phải `cap`', async () => {
    const r = await issueReward(ctx.db, P, { enabled: false, token: 'fixed-token' })
    expect(r.ok).toBe(false)
    expect(r.token).toBeUndefined()
    // `disabled` = tính năng chưa bật; `cap` = hết lượt hôm nay. Hai chuyện khác
    // nhau, gộp lại làm UI/log hiểu sai.
    expect(r.error).toBe('disabled')
    expect(r.remaining).toBeUndefined()
    expect((await rewardStatus(ctx.db, P)).remaining).toBe(AD_DAILY_CAP)
  })

  it('cấp tối đa 3 token/ngày, lần thứ 4 bị chặn', async () => {
    for (let i = 0; i < AD_DAILY_CAP; i += 1) {
      const r = await issueReward(ctx.db, P, { enabled: true, token: `token-${i}` })
      expect(r.ok).toBe(true)
      expect(r.remaining).toBe(AD_DAILY_CAP - i - 1)
    }
    const over = await issueReward(ctx.db, P, { enabled: true, token: 'token-over' })
    expect(over.ok).toBe(false)
    expect(over.error).toBe('cap')
    expect((await rewardStatus(ctx.db, P)).remaining).toBe(0)
  })

  it('nhiều request cấp token cùng lúc ⇒ KHÔNG vượt cap 3 (row lock)', async () => {
    const results = await Promise.all(
      Array.from({ length: 8 }, (_, i) =>
        issueReward(ctx.db, P, { enabled: true, token: `race-token-${i}` }),
      ),
    )
    expect(results.filter((r) => r.ok)).toHaveLength(AD_DAILY_CAP)
    expect(results.filter((r) => r.error === 'cap')).toHaveLength(8 - AD_DAILY_CAP)
    expect((await rewardStatus(ctx.db, P)).remaining).toBe(0)
  })

  it('token chỉ đổi được 1 lần, sai player không đổi được', async () => {
    const issued = await issueReward(ctx.db, P, { enabled: true, token: 'abc' })
    expect(issued.ok).toBe(true)
    const room = await createRoom(ctx.db, {
      mode: 'correspondence', ruleSet: 'vn', opening: 'none', boardSize: 15,
      creatorId: P, codeGenerator: () => ++seq % 1_000_000,
    })
    const { rows } = await ctx.db.query<{ id: string }>(
      `INSERT INTO games (room_id, black_player, white_player, rule_set, opening_rule, board_size)
       VALUES ($1, $2, NULL, 'vn', 'none', 15) RETURNING id`,
      [room.id, P],
    )
    const gameId = rows[0]?.id ?? ''
    expect(await consumeReward(ctx.db, P, 'abc', gameId)).toBe(true)
    expect(await consumeReward(ctx.db, P, 'abc', gameId)).toBe(false)
    expect(await consumeReward(ctx.db, P, 'wrong', gameId)).toBe(false)
  })

  it('DB chỉ lưu hash, KHÔNG lưu token plain', async () => {
    await issueReward(ctx.db, P, { enabled: true, token: 'secret-token-xyz' })
    const { rows } = await ctx.db.query<{ token_hash: string }>('SELECT token_hash FROM ad_rewards')
    expect(rows[0]?.token_hash).toBe(hashToken('secret-token-xyz'))
    expect(rows[0]?.token_hash).not.toContain('secret-token-xyz')
  })
})

describe('7-5 AC5 — NFR-C2 người dưới 18', () => {
  it('khai báo is_minor ⇒ từ chối phát reward', async () => {
    await ctx.db.query('INSERT INTO consents (player_id, is_minor) VALUES ($1, true)', [P])
    const r = await issueReward(ctx.db, P, { enabled: true, token: 'minor-token' })
    expect(r.ok).toBe(false)
    expect(r.error).toBe('minor')
    expect((await rewardStatus(ctx.db, P)).minor).toBe(true)
  })
})

describe('7-5 AC2 — đổi token lấy gợi ý nước đi', () => {
  // Hồi quy E2E: `chooseMove` trả null khi state đã kết thúc. Phải replay
  // thế cờ TRƯỚC nước cuối thì mới có gợi ý (bug phát hiện qua e2e-ads).
  it('ván đã kết thúc ⇒ gợi ý từ thế trước nước cuối, không lộ UUID', async () => {
    const code = await makeFinishedRoom()
    const found = await hintForFinishedGame(ctx.db, code)
    expect(found).not.toBeNull()
    expect(found?.result.ok).toBe(true)
    const notation = found?.result.hint?.notation ?? ''
    expect(notation).toMatch(/^[A-O](0[1-9]|1[0-5])$/)
    expect(notation).not.toContain(P)
  })

  it('ván đang chơi ⇒ KHÔNG phát hint (không trợ giúp trong ván)', async () => {
    const room = await createRoom(ctx.db, {
      mode: 'correspondence', ruleSet: 'vn', opening: 'none', boardSize: 15,
      creatorId: P, codeGenerator: () => ++seq % 1_000_000,
    })
    await ctx.db.query(
      `INSERT INTO games (room_id, black_player, white_player, rule_set, opening_rule, board_size)
       VALUES ($1, $2, NULL, 'vn', 'none', 15)`,
      [room.id, P],
    )
    const found = await hintForFinishedGame(ctx.db, room.code)
    expect(found?.result.error).toBe('not_finished')
  })

  it('phòng không tồn tại ⇒ null', async () => {
    expect(await hintForFinishedGame(ctx.db, '000000')).toBeNull()
  })

  it('người không tham gia ván ⇒ KHÔNG được hint (kể cả có token riêng)', async () => {
    const code = await makeFinishedRoom()
    const outsider = '22222222-3333-4444-8555-666666666666'
    await ensurePlayer(ctx.db, outsider)
    const found = await hintForFinishedGame(ctx.db, code, outsider)
    expect(found?.result.error).toBe('not_a_player')
    expect(found?.result.hint).toBeUndefined()
  })

  it('người tham gia ván ⇒ được hint', async () => {
    const code = await makeFinishedRoom()
    const found = await hintForFinishedGame(ctx.db, code, P)
    expect(found?.result.ok).toBe(true)
  })
})
