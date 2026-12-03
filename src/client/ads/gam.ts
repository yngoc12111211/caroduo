'use client'

/**
 * Google Publisher Tag — rewarded web slot (story 7-5 / AQ3).
 *
 * Load GPT lazily CHỈ khi user bấm nút (không làm chậm trang chơi).
 * Không render quảng cáo khi provider=none/demo. Không tin browser event làm
 * bằng chứng xem ad — chỉ dùng để know when to call /api/ads/reward;
 * server mới quyết định có token hay không (qua SSV callback).
 *
 * GPT API: https://support.google.com/admanager/answer/9116812
 * TFAT: https://support.google.com/admanager/answer/3671211
 */

export interface GamSession {
  readonly sessionId: string
  readonly tfat: number
  readonly adUnit: string
  readonly networkCode: string | null
  readonly ssvParams: string
}

interface GamResult {
  readonly granted: boolean
  readonly closedEarly: boolean
}

export interface GptSlot {
  addService(service: unknown): GptSlot
  setTargeting(key: string, value: string): GptSlot
}

interface GptWindow extends Window {
  googletag?: {
    cmd: Array<() => void>
    pubads(): {
      setPrivacySettings(settings: { tagForAgeTreatment: number }): void
      addEventListener(name: string, handler: (event: unknown) => void): void
    }
    defineOutOfPageSlot(path: string, format: unknown): GptSlot
    enums: { OutOfPageFormat: { REWARDED: unknown } }
    enableServices(): void
    display(slot: unknown): void
    destroySlots(slots: unknown[]): void
  }
}

/**
 * Gắn `caroduo_sid`/`timestamp`/`reward` làm targeting của slot.
 *
 * ── Vì sao bắt buộc (sửa 2026-12-03) ───────────────────────────────────────
 * Server tính `ssvParams` rồi truyền xuống, nhưng bản cũ KHÔNG dùng: tham số
 * bị bỏ im lặng. Hệ quả: request quảng cáo không mang `caroduo_sid`, nên
 * callback SSV của Google không bao giờ có session ⇒ `verifySsv` luôn trả
 * `missing_session` ⇒ KHÔNG BAO GIỜ phát được reward ở chế độ GAM. Triệu chứng
 * là "xem quảng cáo xong chờ 15 giây rồi báo lỗi", không có log rõ ràng.
 *
 * `TODO(AQ3-confirm)`: cơ chế chính xác để GAM chuyển custom param vào callback
 * SSV của rewarded web chưa được xác nhận trên tài khoản thật. `setTargeting`
 * là cách phổ biến nhất (GAM chèn targeting vào SSV query). Khi có tài khoản,
 * kiểm 1 lần rồi sửa DUY NHẤT hàm này.
 */
export function applySsvParams(slot: GptSlot, ssvParams: string): void {
  if (ssvParams.length === 0) return
  for (const [key, value] of new URLSearchParams(ssvParams)) {
    // Key rỗng (`a=1&&=b`) không phải targeting hợp lệ — GPT bỏ qua nhưng có
    // thể log warning; lọc luôn cho sạch.
    if (key.length === 0) continue
    slot.setTargeting(key, value)
  }
}

const GPT_SRC = 'https://securepubads.g.doubleclick.net/tag/js/gpt.js'

function promiseGpt(): Promise<NonNullable<GptWindow['googletag']>> {
  const w = window as GptWindow
  if (w.googletag !== undefined && typeof w.googletag.defineOutOfPageSlot === 'function') {
    return Promise.resolve(w.googletag)
  }
  if (document.querySelector(`script[src="${GPT_SRC}"]`) === null) {
    const script = document.createElement('script')
    script.src = GPT_SRC
    script.async = true
    document.head.appendChild(script)
  }
  return new Promise((resolve, reject) => {
    const started = Date.now()
    const poll = () => {
      const gpt = (window as GptWindow).googletag
      if (gpt !== undefined && typeof gpt.defineOutOfPageSlot === 'function') {
        gpt.cmd.push(() => resolve(gpt))
        return
      }
      if (Date.now() - started > 12_000) {
        reject(new Error('GPT không tải được trong 12 giây.'))
        return
      }
      setTimeout(poll, 100)
    }
    poll()
  })
}

/** Hiện rewarded slot; resolve khi granted hoặc user đóng sớm. */
export async function showRewardedAd(session: GamSession): Promise<GamResult> {
  const gpt = await promiseGpt()
  return new Promise<GamResult>((resolve) => {
    gpt.cmd.push(() => {
      // TFAT — 2 = TEEN: tắt personalized ads + ad-serving protections.
      gpt.pubads().setPrivacySettings({ tagForAgeTreatment: session.tfat })

      const slot = gpt.defineOutOfPageSlot(
        session.adUnit,
        gpt.enums.OutOfPageFormat.REWARDED,
      ).addService(gpt.pubads())

      // SSV cần `caroduo_sid` trong callback; không gắn thì server không bao giờ
      // xác minh được (xem `applySsvParams`).
      applySsvParams(slot, session.ssvParams)

      let done = false
      const finish = (result: GamResult) => {
        if (done) return
        done = true
        gpt.destroySlots([slot])
        resolve(result)
      }

      gpt.pubads().addEventListener('rewardedSlotGranted', () => finish({ granted: true, closedEarly: false }))
      gpt.pubads().addEventListener('rewardedSlotClosed', () => finish({ granted: false, closedEarly: true }))

      gpt.pubads().addEventListener('rewardedSlotReady', (event: unknown) => {
        const ready = event as { makeRewardedVisible?: () => boolean }
        if (typeof ready.makeRewardedVisible === 'function' && ready.makeRewardedVisible()) {
          return
        }
        finish({ granted: false, closedEarly: true })
      })

      gpt.display(slot)
    })
  })
}
