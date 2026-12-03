/**
 * `applySsvParams` — slot GAM PHẢI mang `caroduo_sid` thì SSV callback mới
 * xác minh được (hồi quy 2026-12-03).
 *
 * ── Lỗi gốc ────────────────────────────────────────────────────────────────
 * Server tính `ssvParams` (`caroduo_sid`, `timestamp`, `reward`) và trả về,
 * `RewardedHint` chuyển tiếp vào `GamSession`, nhưng `showRewardedAd` KHÔNG
 * dùng. Tham số bị bỏ im lặng ⇒ request quảng cáo không mang session ⇒ callback
 * SSV tới `/api/ads/ssv` không có `caroduo_sid` ⇒ `verifySsv` trả
 * `missing_session` ⇒ chế độ GAM KHÔNG BAO GIỜ phát được reward.
 *
 * Triệu chứng người dùng thấy: xem xong quảng cáo, quay lại app, chờ 15 giây,
 * nhận "Chưa nhận được gợi ý". Không log nào nói vì sao.
 */

import { describe, it, expect } from 'vitest'

import { applySsvParams, type GptSlot } from '../../src/client/ads/gam'

function fakeSlot(): GptSlot & { readonly targeting: Array<[string, string]> } {
  const targeting: Array<[string, string]> = []
  const slot: GptSlot & { readonly targeting: Array<[string, string]> } = {
    targeting,
    addService: () => slot,
    setTargeting: (key: string, value: string) => {
      targeting.push([key, value])
      return slot
    },
  }
  return slot
}

describe('applySsvParams', () => {
  it('gắn đủ caroduo_sid + timestamp + reward vào slot', () => {
    const slot = fakeSlot()
    applySsvParams(slot, 'caroduo_sid=sess-abc&timestamp=1700000000000&reward=1')
    const map = new Map(slot.targeting)
    expect(map.get('caroduo_sid')).toBe('sess-abc')
    expect(map.get('timestamp')).toBe('1700000000000')
    expect(map.get('reward')).toBe('1')
  })

  it('giải mã ký tự được mã hoá URL (session id base64url có thể có dấu)', () => {
    const slot = fakeSlot()
    applySsvParams(slot, 'caroduo_sid=a%2Bb%2Fc%3D&timestamp=1&reward=1')
    expect(new Map(slot.targeting).get('caroduo_sid')).toBe('a+b/c=')
  })

  it('chuỗi rỗng ⇒ không gắn gì (không gọi setTargeting)', () => {
    const slot = fakeSlot()
    applySsvParams(slot, '')
    expect(slot.targeting).toHaveLength(0)
  })

  it('không gắn key rỗng (URLSearchParams bỏ qua)', () => {
    const slot = fakeSlot()
    applySsvParams(slot, 'caroduo_sid=s1&&=weird')
    expect(new Map(slot.targeting).get('caroduo_sid')).toBe('s1')
    expect(new Map(slot.targeting).has('')).toBe(false)
  })
})
