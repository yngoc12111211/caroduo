'use client'

/**
 * Form nhập mã — story 3-3 AC2.
 * Chuẩn hoá ở client rồi `router.push('/r/<code>')` — KHÔNG gọi API trung gian.
 * Mã sai do route `/r/[code]` báo lỗi (một nguồn thông báo duy nhất, D2).
 */

import { useState } from 'react'
import { useRouter } from 'next/navigation'

import { normalizeCode, parseCode } from '../../shared/join-code'

export function JoinForm() {
  const router = useRouter()
  const [raw, setRaw] = useState('')
  const [error, setError] = useState('')

  function submit(): void {
    const code = parseCode(raw)
    if (code === null) {
      setError('Nhập đủ 6 chữ số để vào phòng.')
      return
    }
    setError('')
    router.push(`/r/${code}`)
  }

  return (
    <section style={{ display: 'grid', gap: 10 }}>
      <label htmlFor="room-code" style={{ font: '600 15px/1.4 system-ui, sans-serif', color: '#1b2a22' }}>
        Mã phòng (6 chữ số)
      </label>
      <input
        id="room-code"
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="[0-9]{6}"
        maxLength={6}
        value={raw}
        onChange={(event) => {
          setRaw(normalizeCode(event.target.value))
          setError('')
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter') submit()
        }}
        placeholder="123456"
        aria-invalid={error !== ''}
        aria-describedby={error !== '' ? 'join-error' : undefined}
        style={{
          padding: '14px 16px',
          borderRadius: 10,
          border: '1px solid #c7d2c9',
          background: '#fff',
          font: '600 22px/1.2 system-ui, sans-serif',
          letterSpacing: 6,
          color: '#1b2a22',
          width: '100%',
          boxSizing: 'border-box',
        }}
      />
      {error !== '' && (
        <p id="join-error" role="alert" style={{ margin: 0, color: '#b3261e', font: '500 14px/1.5 system-ui, sans-serif' }}>
          {error}
        </p>
      )}
      <button
        type="button"
        onClick={submit}
        style={{
          padding: '14px 18px',
          borderRadius: 10,
          border: 0,
          background: '#1f7a3d',
          color: '#fff',
          font: '700 17px/1.2 system-ui, sans-serif',
          minHeight: 48,
        }}
      >
        Vào phòng
      </button>
    </section>
  )
}
