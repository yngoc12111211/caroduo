/** Story 4-2 D2/D3 — parser move + mapping lỗi (phần thuần). */

import { describe, it, expect } from 'vitest'

import { parseClientMessage } from '../../src/server/ws/protocol'
import { MoveError } from '../../src/server/repo/moves'

describe('parseClientMessage — move', () => {
  it('chấp nhận col/row/expectedMoveCount số nguyên ≥ 0', () => {
    expect(parseClientMessage('{"type":"move","col":7,"row":7,"expectedMoveCount":0}')).toEqual({
      ok: true,
      message: { type: 'move', col: 7, row: 7, expectedMoveCount: 0 },
    })
  })

  it.each([
    '{"type":"move","col":7.5,"row":7,"expectedMoveCount":0}',
    '{"type":"move","col":-1,"row":7,"expectedMoveCount":0}',
    '{"type":"move","col":"7","row":7,"expectedMoveCount":0}',
    '{"type":"move","col":7,"row":7}',
    '{"type":"move","col":7,"row":7,"expectedMoveCount":-1}',
    '{"type":"move","col":null,"row":7,"expectedMoveCount":0}',
  ])('%s ⇒ INVALID_MESSAGE', (raw) => {
    expect(parseClientMessage(raw)).toMatchObject({ ok: false, code: 'INVALID_MESSAGE' })
  })

  it('KHÔNG tin playerId từ client', () => {
    const result = parseClientMessage(
      '{"type":"move","col":0,"row":0,"expectedMoveCount":0,"playerId":"fake"}',
    )
    expect(result).toEqual({
      ok: true,
      message: { type: 'move', col: 0, row: 0, expectedMoveCount: 0 },
    })
  })
})

describe('MoveError', () => {
  it('giữ code + reason để gateway map sang tiếng Việt', () => {
    const err = new MoveError({ code: 'MOVE_REJECTED', reason: 'not_your_turn' })
    expect(err.info).toEqual({ code: 'MOVE_REJECTED', reason: 'not_your_turn' })
    expect(err.message).toBe('MOVE_REJECTED')
  })

  it('MOVE_CONFLICT không có reason', () => {
    expect(new MoveError({ code: 'MOVE_CONFLICT' }).info).toEqual({ code: 'MOVE_CONFLICT' })
  })
})
