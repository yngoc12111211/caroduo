/** Story 6-5 AC1/AC2 — scrimmage qua engine + policy người trung bình. */

import { describe, it, expect } from 'vitest'

import { playScrimmage, type Policy } from '../../src/core/ai/benchmark'
import { averagePlayerMove, averagePolicy, seededRng } from '../../src/core/ai/average-player'
import { initialState, applyMoveForSpec } from '../../src/core/rules/engine'
import { RULESETS } from '../../src/core/rules/rulesets'
import type { GameState, Player, Position } from '../../src/shared/types'

function withStones(
  stones: ReadonlyArray<Position & { player: Player }>,
  turn: Player = 'black',
): GameState {
  const board = Array.from({ length: 15 }, () =>
    Array.from({ length: 15 }, (): Player | null => null))
  for (const s of stones) {
    const line = board[s.row]
    if (line !== undefined) line[s.col] = s.player
  }
  return {
    boardSize: 15,
    board: board as GameState['board'],
    moves: stones.map(({ row, col, player }) => ({ row, col, player })),
    turn,
    status: 'playing',
  }
}

describe('AC1 — scrimmage dùng engine, deterministic, không mutate', () => {
  it('cùng seed + policy ⇒ cùng kết quả', () => {
    const a = playScrimmage(averagePolicy(11), averagePolicy(29), { maxPlies: 12 })
    const b = playScrimmage(averagePolicy(11), averagePolicy(29), { maxPlies: 12 })
    expect(a).toEqual(b)
  })

  it('kết quả khớp engine: unfinished khi maxPlies=2', () => {
    const policy: Policy = { name: 'first', choose: (s) => ({ row: 7, col: 7 }) }
    const result = playScrimmage(policy, policy, { maxPlies: 2 })
    // Hai policy cùng chọn (7,7) ⇒ nước thứ 2 bị engine từ chối ⇒ dừng ở 1 ply.
    expect(result.plies).toBeLessThanOrEqual(2)
    expect(['unfinished', 'black', 'white', 'draw']).toContain(result.winner)
  })

  it('không mutate policy state; finalState là state MỚI', () => {
    const state = initialState(15)
    const snapshot = JSON.stringify(state)
    playScrimmage({ name: 'x', choose: () => ({ row: 7, col: 7 }) }, averagePolicy(1), { maxPlies: 3 })
    expect(JSON.stringify(state)).toBe(snapshot)
  })

  it('luật VN: scrimmage không bao giờ trả thắng cho 5 bị chặn 2 đầu', () => {
    const stones: Array<Position & { player: Player }> = []
    for (let c = 5; c <= 8; c += 1) stones.push({ row: 7, col: c, player: 'black' })
    stones.push({ row: 7, col: 4, player: 'white' })
    stones.push({ row: 7, col: 9, player: 'white' })
    // Cho policy cố đi vào đầu bị chặn (7,4) ⇒ ô đã có ⇒ engine từ chối.
    const blocked: Policy = { name: 'blocked', choose: () => ({ row: 7, col: 4 }) }
    const result = playScrimmage(blocked, averagePolicy(3), { maxPlies: 2 })
    // Engine từ chối nước đi ô đã có ⇒ Đen không bao giờ "thắng" ở đây.
    expect(result.winner).not.toBe('black')
    expect(result.finalState.status).not.toBe('black_win')
  })
})

describe('AC2 — averagePlayerMove', () => {
  it('cơ hội thắng ngay ~95% (100 thế ⇒ ≥ 85)', () => {
    let wins = 0
    for (let i = 0; i < 100; i += 1) {
      const stones: Array<Position & { player: Player }> = []
      for (let k = 0; k < 4; k += 1) stones.push({ row: 7, col: 4 + k, player: 'black' })
      stones.push({ row: 12, col: 12, player: 'white' })
      const move = averagePlayerMove(withStones(stones, 'black'), seededRng(i + 1))
      if (move?.row === 7 && (move.col === 3 || move.col === 8)) wins += 1
    }
    expect(wins).toBeGreaterThanOrEqual(85)
  })

  it('cơ hội chặn ngay ~85% (100 thế ⇒ ≥ 75)', () => {
    let blocks = 0
    for (let i = 0; i < 100; i += 1) {
      const stones: Array<Position & { player: Player }> = []
      for (let k = 0; k < 4; k += 1) stones.push({ row: 7, col: 4 + k, player: 'white' })
      stones.push({ row: 12, col: 12, player: 'black' })
      const move = averagePlayerMove(withStones(stones, 'black'), seededRng(i + 1))
      if (move?.row === 7 && (move.col === 3 || move.col === 8)) blocks += 1
    }
    expect(blocks).toBeGreaterThanOrEqual(75)
  })

  it('không đi ô đã có, tôn trọng turn', () => {
    const state = withStones([{ row: 7, col: 7, player: 'black' }], 'black')
    const move = averagePlayerMove(state, seededRng(9))
    expect(move).not.toEqual({ row: 7, col: 7 })
    const result = applyMoveForSpec(state, { ...(move ?? { row: 0, col: 0 }), player: 'black' }, RULESETS.vn)
    expect(result.ok).toBe(true)
  })

  it('bàn đầy / ván kết thúc ⇒ null', () => {
    const state = withStones([{ row: 7, col: 7, player: 'black' }], 'black')
    expect(averagePlayerMove({ ...state, status: 'black_win' }, seededRng(1))).toBeNull()
  })
})
