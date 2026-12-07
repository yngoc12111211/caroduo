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
import { isPlayerDeleted, playerDeletedResponse } from '../../../../server/player-deleted'
import { hintAvailability } from '../../../../server/repo/ad-hints'
import { openRewardSession } from '../../../../server/repo/ad-sessions'
import { ensurePlayer } from '../../../../server/repo/players'
import { PLAYER_HEADER } from '../../../../server/session'
import { isValidCode } from '../../../../shared/join-code'
import { originFromHeaders } from '../../../../shared/public-origin'

export async function POST(request: NextRequest) {
  const playerId = request.headers.get(PLAYER_HEADER)
  if (playerId === null) return NextResponse.json({ error: 'missing_player_id' }, { status: 401 })

  const config = adsConfig()
  if (config.provider !== 'gam') {
    return NextResponse.json(
      { error: 'ads_disabled', note: 'Chưa cấu hình đối tác quảng cáo.' },
      { status: 403 },
    )
  }

  const db = getDb()
  try {
    await ensurePlayer(db, playerId)
  } catch (err) {
    if (isPlayerDeleted(err)) return playerDeletedResponse()
    throw err
  }

  /**
   * Chặn TRƯỚC khi mở phiên (sửa 2026-12-03): nếu ván chưa kết thúc thì người
   * chơi xem xong quảng cáo mới nhận 409 ở bước đổi hint — mất một lượt reward
   * trong ngày mà không có gì. Kiểm rẻ ở đây để họ thấy lỗi ngay, không tốn ad.
   *
   * `code` là tham số tuỳ chọn: client có thể xin session trước khi biết mã
   * phòng; bỏ trống thì giữ hành vi cũ (server chỉ kiểm khi đổi hint).
   */
  const code = request.nextUrl.searchParams.get('code')
  if (code !== null && isValidCode(code)) {
    const availability = await hintAvailability(db, code, playerId)
    if (availability !== 'ok') {
      const status =
        availability === 'not_a_player' ? 403 : availability === 'not_found' ? 404 : 409
      return NextResponse.json({ error: availability }, { status })
    }
  }

  const consent = await db.query<{ is_minor: boolean | null }>(
    'SELECT is_minor FROM consents WHERE player_id = $1',
    [playerId],
  )
  const minor = consent.rows[0]?.is_minor === true
  const opened = await openRewardSession(db, playerId, minor)
  if (opened.remaining <= 0) {
    return NextResponse.json({ error: 'cap' }, { status: 429 })
  }

  /**
   * SSV custom params: session id + timestamp do server phát để verify khớp.
   *
   * Bản cũ hard-code `https://google.com/api/ads/ssv` — SAI HOST: đó là tên
   * miền của Google, không phải của mình, nên callback SSV không bao giờ tới
   * app. Dựng URL từ origin THẬT của request (`originFromHeaders`) để GAM gọi
   * đúng `/api/ads/ssv` của mình, kể cả khi chạy sau Caddy/tunnel.
   */
  const ssvUrl = new URL(`${originFromHeaders({ headers: request.headers, requestOrigin: request.nextUrl.origin })}/api/ads/ssv`)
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
