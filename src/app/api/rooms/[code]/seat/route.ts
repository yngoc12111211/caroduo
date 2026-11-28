/**
 * POST /api/rooms/[code]/seat — nhận ghế trong phòng correspondence (5-4).
 *
 * SSR chỉ đọc (3-1 D5) nên room waiting chưa có `games`; endpoint này là write
 * duy nhất để tạo ván + gán 2 slot. `playerId` lấy từ header đã verify ở
 * middleware — KHÔNG tin body. Màu của joiner do server random bằng
 * `randomInt(0, 2)`, injectable pattern D6 của 4-4; KHÔNG cho client chọn màu.
 */

import { randomInt } from 'node:crypto'
import { NextResponse, type NextRequest } from 'next/server'

import { getDb } from '../../../../../server/db/pool'
import { joinCorrespondenceGame } from '../../../../../server/repo/correspondence'
import { PLAYER_HEADER } from '../../../../../server/session'
import { isValidCode } from '../../../../../shared/join-code'

export async function POST(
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

  try {
    const game = await joinCorrespondenceGame(getDb(), {
      code,
      playerId,
      joinerIsBlack: randomInt(0, 2) === 0,
    })
    if (game === null) {
      return NextResponse.json(
        { error: 'room_unavailable', message: 'Phòng không còn sẵn. Hãy tải lại trang.' },
        { status: 409 },
      )
    }
    return NextResponse.json({ code, gameId: game.gameId, created: game.created })
  } catch (err) {
    // Lỗi DB/transaction không lộ chi tiết ra client — log ở phía server.
    console.error('seat failed:', err instanceof Error ? err.message : String(err))
    return NextResponse.json({ error: 'seat_failed', message: 'Không vào được phòng. Thử lại.' }, { status: 500 })
  }
}
