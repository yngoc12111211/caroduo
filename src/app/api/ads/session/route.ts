/**
 * POST /api/ads/session — xin phiên xem ad (GAM rewarded web).
 *
 * Server trả `sessionId` để nhúng vào SSV callback như custom param, VÀ `tfat`
 * để client gọi `googletag.pubads().setPrivacySettings({ tagForAgeTreatment })`.
 * Chưa có SSV xác nhận ⇒ KHÔNG có token, KHÔNG có hint (xem /api/ads/ssv).
 */

import { NextResponse, type NextRequest } from 'next/server'

import { adsConfig } from '../../../../server/ads/config'
import { getDb } from '../../../../server/db/pool'
import { openRewardSession } from '../../../../server/repo/ad-sessions'
import { ensurePlayer } from '../../../../server/repo/players'
import { PLAYER_HEADER } from '../../../../server/session'

export async function POST(_request: NextRequest) {
  const playerId = _request.headers.get(PLAYER_HEADER)
  if (playerId === null) return NextResponse.json({ error: 'missing_player_id' }, { status: 401 })

  const config = adsConfig()
  if (config.provider !== 'gam') {
    return NextResponse.json(
      { error: 'ads_disabled', note: 'Chưa cấu hình đối tác quảng cáo.' },
      { status: 403 },
    )
  }

  const db = getDb()
  await ensurePlayer(db, playerId)
  const consent = await db.query<{ is_minor: boolean | null }>(
    'SELECT is_minor FROM consents WHERE player_id = $1',
    [playerId],
  )
  const minor = consent.rows[0]?.is_minor === true
  const opened = await openRewardSession(db, playerId, minor)
  if (opened.remaining <= 0) {
    return NextResponse.json({ error: 'cap' }, { status: 429 })
  }

  // SSV custom params: session id + timestamp do server phát để verify khớp.
  const ssvUrl = new URL('https://google.com/api/ads/ssv')
  ssvUrl.searchParams.set('caroduo_sid', opened.sessionId)
  ssvUrl.searchParams.set('timestamp', String(Date.now()))
  ssvUrl.searchParams.set('reward', '1')

  return NextResponse.json({
    sessionId: opened.sessionId,
    tfat: opened.tfat,
    adUnit: config.ssvAdUnit,
    networkCode: config.networkCode,
    remaining: opened.remaining,
    // Client dùng URL này làm `customData`/SSV callback khi cấu hình GAM.
    ssvParams: ssvUrl.search,
  })
}
