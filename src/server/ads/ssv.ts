/**
 * Xác thực SSV callback — thuần (I2), không DB/không Next.
 *
 * ── Why HMAC rather than trusting the browser ────────────────────────────────
 * Google gửi GET callback tới /api/ads/ssv sau khi người xem xong. Chữ ký
 * HMAC-SHA256 do CHÍNH MÌNH cấu hình trong Ad Manager (shared secret) được
 * tính trên chuỗi `method\npath?sorted_query` — giống cơ chế SSV của AdMob,
 * nhưng áp cho web. TODO(AQ3-confirm): nếu Google công bố format web khác,
 * đổi DUY NHẤT hàm `signatureBase`/`verifySsv` ở đây + test.
 *
 * Không tin `rewardedSlotGranted` ở browser làm bằng chứng xem ad. Callback
 * phải còn hạn (`AD_SESSION_TTL_MS`) và session_id phải tồn tại.
 */

import { createHmac, timingSafeEqual } from 'node:crypto'

import { AD_SESSION_TTL_MS } from '../../shared/ads'

export interface SsvQuery {
  readonly sessionId: string
  readonly signature: string
  readonly timestampMs: number
  readonly rewardAmount: number
}

export type SsvParseError = 'missing_session' | 'missing_sig' | 'bad_timestamp' | 'stale' | 'bad_amount'

export interface SsvParseResult {
  readonly ok: boolean
  readonly value?: SsvQuery
  readonly error?: SsvParseError
}

const SESSION_PARAM = 'caroduo_sid'
const SIG_PARAM = 'signature'
const TS_PARAM = 'timestamp'
const REWARD_PARAM = 'reward'

function parseNumber(raw: string | null): number | null {
  if (raw === null || !/^\d+$/.test(raw)) return null
  const n = Number(raw)
  return Number.isSafeInteger(n) ? n : null
}

/** Parse query params from an absolute URL or a relative path. */
export function parseSsvQuery(url: string, now = Date.now()): SsvParseResult {
  const queryIndex = url.indexOf('?')
  if (queryIndex < 0) return { ok: false, error: 'missing_session' }
  const params = new URLSearchParams(url.slice(queryIndex + 1))
  const sessionId = params.get(SESSION_PARAM)
  const signature = params.get(SIG_PARAM)
  const ts = parseNumber(params.get(TS_PARAM))
  const reward = parseNumber(params.get(REWARD_PARAM))

  if (sessionId === null || sessionId.length === 0 || sessionId.length > 256) {
    return { ok: false, error: 'missing_session' }
  }
  // Kiểm tra timestamp/reward TRƯỚC signature để lỗi do tham số bị sửa được
  // báo đúng nguyên nhân (audit/log), không bị che bởi missing_sig.
  if (ts === null) return { ok: false, error: 'bad_timestamp' }
  if (Math.abs(now - ts) > AD_SESSION_TTL_MS) return { ok: false, error: 'stale' }
  if (reward === null || reward < 1 || reward > 100) return { ok: false, error: 'bad_amount' }
  if (signature === null || signature.length === 0 || signature.length > 512) {
    return { ok: false, error: 'missing_sig' }
  }

  return {
    ok: true,
    value: { sessionId, signature, timestampMs: ts, rewardAmount: reward },
  }
}

/**
 * Chuỗi cần ký: method + '\n' + path + '?' + các params (bỏ signature) sắp
 * theo alphabet. Cùng một quy ước với SSV của AdMob, dễ audit.
 */
export function signatureBase(url: string, secret: string): string {
  const queryIndex = url.indexOf('?')
  const path = queryIndex < 0 ? url : url.slice(0, queryIndex)
  const query = queryIndex < 0 ? '' : url.slice(queryIndex + 1)
  const params = new URLSearchParams(query)
  params.delete(SIG_PARAM)
  const pairs = [...params.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}=${v}`)
  // `secret` chỉ là marker — KHÔNG nhét secret vào base string (dùng làm key).
  void secret
  return `GET\n${path}?${pairs.join('&')}`
}

export function signSsv(url: string, secret: string): string {
  return createHmac('sha256', secret).update(signatureBase(url, secret)).digest('base64url')
}

export function verifySsv(url: string, secret: string, now = Date.now()): SsvParseResult {
  const parsed = parseSsvQuery(url, now)
  if (!parsed.ok || parsed.value === undefined) return parsed
  const expected = signSsv(url, secret)
  const a = Buffer.from(parsed.value.signature, 'utf8')
  const b = Buffer.from(expected, 'utf8')
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return { ok: false, error: 'missing_sig' }
  }
  return parsed
}
