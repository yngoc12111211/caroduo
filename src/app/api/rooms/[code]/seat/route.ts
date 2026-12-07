/**
 * POST /api/rooms/[code]/seat — nhận ghế trong phòng RIÊNG (3-4 / 5-4).
 *
 * SSR chỉ đọc (3-1 D5) nên room waiting chưa có `games`; endpoint này là write
 * duy nhất để tạo ván + gán 2 slot — cho CẢ `realtime` lẫn `correspondence`.
 * `playerId` lấy từ header đã verify ở middleware — KHÔNG tin body. Màu của
 * joiner do server random bằng `randomInt(0, 2)` (D6 của 4-4); KHÔNG cho client
 * chọn màu. Chế độ lấy TỪ DB, không tin client.
 *
 * ── Hồi quy 2026-11-29 ─────────────────────────────────────────────────────
 * Trước đây route này chặn `realtime` (`wrong_mode`). Phòng "Đánh ngay" tạo
 * bằng link vì thế KHÔNG BAO GIỜ có ván — phát hiện bằng E2E thật.
 */

import { randomInt } from 'node:crypto'
import { NextResponse, type NextRequest } from 'next/server'

import { getDb } from '../../../../../server/db/pool'
import { logJson } from '../../../../../server/log'
import { isPlayerDeleted, playerDeletedResponse } from '../../../../../server/player-deleted'
import { findRoomMode } from '../../../../../server/repo/correspondence'
import { joinRoomSeat } from '../../../../../server/repo/room-seat'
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

  const db = getDb()
  const mode = await findRoomMode(db, code)
  if (mode === null) {
    return NextResponse.json(
      { error: 'room_unavailable', message: 'Phòng không còn sẵn. Hãy tải lại trang.' },
      { status: 409 },
    )
  }

  try {
    const game = await joinRoomSeat(db, {
      code,
      playerId,
      mode,
      joinerIsBlack: randomInt(0, 2) === 0,
    })
    if (game === null) {
      return NextResponse.json(
        { error: 'room_unavailable', message: 'Phòng không còn sẵn. Hãy tải lại trang.' },
        { status: 409 },
      )
    }
    return NextResponse.json({
      code,
      gameId: game.gameId,
      created: game.created,
      mode,
    })
  } catch (err) {
    // Đã "Xóa dữ liệu của tôi" ⇒ không được nhận ghế mới dưới mã cũ.
    if (isPlayerDeleted(err)) return playerDeletedResponse()
    // Lỗi DB/transaction không lộ chi tiết ra client — log JSON ở phía server
    // (NFR-O1: mọi log phải là một dòng JSON có `event`, không lẫn text thô).
    logJson('error', 'error.seat', {
      playerId,
      code,
      message: err instanceof Error ? err.message : String(err),
    })
    return NextResponse.json({ error: 'seat_failed', message: 'Không vào được phòng. Thử lại.' }, { status: 500 })
  }
}
