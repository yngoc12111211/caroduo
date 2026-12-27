/**
 * Story 3-2 AC1/AC2/AC3/AC5/AC8 — route POST /api/rooms.
 * Mock repo (SQL thật đã phủ ở room-repo.test.ts trên PGlite), kiểm lớp HTTP:
 * validation, origin URL, creator từ header, chặn Renju/Swap2, không PATCH.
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
  return {
    ...actual,
    createRoom: (...args: unknown[]) => createRoom(...args),
  }
})
vi.mock('../../src/server/db/pool', () => ({ getDb: () => ({ marker: 'mock-db' }) }))
vi.mock('../../src/server/repo/room-rate-limit', () => ({
  roomRateStatus: (...args: unknown[]) => roomRateStatus(...args),
}))

import { POST } from '../../src/app/api/rooms/route'
import { NextRequest } from 'next/server'
import { RoomCodeExhaustedError } from '../../src/server/repo/rooms'
import { ROOM_RATE_LIMIT } from '../../src/shared/rate-limit'

const ID = '8f14e45f-ea1b-4c3d-9f2a-1b6c4d8e0a11'
const ROOM_ID = '11111111-2222-4333-8444-555555555555'
const ORIGIN = 'https://caroduo.com'

function request(body: unknown, headerId?: string, origin = ORIGIN): NextRequest {
  return new NextRequest(new URL('/api/rooms', origin), {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(headerId === undefined ? {} : { 'x-caroduo-player': headerId }),
    },
    body: JSON.stringify(body),
  })
}

/** Gọi route handler — trả NextResponse, KHÔNG phải request. */
function post(body: unknown, headerId?: string, origin = ORIGIN) {
  return POST(request(body, headerId, origin))
}

function okRow(code = '123456') {
  return {
    id: ROOM_ID,
    code,
    mode: 'realtime',
    rule_set: 'vn',
    opening_rule: 'none',
    board_size: 15,
    turn_seconds: 0,
    status: 'waiting',
    created_by: ID,
    created_at: new Date(),
    expires_at: new Date(),
  }
}

beforeEach(() => {
  vi.clearAllMocks()
  ensurePlayer.mockResolvedValue(undefined)
  createRoom.mockResolvedValue(okRow())
  roomRateStatus.mockResolvedValue({
    count: 0,
    oldestAt: null,
    limited: false,
    limit: ROOM_RATE_LIMIT,
  })
})

describe('AC1 — mã + link < 1s, URL từ origin', () => {
  it('trả code 6 số + url = <origin>/r/<code> + label', async () => {
    const response = await post({}, ID)
    expect(response.status).toBe(200)
    const body = (await response.json()) as {
      code: string
      url: string
      label: string
    }
    expect(body.code).toMatch(/^[0-9]{6}$/)
    expect(body.url).toBe(`${ORIGIN}/r/${body.code}`)
    expect(body.label).toBe('Caro Việt Nam · Bình thường')
  })

  /**
   * NFR-S1 — response công khai không được chứa UUID nội bộ.
   * Trước đây route trả `roomId: room.id` dù client không dùng ở đâu.
   */
  it('KHÔNG lộ roomId (UUID phòng) trong response', async () => {
    const response = await post({}, ID)
    const body = (await response.json()) as Record<string, unknown>
    expect(body).not.toHaveProperty('roomId')
    const raw = JSON.stringify(body)
    expect(raw).not.toContain(ROOM_ID)
    // Bất biến chung: không chuỗi nào khớp hình dạng UUID.
    expect(raw).not.toMatch(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i)
  })

  it('KHÔNG tin origin từ body', async () => {
    const response = await post({ origin: 'https://evil.example' }, ID)
    const body = (await response.json()) as { url: string }
    expect(body.url.startsWith(ORIGIN)).toBe(true)
    expect(body.url).not.toContain('evil')
  })

  it('origin localhost vẫn hoạt động (dev)', async () => {
    const response = await post({}, ID, 'http://localhost:3100')
    const body = (await response.json()) as { url: string }
    expect(body.url.startsWith('http://localhost:3100/r/')).toBe(true)
  })
})

describe('AC2 — 2 mode × 3 ruleset × 2 opening × 2 board size', () => {
  const modes = ['realtime', 'correspondence'] as const
  const rulesets = ['vn', 'freestyle', 'standard'] as const
  const openings = ['none'] as const
  const sizes = [15, 19] as const

  for (const mode of modes) {
    for (const ruleSet of rulesets) {
      for (const opening of openings) {
        for (const boardSize of sizes) {
          it(`${mode} · ${ruleSet} · ${opening} · ${boardSize} ⇒ truyền đúng 4 trục xuống repo`, async () => {
            const response = await post({ mode, ruleSet, opening, boardSize }, ID)
            expect(response.status).toBe(200)
            const call = createRoom.mock.calls[0]?.[1] as Record<string, unknown>
            expect(call.mode).toBe(mode)
            expect(call.ruleSet).toBe(ruleSet)
            expect(call.opening).toBe(opening)
            expect(call.boardSize).toBe(boardSize)
          })
        }
      }
    }
  }

  it('không lệch trục — opening không ghi đè rule_set', async () => {
    await post({ ruleSet: 'standard', opening: 'none' }, ID)
    const call = createRoom.mock.calls[0]?.[1] as Record<string, unknown>
    expect(call.ruleSet).toBe('standard')
    expect(call.opening).toBe('none')
  })

  it('trả settings trong body để client hiển thị lại', async () => {
    const response = await post({ ruleSet: 'freestyle', boardSize: 19 }, ID)
    const body = (await response.json()) as { settings: Record<string, unknown> }
    expect(body.settings).toEqual({
      mode: 'realtime',
      ruleSet: 'freestyle',
      opening: 'none',
      boardSize: 19,
      turnSeconds: 0,
      bestOf: 1,
    })
  })
})

describe('đấu loạt — validate bestOf trong POST /api/rooms', () => {
  it.each([1, 3, 5])('realtime + bestOf=%s ⇒ truyền xuống repo + trả lại body', async (bestOf) => {
    const response = await post({ mode: 'realtime', bestOf }, ID)
    expect(response.status).toBe(200)
    const call = createRoom.mock.calls[0]?.[1] as Record<string, unknown>
    expect(call.bestOf).toBe(bestOf)
    const body = (await response.json()) as { settings: Record<string, unknown> }
    expect(body.settings.bestOf).toBe(bestOf)
  })

  it('không gửi bestOf ⇒ mặc định 1 (ván đơn)', async () => {
    await post({}, ID)
    const call = createRoom.mock.calls[0]?.[1] as Record<string, unknown>
    expect(call.bestOf).toBe(1)
  })

  it('giá trị lạ ⇒ 400 invalid_settings, KHÔNG đụng DB', async () => {
    for (const bad of [0, 2, 4, 7, '3', null, true, 3.5]) {
      const response = await post({ bestOf: bad }, ID)
      expect(response.status).toBe(400)
      expect(await response.json()).toMatchObject({ error: 'invalid_settings' })
    }
    expect(ensurePlayer).not.toHaveBeenCalled()
    expect(createRoom).not.toHaveBeenCalled()
  })

  it('correspondence + bestOf > 1 ⇒ 400 invalid_settings', async () => {
    for (const bestOf of [3, 5]) {
      const response = await post({ mode: 'correspondence', bestOf }, ID)
      expect(response.status).toBe(400)
      expect(await response.json()).toMatchObject({ error: 'invalid_settings' })
    }
    expect(createRoom).not.toHaveBeenCalled()
  })

  it('realtime + bestOf + turnSeconds đi cùng nhau được', async () => {
    const response = await post({ mode: 'realtime', bestOf: 3, turnSeconds: 30 }, ID)
    expect(response.status).toBe(200)
    const call = createRoom.mock.calls[0]?.[1] as Record<string, unknown>
    expect(call.bestOf).toBe(3)
    expect(call.turnSeconds).toBe(30)
  })
})

describe('turn timer — validate turnSeconds trong POST /api/rooms', () => {
  it.each([0, 15, 30, 60])('realtime + turnSeconds=%s ⇒ truyền xuống repo + trả lại body', async (turnSeconds) => {
    const response = await post({ mode: 'realtime', turnSeconds }, ID)
    expect(response.status).toBe(200)
    const call = createRoom.mock.calls[0]?.[1] as Record<string, unknown>
    expect(call.turnSeconds).toBe(turnSeconds)
    const body = (await response.json()) as { settings: Record<string, unknown> }
    expect(body.settings.turnSeconds).toBe(turnSeconds)
  })

  it('không gửi turnSeconds ⇒ mặc định 0 (tắt)', async () => {
    await post({}, ID)
    const call = createRoom.mock.calls[0]?.[1] as Record<string, unknown>
    expect(call.turnSeconds).toBe(0)
  })

  it('giá trị lạ ⇒ 400 invalid_settings, KHÔNG đụng DB', async () => {
    for (const bad of [10, 45, 120, -1, '30', null, true, 15.5]) {
      const response = await post({ turnSeconds: bad }, ID)
      expect(response.status).toBe(400)
      expect(await response.json()).toMatchObject({ error: 'invalid_settings' })
    }
    expect(ensurePlayer).not.toHaveBeenCalled()
    expect(createRoom).not.toHaveBeenCalled()
  })

  it('correspondence + turnSeconds > 0 ⇒ 400 invalid_settings (đánh theo lượt không có đồng hồ)', async () => {
    const response = await post({ mode: 'correspondence', turnSeconds: 30 }, ID)
    expect(response.status).toBe(400)
    expect(await response.json()).toMatchObject({ error: 'invalid_settings' })
    expect(createRoom).not.toHaveBeenCalled()
  })
})

describe('AC3 — Renju / Swap2 chặn 400', () => {
  it.each([
    { ruleSet: 'renju' },
    { opening: 'swap2' },
    { ruleSet: 'renju', opening: 'swap2' },
  ])('%o ⇒ 400 not_implemented, KHÔNG đụng DB', async (bad) => {
    const response = await post(bad, ID)
    expect(response.status).toBe(400)
    expect(await response.json()).toMatchObject({ error: 'not_implemented', note: 'Sắp có ở v1.1' })
    expect(ensurePlayer).not.toHaveBeenCalled()
    expect(createRoom).not.toHaveBeenCalled()
  })

  it('id lạ ⇒ 400 invalid_settings', async () => {
    for (const bad of [
      { mode: 'ranked' },
      { ruleSet: 'holeinone' },
      { opening: 'swap1' },
      { boardSize: 21 },
      { boardSize: '15' },
    ]) {
      const response = await post(bad, ID)
      expect(response.status).toBe(400)
      expect(await response.json()).toMatchObject({ error: 'invalid_settings' })
    }
    expect(createRoom).not.toHaveBeenCalled()
  })
})

describe('AC5 — mặc định', () => {
  it('body {} ⇒ mặc định VN/realtime/none/15', async () => {
    const response = await post({}, ID)
    expect(response.status).toBe(200)
    const call = createRoom.mock.calls[0]?.[1] as Record<string, unknown>
    expect(call.mode).toBe('realtime')
    expect(call.ruleSet).toBe('vn')
    expect(call.opening).toBe('none')
    expect(call.boardSize).toBe(15)
    expect(call.turnSeconds).toBe(0)
  })

  it('không có header ⇒ 401, không đụng DB', async () => {
    const response = await post({})
    expect(response.status).toBe(401)
    expect(ensurePlayer).not.toHaveBeenCalled()
    expect(createRoom).not.toHaveBeenCalled()
  })

  it('creatorId lấy từ header, KHÔNG lấy từ body', async () => {
    await post({ creatorId: 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee' }, ID)
    expect(ensurePlayer).toHaveBeenCalledWith({ marker: 'mock-db' }, ID)
    const call = createRoom.mock.calls[0]?.[1] as Record<string, unknown>
    expect(call.creatorId).toBe(ID)
  })

  it('body không phải JSON ⇒ 400 (có header hợp lệ)', async () => {
    const request = new NextRequest('http://localhost:3100/api/rooms', {
      method: 'POST',
      headers: { 'x-caroduo-player': ID },
      body: 'not-json',
    })
    expect((await POST(request)).status).toBe(400)
  })
})

describe('AC8 — không đổi luật sau khi tạo', () => {
  it('body có roomId ⇒ vẫn tạo phòng MỚI, roomId bị bỏ qua', async () => {
    const response = await post({ roomId: '99999999-9999-4999-8999-999999999999' }, ID)
    expect(response.status).toBe(200)
    expect(createRoom).toHaveBeenCalledTimes(1)
    expect(createRoom.mock.calls[0]?.[1]).not.toHaveProperty('roomId')
  })

  it('module KHÔNG export PATCH/PUT/DELETE', async () => {
    const mod = await import('../../src/app/api/rooms/route')
    expect(mod).not.toHaveProperty('PATCH')
    expect(mod).not.toHaveProperty('PUT')
    expect(mod).not.toHaveProperty('DELETE')
  })
})

describe('room_code_exhausted ⇒ 503', () => {
  it('RoomCodeExhaustedError ⇒ 503, không ném 500', async () => {
    createRoom.mockRejectedValue(new RoomCodeExhaustedError())
    const response = await post({}, ID)
    expect(response.status).toBe(503)
    expect(await response.json()).toMatchObject({ error: 'room_code_exhausted' })
  })

  it('lỗi lạ vẫn ném ra (không nuốt)', async () => {
    createRoom.mockRejectedValue(new Error('disk on fire'))
    await expect(post({}, ID)).rejects.toThrow('disk on fire')
  })
})
