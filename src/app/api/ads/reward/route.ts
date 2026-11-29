/**
 * POST /api/ads/reward — server CẤP token reward (story 7-5 core).
 *
 * ── Chưa có network (AQ3) ──────────────────────────────────────────────────
 * Provider mặc định `none` ⇒ endpoint trả 403. Khi có network có SSV/callback,
 * adapter sẽ gọi endpoint NÀY SAU KHI network xác nhận xem xong; client không
 * tự xác nhận. `demo` chỉ dùng cho E2E/dev — không sinh tiền, không lên prod.
 *
 * Token do server sinh bằng randomBytes(32), repo chỉ lưu SHA-256. Một token
 * đổi được đúng một hint cho một ván (xem /api/rooms/[code]/hint).
 */

import { NextResponse, type NextRequest } from 'next/server'

import { adsProviderFromEnv } from '../../../../server/ads/config'
import { getDb } from '../../../../server/db/pool'
import { issueReward } from '../../../../server/repo/ad-rewards'
import { ensurePlayer } from '../../../../server/repo/players'
import { PLAYER_HEADER } from '../../../../server/session'

export async function POST(request: NextRequest) {
  const playerId = request.headers.get(PLAYER_HEADER)
  if (playerId === null) return NextResponse.json({ error: 'missing_player_id' }, { status: 401 })

  const provider = adsProviderFromEnv()
  if (provider === 'none') {
    return NextResponse.json({ error: 'ads_disabled', note: 'Chưa chọn đối tác quảng cáo.' }, { status: 403 })
  }

  const db = getDb()
  await ensurePlayer(db, playerId)
  const result = await issueReward(db, playerId, { enabled: true })
  if (!result.ok) {
    const status = result.error === 'minor' ? 403 : result.error === 'player_missing' ? 401 : 429
    return NextResponse.json({ error: result.error }, { status })
  }
  return NextResponse.json({ token: result.token, remaining: result.remaining })
}
