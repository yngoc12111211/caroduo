/**
 * GET /api/rooms/[code]/events — stream SSE chỉ được chuyển tiếp sự kiện của
 * ĐÚNG phòng nó đang phục vụ (hồi quy 2026-12-03).
 *
 * ── Lỗi gốc ────────────────────────────────────────────────────────────────
 * `roomEvents.notify` khoá theo `code`. Mã phòng được NHẢ khi phòng cũ
 * `finished` (partial UNIQUE `idx_rooms_code_active`), nên phòng KHÁC có thể
 * nhận lại đúng mã đó. Tab đang chờ ở màn hình kết quả của phòng CŨ sẽ nhận
 * `room_changed` của phòng MỚI ⇒ `window.location.reload()` ⇒ rơi vào ván của
 * người lạ.
 *
 * Test đọc BYTE THẬT của stream để chắc rằng bộ lọc nằm trên đường phát sự
 * kiện, không chỉ ở repo.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'

const currentRoomIdForCode = vi.fn()

vi.mock('../../src/server/db/pool', () => ({ getDb: () => ({ marker: 'mock-db' }) }))
vi.mock('../../src/server/repo/room-lookup', () => ({
  currentRoomIdForCode: (...args: unknown[]) => currentRoomIdForCode(...args),
}))

import { GET } from '../../src/app/api/rooms/[code]/events/route'
import { roomEvents } from '../../src/server/room-events'

const PLAYER = '8f14e45f-ea1b-4c3d-9f2a-1b6c4d8e0a11'
const CODE = '123456'

function request(code = CODE, signal?: AbortSignal) {
  return new NextRequest(new URL(`/api/rooms/${code}/events`, 'https://caroduo.com'), {
    headers: { 'x-caroduo-player': PLAYER },
    ...(signal === undefined ? {} : { signal }),
  })
}

/**
 * Đọc stream tới khi có `n` khung `event:` rồi HUỶ bằng `AbortSignal`.
 * Không dùng `reader.cancel()`: read() đang treo không được đánh thức bởi
 * cancel trong môi trường Node của vitest (đo được 25s chờ heartbeat).
 */
async function readFrames(
  body: ReadableStream<Uint8Array>,
  n: number,
  controller: AbortController,
  ms = 2000,
): Promise<string> {
  const reader = body.getReader()
  const decoder = new TextDecoder()
  let text = ''
  const deadline = setTimeout(() => controller.abort(), ms)
  try {
    while ((text.match(/event: /g) ?? []).length < n) {
      const { value, done } = await reader.read()
      if (done) break
      if (value !== undefined) text += decoder.decode(value, { stream: true })
    }
  } catch {
    // abort làm read() reject — dùng những byte đã nhận.
  } finally {
    clearTimeout(deadline)
    controller.abort()
  }
  return text
}

beforeEach(() => {
  vi.clearAllMocks()
  currentRoomIdForCode.mockResolvedValue('room-current')
})

describe('GET /events — lọc sự kiện theo phòng', () => {
  it('phòng KHÁC dùng lại mã ⇒ không chuyển tiếp room_changed', async () => {
    const controller = new AbortController()
    const res = await GET(request(CODE, controller.signal), {
      params: Promise.resolve({ code: CODE }),
    })
    expect(res.status).toBe(200)
    expect(res.body).not.toBeNull()

    const reading = readFrames(res.body as ReadableStream<Uint8Array>, 2, controller)
    // Chờ route subscribe xong (subscribe nằm trong start() của ReadableStream).
    await new Promise((r) => setTimeout(r, 80))
    roomEvents.notify({ code: CODE, roomId: 'room-someone-else', reason: 'rematch_created', atMs: 1 })
    roomEvents.notify({ code: CODE, roomId: 'room-current', reason: 'rematch_created', atMs: 2 })

    const text = await reading
    expect(text).toContain('event: ready')
    expect(text).toContain('event: room_changed')
    // Chỉ MỘT khung room_changed — cái của phòng khác bị bỏ.
    expect((text.match(/event: room_changed/g) ?? []).length).toBe(1)
    expect(text).toContain(CODE)
    // Không được rò `roomId` (UUID nội bộ) ra client.
    expect(text).not.toContain('room-current')
    expect(text).not.toContain('room-someone-else')
  })

  it('mã không tồn tại (roomId null) ⇒ không chuyển tiếp gì', async () => {
    currentRoomIdForCode.mockResolvedValue(null)
    const controller = new AbortController()
    const res = await GET(request(CODE, controller.signal), {
      params: Promise.resolve({ code: CODE }),
    })
    const reading = readFrames(res.body as ReadableStream<Uint8Array>, 2, controller, 500)
    await new Promise((r) => setTimeout(r, 80))
    roomEvents.notify({ code: CODE, roomId: 'room-whatever', reason: 'rematch_created', atMs: 1 })
    const text = await reading
    expect(text).toContain('event: ready')
    expect(text).not.toContain('event: room_changed')
  })

  it('DB lỗi khi tra phòng ⇒ KHÔNG giữ suất stream (không rò)', async () => {
    currentRoomIdForCode.mockRejectedValue(new Error('db down'))
    const before = roomEvents.streamsFor(PLAYER)

    const controller = new AbortController()
    await expect(
      GET(request(CODE, controller.signal), { params: Promise.resolve({ code: CODE }) }),
    ).rejects.toThrow('db down')

    // Suất PHẢI được trả — nếu không, mỗi lần DB chập chờn lại mất 1/3 suất
    // của người chơi, và 3 lần là họ vĩnh viễn không mở lại được (429 mãi).
    expect(roomEvents.streamsFor(PLAYER)).toBe(before)
  })

  it('vượt trần stream ⇒ 429 (không giữ kết nối)', async () => {    const controllers: AbortController[] = []
    for (let i = 0; i < 3; i += 1) {
      const controller = new AbortController()
      controllers.push(controller)
      const res = await GET(request(`${i}${CODE}`.slice(0, 6), controller.signal), {
        params: Promise.resolve({ code: `${i}${CODE}`.slice(0, 6) }),
      })
      expect(res.status).toBe(200)
    }

    const overflow = await GET(request('999999'), { params: Promise.resolve({ code: '999999' }) })
    expect(overflow.status).toBe(429)
    expect(overflow.headers.get('retry-after')).not.toBeNull()

    for (const controller of controllers) controller.abort()
    // Nhả suất để test khác không bị ảnh hưởng (singleton roomEvents).
    await new Promise((r) => setTimeout(r, 50))
  })
})
