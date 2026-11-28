/**
 * Story 6-1 AC1–AC4 — evaluate thuần: phân loại threat, chấm điểm nước,
 * ưu tiên tấn công/chặn, không mutate board.
 */

import { describe, it, expect } from 'vitest'

import {
  THREAT_KIND,
  THREAT_SCORE,
  classifyThreat,
  evaluateBoard,
  evaluateMove,
  isPlayable,
  movePriority,
  threatAt,
} from '../../src/core/ai/evaluate'
import type { Board, Player, Position } from '../../src/shared/types'

const SIZE = 15

function boardWith(stones: ReadonlyArray<Position & { player: Player }>): Board {
  const board = Array.from({ length: SIZE }, () =>
    Array.from({ length: SIZE }, (): Player | null => null))
  for (const stone of stones) {
    const line = board[stone.row]
    if (line !== undefined) line[stone.col] = stone.player
  }
  return board as Board
}

// ---------------------------------------------------------------------------
// AC1 — classifyThreat
// ---------------------------------------------------------------------------

describe('AC1 — classifyThreat', () => {
  it('five: length>=5 có ít nhất 1 đầu mở', () => {
    expect(classifyThreat(5, 1)).toBe(THREAT_KIND.five)
    expect(classifyThreat(5, 2)).toBe(THREAT_KIND.five)
    expect(classifyThreat(6, 2)).toBe(THREAT_KIND.five)
  })

  it('blocked_five: 5 nhưng CẢ HAI đầu bị chặn — luật VN không thắng', () => {
    expect(classifyThreat(5, 0)).toBe(THREAT_KIND.blocked_five)
    expect(classifyThreat(6, 0)).toBe(THREAT_KIND.blocked_five)
    expect(THREAT_SCORE.blocked_five).toBeLessThan(THREAT_SCORE.five)
    expect(THREAT_SCORE.blocked_five).toBeLessThan(THREAT_SCORE.open_four)
  })

  it('4: open_four (2 đầu) > four (1 đầu) > none (0 đầu)', () => {
    expect(classifyThreat(4, 2)).toBe(THREAT_KIND.open_four)
    expect(classifyThreat(4, 1)).toBe(THREAT_KIND.four)
    expect(classifyThreat(4, 0)).toBe(THREAT_KIND.none)
  })

  it('3: open_three > three > none', () => {
    expect(classifyThreat(3, 2)).toBe(THREAT_KIND.open_three)
    expect(classifyThreat(3, 1)).toBe(THREAT_KIND.three)
    expect(classifyThreat(3, 0)).toBe(THREAT_KIND.none)
  })

  it('2: open_two (2 đầu), còn lại none; 0/1 ⇒ none', () => {
    expect(classifyThreat(2, 2)).toBe(THREAT_KIND.open_two)
    expect(classifyThreat(2, 1)).toBe(THREAT_KIND.none)
    expect(classifyThreat(1, 2)).toBe(THREAT_KIND.none)
    expect(classifyThreat(0, 0)).toBe(THREAT_KIND.none)
  })

  it('bảng điểm có thứ tự đúng', () => {
    expect(THREAT_SCORE.five).toBeGreaterThan(THREAT_SCORE.open_four)
    expect(THREAT_SCORE.open_four).toBeGreaterThan(THREAT_SCORE.four)
    expect(THREAT_SCORE.four).toBeGreaterThan(THREAT_SCORE.open_three)
    expect(THREAT_SCORE.open_three).toBeGreaterThan(THREAT_SCORE.three)
    expect(THREAT_SCORE.three).toBeGreaterThan(THREAT_SCORE.open_two)
  })
})

// ---------------------------------------------------------------------------
// AC2 — evaluateMove phân biệt mở/đóng
// ---------------------------------------------------------------------------

describe('AC2 — evaluateMove', () => {
  const line = (n: number, from: number, player: Player = 'black') =>
    Array.from({ length: n }, (_, i) => ({ row: 7, col: from + i, player }))

  it('thế 3 mở (2 đầu trống) điểm CAO HƠN thế 3 bị chặn 1 đầu', () => {
    // Đặt 3 quân ở col 5..7; xét nước col 8.
    // Mở: col 4,9 trống ⇒ open_four (tạo 4, 2 đầu mở).
    const openBoard = boardWith(line(3, 5))
    const openScore = evaluateMove(openBoard, { row: 7, col: 8 }, 'black', SIZE)
    // Đóng: col 9 có quân trắng ⇒ chỉ four (1 đầu mở).
    const closedBoard = boardWith([
      ...line(3, 5),
      { row: 7, col: 9, player: 'white' },
    ])
    const closedScore = evaluateMove(closedBoard, { row: 7, col: 8 }, 'black', SIZE)
    expect(openScore).toBeGreaterThan(closedScore)
  })

  it('open_four > four > open_three > open_two (cùng vị trí trung tâm)', () => {
    const pos: Position = { row: 7, col: 7 }
    const scoreFor = (stones: ReadonlyArray<Position & { player: Player }>) =>
      evaluateMove(boardWith(stones), pos, 'black', SIZE)
    // 3 quân liên trước pos ⇒ tạo 4, 2 đầu mở
    const openFour = scoreFor([
      { row: 7, col: 4, player: 'black' },
      { row: 7, col: 5, player: 'black' },
      { row: 7, col: 6, player: 'black' },
    ])
    // 3 quân + chặn 1 đầu ⇒ four
    const four = scoreFor([
      { row: 7, col: 4, player: 'black' },
      { row: 7, col: 5, player: 'black' },
      { row: 7, col: 6, player: 'black' },
      { row: 7, col: 8, player: 'white' },
    ])
    // 2 quân liên ⇒ open_three
    const openThree = scoreFor([
      { row: 7, col: 5, player: 'black' },
      { row: 7, col: 6, player: 'black' },
    ])
    // 1 quân ⇒ open_two
    const openTwo = scoreFor([{ row: 7, col: 6, player: 'black' }])
    expect(openFour).toBeGreaterThan(four)
    expect(four).toBeGreaterThan(openThree)
    expect(openThree).toBeGreaterThan(openTwo)
  })

  it('ô đã có quân / ngoài bàn ⇒ -Infinity', () => {
    const board = boardWith([{ row: 7, col: 7, player: 'black' }])
    expect(evaluateMove(board, { row: 7, col: 7 }, 'white', SIZE)).toBe(Number.NEGATIVE_INFINITY)
    expect(evaluateMove(board, { row: -1, col: 7 }, 'white', SIZE)).toBe(Number.NEGATIVE_INFINITY)
    expect(evaluateMove(board, { row: 7, col: 15 }, 'white', SIZE)).toBe(Number.NEGATIVE_INFINITY)
  })

  it('center bias: cùng thế cờ, giữa bàn điểm cao hơn góc', () => {
    const board = boardWith([])
    expect(evaluateMove(board, { row: 7, col: 7 }, 'black', SIZE))
      .toBeGreaterThan(evaluateMove(board, { row: 0, col: 0 }, 'black', SIZE))
  })
})

// ---------------------------------------------------------------------------
// AC3 — movePriority chặn 4, nhưng thắng 5 vẫn ưu tiên
// ---------------------------------------------------------------------------

describe('AC3 — movePriority', () => {
  it('chặn open_four của đối thủ > phát triển open_three của mình', () => {
    // Trắng có 3 quân ngang 5..7, 2 đầu mở; Đen có 2 quân dọc ở cột 2.
    const board = boardWith([
      { row: 7, col: 5, player: 'white' },
      { row: 7, col: 6, player: 'white' },
      { row: 7, col: 7, player: 'white' },
      { row: 4, col: 2, player: 'black' },
      { row: 5, col: 2, player: 'black' },
    ])
    const block = { row: 7, col: 4 }
    const grow = { row: 6, col: 2 }
    expect(isPlayable(board, block, SIZE)).toBe(true)
    expect(isPlayable(board, grow, SIZE)).toBe(true)
    expect(movePriority(board, block, 'black', SIZE))
      .toBeGreaterThan(movePriority(board, grow, 'black', SIZE))
  })

  it('five của mình vẫn cao hơn chặn five của đối thủ (hệ số 0.9)', () => {
    // Đen có 4 quân dọc cột 2; Trắng có 4 quân ngang hàng 7.
    const board = boardWith([
      { row: 3, col: 2, player: 'black' },
      { row: 4, col: 2, player: 'black' },
      { row: 5, col: 2, player: 'black' },
      { row: 6, col: 2, player: 'black' },
      { row: 7, col: 5, player: 'white' },
      { row: 7, col: 6, player: 'white' },
      { row: 7, col: 7, player: 'white' },
      { row: 7, col: 8, player: 'white' },
    ])
    const myWin = { row: 2, col: 2 }
    const blockWin = { row: 7, col: 4 }
    expect(movePriority(board, myWin, 'black', SIZE))
      .toBeGreaterThan(movePriority(board, blockWin, 'black', SIZE))
  })

  it('ô không hợp lệ ⇒ -Infinity ngay cả khi có threat đối thủ', () => {
    const board = boardWith([{ row: 7, col: 7, player: 'black' }])
    expect(movePriority(board, { row: 7, col: 7 }, 'white', SIZE))
      .toBe(Number.NEGATIVE_INFINITY)
  })
})

// ---------------------------------------------------------------------------
// AC4 — threatAt + không mutate
// ---------------------------------------------------------------------------

describe('AC4 — threatAt / thuần', () => {
  it('threatAt trả threat CAO NHẤT qua nước đi (ngang thắng > chéo 2)', () => {
    const board = boardWith([
      { row: 7, col: 4, player: 'black' },
      { row: 7, col: 5, player: 'black' },
      { row: 7, col: 6, player: 'black' },
      { row: 7, col: 7, player: 'black' },
      { row: 6, col: 9, player: 'black' },
    ])
    expect(threatAt(board, { row: 7, col: 8 }, 'black', SIZE)).toBe(THREAT_KIND.five)
  })

  it('threatAt theo đúng 4 hướng (dọc, chéo \\, chéo /)', () => {
    const diag = boardWith([
      { row: 4, col: 4, player: 'black' },
      { row: 5, col: 5, player: 'black' },
      { row: 6, col: 6, player: 'black' },
    ])
    expect(threatAt(diag, { row: 7, col: 7 }, 'black', SIZE)).toBe(THREAT_KIND.open_four)
    const anti = boardWith([
      { row: 4, col: 10, player: 'black' },
      { row: 5, col: 9, player: 'black' },
      { row: 6, col: 8, player: 'black' },
    ])
    expect(threatAt(anti, { row: 7, col: 7 }, 'black', SIZE)).toBe(THREAT_KIND.open_four)
  })

  it('evaluate không mutate board (so sánh JSON trước/sau)', () => {
    const board = boardWith([
      { row: 7, col: 7, player: 'black' },
      { row: 3, col: 3, player: 'white' },
    ])
    const snapshot = JSON.stringify(board)
    evaluateMove(board, { row: 7, col: 8 }, 'black', SIZE)
    movePriority(board, { row: 7, col: 8 }, 'black', SIZE)
    threatAt(board, { row: 7, col: 8 }, 'black', SIZE)
    evaluateBoard(board, 'black', SIZE)
    expect(JSON.stringify(board)).toBe(snapshot)
  })

  it('isPlayable phủ định đúng', () => {
    const board = boardWith([{ row: 0, col: 0, player: 'black' }])
    expect(isPlayable(board, { row: 1, col: 1 }, SIZE)).toBe(true)
    expect(isPlayable(board, { row: 0, col: 0 }, SIZE)).toBe(false)
    expect(isPlayable(board, { row: 1.5, col: 1 }, SIZE)).toBe(false)
    expect(isPlayable(board, { row: 15, col: 0 }, SIZE)).toBe(false)
  })
})

// ---------------------------------------------------------------------------
// AC5 — evaluateBoard deterministic + latency
// ---------------------------------------------------------------------------

describe('AC5 — evaluateBoard', () => {
  it('thuần: cùng input ⇒ cùng output; weight=1 ⇒ đổi góc nhìn thì đổi dấu', () => {
    const board = boardWith([
      { row: 7, col: 7, player: 'black' },
      { row: 7, col: 8, player: 'white' },
    ])
    // Với opponentWeight=1 hàm phản đối xứng tuyệt đối; ở mặc định 0.9 thì
    // có chênh có chủ đích (D4: ưu tiên thắng của mình hơn chặn đối thủ).
    const a = evaluateBoard(board, 'black', SIZE, 1)
    expect(evaluateBoard(board, 'black', SIZE, 1)).toBe(a)
    expect(evaluateBoard(board, 'white', SIZE, 1)).toBeCloseTo(-a)
  })

  it('opponentWeight injectable: 0.9 khác 1 (giảm hệ số chặn)', () => {
    const board = boardWith([
      { row: 7, col: 7, player: 'black' },
      { row: 7, col: 8, player: 'white' },
    ])
    expect(evaluateBoard(board, 'black', SIZE, 0.9))
      .not.toBe(evaluateBoard(board, 'black', SIZE, 1))
    const full = evaluateBoard(board, 'black', SIZE, 1)
    const none = evaluateBoard(board, 'black', SIZE, 0)
    const partial = evaluateBoard(board, 'black', SIZE, 0.9)
    // Với weight=0 chỉ còn điểm của mình; weight=1 là mình - đối thủ.
    // 0.9 nằm giữa hai đầu (giảm nhẹ phần trừ).
    expect(partial).toBeGreaterThan(Math.min(full, none))
    expect(partial).toBeLessThan(Math.max(full, none))
  })

  it('bàn 15×15 chấm < 100ms', () => {
    const stones = Array.from({ length: 100 }, (_, i) => ({
      row: Math.floor(i / 10),
      col: i % 10,
      player: (i % 2 === 0 ? 'black' : 'white') as Player,
    }))
    const board = boardWith(stones)
    const t0 = performance.now()
    expect(Number.isFinite(evaluateBoard(board, 'black', SIZE))).toBe(true)
    expect(performance.now() - t0).toBeLessThan(100)
  })
})
