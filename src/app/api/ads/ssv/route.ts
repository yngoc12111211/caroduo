/**
 * GET /api/ads/ssv — server-side verification callback từ Google Ad Manager.
 *
 * ⚠️ Đây là endpoint DUY NHẤT được phép phát reward. Không tin browser.
 * Chữ ký HMAC-SHA256 phải khớp `AD_SSV_SECRET`. Session phải còn hạn và chưa
 * hoàn thành. Retry từ Google → `already_done` ⇒ trả 200 ngay (idempotent).
 *
 * TODO(AQ3-confirm): nếu Google công bố field/signature web khác với format
 * AdMob-like hiện tại, đổi DUY NHẤT `src/server/ads/ssv.ts`.
 */

import { NextResponse, type NextRequest } from 'next/server'

import { randomBytes } from 'node:crypto'

import { adsConfig } from '../../../../server/ads/config'
import { verifySsv } from '../../../../server/ads/ssv'
import { getDb } from '../../../../server/db/pool'
import { completeSsvSession } from '../../../../server/repo/ad-sessions'
import { cookieSecret } from '../../../../server/session'

export async function GET(request: NextRequest) {
  const config = adsConfig()
  if (config.provider !== 'gam' || config.ssvSecret === null) {
    return NextResponse.json({ error: 'ads_disabled' }, { status: 403 })
  }

  // Dùng path tương đối + query THÔ. `nextUrl.href` là absolute URL, làm
  // signatureBase khác với URL tương đối mà client/Google ký.
  const url = `${request.nextUrl.pathname}${new URL(request.url).search}`
  const checked = verifySsv(url, config.ssvSecret, Date.now(), config.ssvFormat)
  if (!checked.ok || checked.value === undefined) {
    const status = checked.error === 'stale' ? 400 : 401
    return NextResponse.json({ error: checked.error ?? 'invalid_ssv' }, { status })
  }

  // Reward token do SERVER derive — không tin `reward` param từ URL làm token.
  const result = await completeSsvSession(getDb(), checked.value.sessionId, cookieSecret())
  if (!result.ok && result.error !== 'already_done') {
    const status = result.error === 'not_found' ? 404 : 409
    return NextResponse.json({ error: result.error }, { status })
  }
  // Google chỉ cần 200/4xx nhanh. Trả 200 kể cả duplicate để retry dừng.
  return NextResponse.json({ ok: true })
}
