/**
 * Story 3-1 AC2/AC4/AC7/AC8 — sign/verify/config thuần.
 * Không DB, không HTTP — phần đó nằm ở middleware-repo test.
 */

import { describe, it, expect } from 'vitest'

import {
  COOKIE_MAX_AGE_SECONDS,
  COOKIE_NAME,
  createSessionConfig,
  cookieOptions,
  signPlayerId,
  verifyPlayerId,
} from '../../src/server/session'

const SECRET = 'x'.repeat(48)
const config = createSessionConfig({ COOKIE_HMAC_SECRET: SECRET, NODE_ENV: 'test' })

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

describe('createSessionConfig — AC7', () => {
  it('production thiếu secret ⇒ throw', () => {
    expect(() => createSessionConfig({ NODE_ENV: 'production' })).toThrow(/COOKIE_HMAC_SECRET/)
  })

  it('production secret ngắn (< 32 bytes) ⇒ throw', () => {
    expect(() =>
      createSessionConfig({ NODE_ENV: 'production', COOKIE_HMAC_SECRET: 'short' }),
    ).toThrow(/32 bytes/)
  })

  it('production secret đủ ⇒ ok, secure=true', () => {
    const prod = createSessionConfig({ NODE_ENV: 'production', COOKIE_HMAC_SECRET: SECRET })
    expect(prod.production).toBe(true)
    expect(cookieOptions(prod).secure).toBe(true)
  })

  it('dev thiếu secret ⇒ sinh secret ngẫu nhiên, secure=false', () => {
    const dev = createSessionConfig({ NODE_ENV: 'development' })
    expect(dev.production).toBe(false)
    expect(dev.insecureDev).toBe(true)
    expect(dev.secret.length).toBeGreaterThanOrEqual(32)
    expect(cookieOptions(dev).secure).toBe(false)
  })

  it('hai lần dev boot thiếu secret ⇒ secret KHÁC nhau (không dùng secret cứng)', () => {
    const a = createSessionConfig({ NODE_ENV: 'development' })
    const b = createSessionConfig({ NODE_ENV: 'development' })
    expect(a.secret).not.toBe(b.secret)
  })

  it('cookie flags đúng: httpOnly, SameSite=Lax, 1 năm, Path=/', () => {
    const options = cookieOptions(config)
    expect(options.httpOnly).toBe(true)
    expect(options.sameSite).toBe('lax')
    expect(options.path).toBe('/')
    expect(options.maxAge).toBe(COOKIE_MAX_AGE_SECONDS)
    expect(COOKIE_MAX_AGE_SECONDS).toBe(31_536_000)
  })
})

describe('signPlayerId / verifyPlayerId — AC2, AC4, AC8', () => {
  it('cookie signed verify đúng, trả về đúng playerId', () => {
    const id = '8f14e45f-ea1b-4c3d-9f2a-1b6c4d8e0a11'
    const signed = signPlayerId(config, id)
    expect(signed.startsWith(`${id}.`)).toBe(true)
    expect(verifyPlayerId(signed, config)).toEqual({ ok: true, playerId: id })
  })

  it('100 lần sinh ⇒ 100 UUID v4 khác nhau', () => {
    const ids = new Set<string>()
    for (let i = 0; i < 100; i += 1) {
      const id = signPlayerId(config).split('.')[0] as string
      expect(UUID_V4.test(id)).toBe(true)
      ids.add(id)
    }
    expect(ids.size).toBe(100)
  })

  it('không chứa dấu chấm ngoài phần tách', () => {
    const signed = signPlayerId(config)
    expect(signed.split('.').length).toBe(2)
  })

  describe('cookie bị sửa ⇒ từ chối (AC2)', () => {
    const id = '8f14e45f-ea1b-4c3d-9f2a-1b6c4d8e0a11'
    const signed = signPlayerId(config, id)

    it('sửa 1 ký tự trong UUID', () => {
      const tampered = `${id.slice(0, 5)}a${id.slice(6)}.${signed.split('.')[1]}`
      expect(tampered).not.toBe(signed)
      expect(verifyPlayerId(tampered, config)).toEqual({ ok: false, playerId: null })
    })

    it('sửa 1 ký tự trong HMAC', () => {
      const sig = signed.split('.')[1] as string
      const changed = sig[0] === 'a' ? 'b' : 'a'
      const tampered = `${id}.${changed}${sig.slice(1)}`
      expect(verifyPlayerId(tampered, config)).toEqual({ ok: false, playerId: null })
    })

    it('ký bằng secret KHÁC ⇒ từ chối (giả cookie từ server khác)', () => {
      const other = createSessionConfig({ COOKIE_HMAC_SECRET: 'y'.repeat(48), NODE_ENV: 'test' })
      expect(verifyPlayerId(signPlayerId(other, id), config)).toEqual({ ok: false, playerId: null })
    })

    it('UUID v1 / v3 / v5 ⇒ từ chối trước khi HMAC', () => {
      for (const bad of [
        '8f14e45f-ea1b-1c3d-9f2a-1b6c4d8e0a11',
        '8f14e45f-ea1b-3c3d-9f2a-1b6c4d8e0a11',
        '8f14e45f-ea1b-5c3d-9f2a-1b6c4d8e0a11',
      ]) {
        expect(verifyPlayerId(`${bad}.${'a'.repeat(43)}`, config).ok).toBe(false)
      }
    })
  })

  describe('input hỏng ⇒ ok:false, KHÔNG throw (AC2)', () => {
    for (const [name, value] of [
      ['undefined', undefined],
      ['empty', ''],
      ['thiếu dấu chấm', 'abc'],
      ['hai dấu chấm', 'a.b.c'],
      ['UUID rỗng', '.abc'],
      ['HMAC rỗng', '8f14e45f-ea1b-4c3d-9f2a-1b6c4d8e0a11.'],
      ['HMAC độ dài lẻ', '8f14e45f-ea1b-4c3d-9f2a-1b6c4d8e0a11.a'],
      ['UUID chữ cái ngoài hex', '8f14e45f-ea1b-4c3d-9f2a-1b6c4d8e0azz.abc'],
    ] as const) {
      it(name, () => {
        expect(verifyPlayerId(value, config)).toEqual({ ok: false, playerId: null })
      })
    }
  })

  it('signPlayerId từ chối UUID không v4 — không tự sửa input', () => {
    // randomUUID() có kiểu template literal `${string}-${string}-...`, nên TS
    // chặn chuỗi thường ở compile. Ép kiểu để kiểm runtime guard phòng input
    // từ JSON/DB — nơi TS không bảo vệ được.
    expect(() => signPlayerId(config, 'not-a-uuid' as `${string}-${string}-${string}-${string}-${string}`)).toThrow(/UUID v4/)
  })

  it('AC8 — verify dùng timingSafeEqual: HMAC đúng/sai đều trả kết quả, không ném', () => {
    const signed = signPlayerId(config)
    expect(() => verifyPlayerId(signed, config)).not.toThrow()
    expect(() => verifyPlayerId(`${signed.slice(0, -1)}z`, config)).not.toThrow()
  })
})
