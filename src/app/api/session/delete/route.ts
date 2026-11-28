/**
 * POST /api/session/delete — "Xóa dữ liệu của tôi" (F-13 AC5, NFR-S6 < 24h).
 *
 * ── Không xoá cứng ────────────────────────────────────────────────────────
 * `anonymizePlayer` giữ games/leaderboard của đối thủ, chỉ đánh dấu deleted_at
 * và xoá consents. Cookie bị xóa để không tự đăng nhập lại ID cũ.
 */

import { NextResponse, type NextRequest } from 'next/server'

import { getDb } from '../../../../server/db/pool'
import { anonymizePlayer } from '../../../../server/repo/players'
import { EXPIRED_COOKIE, PLAYER_HEADER } from '../../../../server/session'

const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000

export async function POST(request: NextRequest) {
  const playerId = request.headers.get(PLAYER_HEADER)
  if (playerId === null) {
    return NextResponse.json({ error: 'missing_player_id' }, { status: 401 })
  }

  const result = await anonymizePlayer(getDb(), playerId)
  const response = NextResponse.json({
    ok: true,
    deletedUntil: new Date(Date.now() + TWENTY_FOUR_HOURS_MS).toISOString(),
    gamesKept: result.gamesKept,
  })
  response.headers.set('set-cookie', EXPIRED_COOKIE)
  return response
}
