/**
 * Cấu hình provider rewarded ads — story 7-5.
 *
 * Mặc định `none` ở MỌI môi trường cho tới khi AQ3 resolved. Chỉ E2E/dev đặt
 * `ADS_PROVIDER=demo` mới phát token — và token đó chỉ đổi được hint, KHÔNG
 * phải quảng cáo thật, không sinh doanh thu.
 */

import type { AdsProvider } from '../../shared/ads'

export function adsProviderFromEnv(env: NodeJS.ProcessEnv = process.env): AdsProvider {
  return env.ADS_PROVIDER === 'demo' ? 'demo' : 'none'
}
