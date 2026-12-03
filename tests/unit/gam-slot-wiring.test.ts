/**
 * `showRewardedAd` PHẢI gắn `ssvParams` vào slot trước khi `display`.
 *
 * ── Vì sao test riêng cho "wiring" ─────────────────────────────────────────
 * Bug gốc 2026-12-03 không nằm ở logic gắn tham số (`applySsvParams` đúng nếu
 * được gọi) mà ở chỗ KHÔNG AI GỌI NÓ. Loại lỗi này không thể bắt bằng cách
 * test hàm thuần: code vẫn "compile sạch", tham số vẫn được tính ở route, chỉ
 * là bị bỏ trên đường tới GPT. Test này chạy cả `showRewardedAd` với GPT giả để
 * khẳng định slot đã `setTargeting('caroduo_sid', ...)` TRƯỚC `display`.
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'

import { showRewardedAd } from '../../src/client/ads/gam'

interface Recorded {
  readonly targeting: Array<[string, string]>
  displayCalls: number
  privacy: number | null
}

function installFakeGpt(recorded: Recorded): void {
  const listeners = new Map<string, (event: unknown) => void>()

  const slot = {
    addService() {
      return slot
    },
    setTargeting(key: string, value: string) {
      recorded.targeting.push([key, value])
      return slot
    },
  }

  const googletag = {
    // `push` chạy callback NGAY: `promiseGpt` resolve qua cmd.push, và GPT thật
    // cũng chạy hàng đợi ngay khi thư viện sẵn sàng.
    cmd: {
      push(fn: () => void) {
        fn()
      },
    },
    pubads() {
      return {
        setPrivacySettings(settings: { tagForAgeTreatment: number }) {
          recorded.privacy = settings.tagForAgeTreatment
        },
        addEventListener(name: string, handler: (event: unknown) => void) {
          listeners.set(name, handler)
        },
      }
    },
    defineOutOfPageSlot() {
      return slot
    },
    enums: { OutOfPageFormat: { REWARDED: 'rewarded' } },
    enableServices() {},
    display() {
      recorded.displayCalls += 1
      // Giả lập Google báo ad đã xem xong ngay sau khi hiển thị.
      listeners.get('rewardedSlotGranted')?.({})
    },
    destroySlots() {},
  }

  ;(globalThis as unknown as { window: unknown }).window = { googletag }
  // `document.querySelector` phải trả non-null để `promiseGpt` không chèn script.
  ;(globalThis as unknown as { document: unknown }).document = {
    querySelector: () => ({}),
  }
}

function removeFakeGpt(): void {
  delete (globalThis as unknown as { window?: unknown }).window
  delete (globalThis as unknown as { document?: unknown }).document
}

let recorded: Recorded

beforeEach(() => {
  recorded = { targeting: [], displayCalls: 0, privacy: null }
  installFakeGpt(recorded)
})

afterEach(() => {
  removeFakeGpt()
  vi.restoreAllMocks()
})

const SESSION = {
  sessionId: 'sess-abc',
  tfat: 0,
  adUnit: '/1234/rewarded',
  networkCode: '1234',
  ssvParams: 'caroduo_sid=sess-abc&timestamp=1700000000000&reward=1',
}

describe('showRewardedAd — SSV params tới slot', () => {
  it('slot mang caroduo_sid trước khi display', async () => {
    const result = await showRewardedAd(SESSION)
    expect(result.granted).toBe(true)
    expect(recorded.displayCalls).toBe(1)

    const map = new Map(recorded.targeting)
    expect(map.get('caroduo_sid')).toBe('sess-abc')
    expect(map.get('timestamp')).toBe('1700000000000')
    expect(map.get('reward')).toBe('1')
  })

  it('TFAT của minor (2 = TEEN) được truyền vào privacy settings', async () => {
    await showRewardedAd({ ...SESSION, tfat: 2 })
    expect(recorded.privacy).toBe(2)
  })

  it('ssvParams rỗng ⇒ vẫn hiển thị ad, không gắn targeting rỗng', async () => {
    const result = await showRewardedAd({ ...SESSION, ssvParams: '' })
    expect(result.granted).toBe(true)
    expect(recorded.displayCalls).toBe(1)
    expect(recorded.targeting).toHaveLength(0)
  })
})
