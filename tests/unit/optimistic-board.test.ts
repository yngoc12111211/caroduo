/**
 * Story 4-3 AC1–AC4 — reducer optimistic thuần, KHÔNG jsdom.
 * Kiểm pending hiện NGAY, confirm thay state server, reject xóa + notice.
 */

import { describe, it, expect } from 'vitest'

import { initialState, replay } from '../../src/core/rules/engine'
import {
  createOptimisticBoard,
  noticeFor,
  optimisticReducer,
} from '../../src/client/room/optimistic-board'
import type { GameState } from '../../src/shared/types'

const base: GameState = initialState(15)
const afterOne = replay('H08', 'vn', 15)

describe('createOptimisticBoard', () => {
  it('pending=null, notice rỗng, giữ nguyên serverState', () => {
    const state = createOptimisticBoard(base)
    expect(state.pending).toBeNull()
    expect(state.notice).toBe('')
    expect(state.serverState).toBe(base)
  })
})

describe('place — AC1/AC4', () => {
  it('ô trống ⇒ pending set NGAY, KHÔNG đổi serverState', () => {
    const state = optimisticReducer(createOptimisticBoard(base), {
      type: 'place', cell: { row: 7, col: 7 }, player: 'black',
    })
    expect(state.pending).toEqual({ row: 7, col: 7 })
    expect(state.pendingPlayer).toBe('black')
    expect(state.serverState).toBe(base)
    expect(state.serverState.board[7]?.[7]).toBeNull()
  })

  it('pending đang tồn ⇒ chạm ô khác bị bỏ', () => {
    let state = optimisticReducer(createOptimisticBoard(base), {
      type: 'place', cell: { row: 7, col: 7 }, player: 'black',
    })
    state = optimisticReducer(state, {
      type: 'place', cell: { row: 7, col: 9 }, player: 'white',
    })
    expect(state.pending).toEqual({ row: 7, col: 7 })
    expect(state.pendingPlayer).toBe('black')
  })

  it('ô đã có quân / ngoài bàn / ván ended ⇒ KHÔNG pending', () => {
    expect(optimisticReducer(createOptimisticBoard(afterOne), {
      type: 'place', cell: { row: 7, col: 7 }, player: 'white',
    }).pending).toBeNull()
    expect(optimisticReducer(createOptimisticBoard(base), {
      type: 'place', cell: { row: 99, col: 0 }, player: 'black',
    }).pending).toBeNull()
    const ended: GameState = { ...base, status: 'black_win' }
    expect(optimisticReducer(createOptimisticBoard(ended), {
      type: 'place', cell: { row: 0, col: 0 }, player: 'white',
    }).pending).toBeNull()
  })
})

describe('confirm — AC2', () => {
  it('state server mới thay hoàn toàn, pending cleared', () => {
    let state = optimisticReducer(createOptimisticBoard(base), {
      type: 'place', cell: { row: 7, col: 7 }, player: 'black',
    })
    state = optimisticReducer(state, { type: 'confirm', serverState: afterOne })
    expect(state.pending).toBeNull()
    expect(state.serverState).toBe(afterOne)
    expect(state.serverState.board[7]?.[7]).toBe('black')
    expect(state.serverState.moves).toHaveLength(1)
  })
})

describe('reject — AC3', () => {
  it('board KHÔNG đổi, pending cleared, notice tiếng Việt', () => {
    let state = optimisticReducer(createOptimisticBoard(base), {
      type: 'place', cell: { row: 7, col: 7 }, player: 'black',
    })
    state = optimisticReducer(state, {
      type: 'reject', code: 'MOVE_REJECTED', reason: 'not_your_turn',
    })
    expect(state.pending).toBeNull()
    expect(state.serverState).toBe(base)
    expect(state.serverState.board[7]?.[7]).toBeNull()
    expect(state.notice).toBe('Chưa tới lượt của bạn.')
  })

  it('sau reject có thể chạm lại (pending đã sạch)', () => {
    let state = optimisticReducer(createOptimisticBoard(base), {
      type: 'place', cell: { row: 7, col: 7 }, player: 'black',
    })
    state = optimisticReducer(state, { type: 'reject', code: 'MOVE_CONFLICT' })
    expect(state.notice).toContain('đồng bộ lại')
    state = optimisticReducer(state, {
      type: 'place', cell: { row: 7, col: 9 }, player: 'black',
    })
    expect(state.pending).toEqual({ row: 7, col: 9 })
    expect(state.notice).toBe('')
  })
})

describe('noticeFor — D5', () => {
  it.each([
    ['MOVE_REJECTED', 'not_your_turn', 'Chưa tới lượt của bạn.'],
    ['MOVE_REJECTED', 'occupied', 'Ô này đã có quân. Bàn đã được đồng bộ lại.'],
    ['MOVE_REJECTED', 'out_of_bounds', 'Nước đi ngoài bàn.'],
    ['MOVE_REJECTED', 'game_over', 'Ván đã kết thúc.'],
    ['MOVE_REJECTED', undefined, 'Nước đi bị từ chối. Bàn đã được đồng bộ lại.'],
    ['MOVE_CONFLICT', undefined, 'Có nước đi khác vừa được ghi. Bàn đã được đồng bộ lại.'],
    ['NOT_A_PLAYER', undefined, 'Bạn không phải người chơi trong ván này.'],
    ['GAME_NOT_STARTED', undefined, 'Ván này chưa bắt đầu.'],
    ['GAME_OVER', undefined, 'Ván đã kết thúc.'],
    ['CORRUPT_LOG', undefined, 'Dữ liệu ván bị lỗi, tạm thời không ghi được nước.'],
    [
      'ROOM_RATE_LIMITED',
      undefined,
      'Bạn đã chơi quá nhiều ván trong 1 giờ. Thử lại sau ít phút.',
    ],
    /**
     * `PLAYER_DELETED` là mã DUY NHẤT mà câu trả lời đúng là "tải lại trang":
     * cookie HMAC cũ vẫn qua được middleware sau khi anonymize (xem
     * `server/player-deleted.ts`), nên chỉ reload mới lấy được mã mới. Rơi vào
     * câu generic "Không ghi được nước. Thử lại." thì người chơi bấm lại mãi
     * mà không bao giờ thành công.
     */
    ['PLAYER_DELETED', undefined, 'Mã ẩn danh đã được xoá. Tải lại trang để nhận mã mới.'],
    ['WHATEVER', undefined, 'Không ghi được nước. Thử lại.'],
  ])('%s / %s ⇒ %s', (code, reason, expected) => {
    expect(noticeFor(code, reason)).toBe(expected)
  })

  it('KHÔNG chứa UUID / mã nội bộ', () => {
    const notice = noticeFor('MOVE_REJECTED', 'not_your_turn')
    expect(notice).not.toMatch(/[0-9a-f]{8}-/)
  })
})

describe('reset', () => {
  it('WS snapshot thay hoàn toàn state (reconnect/resync)', () => {
    let state = optimisticReducer(createOptimisticBoard(base), {
      type: 'place', cell: { row: 0, col: 0 }, player: 'black',
    })
    state = optimisticReducer(state, { type: 'reset', serverState: afterOne })
    expect(state.serverState).toBe(afterOne)
    expect(state.pending).toBeNull()
    expect(state.notice).toBe('')
  })
})
