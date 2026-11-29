/** NFR-O2 — error tracking: sanitize, normalize, limiter, server handlers. */

import { describe, it, expect, vi } from 'vitest'

import {
  ErrorReportLimiter,
  MAX_MESSAGE_CHARS,
  MAX_REPORTS_PER_WINDOW,
  ERROR_WINDOW_MS,
  installServerErrorTracking,
  normalizeErrorReport,
  sanitizeText,
} from '../../src/server/error-report'

describe('sanitizeText', () => {
  it('xoá cookie/secret/token — KHÔNG lộ giá trị (NFR-S1/S5)', () => {
    const raw = 'caroduo_pid=abc.def; token=supersecret; Authorization: Bearer xyz123'
    const out = sanitizeText(raw, 1000)
    expect(out).not.toContain('abc.def')
    expect(out).not.toContain('supersecret')
    expect(out).not.toContain('xyz123')
    expect(out).toContain('[redacted]')
  })

  it('cắt ngắn theo maxChars', () => {
    expect(sanitizeText('x'.repeat(50), 10)).toBe('x'.repeat(10))
  })

  it('xử lý cả dạng JSON key:value', () => {
    const out = sanitizeText('{"secret":"hunter2","message":"boom"}', 1000)
    expect(out).not.toContain('hunter2')
    expect(out).toContain('boom')
  })
})

describe('normalizeErrorReport', () => {
  it('thiếu message ⇒ null (không log report rác)', () => {
    expect(normalizeErrorReport({ message: undefined, stack: 'x' })).toBeNull()
    expect(normalizeErrorReport({ message: '   ' })).toBeNull()
    expect(normalizeErrorReport({ message: 42 as unknown as string })).toBeNull()
  })

  it('chuẩn hoá stack/url/source/atMs, sanitize message', () => {
    const report = normalizeErrorReport({
      message: 'boom token=abc',
      stack: 'Error: boom\n  at f (x.js:1:1)',
      url: 'https://example.com/r/123456',
      source: 'client',
      atMs: 500,
    }, 1000)
    expect(report).not.toBeNull()
    expect(report?.message).not.toContain('abc')
    expect(report?.stack).toContain('at f')
    expect(report?.url).toBe('https://example.com/r/123456')
    expect(report?.source).toBe('client')
    expect(report?.atMs).toBe(500)
  })

  it('source lạ ⇒ unknown; atMs tương lai ⇒ clamp về now', () => {
    const report = normalizeErrorReport({ message: 'x', source: 'hacker', atMs: 99999 }, 1000)
    expect(report?.source).toBe('unknown')
    expect(report?.atMs).toBe(1000)
  })

  it('message/stack quá dài ⇒ cắt đúng hằng số', () => {
    const report = normalizeErrorReport({
      message: 'a'.repeat(5000),
      stack: 'b'.repeat(9000),
    })
    expect(report?.message).toHaveLength(MAX_MESSAGE_CHARS)
    expect(report?.stack).toHaveLength(4000)
  })
})

describe('ErrorReportLimiter', () => {
  it(`tối đa ${MAX_REPORTS_PER_WINDOW} report / player / cửa sổ`, () => {
    const limiter = new ErrorReportLimiter()
    for (let i = 0; i < MAX_REPORTS_PER_WINDOW; i += 1) {
      expect(limiter.check('p-1', 1000)).toBe(true)
    }
    expect(limiter.check('p-1', 1000)).toBe(false)
  })

  it('cửa sổ cũ rơi ra ⇒ được gửi lại', () => {
    const limiter = new ErrorReportLimiter()
    for (let i = 0; i < MAX_REPORTS_PER_WINDOW; i += 1) limiter.check('p-1', 1000)
    expect(limiter.check('p-1', 1000 + ERROR_WINDOW_MS + 1)).toBe(true)
  })

  it('mỗi player độc lập, reset xoá sạch', () => {
    const limiter = new ErrorReportLimiter(1000, 1)
    expect(limiter.check('p-1', 100)).toBe(true)
    expect(limiter.check('p-1', 100)).toBe(false)
    expect(limiter.check('p-2', 100)).toBe(true)
    limiter.reset()
    expect(limiter.check('p-1', 100)).toBe(true)
  })
})

describe('installServerErrorTracking', () => {
  it('log uncaught + rejection có stack, rồi gọi exitOnFatal', () => {
    const log = vi.fn()
    const exit = vi.fn()
    const remove = installServerErrorTracking(log, { exitOnFatal: exit })
    try {
      const err = new Error('boom secret=xyz')
      process.emit('uncaughtException', err)
      expect(log).toHaveBeenCalledWith('error.server_uncaught', expect.objectContaining({
        message: expect.not.stringContaining('xyz'),
        stack: expect.any(String),
      }))
      expect(exit).toHaveBeenCalledTimes(1)

      process.emit('unhandledRejection', 'plain reason', Promise.resolve())
      expect(log).toHaveBeenCalledWith('error.server_unhandled_rejection', expect.objectContaining({
        message: 'plain reason',
      }))
    } finally {
      remove()
    }
  })

  it('sau khi huỷ ⇒ listener được gỡ (không ô nhiễm process)', () => {
    const log = vi.fn()
    const before = process.listenerCount('unhandledRejection')
    const remove = installServerErrorTracking(log)
    expect(process.listenerCount('unhandledRejection')).toBe(before + 1)
    remove()
    expect(process.listenerCount('unhandledRejection')).toBe(before)
    expect(log).not.toHaveBeenCalled()
  })
})
