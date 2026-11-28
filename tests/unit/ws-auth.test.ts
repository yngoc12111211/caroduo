/** Story 4-1 AC1 — auth handshake từ cookie HMAC, KHÔNG tin query/header. */

import { describe, it, expect } from 'vitest'
import type { IncomingMessage } from 'node:http'

import { readCookie, authenticateUpgrade } from '../../src/server/ws/auth'
import {
  createSessionConfig,
  COOKIE_NAME,
  signPlayerId,
} from '../../src/server/session'

const config = createSessionConfig({
  NODE_ENV: 'test',
  COOKIE_HMAC_SECRET: 'dev-secret-at-least-32-bytes-long-caroduo-2026',
})
const PLAYER = '8f14e45f-ea1b-4c3d-9f2a-1b6c4d8e0a11'

function upgrade(cookie?: string, extra: Record<string, string> = {}): IncomingMessage {
  return {
    headers: {
      ...(cookie === undefined ? {} : { cookie }),
      ...extra,
    },
  } as IncomingMessage
}

describe('readCookie', () => {
  it('đọc đúng tên giữa nhiều cookie', () => {
    expect(readCookie(`foo=bar; ${COOKIE_NAME}=abc; other=1`, COOKIE_NAME)).toBe('abc')
  })

  it('không có / rỗng ⇒ undefined', () => {
    expect(readCookie(undefined, COOKIE_NAME)).toBeUndefined()
    expect(readCookie('foo=bar', COOKIE_NAME)).toBeUndefined()
  })
})

describe('authenticateUpgrade', () => {
  it('cookie hợp lệ ⇒ 101 + playerId UUID thuần', () => {
    const result = authenticateUpgrade(
      upgrade(`${COOKIE_NAME}=${signPlayerId(config, PLAYER)}`),
      config,
    )
    expect(result).toEqual({ ok: true, playerId: PLAYER, status: 101 })
  })

  it('không cookie ⇒ 401', () => {
    expect(authenticateUpgrade(upgrade(), config)).toEqual({
      ok: false,
      playerId: null,
      status: 401,
    })
  })

  it('cookie chữ ký sai ⇒ 401', () => {
    const result = authenticateUpgrade(
      upgrade(`${COOKIE_NAME}=${PLAYER}.deadbeef`),
      config,
    )
    expect(result.ok).toBe(false)
    expect(result.status).toBe(401)
  })

  it('UUID không đúng v4-format bị chặn ngay cả khi có dấu chấm + chữ ký', () => {
    const result = authenticateUpgrade(
      upgrade(`${COOKIE_NAME}=not-a-uuid.deadbeef`),
      config,
    )
    expect(result.ok).toBe(false)
    expect(result.status).toBe(401)
  })

  it('KHÔNG tin x-caroduo-player do client gửi', () => {
    const result = authenticateUpgrade(
      upgrade(undefined, { 'x-caroduo-player': PLAYER }),
      config,
    )
    expect(result.ok).toBe(false)
    expect(result.status).toBe(401)
  })

  it('KHÔNG tin query playerId (hàm chỉ nhận headers)', () => {
    const result = authenticateUpgrade(
      upgrade(`${COOKIE_NAME}=${signPlayerId(config, PLAYER)}`),
      config,
    )
    expect(result.playerId).toBe(PLAYER)
  })
})
