/**
 * Đấu loạt Bo3/Bo5 — tích hợp repo + schema (PGlite + migration 018).
 *
 * Kịch bản chính:
 *   - tạo phòng Bo3 ⇒ ván 1 đang chơi, tỉ số 0–0;
 *   - ván 1 xong ⇒ phòng VẪN `playing` (mã phòng không bị nhả), ghi sổ từng ván;
 *   - "Ván tiếp theo" ⇒ cùng `series_no`, đổi bên; idempotent;
 *   - ván 2 xong 1–1 ⇒ vẫn giữa loạt;
 *   - ván 3 xong 2–1 ⇒ loạt xong ⇒ phòng `finished`;
 *   - "Đấu lại" sau khi loạt xong ⇒ loạt mới `series_no = 2`;
 *   - phòng giữa loạt đứng im quá `SERIES_IDLE_AFTER_MS` ⇒ bị dọn.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { migrate } from '../../src/server/db/migrate'
import { createRoom, expireStaleRooms, SERIES_IDLE_AFTER_MS } from '../../src/server/repo/rooms'
import { ensurePlayer } from '../../src/server/repo/players'
import { createRematch, rematchStatus } from '../../src/server/repo/rematch'
import { applyGameFinished } from '../../src/server/repo/game-finish'
import { buildRoomView, findRoomForCode } from '../../src/server/repo/room-lookup'
import { freshDb, type TestDb } from '../helpers/pglite'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const MIGRATIONS_DIR = path.join(repoRoot, 'db/migrations')
const A = '11111111-2222-4333-8444-555555555555'
const B = '22222222-3333-4444-8555-666666666666'
const BASE_MS = Date.UTC(2026, 11, 27, 10, 0, 0)

let ctx: TestDb
let seq = 0
let stampSeq = 0

async function makeRoom(bestOf: 1 | 3 | 5 = 3): Promise<{
  code: string
  roomId: string
  gameId: string
}> {
  const room = await createRoom(ctx.db, {
    mode: 'realtime',
    ruleSet: 'vn',
    opening: 'none',
    boardSize: 15,
    bestOf,
    creatorId: A,
    codeGenerator: () => {
      seq = (seq + 1) % 1_000_000
      return seq
    },
  })
  await ctx.db.query("UPDATE rooms SET status = 'playing' WHERE id = $1", [room.id])
  const { rows } = await ctx.db.query<{ id: string }>(
    `INSERT INTO games (room_id, black_player, white_player, rule_set, opening_rule,
                        board_size, status, is_ai, move_log, move_count)
     VALUES ($1, $2, $3, 'vn', 'none', 15, 'playing', false, '', 0)
     RETURNING id`,
    [room.id, A, B],
  )
  const gameId = rows[0]?.id ?? ''
  await stamp(gameId, 0)
  return { code: room.code, roomId: room.id, gameId }
}

/** Đặt mốc thời gian tăng dần + trạng thái ván cho deterministic. */
async function stamp(gameId: string, step: number, status = 'playing'): Promise<void> {
  stampSeq = Math.max(stampSeq, step)
  const started = new Date(BASE_MS + step * 60_000)
  const ended = new Date(BASE_MS + step * 60_000 + 30_000)
  await ctx.db.query(
    `UPDATE games
        SET started_at = $2::timestamptz,
            ended_at = CASE WHEN $3::text = 'playing' THEN NULL ELSE $4::timestamptz END,
            status = $3::text,
            end_reason = CASE WHEN $3::text = 'playing' THEN NULL ELSE 'five' END,
            move_count = CASE WHEN $3::text = 'playing' THEN 0 ELSE 9 END
      WHERE id = $1`,
    [gameId, started, status, ended],
  )
}

async function roomStatus(roomId: string): Promise<string> {
  const { rows } = await ctx.db.query<{ status: string }>(
    'SELECT status FROM rooms WHERE id = $1', [roomId],
  )
  return rows[0]?.status ?? ''
}

async function gameRow(gameId: string): Promise<{
  black_player: string | null
  white_player: string | null
  series_no: number
  status: string
}> {
  const { rows } = await ctx.db.query<{
    black_player: string | null
    white_player: string | null
    series_no: number
    status: string
  }>(
    'SELECT black_player, white_player, series_no, status FROM games WHERE id = $1',
    [gameId],
  )
  if (rows[0] === undefined) throw new Error('game not found')
  return rows[0]
}

beforeEach(async () => {
  ctx = await freshDb()
  await migrate(ctx.db, MIGRATIONS_DIR)
  await ensurePlayer(ctx.db, A)
  await ensurePlayer(ctx.db, B)
  seq = 0
  stampSeq = 0
})

afterEach(async () => ctx.close())

describe('migration 018 — ràng buộc schema', () => {
  it('rooms.best_of chỉ nhận 1/3/5', async () => {
    const room = await createRoom(ctx.db, {
      mode: 'realtime', ruleSet: 'vn', opening: 'none', boardSize: 15,
      creatorId: A, codeGenerator: () => 777001,
    })
    await expect(
      ctx.db.query('UPDATE rooms SET best_of = 2 WHERE id = $1', [room.id]),
    ).rejects.toThrow()
    await expect(
      ctx.db.query('UPDATE rooms SET best_of = 7 WHERE id = $1', [room.id]),
    ).rejects.toThrow()
  })

  it('games.series_no >= 1', async () => {
    const { gameId } = await makeRoom(3)
    await expect(
      ctx.db.query('UPDATE games SET series_no = 0 WHERE id = $1', [gameId]),
    ).rejects.toThrow()
  })

  it('createRoom mặc định best_of = 1; ghi đúng 3/5; findRoomForCode trả bestOf', async () => {
    const plain = await createRoom(ctx.db, {
      mode: 'realtime', ruleSet: 'vn', opening: 'none', boardSize: 15,
      creatorId: A, codeGenerator: () => 777002,
    })
    expect(plain.best_of).toBe(1)
    const bo5 = await createRoom(ctx.db, {
      mode: 'realtime', ruleSet: 'vn', opening: 'none', boardSize: 15,
      bestOf: 5, creatorId: A, codeGenerator: () => 777003,
    })
    expect(bo5.best_of).toBe(5)
    expect(await findRoomForCode(ctx.db, bo5.code)).toMatchObject({ bestOf: 5 })
  })
})

describe('buildRoomView — series theo ván hiện tại', () => {
  it('bestOf=1 ⇒ series null', async () => {
    const { code } = await makeRoom(1)
    const view = await buildRoomView(ctx.db, code)
    expect(view.kind).toBe('playing')
    if (view.kind === 'playing') expect(view.series).toBeNull()
  })

  it('Bo3 ván 1 đang chơi ⇒ playing + series 0–0, Ván 1/3', async () => {
    const { code } = await makeRoom(3)
    const view = await buildRoomView(ctx.db, code)
    expect(view.kind).toBe('playing')
    if (view.kind !== 'playing') return
    expect(view.room.bestOf).toBe(3)
    expect(view.series).toEqual({
      bestOf: 3,
      winsNeeded: 2,
      seriesNo: 1,
      gameNumber: 1,
      gamesPlayed: 0,
      blackWins: 0,
      whiteWins: 0,
      complete: false,
      winner: null,
    })
  })

  it('ván 1 xong ⇒ finished + series chưa complete', async () => {
    const { code, gameId } = await makeRoom(3)
    await stamp(gameId, 1, 'black_win')
    const view = await buildRoomView(ctx.db, code)
    expect(view.kind).toBe('finished')
    if (view.kind !== 'finished') return
    expect(view.series).toMatchObject({
      gameNumber: 1, gamesPlayed: 1, blackWins: 1, whiteWins: 0,
      complete: false, winner: null,
    })
  })
})

describe('Bo3 — vòng đời đủ 3 ván', () => {
  it('giữa loạt phòng vẫn playing, ghi sổ từng ván; hết loạt mới đóng phòng', async () => {
    const { code, roomId, gameId: g1 } = await makeRoom(3)

    // ── Ván 1: A (Đen) thắng ──────────────────────────────────────────────
    await stamp(g1, 1, 'black_win')
    const eff1 = await applyGameFinished(ctx.db, g1, 'black')
    expect(eff1).toMatchObject({ leaderboard: true, wcm: true, roomClosed: false })
    expect(await roomStatus(roomId)).toBe('playing')

    // ── Ván tiếp theo: cùng series_no, đổi bên ────────────────────────────
    const r1 = await createRematch(ctx.db, code, A)
    expect(r1.ok).toBe(true)
    if (!r1.ok) return
    expect(r1.result.created).toBe(true)
    await stamp(r1.result.gameId, 2)
    expect(await gameRow(r1.result.gameId)).toMatchObject({
      black_player: B, white_player: A, series_no: 1, status: 'playing',
    })
    const v2 = await buildRoomView(ctx.db, code)
    expect(v2.kind).toBe('playing')
    if (v2.kind !== 'playing') return
    // Neo = ván 2 (B Đen, A Trắng). A thắng ván 1 ⇒ cộng vào whiteWins.
    expect(v2.series).toMatchObject({
      seriesNo: 1, gameNumber: 2, gamesPlayed: 1, blackWins: 0, whiteWins: 1,
      complete: false,
    })
    expect(await rematchStatus(ctx.db, code, A)).toMatchObject({ status: 'playing' })
    expect(await rematchStatus(ctx.db, code, B)).toMatchObject({ status: 'playing' })

    // Bấm lần nữa (idempotent) ⇒ vẫn ván 2.
    const r1again = await createRematch(ctx.db, code, B)
    expect(r1again.ok).toBe(true)
    if (!r1again.ok) return
    expect(r1again.result).toMatchObject({ created: false, gameId: r1.result.gameId })

    // ── Ván 2: B (Đen) thắng ⇒ 1–1 ────────────────────────────────────────
    await stamp(r1.result.gameId, 2, 'black_win')
    const eff2 = await applyGameFinished(ctx.db, r1.result.gameId, 'black')
    expect(eff2).toMatchObject({ roomClosed: false })
    expect(await roomStatus(roomId)).toBe('playing')
    const vMid = await buildRoomView(ctx.db, code)
    expect(vMid.kind).toBe('finished')
    if (vMid.kind !== 'finished') return
    expect(vMid.series).toMatchObject({
      gameNumber: 2, gamesPlayed: 2, blackWins: 1, whiteWins: 1, complete: false,
    })

    // ── Ván 3: đổi bên lần nữa (A Đen, B Trắng), cùng series_no ───────────
    const r2 = await createRematch(ctx.db, code, B)
    expect(r2.ok).toBe(true)
    if (!r2.ok) return
    expect(await gameRow(r2.result.gameId)).toMatchObject({
      black_player: A, white_player: B, series_no: 1,
    })
    await stamp(r2.result.gameId, 3, 'black_win')
    const eff3 = await applyGameFinished(ctx.db, r2.result.gameId, 'black')
    expect(eff3).toMatchObject({ roomClosed: true })
    expect(await roomStatus(roomId)).toBe('finished')

    const vEnd = await buildRoomView(ctx.db, code)
    expect(vEnd.kind).toBe('finished')
    if (vEnd.kind !== 'finished') return
    // Neo = ván 3 (A Đen, B Trắng): A thắng ván 1 + 3, B thắng ván 2 ⇒ 2–1.
    expect(vEnd.series).toMatchObject({
      seriesNo: 1, gameNumber: 3, gamesPlayed: 3,
      blackWins: 2, whiteWins: 1, complete: true, winner: 'black',
    })

    // ── "Đấu lại" sau khi loạt xong ⇒ loạt MỚI series_no = 2 ──────────────
    const r3 = await createRematch(ctx.db, code, A)
    expect(r3.ok).toBe(true)
    if (!r3.ok) return
    await stamp(r3.result.gameId, 4)
    expect(await gameRow(r3.result.gameId)).toMatchObject({
      black_player: B, white_player: A, series_no: 2,
    })
    expect(await roomStatus(roomId)).toBe('playing')
    const vNew = await buildRoomView(ctx.db, code)
    expect(vNew.kind).toBe('playing')
    if (vNew.kind !== 'playing') return
    expect(vNew.series).toMatchObject({
      seriesNo: 2, gameNumber: 1, gamesPlayed: 0, blackWins: 0, whiteWins: 0,
      complete: false, winner: null,
    })
  })
})

describe('Bo5', () => {
  it('cần 3 ván thắng; 2–0 chưa xong, 3–0 xong', async () => {
    const { code, roomId, gameId: g1 } = await makeRoom(5)
    await stamp(g1, 1, 'black_win')
    expect((await applyGameFinished(ctx.db, g1, 'black')).roomClosed).toBe(false)

    const r1 = await createRematch(ctx.db, code, A)
    if (!r1.ok) throw new Error('rematch 1 failed')
    // Ván 2 đổi bên: A là Trắng ⇒ A thắng bằng white_win.
    await stamp(r1.result.gameId, 2, 'white_win')
    expect((await applyGameFinished(ctx.db, r1.result.gameId, 'white')).roomClosed).toBe(false)
    expect(await roomStatus(roomId)).toBe('playing')
    const mid = await buildRoomView(ctx.db, code)
    if (mid.kind !== 'finished') throw new Error('expected finished view')
    expect(mid.series).toMatchObject({ gamesPlayed: 2, complete: false })

    const r2 = await createRematch(ctx.db, code, A)
    if (!r2.ok) throw new Error('rematch 2 failed')
    await stamp(r2.result.gameId, 3, 'black_win') // A lại là Đen
    expect((await applyGameFinished(ctx.db, r2.result.gameId, 'black')).roomClosed).toBe(true)
    const end = await buildRoomView(ctx.db, code)
    if (end.kind !== 'finished') throw new Error('expected finished view')
    expect(end.series).toMatchObject({
      bestOf: 5, winsNeeded: 3, gamesPlayed: 3, blackWins: 3, whiteWins: 0,
      complete: true, winner: 'black',
    })
  })

  it('đủ 5 ván toàn hòa ⇒ hòa loạt, chỉ đóng phòng ở ván 5', async () => {
    const { code, roomId, gameId: g1 } = await makeRoom(5)
    let gameId = g1
    for (let n = 1; n <= 5; n += 1) {
      await stamp(gameId, n, 'draw')
      const eff = await applyGameFinished(ctx.db, gameId, 'draw')
      expect(eff.roomClosed).toBe(n === 5)
      expect(await roomStatus(roomId)).toBe(n === 5 ? 'finished' : 'playing')
      if (n < 5) {
        const r = await createRematch(ctx.db, code, n % 2 === 1 ? A : B)
        if (!r.ok) throw new Error(`rematch ${n} failed`)
        gameId = r.result.gameId
      }
    }
    const end = await buildRoomView(ctx.db, code)
    if (end.kind !== 'finished') throw new Error('expected finished view')
    expect(end.series).toMatchObject({
      gamesPlayed: 5, complete: true, winner: 'draw',
    })
  })
})

describe('bestOf=1 — hành vi cũ giữ nguyên', () => {
  it('đấu lại luôn series_no = 1 và đóng phòng ngay ván đầu', async () => {
    const { code, roomId, gameId: g1 } = await makeRoom(1)
    await stamp(g1, 1, 'black_win')
    expect((await applyGameFinished(ctx.db, g1, 'black')).roomClosed).toBe(true)
    expect(await roomStatus(roomId)).toBe('finished')

    const r = await createRematch(ctx.db, code, A)
    if (!r.ok) throw new Error('rematch failed')
    await stamp(r.result.gameId, 2)
    expect(await gameRow(r.result.gameId)).toMatchObject({ series_no: 1 })
    const view = await buildRoomView(ctx.db, code)
    if (view.kind !== 'playing') throw new Error('expected playing view')
    expect(view.series).toBeNull()
  })
})

describe('dọn phòng đấu loạt đứng im giữa hai ván', () => {
  it('ván cuối xong quá SERIES_IDLE_AFTER_MS ⇒ đóng phòng để nhả mã', async () => {
    const { code, roomId, gameId } = await makeRoom(3)
    await stamp(gameId, 1, 'black_win')
    await applyGameFinished(ctx.db, gameId, 'black')
    expect(await roomStatus(roomId)).toBe('playing')

    // Chưa quá ngưỡng ⇒ không đụng.
    const endedMs = BASE_MS + 1 * 60_000 + 30_000
    const early = await expireStaleRooms(ctx.db, new Date(endedMs + SERIES_IDLE_AFTER_MS - 60_000))
    expect(early.expired).toBe(0)
    expect(await roomStatus(roomId)).toBe('playing')

    // Quá ngưỡng ⇒ đóng phòng.
    const late = await expireStaleRooms(ctx.db, new Date(endedMs + SERIES_IDLE_AFTER_MS + 60_000))
    expect(late.expired).toBe(1)
    expect(await roomStatus(roomId)).toBe('finished')

    // Phòng đã đóng nhưng người chơi vẫn bấm "Ván tiếp theo" được (mở lại + cùng loạt).
    const r = await createRematch(ctx.db, code, A)
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(await roomStatus(roomId)).toBe('playing')
    await stamp(r.result.gameId, 2)
    expect(await gameRow(r.result.gameId)).toMatchObject({ series_no: 1 })
  })
})
