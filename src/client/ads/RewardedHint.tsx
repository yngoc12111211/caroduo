'use client'

/**
 * Nút "Xem quảng cáo để xem gợi ý nước đi" — story 7-5 (F-16 AC1/AC2/AC3).
 *
 * Hai chế độ:
 *   demo — E2E/dev: gọi /api/ads/reward rồi đổi lấy hint (không tiền thật).
 *   gam  — production: xin session (kèm TFAT=TEEN nếu minor) → GPT rewarded
 *          slot → đợi SSV callback xác nhận → /api/ads/reward {sessionId} →
 *          đổi hint. Client KHÔNG tự tin `rewardedSlotGranted`.
 *   none — ẩn nút (mặc định production cho tới khi cấu hình GAM đầy đủ).
 */

import { useEffect, useState } from 'react'

import { showRewardedAd, type GamSession } from './gam'
import { tapButton } from '../ui/tap'

export interface AdsStatus {
  readonly enabled: boolean
  readonly provider: 'none' | 'demo' | 'gam'
  readonly remaining: number
  readonly cap: number
  readonly minor: boolean
}

interface SessionResponse {
  readonly sessionId?: string
  readonly tfat?: number
  readonly adUnit?: string
  readonly networkCode?: string | null
  readonly ssvParams?: string
  readonly remaining?: number
  readonly error?: string
}

interface Hint {
  readonly notation: string
}

/**
 * Nút xem quảng cáo — trước đây KHÔNG có style nên cao ~21px (nút mặc định
 * trình duyệt). Chỉ render khi `ADS_PROVIDER` bật (demo/gam) nên quét trang
 * production tĩnh không thấy; tới lúc bật quảng cáo thật (AQ3) người chơi
 * phải bấm đúng mục tiêu chính của monetization ⇒ phải ≥ 44px (NFR-A2).
 */
const rewardButtonStyle: React.CSSProperties = {
  ...tapButton,
  padding: '10px 14px',
  borderRadius: 10,
  border: '1px solid #c7d2c9',
  background: '#fff',
  color: '#1b2a22',
  font: '600 15px/1.2 system-ui, sans-serif',
  cursor: 'pointer',
}

type Phase = 'idle' | 'loading' | 'waiting_ssv' | 'done' | 'error'

/**
 * Có được render nút "Xem quảng cáo" hay không — hàm THUẦN để test được.
 *
 * ── Vì sao phải lọc `minor` (sửa 2026-12-03) ───────────────────────────────
 * `/api/ads/status` đã trả `minor`, nhưng bản cũ chỉ kiểm `enabled` +
 * `remaining`. Người khai < 18 vẫn thấy nút và xem được quảng cáo; tới bước
 * SSV thì `completeSsvSession` trả `reward_issued=false` ⇒ họ mất thời gian
 * xem ad mà không nhận gì. Nghiêm trọng hơn: NFR-C2/AQ3 yêu cầu KHÔNG phục vụ
 * quảng cáo cá nhân hoá cho người chưa đủ tuổi — nút này là cửa duy nhất.
 */
export function shouldShowRewardedHint(
  roomCode: string | null,
  status: AdsStatus | null,
): boolean {
  if (roomCode === null || status === null) return false
  if (!status.enabled) return false
  if (status.minor) return false
  return status.remaining > 0
}

export function RewardedHint({ code }: { readonly code?: string }) {
  const [roomCode, setRoomCode] = useState<string | null>(code ?? null)
  const [status, setStatus] = useState<AdsStatus | null>(null)
  const [phase, setPhase] = useState<Phase>('idle')
  const [hint, setHint] = useState<Hint | null>(null)
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (code !== undefined) return
    const match = window.location.pathname.match(/\/r\/(\d{6})/)
    if (match?.[1] !== undefined) setRoomCode(match[1])
  }, [code])

  useEffect(() => {
    const controller = new AbortController()
    fetch('/api/ads/status', { signal: controller.signal })
      .then((r) => (r.ok ? (r.json() as Promise<AdsStatus>) : null))
      .then((data) => {
        if (data !== null) setStatus(data)
      })
      .catch(() => {
        // Không có mạng ⇒ ẩn nút, không làm hỏng màn hình kết quả.
      })
    return () => controller.abort()
  }, [])

  // Provider chưa cấu hình / hết lượt / người chơi khai báo < 18 ⇒ KHÔNG render.
  if (!shouldShowRewardedHint(roomCode, status)) return null

  /**
   * Gắn mã phòng vào URL để server CHẶN TRƯỚC khi mở phiên / cấp token
   * (xem `/api/ads/session` và `/api/ads/reward`). Nhờ vậy người chơi không xem
   * xong quảng cáo mới biết ván chưa kết thúc.
   */
  const withCode = (path: string): string =>
    roomCode === null ? path : `${path}?code=${encodeURIComponent(roomCode)}`

  async function redeemWithHint(token: string, remaining?: number): Promise<boolean> {
    if (typeof remaining === 'number') {
      setStatus((s) => (s === null ? s : { ...s, remaining }))
    }
    const asked = await fetch(`/api/rooms/${roomCode}/hint`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ token }),
    })
    const askedJson = (await asked.json()) as { hint?: Hint; error?: string }
    if (!asked.ok || askedJson.hint === undefined) return false
    setHint(askedJson.hint)
    setPhase('done')
    return true
  }

  async function redeemDemo(): Promise<void> {
    const rewarded = await fetch(withCode('/api/ads/reward'), { method: 'POST' })
    const json = (await rewarded.json()) as { token?: string; remaining?: number; error?: string }
    if (!rewarded.ok || typeof json.token !== 'string') throw new Error(String(json.error ?? 'reward_failed'))
    if (!(await redeemWithHint(json.token, json.remaining))) throw new Error('hint_failed')
  }

  async function redeemGam(): Promise<void> {
    const opened = await fetch(withCode('/api/ads/session'), { method: 'POST' })
    const json = (await opened.json()) as SessionResponse
    if (!opened.ok || typeof json.sessionId !== 'string') {
      throw new Error(String(json.error ?? 'session_failed'))
    }
    const session: GamSession = {
      sessionId: json.sessionId,
      tfat: json.tfat ?? 0,
      adUnit: json.adUnit ?? '',
      networkCode: json.networkCode ?? null,
      ssvParams: json.ssvParams ?? '',
    }
    if (session.adUnit.length === 0) throw new Error('missing_ad_unit')

    setPhase('waiting_ssv')
    const ad = await showRewardedAd(session)
    if (!ad.granted) throw new Error('ad_closed_early')

    // Đợi SSV callback từ Google phát token. Poll tối đa 15s — timeout thì
    // hiện thông báo, KHÔNG phạt (AC3). Token chỉ có khi server xác nhận.
    const deadline = Date.now() + 15_000
    let token: string | null = null
    let remaining: number | undefined
    while (Date.now() < deadline) {
      const claimed = await fetch('/api/ads/reward', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ sessionId: session.sessionId }),
      })
      const claimedJson = (await claimed.json()) as { token?: string; remaining?: number; error?: string }
      if (claimed.ok && typeof claimedJson.token === 'string') {
        token = claimedJson.token
        remaining = claimedJson.remaining
        break
      }
      await new Promise((r) => setTimeout(r, 800))
    }
    if (token === null) throw new Error('ssv_timeout')
    if (!(await redeemWithHint(token, remaining))) throw new Error('hint_failed')
  }

  async function redeem(): Promise<void> {
    setPhase('loading')
    setMessage('')
    try {
      if (status?.provider === 'gam') await redeemGam()
      else await redeemDemo()
    } catch (err) {
      setPhase('error')
      const code = err instanceof Error ? err.message : 'unknown'
      setMessage(
        code === 'ad_closed_early'
          ? 'Bạn đã đóng quảng cáo. Bạn không bị mất lượt.'
          : 'Chưa nhận được gợi ý. Bạn không bị phạt — có thể thử lại lần sau.',
      )
    }
  }

  return (
    <div style={{ display: 'grid', gap: 6 }}>
      <button
        type="button"
        disabled={phase === 'loading' || phase === 'waiting_ssv'}
        onClick={() => void redeem()}
        style={rewardButtonStyle}
      >
        {phase === 'loading'
          ? 'Đang chuẩn bị…'
          : phase === 'waiting_ssv'
            ? 'Đang xác nhận đã xem…'
            : 'Xem quảng cáo để xem gợi ý nước đi'}
      </button>
      {hint !== null && (
        <p aria-live="polite" style={{ margin: 0 }}>
          Gợi ý: <strong>{hint.notation}</strong>
        </p>
      )}
      {phase === 'error' && (
        <p role="status" style={{ margin: 0 }}>
          {message}
        </p>
      )}
    </div>
  )
}
