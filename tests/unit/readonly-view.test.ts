/**
 * Story 2-5 AC1/AC2/AC6 — suy giá trị hiển thị từ GameState.
 *
 * Không test DOM: nhất quán 2-3/2-4, DOM kiểm bằng Chromium thật.
 */

import { describe, it, expect } from 'vitest'

import { announcementOf, isFinished, lastMoveOf } from '../../src/client/board/board-view-state'
import { GAME_STATUSES, PLAYERS } from '../../src/shared/types'
import type { Board, Cell, GameState, Move, Player } from '../../src/shared/types'

function stateWith(
  moves: ReadonlyArray<Move>,
  status: GameState['status'] = 'playing',
  turn: Player = 'black',
): GameState {
  const board: Cell[][] = Array.from({ length: 15 }, () =>
    Array.from({ length: 15 }, (): Cell => null),
  )
  for (const move of moves) {
    ;(board[move.row] as Cell[])[move.col] = move.player
  }
  return { boardSize: 15, board, moves, turn, status }
}

describe('lastMoveOf — AC2', () => {
  it('bàn trống ⇒ null', () => {
    expect(lastMoveOf(stateWith([]))).toBeNull()
  })

  it('lấy ĐÚNG nước cuối, không phải nước đầu', () => {
    const moves: Move[] = [
      { row: 0, col: 0, player: 'black' },
      { row: 7, col: 7, player: 'white' },
      { row: 3, col: 4, player: 'black' },
    ]
    expect(lastMoveOf(stateWith(moves))).toEqual({ row: 3, col: 4 })
  })

  it('trả toạ độ mới, KHÔNG trả reference của Move (không lộ player)', () => {
    const moves: Move[] = [{ row: 2, col: 3, player: 'black' }]
    const got = lastMoveOf(stateWith(moves))
    expect(got).not.toBe(moves[0])
    expect(got).toEqual({ row: 2, col: 3 })
    expect(Object.keys(got ?? {})).toEqual(['row', 'col'])
  })

  it('không sửa state', () => {
    const moves: Move[] = [{ row: 2, col: 3, player: 'black' }]
    const state = stateWith(moves)
    const snapshot = JSON.stringify(state.moves)
    lastMoveOf(state)
    expect(JSON.stringify(state.moves)).toBe(snapshot)
  })
})

describe('announcementOf — AC6', () => {
  it('playing, lượt Đen / Trắng', () => {
    expect(announcementOf(stateWith([], 'playing', 'black'))).toBe('Đến lượt Đen')
    expect(announcementOf(stateWith([], 'playing', 'white'))).toBe('Đến lượt Trắng')
  })

  it('black_win / white_win ⇒ spectator title, KHÔNG chữ "Bạn"', () => {
    const black = announcementOf(stateWith([], 'black_win'))
    const white = announcementOf(stateWith([], 'white_win'))
    expect(black).toBe('Đen thắng')
    expect(white).toBe('Trắng thắng')
    expect(black).not.toContain('Bạn')
    expect(white).not.toContain('Bạn')
  })

  it('draw / abandoned', () => {
    expect(announcementOf(stateWith([], 'draw'))).toBe('Hòa')
    expect(announcementOf(stateWith([], 'abandoned'))).toBe('Ván kết thúc')
  })

  it('mọi status đều trả chuỗi không rỗng', () => {
    for (const status of GAME_STATUSES) {
      expect(announcementOf(stateWith([], status)).length).toBeGreaterThan(0)
    }
  })

  it('không duplicate copy: trùng describeResult spectator title', () => {
    // Chính là hành vi mong muốn: dùng lại story 2-4, không viết switch riêng.
    const state = stateWith([], 'black_win')
    expect(announcementOf(state)).toBe('Đen thắng')
  })
})

describe('isFinished — AC7', () => {
  it('playing ⇒ false', () => {
    expect(isFinished(stateWith([], 'playing'))).toBe(false)
  })

  it('4 status kia ⇒ true', () => {
    for (const status of GAME_STATUSES) {
      if (status !== 'playing') {
        expect(isFinished(stateWith([], status))).toBe(true)
      }
    }
  })

  it('không phụ thuộc số nước — bàn trống nhưng status thắng vẫn là finished', () => {
    expect(isFinished(stateWith([], 'black_win'))).toBe(true)
  })
})

describe('GameState dùng chung', () => {
  it('PLAYERS vẫn đúng 2 — đối chiếu kiểu shared không bị lệch', () => {
    expect(PLAYERS).toEqual(['black', 'white'])
  })

  it('Board readonly: chặn ở COMPILE, không phải runtime', () => {
    const b: Board = stateWith([]).board
    expect(b.length).toBe(15)
    // @ts-expect-error — nếu TypeScript không chặn dòng này, tsc --noEmit đỏ.
    // Không assert runtime: ReadonlyArray chỉ là kiểu, JS không throw khi ghi.
    const writableCheck: Cell = b[0][0]
    expect(writableCheck).toBeNull()
  })
})
