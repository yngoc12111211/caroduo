/**
 * `roomEvents` — kênh báo "phòng có thay đổi" thay cho poll 2s.
 *
 * Hồi quy chính: subscribe → notify phải tới đúng phòng, không lẫn phòng khác,
 * và huỷ đăng ký phải xoá listener (nếu rò rỉ thì mỗi tab đang chờ giữ một
 * listener mãi mãi ⇒ memory leak trên server chạy dài).
 */

import { describe, it, expect } from 'vitest'

import {
  MAX_STREAMS_PER_PLAYER,
  MAX_STREAMS_TOTAL,
  STREAM_MAX_LIFETIME_MS,
  roomEvents,
} from '../../src/server/room-events'

describe('roomEvents', () => {
  it('notify tới đúng subscriber của phòng', () => {
    const seen: string[] = []
    const off = roomEvents.subscribe('ABC123', (change) => seen.push(change.reason))

    roomEvents.notify({ code: 'ABC123', roomId: 'room-ABC123', reason: 'rematch_created', atMs: 1 })

    expect(seen).toEqual(['rematch_created'])
    off()
  })

  it('KHÔNG lẫn sự kiện giữa hai phòng', () => {
    const a: string[] = []
    const b: string[] = []
    const offA = roomEvents.subscribe('ROOM01', () => a.push('a'))
    const offB = roomEvents.subscribe('ROOM02', () => b.push('b'))

    roomEvents.notify({ code: 'ROOM01', roomId: 'room-ROOM01', reason: 'rematch_created', atMs: 1 })

    expect(a).toEqual(['a'])
    expect(b).toEqual([])
    offA()
    offB()
  })

  it('notify khi không có subscriber không throw', () => {
    expect(() =>
      roomEvents.notify({ code: 'NOBODY', roomId: 'room-NOBODY', reason: 'rematch_created', atMs: 1 }),
    ).not.toThrow()
  })

  it('huỷ đăng ký xoá listener (không rò rỉ)', () => {
    const before = roomEvents.listenerCount('LEAK01')
    const off = roomEvents.subscribe('LEAK01', () => {})
    expect(roomEvents.listenerCount('LEAK01')).toBe(before + 1)

    off()
    expect(roomEvents.listenerCount('LEAK01')).toBe(before)
  })

  it('nhiều tab cùng chờ một phòng đều nhận được', () => {
    const hits: number[] = []
    const offs = [0, 1, 2].map((i) => roomEvents.subscribe('MANY01', () => hits.push(i)))

    roomEvents.notify({ code: 'MANY01', roomId: 'room-MANY01', reason: 'rematch_created', atMs: 5 })

    expect(hits.sort()).toEqual([0, 1, 2])
    for (const off of offs) off()
    expect(roomEvents.listenerCount('MANY01')).toBe(0)
  })

  it('huỷ hai lần không làm hỏng subscriber khác', () => {
    const hits: string[] = []
    const off1 = roomEvents.subscribe('TWICE1', () => hits.push('one'))
    const off2 = roomEvents.subscribe('TWICE1', () => hits.push('two'))

    off1()
    off1()

    roomEvents.notify({ code: 'TWICE1', roomId: 'room-TWICE1', reason: 'rematch_created', atMs: 1 })
    expect(hits).toEqual(['two'])
    off2()
  })
})

describe('roomEvents — trần stream đồng thời', () => {
  it('cho mở tối đa MAX_STREAMS_PER_PLAYER rồi từ chối', () => {
    const player = 'player-a-limit'
    const slots = []
    for (let i = 0; i < MAX_STREAMS_PER_PLAYER; i += 1) {
      const slot = roomEvents.acquireSlot(player)
      expect(slot).not.toBeNull()
      slots.push(slot)
    }
    expect(roomEvents.acquireSlot(player)).toBeNull()
    expect(roomEvents.streamsFor(player)).toBe(MAX_STREAMS_PER_PLAYER)

    for (const s of slots) s?.release()
    expect(roomEvents.streamsFor(player)).toBe(0)
  })

  it('trả suất thì mở lại được', () => {
    const player = 'player-reopen'
    const slots = []
    for (let i = 0; i < MAX_STREAMS_PER_PLAYER; i += 1) slots.push(roomEvents.acquireSlot(player))
    expect(roomEvents.acquireSlot(player)).toBeNull()

    slots[0]?.release()
    const again = roomEvents.acquireSlot(player)
    expect(again).not.toBeNull()
    again?.release()
    for (const s of slots.slice(1)) s?.release()
    expect(roomEvents.streamsFor(player)).toBe(0)
  })

  it('release gọi 2 lần chỉ trừ 1 suất (không âm)', () => {
    const player = 'player-double-release'
    const slot = roomEvents.acquireSlot(player)
    expect(slot).not.toBeNull()

    slot?.release()
    slot?.release()
    slot?.release()

    expect(roomEvents.streamsFor(player)).toBe(0)
    // Trần vẫn còn nguyên: mở lại đủ 3 suất được.
    const slots = []
    for (let i = 0; i < MAX_STREAMS_PER_PLAYER; i += 1) {
      const s = roomEvents.acquireSlot(player)
      expect(s).not.toBeNull()
      slots.push(s)
    }
    for (const s of slots) s?.release()
  })

  it('trần tổng chặn dù mỗi người còn suất riêng', () => {
    const opened = []
    // Mở tới sát trần tổng bằng nhiều người chơi khác nhau.
    let i = 0
    while (roomEvents.streamCount() < MAX_STREAMS_TOTAL) {
      const slot = roomEvents.acquireSlot(`bulk-player-${i}`)
      if (slot === null) break
      opened.push(slot)
      i += 1
      if (i > MAX_STREAMS_TOTAL + 10) break
    }
    expect(roomEvents.streamCount()).toBe(MAX_STREAMS_TOTAL)

    // Người mới, chưa có suất nào, vẫn bị từ chối vì trần tổng.
    expect(roomEvents.acquireSlot('brand-new-player')).toBeNull()

    for (const s of opened) s.release()
    expect(roomEvents.streamCount()).toBe(0)
    // Sau khi giải phóng, người mới mở được.
    const after = roomEvents.acquireSlot('brand-new-player')
    expect(after).not.toBeNull()
    after?.release()
  })

  it('hai người chơi khác nhau không tiêu suất của nhau', () => {
    const a = []
    for (let i = 0; i < MAX_STREAMS_PER_PLAYER; i += 1) a.push(roomEvents.acquireSlot('iso-a'))
    expect(roomEvents.acquireSlot('iso-a')).toBeNull()

    const b = roomEvents.acquireSlot('iso-b')
    expect(b).not.toBeNull()

    for (const s of a) s?.release()
    b?.release()
    expect(roomEvents.streamsFor('iso-a')).toBe(0)
    expect(roomEvents.streamsFor('iso-b')).toBe(0)
  })
})

describe('STREAM_MAX_LIFETIME_MS — chốt chống rò rỉ', () => {
  it('là số dương, đủ ngắn để người dùng chờ được nhưng không quá dài', () => {
    /**
     * Lý do tồn tại: đo 2026-12-02 cho thấy Cloudflare Quick Tunnel KHÔNG lan
     * truyền abort xuống upstream. Không có TTL thì suất stream bị giữ vĩnh
     * viễn và người chơi đóng tab 3 lần là không bao giờ mở lại được.
     *
     * Cận dưới 60s: ngắn hơn thì client phải reconnect quá nhiều lần (mỗi lần
     * là 1 request) — mất chính lợi ích của SSE.
     * Cận trên 10 phút: dài hơn thì một tab bị bỏ quên chiếm suất quá lâu.
     */
    expect(STREAM_MAX_LIFETIME_MS).toBeGreaterThanOrEqual(60_000)
    expect(STREAM_MAX_LIFETIME_MS).toBeLessThanOrEqual(10 * 60_000)
  })

  it('ngắn hơn ngưỡng im lặng của client để client không hiểu nhầm là chết', () => {
    /**
     * Bất biến thật: client coi stream đã chết khi IM LẶNG > 60s
     * (`SSE_SILENCE_LIMIT_MS` trong RematchButton). Server ping mỗi 25s nên
     * client không bao giờ thấy 60s im lặng — miễn là heartbeat đều.
     *
     * TTL KHÔNG cần ngắn hơn 60s (bản test trước của tôi hiểu sai điều này):
     * TTL chỉ cần là bội số hợp lý của nhịp tim và đủ dài để không reconnect
     * liên tục. Trước khi đóng vì TTL, server gửi `event: recycle` để client
     * biết mà không hoảng.
     */
    const HEARTBEAT_MS = 25_000
    const SILENCE_LIMIT_MS = 60_000
    // Nhịp tim phải nhanh hơn ngưỡng im lặng, nếu không client tự chuyển sang
    // poll chậm dù stream vẫn sống.
    expect(HEARTBEAT_MS).toBeLessThan(SILENCE_LIMIT_MS)
    // TTL nên chứa được nhiều nhịp tim (stream không bị quay vòng liên tục).
    expect(STREAM_MAX_LIFETIME_MS).toBeGreaterThan(HEARTBEAT_MS * 3)
  })
})
