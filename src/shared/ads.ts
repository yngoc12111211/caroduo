/**
 * Hằng số rewarded ads — story 7-5 (F-16). File `shared/` phải thuần (I2):
 * không import server, không đọc `process.env` trực tiếp ở client.
 *
 * ── Sau AQ3 ───────────────────────────────────────────────────────────────────
 * Network = Google Ad Manager rewarded **web** + SSV (xem artifact AQ3).
 * CORE định nghĩa giao thức: client xin `reward_session` → xem ad → Google
 * gọi SSV callback → server MỚI phát token → client đổi token lấy hint.
 * `none` là mặc định; `demo` chỉ cho E2E (không sinh tiền); `gam` cần env
 * `AD_SSV_*` hợp lệ mới bật được.
 */

/** Số reward tối đa mỗi người chơi trong một ngày UTC (F-16 AC4). */
export const AD_DAILY_CAP = 3

/** Rewards chỉ có giá trị trong 15 phút sau khi SSV callback tới. */
export const AD_SESSION_TTL_MS = 15 * 60 * 1000

export type AdsProvider = 'none' | 'demo' | 'gam'

export const ADS_PROVIDER: AdsProvider = 'none'

/**
 * Giá trị TFAT cho GPT: 2 = TEEN (tắt personalized + protections cho 13–17),
 * 0 = unspecified. Client chỉ đọc flag `minor` từ `/api/ads/status`.
 */
export const TFAT_TEEN = 2
export const TFAT_UNSPECIFIED = 0

export function isAdsEnabled(provider: AdsProvider = ADS_PROVIDER): boolean {
  return provider !== 'none'
}
