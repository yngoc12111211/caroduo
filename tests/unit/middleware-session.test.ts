/**
 * Story 3-1 AC1/AC3/AC9 — middleware gắn cookie và chặn header giả.
 * Dùng `NextRequest` thật của Next 15, không cần server chạy.
 */

import { describe, it, expect, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'

import { applySession } from '../../src/middleware'
import { ipRateLimiter } from '../../src/server/ip-rate-limit'
import {
  COOKIE_NAME,
  PLAYER_HEADER,
  createSessionConfig,
  signPlayerId,
  verifyPlayerId,
} from '../../src/server/session'

const SECRET = 'z'.repeat(48)
const config = createSessionConfig({ COOKIE_HMAC_SECRET: SECRET, NODE_ENV: 'test' })
const VALID_ID = '8f14e45f-ea1b-4c3d-9f2a-1b6c4d8e0a11'
const FAKE_ID = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee'
const VALID_COOKIE = signPlayerId(config, VALID_ID)

function requestWith(options: {
  cookie?: string
  header?: string
  path?: string
}): NextRequest {
  const headers = new Headers()
  if (options.header !== undefined) headers.set(PLAYER_HEADER, options.header)
  if (options.cookie !== undefined) headers.set('cookie', `${COOKIE_NAME}=${options.cookie}`)
  return new NextRequest(new URL(options.path ?? '/board', 'http://localhost:3100'), { headers })
}

describe('middleware — AC1', () => {
  beforeEach(() => {
    ipRateLimiter.reset()
  })
  it('không có cookie ⇒ set cookie mới, UUID v4, httpOnly, SameSite=Lax', () => {
    const response = applySession(requestWith({}), config)
    const setCookie = response.headers.get('set-cookie')
    expect(setCookie).not.toBeNull()
    expect(setCookie).toContain(`${COOKIE_NAME}=`)
    expect(setCookie).toContain('HttpOnly')
    expect(setCookie).toContain('SameSite=lax')
    expect(setCookie).toContain('Max-Age=31536000')
    expect(setCookie).not.toContain('Secure')
    const value = (setCookie ?? '').split(';')[0]?.split('=')[1] ?? ''
    expect(verifyValue(value)).toBe(true)
  })

  it('trang tĩnh /board vẫn đi qua (không redirect, không 404)', () => {
    const response = applySession(requestWith({ path: '/board' }), config)
    expect(response.status).toBe(200)
    expect(response.headers.get('location')).toBeNull()
  })

  it('cookie hợp lệ ⇒ không set cookie mới', () => {
    const response = applySession(requestWith({ cookie: VALID_COOKIE }), config)
    expect(response.headers.get('set-cookie')).toBeNull()
  })

  it('cookie hỏng ⇒ set cookie mới, request vẫn đi qua', () => {
    const response = applySession(requestWith({ cookie: VALID_COOKIE.slice(0, -1) + 'z' }), config)
    expect(response.headers.get('set-cookie')).not.toBeNull()
    expect(response.status).toBe(200)
  })
})

describe('middleware — AC3: header giả bị bỏ qua', () => {
  beforeEach(() => {
    ipRateLimiter.reset()
  })
  it('client gửi header giả + cookie hợp lệ ⇒ header thành VALID_ID', () => {
    const request = requestWith({ cookie: VALID_COOKIE, header: FAKE_ID })
    const response = applySession(request, config)
    const forward = response.headers.get('x-middleware-request-x-caroduo-player')
    expect(forward).toBe(VALID_ID)
    expect(forward).not.toBe(FAKE_ID)
  })

  it('client gửi header giả + KHÔNG cookie ⇒ header thành ID mới (không phải giả)', () => {
    const response = applySession(requestWith({ header: FAKE_ID }), config)
    const forward = response.headers.get('x-middleware-request-x-caroduo-player')
    expect(forward).not.toBe(FAKE_ID)
    const setCookie = response.headers.get('set-cookie') ?? ''
    expect(forward).toBe(setCookie.split(';')[0]?.split('=')[1]?.split('.')[0])
  })
})

describe('middleware — AC9: SameSite=Lax, không Strict', () => {
  beforeEach(() => {
    ipRateLimiter.reset()
  })
  it('cookie có SameSite=Lax, KHÔNG có Strict', () => {
    const setCookie = applySession(requestWith({}), config).headers.get('set-cookie') ?? ''
    expect(setCookie).toContain('SameSite=lax')
    expect(setCookie.toLowerCase()).not.toContain('strict')
  })
})

function verifyValue(value: string): boolean {
  // Dùng chính verify của server: cookie middleware sinh ra phải verify được.
  return verifyPlayerId(value, config).ok
}
