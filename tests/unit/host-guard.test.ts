/**
 * Luật "host nội bộ" dùng chung cho E2E — test đúng chỗ hai script từng lệch.
 *
 * Bài học được khoá ở đây: một assert chỉ đỏ khi cấu hình dev CỦA MÌNH tình cờ
 * đúng chưa phải là assert tốt. Bỏ `PUBLIC_ORIGIN` trỏ tunnel (việc phải làm)
 * từng làm 11 assert đỏ oan vì hai script coi `localhost` là rác tuyệt đối.
 */

import { describe, it, expect } from 'vitest'

import { createHostGuard, isLoopbackHost } from '../../scripts/lib/host-guard.mjs'

describe('isLoopbackHost', () => {
  it.each([
    ['localhost', true],
    ['localhost:3000', true],
    ['127.0.0.1', true],
    ['127.0.0.1:3000', true],
    ['[::1]', true],
    ['caroduo.com', false],
    ['app:3000', false],
  ])('%s ⇒ %s', (host, expected) => {
    expect(isLoopbackHost(host)).toBe(expected)
  })
})

describe('createHostGuard — target là domain thật', () => {
  const guard = createHostGuard('caroduo.com')

  it('loopback trong link ⇒ RÁC (người chơi mở link sẽ vào máy mình)', () => {
    expect(guard.isJunk('https://localhost/r/123456')).toBe(true)
    expect(guard.isJunk('http://127.0.0.1:3000/r/123456')).toBe(true)
  })

  it('0.0.0.0 / [::] / tên service Docker ⇒ RÁC', () => {
    expect(guard.isJunk('https://0.0.0.0:3000/r/1')).toBe(true)
    expect(guard.isJunk('https://[::]:3000/r/1')).toBe(true)
    expect(guard.isJunk('http://app:3000/')).toBe(true)
    expect(guard.isJunk('http://ws:3001/')).toBe(true)
  })

  it('domain thật ⇒ sạch', () => {
    expect(guard.isJunk('https://caroduo.com/r/123456')).toBe(false)
    expect(guard.isJunk('https://caroduo.is-a.dev/')).toBe(false)
  })

  it('URL không parse được ⇒ RÁC (không thể chứng minh nó mở được)', () => {
    expect(guard.isJunk('khong-phai-url')).toBe(true)
  })
})

describe('createHostGuard — target là loopback (test local)', () => {
  const guard = createHostGuard('localhost')

  it('localhost là origin ĐÚNG khi chính target là localhost', () => {
    expect(guard.targetIsLoopback).toBe(true)
    expect(guard.isJunk('https://localhost/r/123456')).toBe(false)
  })

  it('nhưng 0.0.0.0 và tên service Docker vẫn sai (không ai gõ được)', () => {
    expect(guard.isJunk('https://0.0.0.0:3000/r/1')).toBe(true)
    expect(guard.isJunk('http://app:3000/')).toBe(true)
  })
})

describe('createHostGuard — target localhost kèm port', () => {
  const guard = createHostGuard('localhost:3000')

  it('vẫn nhận ra target loopback', () => {
    expect(guard.targetIsLoopback).toBe(true)
    expect(guard.isJunk('http://localhost:3000/')).toBe(false)
  })
})
