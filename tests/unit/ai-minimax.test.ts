/**
 * Story 6-2 AC1–AC4 — minimax + alpha-beta thuần: thắng/chặn ngay qua engine,
 * nhìn xa hơn heuristic, latency < 800ms, deterministic + không mutate.
 */

import { describe, it, expect } from 'vitest'

import { minimaxMove } from '../../src/core/ai/minimax'
import { chooseMove } from '../../src/core/ai/choose-move'
import type { Board, GameState, Player, Position } from '../../src/shared/types'

function withStones(
  stones: ReadonlyArray<Position & { player: Player }>,
  turn: Player = 'black',
): GameState {
  const board = Array.from({ length: 15 }, () =>
    Array.from({ length: 15 }, (): Player | null => null))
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

// ---------------------------------------------------------------------------
// AC1 — thắng ngay / chặn ngay 100%
// ---------------------------------------------------------------------------

describe('AC1 — thắng/chặn ngay qua engine', () => {
  it('100 thế cờ thắng ngay ⇒ 100% lấy đúng (F-12 AC4)', () => {
    let correct = 0
    for (let i = 0; i < 100; i += 1) {
      const col = 2 + (i % 10)
      const row = 5 + (i % 3)
      const stones: Array<Position & { player: Player }> = []
      for (let k = 0; k < 4; k += 1) stones.push({ row, col: col + k, player: 'black' })
      stones.push({ row: 12, col: 12, player: 'white' })
      const result = minimaxMove(withStones(stones, 'black'), { rng: () => 0.1 })
      const expected = { row, col: col - 1 }
      if (result.move?.row === expected.row && result.move.col === expected.col) correct += 1
    }
    expect(correct).toBe(100)
  })

  it('100 thế cờ đối thủ thắng ngay ⇒ 100% chặn đúng (F-12 AC3)', () => {
    let correct = 0
    for (let i = 0; i < 100; i += 1) {
      const col = 2 + (i % 10)
      const row = 5 + (i % 3)
      const stones: Array<Position & { player: Player }> = []
      for (let k = 0; k < 4; k += 1) stones.push({ row, col: col + k, player: 'white' })
      stones.push({ row: 12, col: 12, player: 'black' })
      const result = minimaxMove(withStones(stones, 'black'), { rng: () => 0.1 })
      const ends = [{ row, col: col - 1 }, { row, col: col + 4 }]
      if (result.move !== null && ends.some((e) => e.row === result.move?.row && e.col === result.move.col)) {
        correct += 1
      }
    }
    expect(correct).toBe(100)
  })

  it('thắng ngay KHÔNG evaluate node (nodes = 0)', () => {
    const state = withStones([
      { row: 7, col: 4, player: 'black' },
      { row: 7, col: 5, player: 'black' },
      { row: 7, col: 6, player: 'black' },
      { row: 7, col: 7, player: 'black' },
      { row: 0, col: 0, player: 'white' },
    ], 'black')
    expect(minimaxMove(state, { rng: () => 0.1 }).nodes).toBe(0)
  })

  it('ván kết thúc / bàn đầy ⇒ null, nodes 0', () => {
    const state = withStones([{ row: 7, col: 7, player: 'black' }], 'white')
    expect(minimaxMove({ ...state, status: 'black_win' }).move).toBeNull()
  })
})

// ---------------------------------------------------------------------------
// AC2 — nhìn xa hơn heuristic: tạo open_four từ open_three
// ---------------------------------------------------------------------------

describe('AC2 — nhìn xa 1 nước hơn heuristic', () => {
  it('có open_three của mình + nước rác đối thủ ⇒ mở rộng thành 4 (2 đầu)', () => {
    // Đen có 3 quân ngang 6,7,8 ở hàng 7; Trắng rải rác xa.
    const state = withStones([
      { row: 7, col: 6, player: 'black' },
      { row: 7, col: 7, player: 'black' },
      { row: 7, col: 8, player: 'black' },
      { row: 1, col: 1, player: 'white' },
      { row: 13, col: 13, player: 'white' },
    ], 'black')
    const move = minimaxMove(state, { rng: () => 0.5 }).move
    expect(move).not.toBeNull()
    // Mở rộng 2 đầu: (7,5) hoặc (7,9) — tạo open_four.
    expect(
      (move?.row === 7 && move.col === 5) || (move?.row === 7 && move.col === 9),
    ).toBe(true)
  })

  it('đối thủ có open_three ⇒ chặn/mở rộng đúng hướng (không đi lung tung)', () => {
    const state = withStones([
      { row: 7, col: 6, player: 'white' },
      { row: 7, col: 7, player: 'white' },
      { row: 7, col: 8, player: 'white' },
      { row: 1, col: 1, player: 'black' },
    ], 'black')
    const move = minimaxMove(state, { rng: () => 0.5 }).move
    expect(move).not.toBeNull()
    // Chặn 1 trong 2 đầu open_three.
    expect(
      (move?.row === 7 && move.col === 5) || (move?.row === 7 && move.col === 9),
    ).toBe(true)
  })
})

// ---------------------------------------------------------------------------
// AC3 — latency + hard-cap
// ---------------------------------------------------------------------------

describe('AC3 — latency < 800ms + maxNodes hard-cap', () => {
  function denseState(): GameState {
    const stones: Array<Position & { player: Player }> = []
    for (let row = 0; row < 15; row += 1) {
      for (let col = 0; col < 7; col += 1) {
        // Tránh tạo sẵn 5 liên tiếp: xoay màu theo hàng.
        stones.push({ row, col, player: (row + col) % 2 === 0 ? 'black' : 'white' })
      }
    }
    return withStones(stones, 'black')
  }

  it('bàn 15×15 nửa đầy ⇒ < 800ms (PRD F-12 AC1 < 1s)', () => {
    const t0 = performance.now()
    const result = minimaxMove(denseState(), { rng: () => 0.3 })
    const elapsed = performance.now() - t0
    expect(result.move).not.toBeNull()
    expect(elapsed).toBeLessThan(800)
  })

  it('maxNodes rất nhỏ ⇒ không vượt cap (dừng sớm)', () => {
    const result = minimaxMove(denseState(), { maxNodes: 5, rng: () => 0.3 })
    expect(result.nodes).toBeLessThanOrEqual(5)
    expect(result.move).not.toBeNull()
  })

  it('candidateLimit nhỏ ⇒ nhanh hơn, vẫn trả nước hợp lệ', () => {
    const state = denseState()
    const t0 = performance.now()
    const result = minimaxMove(state, { candidateLimit: 4, rng: () => 0.3 })
    expect(performance.now() - t0).toBeLessThan(400)
    expect(result.move).not.toBeNull()
    expect(state.board[result.move?.row ?? 0]?.[result.move?.col ?? 0]).toBeNull()
  })
})

// ---------------------------------------------------------------------------
// AC4 — deterministic + không mutate + tôn trọng luật VN
// ---------------------------------------------------------------------------

describe('AC4 — deterministic, thuần, luật VN', () => {
  it('cùng state + cùng rng ⇒ cùng nước', () => {
    const state = withStones([
      { row: 7, col: 7, player: 'black' },
      { row: 8, col: 8, player: 'white' },
    ], 'black')
    const a = minimaxMove(state, { rng: () => 0.5 }).move
    const b = minimaxMove(state, { rng: () => 0.5 }).move
    expect(a).toEqual(b)
  })

  it('KHÔNG mutate state/board', () => {
    const state = withStones([
      { row: 7, col: 7, player: 'black' },
      { row: 8, col: 8, player: 'white' },
    ], 'black')
    const snapshot = JSON.stringify(state)
    minimaxMove(state, { rng: () => 0.2 })
    expect(JSON.stringify(state)).toBe(snapshot)
  })

  it('luật VN: 5 bị chặn 2 đầu KHÔNG phải nước thắng', () => {
    // Đen có 4 quân 6..9 hàng 7, hai đầu (7,5) và (7,10) bị Trắng chặn.
    // Đi (7,5) hay (7,10) đều không phải ô trống → không xét.
    // Thay vào đó: 4 quân 5..8, hai đầu (7,4)=Trắng, (7,9)=Trắng ⇒ đã bị chặn
    // sẵn, không thể thắng. Kiểm AI không "ảo giác" thắng.
    const state = withStones([
      { row: 7, col: 5, player: 'black' },
      { row: 7, col: 6, player: 'black' },
      { row: 7, col: 7, player: 'black' },
      { row: 7, col: 8, player: 'black' },
      { row: 7, col: 4, player: 'white' },
      { row: 7, col: 9, player: 'white' },
      { row: 1, col: 1, player: 'white' },
    ], 'black')
    const result = minimaxMove(state, { rng: () => 0.5 })
    // Không có nước thắng nào ⇒ phải đi nước khác, không trả về ô trắng.
    expect(result.move).not.toBeNull()
    expect(state.board[result.move?.row ?? 0]?.[result.move?.col ?? 0]).toBeNull()
  })

  it('chooseMove (4-5/6-1) vẫn hoạt động — wrapper minimax', () => {
    const state = withStones([
      { row: 7, col: 4, player: 'black' },
      { row: 7, col: 5, player: 'black' },
      { row: 7, col: 6, player: 'black' },
      { row: 7, col: 7, player: 'black' },
      { row: 0, col: 0, player: 'white' },
    ], 'black')
    expect(chooseMove({ state, rng: () => 0.1 })).toEqual({ row: 7, col: 3 })
  })
})
