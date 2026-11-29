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

import { AD_SESSION_TTL_MS, type SsvFormat } from '../../shared/ads'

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
 * Chuỗi cần ký. Hai format:
 *   caroduo — `GET\n<path>?<params sorted>` (mặc định, dùng từ đầu).
 *   query   — chuỗi query THÔ bỏ signature, giữ thứ tự params như Google gửi.
 * `secret` chỉ là marker — KHÔNG nhét secret vào base string (dùng làm key).
 */
export function signatureBase(
  url: string,
  secret: string,
  format: SsvFormat = 'caroduo',
): string {
  const queryIndex = url.indexOf('?')
  const path = queryIndex < 0 ? url : url.slice(0, queryIndex)
  const query = queryIndex < 0 ? '' : url.slice(queryIndex + 1)
  const params = new URLSearchParams(query)
  params.delete(SIG_PARAM)
  void secret
  if (format === 'query') return query.replace(/(^|&)signature=[^&]*&?/, '').replace(/&$/, '')
  const pairs = [...params.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}=${v}`)
  return `GET\n${path}?${pairs.join('&')}`
}

function hmac(secret: string, base: string, encoding: 'base64url' | 'hex'): string {
  return createHmac('sha256', secret).update(base).digest(encoding)
}

export function signSsv(
  url: string,
  secret: string,
  format: SsvFormat = 'caroduo',
  encoding: 'base64url' | 'hex' = 'base64url',
): string {
  return hmac(secret, signatureBase(url, secret, format), encoding)
}

/**
 * Xác minh chữ ký. Thử cả base64url lẫn hex để tương thích với cách Google
 * encode callback (docs web chưa công bố rõ). So sánh constant-time.
 */
export function verifySsv(
  url: string,
  secret: string,
  now = Date.now(),
  format: SsvFormat = 'caroduo',
): SsvParseResult {
  const parsed = parseSsvQuery(url, now)
  if (!parsed.ok || parsed.value === undefined) return parsed
  const base = signatureBase(url, secret, format)
  const provided = Buffer.from(parsed.value.signature, 'utf8')
  for (const encoding of ['base64url', 'hex'] as const) {
    const expected = Buffer.from(hmac(secret, base, encoding), 'utf8')
    if (provided.length === expected.length && timingSafeEqual(provided, expected)) {
      return parsed
    }
  }
  return { ok: false, error: 'missing_sig' }
}
