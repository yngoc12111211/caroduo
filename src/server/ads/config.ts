/**
 * Cấu hình provider rewarded ads — story 7-5 / AQ3.
 *
 * Mặc định `none` ở MỌI môi trường. Ba giá trị:
 *   none — không quảng cáo, không reward (production mặc định)
 *   demo — chỉ E2E/dev: phát token Giả lập, KHÔNG sinh tiền
 *   gam  — Google Ad Manager rewarded web + SSV. Chỉ bật khi CÓ ĐỦ
 *          `AD_SSV_SECRET` (≥32 bytes), `AD_SSV_AD_UNIT` và (production)
 *          `AD_GAM_NETWORK_CODE`. Thiếu ⇒ fail-safe về `none`.
 *
 * Không bao giờ tự bật ads chỉ vì `ADS_PROVIDER=gam` được set nhầm.
 */

import type { AdsProvider, SsvFormat } from '../../shared/ads'

export interface AdsConfig {
  readonly provider: AdsProvider
  readonly ssvSecret: string | null
  readonly ssvAdUnit: string | null
  readonly networkCode: string | null
  readonly ssvFormat: SsvFormat
  readonly ready: boolean
}

const MIN_SSV_SECRET_BYTES = 32

export function adsConfigFromEnv(env: NodeJS.ProcessEnv = process.env): AdsConfig {
  const requested = env.ADS_PROVIDER
  const ssvSecret = env.AD_SSV_SECRET ?? null
  const ssvAdUnit = env.AD_SSV_AD_UNIT ?? null
  const networkCode = env.AD_GAM_NETWORK_CODE ?? null
  const production = env.NODE_ENV === 'production'
  const ssvFormat: SsvFormat = env.AD_SSV_FORMAT === 'query' ? 'query' : 'caroduo'

  // `demo` chỉ để E2E. Production container cần cờ RÕ RÀNG mới được bật —
  // không sinh tiền, không render ad thật; chỉ phát token đổi hint trong test.
  if (
    requested === 'demo' &&
    (!production || env.ADS_ALLOW_DEMO_IN_PROD === 'true')
  ) {
    return { provider: 'demo', ssvSecret, ssvAdUnit, networkCode, ssvFormat, ready: true }
  }
  if (requested !== 'gam') {
    return { provider: 'none', ssvSecret, ssvAdUnit, networkCode, ssvFormat, ready: false }
  }

  const secretOk =
    ssvSecret !== null && Buffer.byteLength(ssvSecret, 'utf8') >= MIN_SSV_SECRET_BYTES
  const unitOk = ssvAdUnit !== null && ssvAdUnit.length > 0
  const networkOk = !production || (networkCode !== null && /^\d+$/.test(networkCode))
  const ready = secretOk && unitOk && networkOk
  return {
    provider: ready ? 'gam' : 'none',
    ssvSecret: ready ? ssvSecret : null,
    ssvAdUnit: ready ? ssvAdUnit : null,
    networkCode: ready ? networkCode : null,
    ssvFormat,
    ready,
  }
}

/** Dùng ở route/handler — mặc định đọc process.env. */
export function adsConfig(): AdsConfig {
  return adsConfigFromEnv()
}

/** Backwards-compatible helper cho code cũ. */
export function adsProviderFromEnv(env: NodeJS.ProcessEnv = process.env): AdsProvider {
  return adsConfigFromEnv(env).provider
}
