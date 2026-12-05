/**
 * Story 3-6 AC3/AC5 — route POST /api/rooms trả 429 + Retry-After đúng.
 * Mock repo (SQL thật phủ ở room-rate-limit.test.ts trên PGlite).
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'

const ensurePlayer = vi.fn()
const createRoom = vi.fn()
const roomRateStatus = vi.fn()

vi.mock('../../src/server/repo/players', () => ({
  ensurePlayer: (...args: unknown[]) => ensurePlayer(...args),
}))
vi.mock('../../src/server/repo/rooms', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/server/repo/rooms')>()
  return { ...actual, createRoom: (...args: unknown[]) => createRoom(...args) }
})
vi.mock('../../src/server/repo/room-rate-limit', () => ({
  roomRateStatus: (...args: unknown[]) => roomRateStatus(...args),
}))
vi.mock('../../src/server/db/pool', () => ({ getDb: () => ({ marker: 'mock-db' }) }))

import { POST } from '../../src/app/api/rooms/route'
import { NextRequest } from 'next/server'
import { ROOM_RATE_LIMIT } from '../../src/shared/rate-limit'

const ID = '8f14e45f-ea1b-4c3d-9f2a-1b6c4d8e0a11'
const ORIGIN = 'https://caroduo.com'

function post(body: unknown = {}, headerId: string | null = ID) {
  const headers: Record<string, string> = { 'content-type': 'application/json' }
  if (headerId !== null) headers['x-caroduo-player'] = headerId
  return POST(
    new NextRequest(new URL('/api/rooms', ORIGIN), {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    }),
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  ensurePlayer.mockResolvedValue(undefined)
  createRoom.mockResolvedValue({
    id: '11111111-2222-4333-8444-555555555555',
    code: '123456',
    mode: 'realtime',
    rule_set: 'vn',
    opening_rule: 'none',
    board_size: 15,
    status: 'waiting',
    created_by: ID,
    created_at: new Date(),
    expires_at: new Date(),
  })
  roomRateStatus.mockResolvedValue({
    count: 0,
    oldestAt: null,
    limited: false,
    limit: ROOM_RATE_LIMIT,
  })
})

describe('AC3 — 429 + Retry-After', () => {
  it(`count=${ROOM_RATE_LIMIT} ⇒ 429, không gọi ensurePlayer / createRoom`, async () => {
    const oldest = new Date(Date.now() - 10 * 60_000)
    roomRateStatus.mockResolvedValue({
      count: ROOM_RATE_LIMIT,
      oldestAt: oldest,
      limited: true,
      limit: ROOM_RATE_LIMIT,
    })

    const response = await post()
    expect(response.status).toBe(429)
    expect(response.headers.get('Retry-After')).toBe('3000')

    const body = (await response.json()) as {
      error: string
      note: string
      retryAfterSeconds: number
      limit: number
      windowSeconds: number
    }
    expect(body.error).toBe('room_rate_limited')
    expect(body.note).toContain('20 phòng')
    expect(body.note).toContain('3000 giây')
    expect(body.retryAfterSeconds).toBe(3000)
    expect(body.limit).toBe(ROOM_RATE_LIMIT)
    expect(body.windowSeconds).toBe(3600)
    expect(ensurePlayer).not.toHaveBeenCalled()
    expect(createRoom).not.toHaveBeenCalled()
  })

  it('count<limit ⇒ vẫn tạo bình thường, có rate check trước ensurePlayer', async () => {
    roomRateStatus.mockResolvedValue({
      count: 19,
      oldestAt: new Date(),
      limited: false,
      limit: ROOM_RATE_LIMIT,
    })
    const response = await post()
    expect(response.status).toBe(200)
    expect(roomRateStatus).toHaveBeenCalledTimes(1)
    expect(ensurePlayer).toHaveBeenCalledTimes(1)
    expect(createRoom).toHaveBeenCalledTimes(1)
  })

  it('oldestAt=null nhưng limited=true (phòng brutal) ⇒ Retry-After = 3600', async () => {
    roomRateStatus.mockResolvedValue({
      count: 99,
      oldestAt: null,
      limited: true,
      limit: ROOM_RATE_LIMIT,
    })
    const response = await post()
    expect(response.headers.get('Retry-After')).toBe('3600')
  })
})

describe('AC5 — validation trước rate limit (không tiêu quota)', () => {
  it('body sai ⇒ 400, KHÔNG gọi roomRateStatus', async () => {
    const response = await post({ ruleSet: 'khong-ton-tai' })
    expect(response.status).toBe(400)
    expect(roomRateStatus).not.toHaveBeenCalled()
  })

  it('renju ⇒ 400 not_implemented, KHÔNG gọi roomRateStatus', async () => {
    const response = await post({ ruleSet: 'renju' })
    expect(response.status).toBe(400)
    expect((await response.json() as { error: string }).error).toBe('not_implemented')
    expect(roomRateStatus).not.toHaveBeenCalled()
  })

  it('thiếu player header ⇒ 401, KHÔNG gọi roomRateStatus', async () => {
    const response = await post({}, null)
    expect(response.status).toBe(401)
    expect(roomRateStatus).not.toHaveBeenCalled()
  })
})
