/**
 * Migration 014 — backfill phòng cũ + `end_reason` cũ.
 *
 * ── Vì sao cần test riêng ─────────────────────────────────────────────────
 * Migration này chạy trên DB THẬT đã có dữ liệu. Nếu điều kiện sai, nó đóng
 * những phòng người đang chơi (`rooms.status='playing'` + ván `playing`) ⇒
 * người chơi giữa ván thấy banner "phòng đã kết thúc". Không có test nào khác
 * phủ nhánh này vì PGlite `freshDb()` luôn bắt đầu rỗng.
 *
 * Ở đây dựng sẵn dữ liệu ở trạng thái "trước migration" rồi apply 014.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import path from 'node:path'
import fs from 'node:fs'
import os from 'node:os'
import { fileURLToPath } from 'node:url'

import { migrate } from '../../src/server/db/migrate'
import { ensurePlayer } from '../../src/server/repo/players'
import { freshDb, type TestDb } from '../helpers/pglite'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const MIGRATIONS_DIR = path.join(repoRoot, 'db/migrations')
const A = '8f14e45f-ea1b-4c3d-9f2a-1b6c4d8e0a11'
const B = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee'

let ctx: TestDb
let seq = 0

interface Seeded {
  readonly roomId: string
  readonly gameId: string
}

/**
 * Dựng một phòng + một ván với status cho trước, KHÔNG qua code mới.
 *
 * ── Vì sao dùng SQL thô thay `createRoom` (sửa 2026-12-04) ─────────────────
 * Test này cố tình chạy trên schema "TRƯỚC migration 015", nên `createRoom`
 * hiện tại (INSERT có cột `created_via`) sẽ nổ `column does not exist` — đúng
 * như mong đợi của một DB cũ. Seed thẳng bằng SQL, chỉ dùng cột có từ 001.
 */
async function seedRoomWithGame(
  roomStatus: 'waiting' | 'playing' | 'finished',
  gameStatus: 'playing' | 'black_win' | 'white_win' | 'draw' | 'abandoned',
  endReason: string | null = null,
): Promise<Seeded> {
  const { rows: roomRows } = await ctx.db.query<{ id: string }>(
    `INSERT INTO rooms (code, mode, rule_set, opening_rule, board_size, created_by)
     VALUES (lpad(($1)::text, 6, '0'), 'realtime', 'vn', 'none', 15, $2)
     RETURNING id`,
    [600_000 + ++seq, A],
  )
  const roomId = roomRows[0]?.id ?? ''
  const { rows } = await ctx.db.query<{ id: string }>(
    `INSERT INTO games (room_id, black_player, white_player, rule_set, opening_rule,
                        board_size, status, started_at, ended_at, end_reason)
     VALUES ($1, $2, $3, 'vn', 'none', 15, $4, now(),
             CASE WHEN $4 = 'playing' THEN NULL ELSE now() END, $5)
     RETURNING id`,
    [roomId, A, B, gameStatus, endReason],
  )
  await ctx.db.query('UPDATE rooms SET status = $2 WHERE id = $1', [roomId, roomStatus])
  return { roomId, gameId: rows[0]?.id ?? '' }
}

async function roomStatus(roomId: string): Promise<string> {
  const { rows } = await ctx.db.query<{ status: string }>(
    'SELECT status FROM rooms WHERE id = $1', [roomId],
  )
  return rows[0]?.status ?? ''
}

async function endReason(gameId: string): Promise<string | null> {
  const { rows } = await ctx.db.query<{ end_reason: string | null }>(
    'SELECT end_reason FROM games WHERE id = $1', [gameId],
  )
  return rows[0]?.end_reason ?? null
}

/** Chạy riêng file 014 (các migration trước đã apply trong beforeEach). */
async function apply014(): Promise<void> {
  const sql = fs.readFileSync(
    path.join(MIGRATIONS_DIR, '014_rooms_finished_backfill.sql'), 'utf8',
  )
  await ctx.db.exec(sql)
}

beforeEach(async () => {
  ctx = await freshDb()
  // Apply tới 013 trước, để dựng dữ liệu "trước migration".
  const all = fs.readdirSync(MIGRATIONS_DIR).filter((f) => f.endsWith('.sql')).sort()
  const upTo013 = all.filter((f) => f < '014')
  // Thư mục tạm trong `os.tmpdir()`, KHÔNG trong repo: tên cố định ở repo root
  // sẽ (a) để lại rác trong `git status` nếu tiến trình bị kill giữa chừng, và
  // (b) đụng nhau khi hai lượt test chạy song song.
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'caroduo-migrations-013-'))
  for (const f of upTo013) {
    fs.copyFileSync(path.join(MIGRATIONS_DIR, f), path.join(tmpDir, f))
  }
  await migrate(ctx.db, tmpDir)
  fs.rmSync(tmpDir, { recursive: true, force: true })
  for (const id of [A, B]) await ensurePlayer(ctx.db, id)
})

afterEach(async () => {
  await ctx.close()
})

describe('014 — đóng phòng cũ mà ván đã xong', () => {
  it('phòng playing + ván black_win ⇒ finished (nhả mã)', async () => {
    const { roomId } = await seedRoomWithGame('playing', 'black_win')
    await apply014()
    expect(await roomStatus(roomId)).toBe('finished')
  })

  it('phòng playing + ván draw ⇒ finished', async () => {
    const { roomId } = await seedRoomWithGame('playing', 'draw')
    await apply014()
    expect(await roomStatus(roomId)).toBe('finished')
  })

  it('phòng playing + ván abandoned ⇒ finished', async () => {
    const { roomId } = await seedRoomWithGame('playing', 'abandoned')
    await apply014()
    expect(await roomStatus(roomId)).toBe('finished')
  })

  it('phòng playing + ván ĐANG chơi ⇒ KHÔNG đóng (người chơi giữa ván)', async () => {
    const { roomId } = await seedRoomWithGame('playing', 'playing')
    await apply014()
    expect(await roomStatus(roomId)).toBe('playing')
  })

  it('phòng playing có ván xong NHƯNG cũng có ván đang chơi ⇒ KHÔNG đóng', async () => {
    // Đấu lại tạo ván mới: ván cũ black_win + ván mới playing cùng phòng.
    const { roomId } = await seedRoomWithGame('playing', 'black_win')
    await ctx.db.query(
      `INSERT INTO games (room_id, black_player, white_player, rule_set, opening_rule,
                          board_size, status, started_at)
       VALUES ($1, $2, $3, 'vn', 'none', 15, 'playing', now())`,
      [roomId, B, A],
    )
    await apply014()
    expect(await roomStatus(roomId)).toBe('playing')
  })

  it('phòng waiting không có ván ⇒ để expireStaleRooms xử lý, không đụng', async () => {
    const { rows } = await ctx.db.query<{ id: string }>(
      `INSERT INTO rooms (code, mode, rule_set, opening_rule, board_size, created_by)
       VALUES ('600999', 'realtime', 'vn', 'none', 15, $1) RETURNING id`,
      [A],
    )
    await apply014()
    expect(await roomStatus(rows[0]?.id ?? '')).toBe('waiting')
  })

  it('phòng đã finished ⇒ giữ nguyên', async () => {
    const { roomId } = await seedRoomWithGame('finished', 'black_win')
    await apply014()
    expect(await roomStatus(roomId)).toBe('finished')
  })
})

describe('014 — điền end_reason còn thiếu', () => {
  it('black_win + NULL ⇒ five', async () => {
    const { gameId } = await seedRoomWithGame('playing', 'black_win', null)
    await apply014()
    expect(await endReason(gameId)).toBe('five')
  })

  it('white_win + NULL ⇒ five', async () => {
    const { gameId } = await seedRoomWithGame('playing', 'white_win', null)
    await apply014()
    expect(await endReason(gameId)).toBe('five')
  })

  it('draw + NULL ⇒ draw', async () => {
    const { gameId } = await seedRoomWithGame('playing', 'draw', null)
    await apply014()
    expect(await endReason(gameId)).toBe('draw')
  })

  it('đã có disconnect ⇒ KHÔNG ghi đè (mất phân biệt thắng do rớt)', async () => {
    const { gameId } = await seedRoomWithGame('playing', 'black_win', 'disconnect')
    await apply014()
    expect(await endReason(gameId)).toBe('disconnect')
  })

  it('ván còn chơi ⇒ giữ NULL', async () => {
    const { gameId } = await seedRoomWithGame('playing', 'playing')
    await apply014()
    expect(await endReason(gameId)).toBeNull()
  })

  it('abandoned + NULL ⇒ giữ NULL (chưa có lý do cụ thể)', async () => {
    const { gameId } = await seedRoomWithGame('playing', 'abandoned', null)
    await apply014()
    expect(await endReason(gameId)).toBeNull()
  })
})

describe('014 — chạy 2 lần không đổi gì', () => {
  it('idempotent', async () => {
    const { roomId, gameId } = await seedRoomWithGame('playing', 'black_win')
    await apply014()
    await apply014()
    expect(await roomStatus(roomId)).toBe('finished')
    expect(await endReason(gameId)).toBe('five')
  })
})
