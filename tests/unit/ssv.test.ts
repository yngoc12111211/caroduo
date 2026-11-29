/**
 * AQ3 — xác thực SSV callback (thuần, không DB).
 * Chống: giả chữ ký, callback cũ (stale), tham số reward bị chỉnh sửa.
 */

import { describe, it, expect } from 'vitest'

import { parseSsvQuery, signatureBase, signSsv, verifySsv } from '../../src/server/ads/ssv'
import { AD_SESSION_TTL_MS } from '../../src/shared/ads'

const SECRET = 'a-very-long-shared-secret-for-ssv-testing-2026'
const NOW = 1_800_000_000_000

function callback(sessionId: string, overrides: Record<string, string> = {}): string {
  const params = new URLSearchParams({
    caroduo_sid: sessionId,
    timestamp: String(NOW),
    reward: '1',
    ...overrides,
  })
  return `https:// example.test/api/ads/ssv?${params.toString()}`.replace(' ', '')
}

describe('SSV verification', () => {
  it('chữ ký đúng ⇒ hợp lệ', () => {
    const url = callback('session-abc')
    const signed = `${url}&signature=${encodeURIComponent(signSsv(url, SECRET))}`
    const result = verifySsv(signed, SECRET, NOW)
    expect(result.ok).toBe(true)
    expect(result.value?.sessionId).toBe('session-abc')
  })

  it('sai secret / sửa reward ⇒ từ chối', () => {
    const url = callback('session-abc')
    const signed = `${url}&signature=${encodeURIComponent(signSsv(url, SECRET))}`
    expect(verifySsv(signed, 'wrong-secret-value-that-is-long-enough-1234', NOW).ok).toBe(false)

    const tampered = callback('session-abc', { reward: '99' })
    const tamperedSigned = `${tampered}&signature=${encodeURIComponent(signSsv(url, SECRET))}`
    expect(verifySsv(tamperedSigned, SECRET, NOW).ok).toBe(false)
  })

  it('callback quá hạn (stale) ⇒ từ chối trước khi kiểm chữ ký', () => {
    const url = callback('session-abc')
    const signed = `${url}&signature=${encodeURIComponent(signSsv(url, SECRET))}`
    expect(verifySsv(signed, SECRET, NOW + AD_SESSION_TTL_MS + 1).error).toBe('stale')
  })

  it('thiếu session / timestamp / reward ⇒ từ chối', () => {
    expect(parseSsvQuery('https://x.test/api/ads/ssv', NOW).error).toBe('missing_session')
    expect(parseSsvQuery(callback('s', { timestamp: 'abc' }), NOW).error).toBe('bad_timestamp')
    expect(parseSsvQuery(callback('s', { reward: '0' }), NOW).error).toBe('bad_amount')
  })

  it('signatureBase loại signature và sắp xếp params ổn định', () => {
    const a = signatureBase('https://x.test/ssv?b=2&a=1&signature=xxx', SECRET)
    const b = signatureBase('https://x.test/ssv?signature=zzz&a=1&b=2', SECRET)
    expect(a).toBe(b)
    expect(a).toBe('GET\nhttps://x.test/ssv?a=1&b=2')
  })

  it('format query — giữ nguyên thứ tự params, bỏ signature', () => {
    const url = '/api/ads/ssv?caroduo_sid=s1&timestamp=123&reward=1&signature=xxx'
    expect(signatureBase(url, SECRET, 'query')).toBe('caroduo_sid=s1&timestamp=123&reward=1')
  })

  it('format query — ký hex vẫn xác thực được', () => {
    const url = callback('session-abc')
    const signed = `${url}&signature=${signSsv(url, SECRET, 'query', 'hex')}`
    expect(verifySsv(signed, SECRET, NOW, 'query').ok).toBe(true)
    // Sai format ⇒ từ chối (không chấp nhận chữ ký của format khác).
    expect(verifySsv(signed, SECRET, NOW, 'caroduo').ok).toBe(false)
  })

  it('chấp nhận cả chữ ký base64url lẫn hex ở format caroduo', () => {
    const url = callback('session-abc')
    const hex = `${url}&signature=${signSsv(url, SECRET, 'caroduo', 'hex')}`
    expect(verifySsv(hex, SECRET, NOW, 'caroduo').ok).toBe(true)
  })
})
