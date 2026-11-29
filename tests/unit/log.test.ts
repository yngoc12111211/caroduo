/** NFR-O1 — structured JSON log: event bắt buộc, không PII, không throw. */

import { describe, it, expect, vi } from 'vitest'

import {
  LogEvent,
  logJson,
  maskIp,
  type LogFields,
} from '../../src/server/log'

const AT = new Date('2026-11-30T12:34:56.789Z')

describe('logJson', () => {
  it('mỗi dòng là JSON hợp lệ, có level/event/ts', () => {
    const lines: string[] = []
    logJson('info', LogEvent.MOVE_ACCEPTED, {
      gameId: 'g-1', move: 'H8', moveCount: 12,
    }, (l) => lines.push(l), () => AT)
    expect(lines).toHaveLength(1)
    const parsed = JSON.parse(lines[0] ?? '')
    expect(parsed.level).toBe('info')
    expect(parsed.event).toBe('move.accepted')
    expect(parsed.ts).toBe('2026-11-30T12:34:56.789Z')
    expect(parsed).toMatchObject({ gameId: 'g-1', move: 'H8', moveCount: 12 })
  })

  it('CÓ 8 event bắt buộc của NFR-O1', () => {
    expect(Object.values(LogEvent)).toEqual([
      'room.created', 'room.joined', 'game.started', 'move.accepted',
      'move.rejected', 'game.ended', 'player.disconnected', 'error.*',
    ])
  })

  it('không log cookie/secret — chỉ trường caller truyền vào', () => {
    const lines: string[] = []
    logJson('info', LogEvent.ROOM_CREATED, {
      playerId: 'p-1', code: '123456', mode: 'realtime',
    }, (l) => lines.push(l), () => AT)
    const line = lines[0] ?? ''
    expect(line).toContain('"playerId":"p-1"')
    expect(line).not.toMatch(/caroduo_pid|cookie|secret|token/i)
  })

  it('field undefined/null bị bỏ qua — không lộ vào output', () => {
    const lines: string[] = []
    logJson('info', LogEvent.ROOM_JOINED, {
      gameId: undefined, playerId: 'p-1', err: null,
    }, (l) => lines.push(l), () => AT)
    const parsed = JSON.parse(lines[0] ?? '')
    expect(parsed).toEqual({ level: 'info', event: 'room.joined', ts: AT.toISOString(), playerId: 'p-1' })
  })

  it('serialize lỗi ⇒ nuốt, KHÔNG làm hỏng caller', () => {
    const circular: Record<string, unknown> = {}
    circular.self = circular
    const sink = vi.fn()
    expect(() => {
      logJson('info', 'error.test', { bad: circular as never }, sink, () => AT)
    }).not.toThrow()
    expect(sink).not.toHaveBeenCalled()
  })

  it('mặc định level error ⇒ console.error, còn lại ⇒ console.log', () => {
    const info = vi.spyOn(console, 'log').mockImplementation(() => undefined)
    const err = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    try {
      logJson('info', 'x', {}, undefined, () => AT)
      logJson('error', 'error.*', {}, undefined, () => AT)
      expect(info).toHaveBeenCalledTimes(1)
      expect(err).toHaveBeenCalledTimes(1)
    } finally {
      info.mockRestore()
      err.mockRestore()
    }
  })
})

describe('maskIp', () => {
  it('IPv4 chỉ giữ 2 octet đầu', () => {
    expect(maskIp('1.2.3.4')).toBe('1.2.x.x')
  })

  it('IPv6 chỉ giữ prefix, không lộ đầy', () => {
    const masked = maskIp('2001:db8:abcd:1234::1')
    expect(masked).toBe('2001:db8:xxxx')
    expect(masked).not.toContain('abcd')
  })

  it('unknown ⇒ undefined (không ghi IP rác)', () => {
    expect(maskIp(undefined)).toBeUndefined()
    expect(maskIp('not-an-ip')).toBeUndefined()
  })
})
