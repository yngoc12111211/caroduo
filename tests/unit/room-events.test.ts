/**
 * `roomEvents` — kênh báo "phòng có thay đổi" thay cho poll 2s.
 *
 * Hồi quy chính: subscribe → notify phải tới đúng phòng, không lẫn phòng khác,
 * và huỷ đăng ký phải xoá listener (nếu rò rỉ thì mỗi tab đang chờ giữ một
 * listener mãi mãi ⇒ memory leak trên server chạy dài).
 */

import { describe, it, expect } from 'vitest'

import { roomEvents } from '../../src/server/room-events'

describe('roomEvents', () => {
  it('notify tới đúng subscriber của phòng', () => {
    const seen: string[] = []
    const off = roomEvents.subscribe('ABC123', (change) => seen.push(change.reason))

    roomEvents.notify({ code: 'ABC123', reason: 'rematch_created', atMs: 1 })

    expect(seen).toEqual(['rematch_created'])
    off()
  })

  it('KHÔNG lẫn sự kiện giữa hai phòng', () => {
    const a: string[] = []
    const b: string[] = []
    const offA = roomEvents.subscribe('ROOM01', () => a.push('a'))
    const offB = roomEvents.subscribe('ROOM02', () => b.push('b'))

    roomEvents.notify({ code: 'ROOM01', reason: 'rematch_created', atMs: 1 })

    expect(a).toEqual(['a'])
    expect(b).toEqual([])
    offA()
    offB()
  })

  it('notify khi không có subscriber không throw', () => {
    expect(() =>
      roomEvents.notify({ code: 'NOBODY', reason: 'rematch_created', atMs: 1 }),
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

    roomEvents.notify({ code: 'MANY01', reason: 'rematch_created', atMs: 5 })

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

    roomEvents.notify({ code: 'TWICE1', reason: 'rematch_created', atMs: 1 })
    expect(hits).toEqual(['two'])
    off2()
  })
})
