/**
 * Story 4-5 AC3–AC5 — AI heuristic thuần.
 * Tạo 100 thế cờ ngẫu nhiên có nước thắng/chặn rõ ràng, đo tỷ lệ + latency.
 */

import { describe, it, expect } from 'vitest'

import { chooseMove, chooseMoveForLog } from '../../src/core/ai/choose-move'
import { initialState } from '../../src/core/rules/engine'
import type { Board, GameState, Position } from '../../src/shared/types'

function withStones(stones: ReadonlyArray<Position & { player: 'black' | 'white' }>, turn: 'black' | 'white' = 'black'): GameState {
  const board = Array.from({ length: 15 }, () =>
    Array.from({ length: 15 }, () => null as 'black' | 'white' | null))
  for (const stone of stones) {
    const line = board[stone.row]
    if (line !== undefined) line[stone.col] = stone.player
  }
  return {
    boardSize: 15,
    board: board as Board,
    moves: stones.map(({ row, col, player }) => ({ row, col, player })),
    turn,
    status: 'playing',
  }
}

describe('chooseMove — F-12 AC4: thắng ngay', () => {
  it('4 quân Đen liên tiếp (2 đầu mở) ⇒ AI Đen lấy nước thắng', () => {
    const state = withStones([
      { row: 7, col: 4, player: 'black' },
      { row: 7, col: 5, player: 'black' },
      { row: 7, col: 6, player: 'black' },
      { row: 7, col: 7, player: 'black' },
      { row: 0, col: 0, player: 'white' },
    ], 'black')
    expect(chooseMove({ state, rng: () => 0.1 })).toEqual({ row: 7, col: 3 })
  })

  it('100 thế cờ thắng ngay ở vị trí ngẫu nhiên ⇒ ≥ 90% lấy đúng', () => {
    let correct = 0
    for (let i = 0; i < 100; i += 1) {
      const col = 2 + (i % 10)
      const row = 5 + (i % 3)
      // Đảm bảo 2 đầu mở (không chạm biên).
      const stones: Array<Position & { player: 'black' | 'white' }> = []
      for (let k = 0; k < 4; k += 1) stones.push({ row, col: col + k, player: 'black' })
      stones.push({ row: 12, col: 12, player: 'white' })
      const state = withStones(stones, 'black')
      const expected = { row, col: col - 1 }
      const chosen = chooseMove({ state, rng: () => 0.1 })
      if (chosen?.row === expected.row && chosen.col === expected.col) correct += 1
    }
    expect(correct).toBeGreaterThanOrEqual(90)
  })
})

describe('chooseMove — F-12 AC3: chặn đối thủ', () => {
  it('4 quân Trắng liên tiếp, AI Đen ⇒ chặn 1 đầu', () => {
    const state = withStones([
      { row: 7, col: 4, player: 'white' },
      { row: 7, col: 5, player: 'white' },
      { row: 7, col: 6, player: 'white' },
      { row: 7, col: 7, player: 'white' },
      { row: 0, col: 0, player: 'black' },
    ], 'black')
    const chosen = chooseMove({ state, rng: () => 0.1 })
    expect(chosen).not.toBeNull()
    const winningEnds = [{ row: 7, col: 3 }, { row: 7, col: 8 }]
    expect(winningEnds.some((end) => end.row === chosen?.row && end.col === chosen.col)).toBe(true)
  })

  it('100 thế cờ đối thủ có nước thắng ⇒ ≥ 90% chặn đúng', () => {
    let correct = 0
    for (let i = 0; i < 100; i += 1) {
      const col = 2 + (i % 10)
      const row = 5 + (i % 3)
      const stones: Array<Position & { player: 'black' | 'white' }> = []
      for (let k = 0; k < 4; k += 1) stones.push({ row, col: col + k, player: 'white' })
      stones.push({ row: 12, col: 12, player: 'black' })
      const state = withStones(stones, 'black')
      const chosen = chooseMove({ state, rng: () => 0.1 })
      const ends = [{ row, col: col - 1 }, { row, col: col + 4 }]
      if (chosen !== null && ends.some((end) => end.row === chosen.row && end.col === chosen.col)) {
        correct += 1
      }
    }
    expect(correct).toBeGreaterThanOrEqual(90)
  })
})

describe('chooseMove — F-12 AC1: latency', () => {
  it('bàn 15×15 đầy 1 nửa ⇒ < 100ms (ngưỡng PRD 1s)', () => {
    const stones: Array<Position & { player: 'black' | 'white' }> = []
    for (let row = 0; row < 15; row += 1) {
      for (let col = 0; col < 7; col += 1) {
        stones.push({ row, col, player: (row + col) % 2 === 0 ? 'black' : 'white' })
      }
    }
    const state = withStones(stones, 'black')
    const t0 = performance.now()
    const move = chooseMove({ state, rng: () => 0.3 })
    const elapsed = performance.now() - t0
    expect(move).not.toBeNull()
    expect(elapsed).toBeLessThan(100)
  })

  it('100 lời gọi liên tiếp < 1s tổng', () => {
    const state = initialState(15)
    const t0 = performance.now()
    for (let i = 0; i < 100; i += 1) chooseMove({ state, rng: () => 0.5 })
    expect(performance.now() - t0).toBeLessThan(1000)
  })
})

describe('chooseMoveForLog', () => {
  it('log H08J08 ⇒ AI Đen không đi vào ô đã có', () => {
    const move = chooseMoveForLog('H08J08', 'vn', 15, () => 0.1)
    expect(move).not.toBeNull()
    expect(move).not.toEqual({ row: 7, col: 7 })
    expect(move).not.toEqual({ row: 7, col: 9 })
  })

  it('ván kết thúc ⇒ null', () => {
    const state = withStones([
      { row: 7, col: 7, player: 'black' },
      { row: 7, col: 8, player: 'black' },
      { row: 7, col: 9, player: 'black' },
      { row: 7, col: 10, player: 'black' },
      { row: 7, col: 11, player: 'black' },
    ], 'white')
    expect(chooseMove({ state: { ...state, status: 'black_win' } })).toBeNull()
  })
})
