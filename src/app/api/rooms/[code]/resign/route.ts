/**
 * POST /api/rooms/[code]/resign — xin thua trong phòng đánh theo lượt.
 *
 * ── Vì sao cần route REST riêng ────────────────────────────────────────────
 * Phòng `correspondence` KHÔNG mở WebSocket (đi bằng REST `/moves` + poll
 * `/state`). Nếu chỉ thêm lệnh `resign` vào gateway thì người chơi correspondence
 * không bao giờ xin thua được. Cùng một luật "ai được xin thua, ghi gì vào DB"
 * nằm ở `repo/resign.ts` — route chỉ xác thực + gọi repo + `applyGameFinished`
 * (cửa chung hệ quả kết thúc ván).
 *
 * Người chơi lấy từ header đã verify ở middleware — KHÔNG tin body.
 */

import { NextResponse, type NextRequest } from 'next/server'

import { getDb } from '../../../../../server/db/pool'
import { applyGameFinished } from '../../../../../server/repo/game-finish'
import { findPlayingGameForRoom } from '../../../../../server/repo/moves'
import { resignGame } from '../../../../../server/repo/resign'
import { buildRoomView } from '../../../../../server/repo/room-lookup'
import { withMetrics } from '../../../../../server/repo/metrics-wrap'
import { PLAYER_HEADER } from '../../../../../server/session'
import { isValidCode } from '../../../../../shared/join-code'

async function postResign(
  request: NextRequest,
  context: { params: Promise<{ code: string }> },
) {
  const playerId = request.headers.get(PLAYER_HEADER)
  if (playerId === null) {
    return NextResponse.json({ error: 'missing_player_id' }, { status: 401 })
  }

  const { code } = await context.params
  if (!isValidCode(code)) {
    return NextResponse.json({ error: 'invalid_code' }, { status: 400 })
  }

  const db = getDb()
  const view = await buildRoomView(db, code)
  if (view.kind === 'not_found') {
    return NextResponse.json({ error: 'room_not_found' }, { status: 404 })
  }
  if ('room' in view && view.room.mode !== 'correspondence') {
    return NextResponse.json(
      { error: 'wrong_mode', note: 'Phòng này dùng kết nối trực tiếp — hãy xin thua trên bàn.' },
      { status: 400 },
    )
  }
  if (view.kind !== 'playing') {
    return NextResponse.json({ error: 'game_not_playing' }, { status: 409 })
  }

  const gameId = await findPlayingGameForRoom(db, view.room.id)
  if (gameId === null) {
    return NextResponse.json({ error: 'game_not_playing' }, { status: 409 })
  }

  const resigned = await resignGame(db, gameId, playerId)
  if (!resigned.ok) {
    if (resigned.error === 'not_a_player') {
      return NextResponse.json({ error: 'not_a_player' }, { status: 403 })
    }
    if (resigned.error === 'game_over') {
      return NextResponse.json({ error: 'game_over' }, { status: 409 })
    }
    return NextResponse.json({ error: 'game_not_started' }, { status: 409 })
  }

  await applyGameFinished(db, gameId, resigned.winner)
  const status = resigned.winner === 'black' ? 'black_win' : 'white_win'
  return NextResponse.json({ status, winner: resigned.winner }, { status: 200 })
}

export const POST = withMetrics('/api/rooms/:code/resign', postResign)
