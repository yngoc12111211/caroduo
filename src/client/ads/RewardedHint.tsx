'use client'

/**
 * Nút "Xem quảng cáo để xem gợi ý nước đi" — story 7-5 (F-16 AC1/AC2/AC3).
 *
 * ⚠️ Chưa có network (AQ3): server mặc định `ADS_PROVIDER=none` ⇒ endpoint
 * status trả enabled=false ⇒ component KHÔNG render gì. Ở `demo` (E2E/dev),
 * nút đổi token lấy hint thật từ AI core — nhưng KHÔNG phải ad thật, KHÔNG
 * sinh tiền. Khi có network có SSV, adapter sẽ thay bước `POST /ads/reward`
 * bằng callback xác nhận đã xem; phần còn lại giữ nguyên.
 *
 * Token chỉ sống trong React state (memory) — reload trang làm mất token,
 * không bị phạt (AC3), cũng không nhận hint nếu chưa xem xong ad.
 */

import { useEffect, useState } from 'react'

interface AdsStatus {
  readonly enabled: boolean
  readonly remaining: number
  readonly cap: number
}

interface Hint {
  readonly notation: string
}

type Phase = 'idle' | 'loading' | 'done' | 'error'

export function RewardedHint({ code }: { readonly code?: string }) {
  const [roomCode, setRoomCode] = useState<string | null>(code ?? null)
  const [status, setStatus] = useState<AdsStatus | null>(null)
  const [phase, setPhase] = useState<Phase>('idle')
  const [hint, setHint] = useState<Hint | null>(null)
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (code !== undefined) return
    // Trang /r/<code> truyền prop; board preview thì không có ván thật ⇒ ẩn.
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
        // Không có mạng / route lỗi ⇒ ẩn nút, không làm hỏng màn hình kết quả.
      })
    return () => controller.abort()
  }, [])

  // Provider chưa chọn ⇒ KHÔNG render. Không có quảng cáo giả trên production.
  if (roomCode === null || status === null || !status.enabled || status.remaining <= 0) return null

  async function redeem(): Promise<void> {
    setPhase('loading')
    setMessage('')
    try {
      const rewarded = await fetch('/api/ads/reward', { method: 'POST' })
      const rewardedJson = (await rewarded.json()) as { token?: string; remaining?: number }
      if (!rewarded.ok || typeof rewardedJson.token !== 'string') {
        setPhase('error')
        setMessage('Không thể mở quảng cáo lúc này. Bạn không bị mất lượt.')
        return
      }
      if (typeof rewardedJson.remaining === 'number') {
        setStatus((s) => (s === null ? s : { ...s, remaining: rewardedJson.remaining ?? 0 }))
      }

      const asked = await fetch(`/api/rooms/${roomCode}/hint`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ token: rewardedJson.token }),
      })
      const askedJson = (await asked.json()) as { hint?: Hint; error?: string }
      if (!asked.ok || askedJson.hint === undefined) {
        setPhase('error')
        setMessage('Chưa nhận được gợi ý. Bạn không bị phạt — có thể thử lại lần sau.')
        return
      }
      setHint(askedJson.hint)
      setPhase('done')
    } catch {
      setPhase('error')
      setMessage('Kết nối gián đoạn. Bạn không bị phạt.')
    }
  }

  return (
    <div style={{ display: 'grid', gap: 6 }}>
      <button type="button" disabled={phase === 'loading'} onClick={() => void redeem()}>
        {phase === 'loading' ? 'Đang chuẩn bị…' : 'Xem quảng cáo để xem gợi ý nước đi'}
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
