/**
 * POST /api/rooms/[code]/rematch — F-18 AC2.
 *
 * Tạo ván mới TRONG CÙNG PHÒNG, đổi bên đi trước. `playerId` lấy từ header
 * đã verify ở middleware — KHÔNG tin body. Mọi quyết định (luật/bàn/màu) nằm
 * ở repo; client chỉ biết bấm nút.
 *
 * GET /api/rooms/[code]/rematch — poll nhẹ để màn hình kết quả tự tải lại
 * khi đối thủ đã bấm "Đấu lại" (SELECT-only, không lộ UUID).
 */

import { NextResponse, type NextRequest } from 'next/server'

import { getDb } from '../../../../../server/db/pool'
import { withMetrics } from '../../../../../server/repo/metrics-wrap'
import { createRematch, rematchStatus } from '../../../../../server/repo/rematch'
import { roomEvents } from '../../../../../server/room-events'
import { PLAYER_HEADER } from '../../../../../server/session'
import { isValidCode } from '../../../../../shared/join-code'

const ERROR_STATUS: Record<string, number> = {
  room_not_found: 404,
  bad_mode: 409,
  unsupported_opening: 409,
  not_a_player: 403,
  no_finished_game: 409,
}

async function postRoomRematch(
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
    const outcome = await createRematch(getDb(), code, playerId)
    if (!outcome.ok) {
      return NextResponse.json(
        { error: outcome.error },
        { status: ERROR_STATUS[outcome.error] ?? 500 },
      )
    }
    // Báo mọi tab đang chờ ở phòng này biết có ván mới ⇒ chúng tự tải lại.
    // Nhờ vậy client KHÔNG cần poll `GET .../rematch` mỗi 2s nữa (30
    // request/phút/tab — đo 2026-12-02, phá NFR-S3 khi đông người).
    if (outcome.result.created) {
      roomEvents.notify({ code, reason: 'rematch_created', atMs: Date.now() })
    }
    return NextResponse.json(outcome.result, { status: outcome.result.created ? 201 : 200 })
  } catch (err) {
    console.error('rematch failed:', err instanceof Error ? err.message : String(err))
    return NextResponse.json(
      { error: 'rematch_failed', message: 'Không tạo được ván mới. Thử lại.' },
      { status: 500 },
    )
  }
}

async function getRoomRematch(
  _request: NextRequest,
  context: { params: Promise<{ code: string }> },
) {
  const { code } = await context.params
  if (!isValidCode(code)) {
    return NextResponse.json({ error: 'invalid_code' }, { status: 400 })
  }
  const status = await rematchStatus(getDb(), code)
  if (status === null) {
    return NextResponse.json({ error: 'room_not_found' }, { status: 404 })
  }
  return NextResponse.json(status, { status: 200 })
}

export const POST = withMetrics('/api/rooms/:code/rematch', postRoomRematch)
export const GET = withMetrics('/api/rooms/:code/rematch', getRoomRematch)
