/**
 * GET /api/rooms/[code]/state — poll trạng thái correspondence (story 5-5).
 *
 * ── SELECT-only ───────────────────────────────────────────────────────────
 * Không ghi DB, không ensurePlayer, không lộ UUID (NFR-S2). Dùng chung
 * `buildRoomView` (replay ở server, I1) + `findLastMoveAtMs` của 5-4.
 * Chỉ phục vụ phòng `correspondence` — phòng realtime có WS riêng (4-1).
 */

import { NextResponse, type NextRequest } from 'next/server'

import { getDb } from '../../../../../server/db/pool'
import { withMetrics } from '../../../../../server/repo/metrics-wrap'
import { buildRoomView, findLastMoveAtMs } from '../../../../../server/repo/room-lookup'
import { isValidCode } from '../../../../../shared/join-code'

async function getState(
  _request: NextRequest,
  context: { params: Promise<{ code: string }> },
) {
  const { code } = await context.params
  if (!isValidCode(code)) {
    return NextResponse.json({ error: 'invalid_code' }, { status: 400 })
  }

  const db = getDb()
  // Một lần tra phòng thay vì `isCorrespondenceRoom` + `buildRoomView` (cùng
  // bảng rooms, cùng thứ tự chọn phòng). Mode nằm sẵn trong `view.room`.
  const view = await buildRoomView(db, code)
  if (view.kind === 'not_found') {
    return NextResponse.json({ error: 'room_not_found' }, { status: 404 })
  }
  if ('room' in view && view.room.mode !== 'correspondence') {
    return NextResponse.json(
      { error: 'wrong_mode', note: 'Phòng này không dùng chế độ đánh theo lượt.' },
      { status: 400 },
    )
  }

  switch (view.kind) {
    case 'expired':
    case 'unsupported_rule':
    case 'corrupt_log':
      return NextResponse.json({ error: 'view_unavailable' }, { status: 409 })
    case 'waiting':
      return NextResponse.json({ status: 'waiting', lastMoveAtMs: null }, { status: 200 })
    case 'finished':
      // Ván đã kết thúc: trả state CUỐI để đối thủ đang poll thấy được kết quả
      // (nếu không, người không đi nước quyết định sẽ mãi thấy bàn cũ).
      return NextResponse.json(
        { status: 'finished', lastMoveAtMs: null, state: view.state ?? null },
        { status: 200 },
      )
    case 'playing': {
      const lastMoveAtMs = await findLastMoveAtMs(db, view.room.id)
      return NextResponse.json(
        { state: view.state, status: 'playing', lastMoveAtMs },
        { status: 200 },
      )
    }
  }
}

export const GET = withMetrics('/api/rooms/:code/state', getState)
