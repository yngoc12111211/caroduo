/**
 * GET /api/session — trả playerId hiện tại (UUID từ cookie đã verify middleware).
 * Không đọc body, không ghi DB.
 */

import { NextResponse, type NextRequest } from 'next/server'

import { PLAYER_HEADER } from '../../../server/session'

export function GET(request: NextRequest) {
  const playerId = request.headers.get(PLAYER_HEADER)
  if (playerId === null) {
    return NextResponse.json({ error: 'missing_player_id' }, { status: 401 })
  }
  return NextResponse.json({ playerId, cookieManaged: true })
}
