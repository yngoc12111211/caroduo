/**
 * Hằng số rewarded ads — story 7-5 (F-16). File `shared/` phải thuần (I2):
 * không import server, không đọc `process.env` trực tiếp ở client.
 *
 * ── Network-agnostic ───────────────────────────────────────────────────────
 * Chưa chọn ad network (AQ3). CORE chỉ định nghĩa giao thức reward → hint.
 * Adapter network sẽ cắm SAU qua `POST /api/ads/reward`; mặc định `none`
 * ⇒ server KHÔNG phát reward, UI KHÔNG hiện nút. Không có doanh thu ảo.
 */

/** Số reward tối đa mỗi người chơi trong một ngày UTC (F-16 AC4). */
export const AD_DAILY_CAP = 3

/**
 * Provider đã được cấu hình. Chỉ `demo` (dev/E2E) mới phát token thật;
 * `none` là mặc định production cho tới khi AQ3 resolved.
 */
export type AdsProvider = 'none' | 'demo'

export const ADS_PROVIDER: AdsProvider = 'none'

export function isAdsEnabled(provider: AdsProvider = ADS_PROVIDER): boolean {
  return provider !== 'none'
}
