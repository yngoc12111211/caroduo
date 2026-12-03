/**
 * `shouldShowRewardedHint` — người khai < 18 KHÔNG được thấy nút quảng cáo
 * (NFR-C2/AQ3, hồi quy 2026-12-03).
 *
 * ── Lỗi gốc ────────────────────────────────────────────────────────────────
 * `/api/ads/status` đã trả `minor`, nhưng `RewardedHint` chỉ kiểm `enabled` +
 * `remaining`. Người khai < 18 vẫn thấy nút, bấm được, xem hết quảng cáo, rồi
 * `completeSsvSession` trả `reward_issued=false` ⇒ mất thời gian và không có
 * gợi ý. Nghiêm trọng hơn: NFR-C2 cấm phục vụ quảng cáo cá nhân hoá cho người
 * chưa đủ tuổi — đây là cửa duy nhất phát ad.
 */

import { describe, it, expect } from 'vitest'

import { shouldShowRewardedHint, type AdsStatus } from '../../src/client/ads/RewardedHint'

const OK: AdsStatus = { enabled: true, provider: 'gam', remaining: 3, cap: 3, minor: false }

describe('shouldShowRewardedHint', () => {
  it('đủ điều kiện ⇒ hiện', () => {
    expect(shouldShowRewardedHint('123456', OK)).toBe(true)
  })

  it('khai < 18 ⇒ ẨN (dù còn lượt và provider bật)', () => {
    expect(shouldShowRewardedHint('123456', { ...OK, minor: true })).toBe(false)
  })

  it('provider tắt ⇒ ẩn', () => {
    expect(shouldShowRewardedHint('123456', { ...OK, enabled: false })).toBe(false)
  })

  it('hết lượt trong ngày ⇒ ẩn', () => {
    expect(shouldShowRewardedHint('123456', { ...OK, remaining: 0 })).toBe(false)
  })

  it('chưa biết mã phòng ⇒ ẩn', () => {
    expect(shouldShowRewardedHint(null, OK)).toBe(false)
  })

  it('chưa tải xong status ⇒ ẩn', () => {
    expect(shouldShowRewardedHint('123456', null)).toBe(false)
  })
})
