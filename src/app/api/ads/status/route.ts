/**
 * GET /api/ads/status — provider + số reward còn lại trong ngày (F-16 AC4).
 * Không lộ UUID; `playerId` lấy từ header đã verify ở middleware.
 */

import { NextResponse, type NextRequest } from 'next/server'

import { adsProviderFromEnv } from '../../../../server/ads/config'
import { rewardStatus } from '../../../../server/repo/ad-rewards'
import { getDb } from '../../../../server/db/pool'
import { PLAYER_HEADER } from '../../../../server/session'

export async function GET(request: NextRequest) {
  const playerId = request.headers.get(PLAYER_HEADER)
  if (playerId === null) return NextResponse.json({ error: 'missing_player_id' }, { status: 401 })

  const provider = adsProviderFromEnv()
  const status = await rewardStatus(getDb(), playerId)
  return NextResponse.json({
    provider,
    enabled: provider !== 'none',
    remaining: status.remaining,
    cap: status.cap,
    minor: status.minor,
  })
}
