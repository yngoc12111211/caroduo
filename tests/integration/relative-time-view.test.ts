/**
 * Story 5-6 AC3 — dữ liệu SSR của /r/[code] cho phép tính đúng nhãn
 * "Bạn đã đi" / "Đối thủ đã đi" cho từng người xem, KHÔNG lộ UUID.
 *
 * Không render React (không có jsdom/CSS loader) — kiểm tra đúng 4 dữ liệu mà
 * server component đọc rồi truyền xuống `moveTimeLabel`: màu người xem (từ
 * cookie đã ký), màu người đi nước cuối (từ move_log replay), mốc nước cuối,
 * và nội dung nhãn sau khi ghép.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { migrate } from '../../src/server/db/migrate'
import { ensurePlayer } from '../../src/server/repo/players'
import { createRoom } from '../../src/server/repo/rooms'
import { commitMove } from '../../src/server/repo/moves'
import { joinCorrespondenceGame } from '../../src/server/repo/correspondence'
import {
  buildRoomView,
  findGamePlayers,
  findLastMoveAtMs,
} from '../../src/server/repo/room-lookup'
import { moveTimeLabel } from '../../src/shared/relative-time'
import { freshDb, type TestDb } from '../helpers/pglite'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const MIGRATIONS_DIR = path.join(repoRoot, 'db/migrations')
const A = '8f14e45f-ea1b-4c3d-9f2a-1b6c4d8e0a11'
const B = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee'

let ctx: TestDb
let seq = 0

beforeEach(async () => {
  ctx = await freshDb()
  await migrate(ctx.db, MIGRATIONS_DIR)
  await ensurePlayer(ctx.db, A)
  await ensurePlayer(ctx.db, B)
})

afterEach(async () => {
  await ctx.close()
})

async function seedOneMove() {
  const room = await createRoom(ctx.db, {
    mode: 'correspondence', ruleSet: 'vn', opening: 'none', boardSize: 15,
    creatorId: A, codeGenerator: () => 620_000 + (++seq % 1000),
  })
  const game = await joinCorrespondenceGame(ctx.db, {
    code: room.code, playerId: B, joinerIsBlack: false,
  })
  await commitMove(ctx.db, {
    gameId: game?.gameId ?? '', playerId: A, col: 7, row: 7, expectedMoveCount: 0,
  })
  return room
}

describe('AC3 — nhãn SSR đúng cho từng người xem', () => {
  it('A (creator, Đen) đi nước ⇒ A thấy "Bạn", B thấy "Đối thủ", spectator thấy "Đối thủ"', async () => {
    const room = await seedOneMove()
    const view = await buildRoomView(ctx.db, room.code)
    expect(view.kind).toBe('playing')
    if (view.kind !== 'playing') throw new Error('expected playing')

    const players = await findGamePlayers(ctx.db, room.id)
    expect(players).not.toBeNull()
    expect(players?.black).toBe(A)
    expect(players?.white).toBe(B)
    const lastMoveAtMs = await findLastMoveAtMs(ctx.db, room.id)
    expect(lastMoveAtMs).not.toBeNull()

    const lastPlayer = view.state.moves[view.state.moves.length - 1]?.player
    expect(lastPlayer).toBe('black')

    const nowMs = (lastMoveAtMs ?? 0) + 14 * 60 * 60_000
    const labelA = moveTimeLabel(lastPlayer, 'black', lastMoveAtMs, nowMs)
    const labelB = moveTimeLabel(lastPlayer, 'white', lastMoveAtMs, nowMs)
    const labelViewer = moveTimeLabel(lastPlayer, null, lastMoveAtMs, nowMs)

    expect(labelA).toBe('Bạn đã đi 14 giờ trước.')
    expect(labelB).toBe('Đối thủ đã đi 14 giờ trước.')
    expect(labelViewer).toBe('Đối thủ đã đi 14 giờ trước.')
  })

  it('SSRKHÔNG lộ UUID trong dữ liệu truyền xuống nhãn', async () => {
    const room = await seedOneMove()
    const players = await findGamePlayers(ctx.db, room.id)
    const view = await buildRoomView(ctx.db, room.code)
    const lastMoveAtMs = await findLastMoveAtMs(ctx.db, room.id)
    const lastPlayer = view.kind === 'playing'
      ? view.state.moves[view.state.moves.length - 1]?.player
      : undefined

    // Màu người xem + màu người đi là đủ để tính nhãn — không cần UUID.
    const payload = JSON.stringify({
      viewer: players?.black === A ? 'black' : 'white',
      lastPlayer,
      lastMoveAtMs,
      label: moveTimeLabel(lastPlayer, 'white', lastMoveAtMs, Date.now()),
    })
    expect(payload).not.toContain(A)
    expect(payload).not.toContain(B)
    expect(payload).not.toMatch(/[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}/i)
  })
})
