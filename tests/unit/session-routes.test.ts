/**
 * Story 3-1 AC5/AC6 — route handlers restore/delete KHÔNG cần DB thật.
 * Mock `getDb` để kiểm luồng: hint → kiểm DB → set cookie đã ký; delete →
 * anonymize + xóa cookie. Logic SQL thật đã có ở player-repo.test.ts (PGlite).
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'

const SECRET = 'r'.repeat(48)
const ID = '8f14e45f-ea1b-4c3d-9f2a-1b6c4d8e0a11'
const OTHER = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee'

const findActivePlayer = vi.fn()
const anonymizePlayer = vi.fn()

vi.mock('../../src/server/repo/players', () => ({
  findActivePlayer: (...args: unknown[]) => findActivePlayer(...args),
  anonymizePlayer: (...args: unknown[]) => anonymizePlayer(...args),
}))

vi.mock('../../src/server/db/pool', () => ({
  getDb: () => ({ marker: 'mock-db' }),
}))

import { POST as restore } from '../../src/app/api/session/restore/route'
import { POST as remove } from '../../src/app/api/session/delete/route'
import { NextRequest } from 'next/server'
import { createSessionConfig, verifyPlayerId, EXPIRED_COOKIE } from '../../src/server/session'

function jsonPost(path: string, body: unknown, headerId?: string): NextRequest {
  return new NextRequest(new URL(path, 'http://localhost:3100'), {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(headerId === undefined ? {} : { 'x-caroduo-player': headerId }),
    },
    body: JSON.stringify(body),
  })
}

beforeEach(() => {
  vi.clearAllMocks()
  process.env.COOKIE_HMAC_SECRET = SECRET
  // NODE_ENV readonly theo kiểu Node — Vitest chạy với 'test' (không production)
  // nên createSessionConfig() rơi nhánh dev, đúng kỳ vọng.
})

describe('POST /api/session/restore — AC5', () => {
  it('hint hợp lệ + player active ⇒ set cookie đã ký, trả playerId cũ', async () => {
    findActivePlayer.mockResolvedValue({ id: ID, deleted_at: null })
    const response = await restore(jsonPost('/api/session/restore', { hint: ID }))
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ playerId: ID, restored: true })
    const setCookie = response.headers.get('set-cookie') ?? ''
    expect(setCookie).toContain(`${ID}.`)
    expect(setCookie).toContain('HttpOnly')
    expect(verifyPlayerId(setCookie.split(';')[0]?.split('=')[1], createSessionConfig())).toEqual({
      ok: true,
      playerId: ID,
    })
    expect(findActivePlayer).toHaveBeenCalledWith({ marker: 'mock-db' }, ID)
  })

  it('hint đã xóa / không tồn tại ⇒ 403, KHÔNG set cookie', async () => {
    findActivePlayer.mockResolvedValue(null)
    const response = await restore(jsonPost('/api/session/restore', { hint: ID }))
    expect(response.status).toBe(403)
    expect(response.headers.get('set-cookie')).toBeNull()
  })

  it('hint sai định dạng ⇒ 400, không đụng DB', async () => {
    for (const hint of ['not-uuid', 123, null, undefined, { id: ID }]) {
      const response = await restore(jsonPost('/api/session/restore', { hint }))
      expect(response.status).toBe(400)
    }
    expect(findActivePlayer).not.toHaveBeenCalled()
  })

  it('body không phải JSON ⇒ 400', async () => {
    const request = new NextRequest('http://localhost:3100/api/session/restore', {
      method: 'POST',
      body: 'not-json',
    })
    const response = await restore(request)
    expect(response.status).toBe(400)
  })

  it('không lộ ID khác — hint id A không bao giờ set cookie id B', async () => {
    findActivePlayer.mockResolvedValue({ id: ID, deleted_at: null })
    const response = await restore(jsonPost('/api/session/restore', { hint: ID }))
    const setCookie = response.headers.get('set-cookie') ?? ''
    expect(setCookie).not.toContain(OTHER)
  })
})

describe('POST /api/session/delete — AC6', () => {
  it('có playerId từ middleware ⇒ anonymize + xóa cookie', async () => {
    const deletedAt = new Date('2026-12-08T10:00:00.000Z')
    anonymizePlayer.mockResolvedValue({ gamesKept: 3, consentsDeleted: true, deletedAt })
    const response = await remove(jsonPost('/api/session/delete', {}, ID))
    expect(response.status).toBe(200)
    const body = (await response.json()) as {
      ok: boolean
      gamesKept: number
      deletedAt: string | null
      deadline: string
    }
    expect(body.ok).toBe(true)
    expect(body.gamesKept).toBe(3)
    expect(response.headers.get('set-cookie')).toBe(EXPIRED_COOKIE)
    expect(anonymizePlayer).toHaveBeenCalledWith({ marker: 'mock-db' }, ID)
    // `deletedAt` phản chiếu mốc DB thật, KHÔNG bịa now+24h.
    expect(body.deletedAt).toBe(deletedAt.toISOString())
    // `deadline` là hạn chót NFR-S6, tách hẳn khỏi mốc xoá.
    expect(new Date(body.deadline).getTime()).toBeGreaterThan(Date.now())
    expect(body.deadline).not.toBe(body.deletedAt)
  })

  it('player đã xoá trước đó ⇒ deletedAt null nhưng vẫn 200 (idempotent)', async () => {
    anonymizePlayer.mockResolvedValue({ gamesKept: 0, consentsDeleted: false, deletedAt: null })
    const response = await remove(jsonPost('/api/session/delete', {}, ID))
    expect(response.status).toBe(200)
    const body = (await response.json()) as { ok: boolean; deletedAt: string | null }
    expect(body.ok).toBe(true)
    expect(body.deletedAt).toBeNull()
  })

  it('deletedAt là Date từ DB ⇒ chuẩn hoá ISO, không lộ kiểu Date thô', async () => {
    // pg trả `timestamptz` dạng Date; PGlite có thể trả string. Cả hai phải ra ISO.
    anonymizePlayer.mockResolvedValue({
      gamesKept: 1,
      consentsDeleted: true,
      deletedAt: '2026-12-08 10:00:00+00',
    })
    const response = await remove(jsonPost('/api/session/delete', {}, ID))
    const body = (await response.json()) as { deletedAt: string | null }
    expect(body.deletedAt).toBe('2026-12-08T10:00:00.000Z')
  })

  it('thiếu playerId ⇒ 401, KHÔNG anonymize', async () => {
    const response = await remove(jsonPost('/api/session/delete', {}))
    expect(response.status).toBe(401)
    expect(anonymizePlayer).not.toHaveBeenCalled()
  })

  it('không tin body — dù body gửi playerId khác vẫn dùng header', async () => {
    anonymizePlayer.mockResolvedValue({ gamesKept: 0, consentsDeleted: true, deletedAt: new Date() })
    await remove(jsonPost('/api/session/delete', { playerId: OTHER }, ID))
    expect(anonymizePlayer).toHaveBeenCalledWith({ marker: 'mock-db' }, ID)
    expect(anonymizePlayer).not.toHaveBeenCalledWith({ marker: 'mock-db' }, OTHER)
  })
})
