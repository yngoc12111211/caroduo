/**
 * Regression: restart WS process ⇒ generator KHÔNG được sinh lại mã 000001...
 * (counter module-level cũ reset về 0 va chạm 5 phòng đầu tiên trong DB ⇒
 * `room_code_exhausted`, "Chơi ngay" hỏng hẳn sau mỗi deploy).
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { migrate } from '../../src/server/db/migrate'
import { ensurePlayer } from '../../src/server/repo/players'
import { createAiGame } from '../../src/server/repo/ai-games'
import { createMatchRoom } from '../../src/server/repo/matches'
import { freshDb, type TestDb } from '../helpers/pglite'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const MIGRATIONS_DIR = path.join(repoRoot, 'db/migrations')
const A = '1a14e45f-ea1b-4c3d-9f2a-1b6c4d8e0a01'
const B = '2b14e45f-ea1b-4c3d-9f2a-1b6c4d8e0a02'

let ctx: TestDb

beforeEach(async () => {
  ctx = await freshDb()
  await migrate(ctx.db, MIGRATIONS_DIR)
  await ensurePlayer(ctx.db, A)
  await ensurePlayer(ctx.db, B)
})

afterEach(async () => ctx.close())

describe('mã phòng sau restart', () => {
  it('DB đã có 000001…000005 ⇒ createAiGame vẫn tạo được phòng mới', async () => {
    for (let i = 1; i <= 5; i += 1) {
      await ctx.db.query(
        `INSERT INTO rooms (code, mode, rule_set, opening_rule, board_size, created_by, status, expires_at)
         VALUES ($1, 'realtime', 'vn', 'none', 15, $2, 'waiting', now() + interval '1 day')`,
        [String(i).padStart(6, '0'), A],
      )
    }
    const game = await createAiGame(ctx.db, { humanId: A, ruleSet: 'vn', boardSize: 15 })
    expect(game.code).toMatch(/^[0-9]{6}$/)
    expect(['000001', '000002', '000003', '000004', '000005']).not.toContain(game.code)
  })

  it('DB đã có 000001…000005 ⇒ createMatchRoom vẫn tạo được phòng mới', async () => {
    for (let i = 1; i <= 5; i += 1) {
      await ctx.db.query(
        `INSERT INTO rooms (code, mode, rule_set, opening_rule, board_size, created_by, status, expires_at)
         VALUES ($1, 'realtime', 'vn', 'none', 15, $2, 'waiting', now() + interval '1 day')`,
        [String(i).padStart(6, '0'), A],
      )
    }
    const match = await createMatchRoom(ctx.db, {
      playerA: A, playerB: B, ruleSet: 'vn', boardSize: 15,
    })
    expect(match.room.code).toMatch(/^[0-9]{6}$/)
    expect(['000001', '000002', '000003', '000004', '000005']).not.toContain(match.room.code)
  })
})
