/**
 * PATCH /api/player/name — story 7-1 D2. Đặt tên hiển thị tuỳ ý (F-14 AC5).
 *
 * ── Không đăng ký ─────────────────────────────────────────────────────────
 * playerId lấy từ header đã verify ở middleware (cookie HMAC), KHÔNG tin body.
 * Tên chỉ là nhãn — không phải credential, không dùng để định danh.
 */

import { NextResponse, type NextRequest } from 'next/server'

import { getDb } from '../../../../server/db/pool'
import { MAX_DISPLAY_NAME, setDisplayName } from '../../../../server/repo/names'
import { PLAYER_HEADER } from '../../../../server/session'

interface NameBody {
  name?: unknown
}

export async function PATCH(request: NextRequest) {
  const playerId = request.headers.get(PLAYER_HEADER)
  if (playerId === null) {
    return NextResponse.json({ error: 'missing_player_id' }, { status: 401 })
  }

  let body: NameBody
  try {
    body = (await request.json()) as NameBody
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 })
  }
  if (typeof body.name !== 'string') {
    return NextResponse.json({ error: 'invalid_name' }, { status: 400 })
  }
  if (body.name.length > MAX_DISPLAY_NAME * 2) {
    return NextResponse.json({ error: 'too_long' }, { status: 400 })
  }

  const name = await setDisplayName(getDb(), playerId, body.name)
  return NextResponse.json({ name, displayName: name ?? 'Người chơi Ẩn danh' })
}
