/** NFR-O2 — client error reporter: payload, không gửi playerId, không throw. */

import { describe, it, expect, vi } from 'vitest'

import { makeErrorReporter } from '../../src/client/errors/ErrorReporter'

describe('makeErrorReporter', () => {
  it('onError gửi source=client + message/stack/url/atMs', () => {
    const post = vi.fn()
    const reporter = makeErrorReporter(post, () => 1234)
    reporter.onError('boom', 'Error: boom\n  at f', '/r/123456')
    expect(post).toHaveBeenCalledTimes(1)
    const payload = JSON.parse(post.mock.calls[0]?.[0] as string)
    expect(payload).toEqual({
      source: 'client',
      message: 'boom',
      stack: 'Error: boom\n  at f',
      url: '/r/123456',
      atMs: 1234,
    })
    expect(payload.playerId).toBeUndefined()
  })

  it('onRejection xử lý Error lẫn giá trị thường', () => {
    const post = vi.fn()
    const reporter = makeErrorReporter(post, () => 1)
    reporter.onRejection(new Error('rejected'))
    reporter.onRejection('plain')
    const first = JSON.parse(post.mock.calls[0]?.[0] as string)
    const second = JSON.parse(post.mock.calls[1]?.[0] as string)
    expect(first.source).toBe('unknown')
    expect(first.message).toBe('rejected')
    expect(first.stack).toContain('Error: rejected')
    expect(second.message).toBe('plain')
    expect(second.stack).toBeUndefined()
  })

  it('post throw ⇒ nuốt, không lan ra trang đang lỗi', () => {
    const reporter = makeErrorReporter(() => { throw new Error('network down') })
    expect(() => reporter.onError('boom')).not.toThrow()
    expect(() => reporter.onRejection('x')).not.toThrow()
  })
})
