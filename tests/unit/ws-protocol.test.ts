/** Story 4-1 AC3/AC5 — parser protocol thuần, không cần socket. */

import { describe, it, expect } from 'vitest'

import { parseClientMessage, sendJson } from '../../src/server/ws/protocol'

describe('parseClientMessage', () => {
  it('ping / leave hợp lệ', () => {
    expect(parseClientMessage('{"type":"ping"}')).toEqual({
      ok: true,
      message: { type: 'ping' },
    })
    expect(parseClientMessage('{"type":"leave"}')).toEqual({
      ok: true,
      message: { type: 'leave' },
    })
  })

  it('resign hợp lệ, field lạ bị bỏ', () => {
    expect(parseClientMessage('{"type":"resign"}')).toEqual({
      ok: true,
      message: { type: 'resign' },
    })
    expect(parseClientMessage('{"type":"resign","playerId":"x","code":"123456"}')).toEqual({
      ok: true,
      message: { type: 'resign' },
    })
  })

  it('join mã 6 số, kể cả leading zero', () => {
    expect(parseClientMessage('{"type":"join","code":"000123"}')).toEqual({
      ok: true,
      message: { type: 'join', code: '000123' },
    })
  })

  it('JSON hỏng ⇒ INVALID_JSON', () => {
    expect(parseClientMessage('{')).toMatchObject({ ok: false, code: 'INVALID_JSON' })
  })

  it.each([
    'null',
    '"ping"',
    '{}',
    '{"type":"unknown"}',
    '{"type":"join","code":"12345"}',
    '{"type":"join","code":"1234567"}',
    '{"type":"join","code":"abc123"}',
    '{"type":"join","code":123456}',
  ])('%s ⇒ INVALID_MESSAGE', (raw) => {
    expect(parseClientMessage(raw)).toMatchObject({ ok: false, code: 'INVALID_MESSAGE' })
  })

  it('KHÔNG tin playerId từ client — field lạ bị bỏ', () => {
    const result = parseClientMessage('{"type":"ping","playerId":"aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee"}')
    expect(result).toEqual({ ok: true, message: { type: 'ping' } })
  })
})

describe('sendJson', () => {
  it('readyState OPEN (1) ⇒ gửi JSON', () => {
    let sent = ''
    sendJson(
      { readyState: 1, send: (data: string) => { sent = data } },
      { type: 'pong', ts: 123 },
    )
    expect(JSON.parse(sent)).toEqual({ type: 'pong', ts: 123 })
  })

  it('readyState ≠ 1 ⇒ không gửi (tránh throw)', () => {
    let called = false
    sendJson(
      { readyState: 3, send: () => { called = true } },
      { type: 'pong', ts: 123 },
    )
    expect(called).toBe(false)
  })
})
