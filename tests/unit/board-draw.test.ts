/**
 * Test vẽ bàn cờ — story 2-1 AC3, AC4, AC7 và story 2-2 AC7.
 *
 * ── Vì sao dùng stub ghi lệnh, không dùng canvas thật ─────────────────────
 * `node-canvas` cần build native (cairo) — trên Windows là cả buổi chiều, và
 * nó kiểm "pixel có đúng màu không", trong khi câu hỏi thật là "có vẽ đủ lệnh,
 * đúng thứ tự, đúng màu không". Stub trả lời câu đó trong 1ms và không có
 * dependency native.
 *
 * Thứ stub không bắt được là "vẽ ra ngoài canvas" — đã bù bằng test hình học
 * (`mọi cellRect nằm trong [0, side]`).
 */

import { describe, it, expect } from 'vitest'

import { GRID_LINE_WIDTH, LAST_MOVE_RING_RATIO, drawBoard } from '../../src/client/board/draw'
import type { BoardCtx } from '../../src/client/board/draw'
import { drawPreview } from '../../src/client/board/draw-preview'
import { drawFocus, FOCUS_RING_WIDTH } from '../../src/client/board/draw-focus'
import { BOARD_THEME } from '../../src/client/board/theme'
import { cellSizeFor, stoneRadius } from '../../src/client/board/geometry'
import type { Board, Cell, Player } from '../../src/shared/types'

// ---------------------------------------------------------------------------
// Stub
// ---------------------------------------------------------------------------

interface RectCall {
  x: number
  y: number
  width: number
  height: number
  style: string | CanvasGradient | CanvasPattern
}

interface ArcCall {
  x: number
  y: number
  radius: number
  style: string | CanvasGradient | CanvasPattern
}

function makeRecorder(): {
  ctx: BoardCtx
  ops: string[]
  rects: RectCall[]
  fills: ArcCall[]
  strokes: ArcCall[]
} {
  const ops: string[] = []
  const rects: RectCall[] = []
  const fills: ArcCall[] = []
  const strokes: ArcCall[] = []

  let fillStyle = ''
  let strokeStyle = ''
  let lineWidth = 0
  let pending: { x: number; y: number; radius: number } | null = null

  const ctx: BoardCtx = {
    get fillStyle() {
      return fillStyle
    },
    set fillStyle(value: string) {
      fillStyle = value
    },
    get strokeStyle() {
      return strokeStyle
    },
    set strokeStyle(value: string) {
      strokeStyle = value
    },
    get lineWidth() {
      return lineWidth
    },
    set lineWidth(value: number) {
      lineWidth = value
    },
    fillRect(x, y, width, height) {
      ops.push('fillRect')
      rects.push({ x, y, width, height, style: fillStyle })
    },
    beginPath() {
      ops.push('beginPath')
      pending = null
    },
    arc(x, y, radius) {
      ops.push('arc')
      pending = { x, y, radius }
    },
    fill() {
      ops.push('fill')
      if (pending) fills.push({ ...pending, style: fillStyle })
    },
    stroke() {
      ops.push('stroke')
      if (pending) strokes.push({ ...pending, style: strokeStyle })
    },
  }

  return { ctx, ops, rects, fills, strokes }
}

function emptyBoard(size: number): Board {
  return Array.from({ length: size }, () =>
    Array.from({ length: size }, (): Cell => null),
  )
}

function withStones(
  size: number,
  stones: ReadonlyArray<readonly [number, number, Player]>,
): Board {
  const board = emptyBoard(size)
  for (const [row, col, player] of stones) {
    ;(board[row] as Cell[])[col] = player
  }
  return board
}

// ---------------------------------------------------------------------------
// AC3 — số lệnh vẽ
// ---------------------------------------------------------------------------

describe('AC3 — số lệnh vẽ đúng với bàn n×n', () => {
  it.each([
    [15, 2 + 2 * 14],
    [19, 2 + 2 * 18],
  ])('bàn %d trống ⇒ %d fillRect (viền + ruột + đường trong), 0 arc', (n, expected) => {
    const { ctx, rects, fills, strokes } = makeRecorder()
    drawBoard(ctx, { board: emptyBoard(n), side: 300 })

    expect(rects).toHaveLength(expected)
    expect(fills).toHaveLength(0)
    expect(strokes).toHaveLength(0)
  })

  it('lệnh đầu tiên tô kín canvas bằng màu đường kẻ (thành viền ngoài)', () => {
    const { ctx, rects } = makeRecorder()
    drawBoard(ctx, { board: emptyBoard(15), side: 300 })

    expect(rects[0]).toEqual({
      x: 0,
      y: 0,
      width: 300,
      height: 300,
      style: BOARD_THEME.grid,
    })
  })

  it('lệnh thứ hai tô ruột giấy, thụt vào đúng 1px mỗi phía', () => {
    const { ctx, rects } = makeRecorder()
    drawBoard(ctx, { board: emptyBoard(15), side: 300 })

    expect(rects[1]).toEqual({
      x: GRID_LINE_WIDTH,
      y: GRID_LINE_WIDTH,
      width: 300 - 2 * GRID_LINE_WIDTH,
      height: 300 - 2 * GRID_LINE_WIDTH,
      style: BOARD_THEME.paper,
    })
  })

  it.each([0, 1, 3, 7, 12])('bàn có %d quân ⇒ đúng %d lệnh arc', (count) => {
    const stones = Array.from({ length: count }, (_, index): readonly [number, number, Player] => [
      Math.floor(index / 15),
      index % 15,
      index % 2 === 0 ? 'black' : 'white',
    ])

    const { ctx, fills } = makeRecorder()
    drawBoard(ctx, { board: withStones(15, stones), side: 300 })

    expect(fills).toHaveLength(count)
  })
})

// ---------------------------------------------------------------------------
// AC4 — màu quân + vòng nước cuối
// ---------------------------------------------------------------------------

describe('AC4 — màu quân và vòng đánh dấu nước cuối', () => {
  it('quân Đen và quân Trắng dùng hai màu khác nhau', () => {
    const board = withStones(15, [
      [7, 7, 'black'],
      [7, 8, 'white'],
    ])

    const { ctx, fills } = makeRecorder()
    drawBoard(ctx, { board, side: 300 })

    expect(fills).toHaveLength(2)
    expect(fills[0]?.style).toBe(BOARD_THEME.black)
    expect(fills[1]?.style).toBe(BOARD_THEME.white)
    expect(BOARD_THEME.black).not.toBe(BOARD_THEME.white)
  })

  it('chỉ quân Trắng có thêm lệnh stroke (viền), quân Đen thì không', () => {
    const onlyBlack = makeRecorder()
    drawBoard(onlyBlack.ctx, {
      board: withStones(15, [[7, 7, 'black']]),
      side: 300,
    })
    expect(onlyBlack.strokes).toHaveLength(0)

    const onlyWhite = makeRecorder()
    drawBoard(onlyWhite.ctx, {
      board: withStones(15, [[7, 7, 'white']]),
      side: 300,
    })
    expect(onlyWhite.strokes).toHaveLength(1)
    expect(onlyWhite.strokes[0]?.style).toBe(BOARD_THEME.whiteEdge)
  })

  it('quân nằm đúng tâm ô, bán kính đúng tỉ lệ', () => {
    const side = 300
    const n = 15
    const cellSize = cellSizeFor(side, n)

    const { ctx, fills } = makeRecorder()
    drawBoard(ctx, { board: withStones(n, [[3, 4, 'black']]), side })

    expect(fills[0]?.x).toBeCloseTo(4 * cellSize + cellSize / 2, 9)
    expect(fills[0]?.y).toBeCloseTo(3 * cellSize + cellSize / 2, 9)
    expect(fills[0]?.radius).toBeCloseTo(stoneRadius(cellSize), 9)
  })

  it('có lastMove ⇒ thêm đúng 1 vòng, ở tâm nước cuối, màu đỏ', () => {
    const side = 300
    const n = 15
    const cellSize = cellSizeFor(side, n)

    const { ctx, strokes } = makeRecorder()
    drawBoard(ctx, {
      board: withStones(n, [[5, 6, 'black']]),
      side,
      lastMove: { row: 5, col: 6 },
    })

    expect(strokes).toHaveLength(1)
    expect(strokes[0]?.x).toBeCloseTo(6 * cellSize + cellSize / 2, 9)
    expect(strokes[0]?.y).toBeCloseTo(5 * cellSize + cellSize / 2, 9)
    expect(strokes[0]?.radius).toBeCloseTo(stoneRadius(cellSize) * LAST_MOVE_RING_RATIO, 9)
    expect(strokes[0]?.style).toBe(BOARD_THEME.lastMove)
  })

  it.each([
    ['row = -1', { row: -1, col: 0 }],
    ['row = n', { row: 15, col: 0 }],
    ['col = -1', { row: 0, col: -1 }],
    ['col = n', { row: 0, col: 15 }],
  ])('lastMove ngoài bàn (%s) ⇒ không vẽ vòng', (_label, lastMove) => {
    const { ctx, strokes } = makeRecorder()
    drawBoard(ctx, { board: emptyBoard(15), side: 300, lastMove })

    expect(strokes).toHaveLength(0)
  })

  it('lastMove null/undefined ⇒ không vẽ vòng', () => {
    const withNull = makeRecorder()
    drawBoard(withNull.ctx, { board: emptyBoard(15), side: 300, lastMove: null })
    expect(withNull.strokes).toHaveLength(0)

    const withUndefined = makeRecorder()
    drawBoard(withUndefined.ctx, { board: emptyBoard(15), side: 300 })
    expect(withUndefined.strokes).toHaveLength(0)
  })
})

// ---------------------------------------------------------------------------
// Đầu vào không hợp lệ
// ---------------------------------------------------------------------------

describe('đầu vào không hợp lệ ⇒ không vẽ gì', () => {
  it('bàn rỗng ⇒ không có lệnh nào', () => {
    const { ctx, ops } = makeRecorder()
    drawBoard(ctx, { board: [], side: 300 })
    expect(ops).toEqual([])
  })

  it('side = 0 ⇒ không có lệnh nào', () => {
    const { ctx, ops } = makeRecorder()
    drawBoard(ctx, { board: emptyBoard(15), side: 0 })
    expect(ops).toEqual([])
  })

  it('side âm ⇒ không có lệnh nào', () => {
    const { ctx, ops } = makeRecorder()
    drawBoard(ctx, { board: emptyBoard(15), side: -5 })
    expect(ops).toEqual([])
  })

  it('side NaN ⇒ không có lệnh nào', () => {
    const { ctx, ops } = makeRecorder()
    drawBoard(ctx, { board: emptyBoard(15), side: Number.NaN })
    expect(ops).toEqual([])
  })
})

// ---------------------------------------------------------------------------
// AC7 — hiệu năng
// ---------------------------------------------------------------------------

describe('AC7 — vẽ bàn 19×19 đầy 361 quân', () => {
  it('một lần vẽ < 50ms (đo theo lô để loại nhiễu đồng hồ)', () => {
    const n = 19
    const stones: Array<readonly [number, number, Player]> = []
    for (let row = 0; row < n; row += 1) {
      for (let col = 0; col < n; col += 1) {
        stones.push([row, col, (row + col) % 2 === 0 ? 'black' : 'white'])
      }
    }

    const board = withStones(n, stones)
    expect(stones).toHaveLength(361)

    const BATCH = 50
    const { ctx } = makeRecorder()

    // Lần đầu để JIT ấm.
    drawBoard(ctx, { board, side: 375, lastMove: { row: 18, col: 18 } })

    const start = performance.now()
    for (let i = 0; i < BATCH; i += 1) {
      drawBoard(ctx, { board, side: 375, lastMove: { row: 18, col: 18 } })
    }
    const perDraw = (performance.now() - start) / BATCH

    console.log(`[perf] drawBoard 361 quân: ${perDraw.toFixed(3)}ms/lần`)

    expect(perDraw).toBeLessThan(50)
  })
})

// ---------------------------------------------------------------------------
// Story 2-2 AC7 — preview mờ
// ---------------------------------------------------------------------------

describe('2-2 AC7 — drawPreview: quân mờ đúng ô, đúng màu', () => {
  const side = 300
  const n = 15
  const cellSize = cellSizeFor(side, n)

  it('vẽ đúng 1 arc tại tâm ô, bán kính bằng quân thật', () => {
    const { ctx, fills } = makeRecorder()
    drawPreview(ctx, { side, boardSize: n, cell: { row: 5, col: 6 }, player: 'black' })

    expect(fills).toHaveLength(1)
    expect(fills[0]?.x).toBeCloseTo(6 * cellSize + cellSize / 2, 9)
    expect(fills[0]?.y).toBeCloseTo(5 * cellSize + cellSize / 2, 9)
    expect(fills[0]?.radius).toBeCloseTo(stoneRadius(cellSize), 9)
  })

  it('preview Đen và Trắng dùng hai màu mờ khác nhau', () => {
    const black = makeRecorder()
    drawPreview(black.ctx, {
      side,
      boardSize: n,
      cell: { row: 5, col: 6 },
      player: 'black',
    })

    const white = makeRecorder()
    drawPreview(white.ctx, {
      side,
      boardSize: n,
      cell: { row: 5, col: 6 },
      player: 'white',
    })

    expect(black.fills[0]?.style).toBe(BOARD_THEME.previewBlack)
    expect(white.fills[0]?.style).toBe(BOARD_THEME.previewWhite)
    expect(black.fills[0]?.style).not.toBe(white.fills[0]?.style)
  })

  it('màu mờ có alpha < 1 (thấy được đường kẻ bên dưới)', () => {
    for (const color of [BOARD_THEME.previewBlack, BOARD_THEME.previewWhite]) {
      expect(color).toMatch(/^rgba\(/)
      const alpha = Number(color.slice(color.lastIndexOf(',') + 1, -1))
      expect(alpha).toBeGreaterThan(0)
      expect(alpha).toBeLessThan(1)
    }
  })

  it.each([
    ['row = -1', { row: -1, col: 6 }],
    ['row = n', { row: 15, col: 6 }],
    ['col = -1', { row: 5, col: -1 }],
    ['col = n', { row: 5, col: 15 }],
    ['row lẻ', { row: 5.5, col: 6 }],
    ['col lẻ', { row: 5, col: 6.5 }],
  ])('ô không hợp lệ (%s) ⇒ không vẽ gì', (_label, cell) => {
    const { ctx, ops } = makeRecorder()
    drawPreview(ctx, { side, boardSize: n, cell, player: 'black' })
    expect(ops).toEqual([])
  })

  it('side <= 0 hoặc boardSize <= 0 ⇒ không vẽ', () => {
    const badSide = makeRecorder()
    drawPreview(badSide.ctx, {
      side: 0,
      boardSize: n,
      cell: { row: 5, col: 6 },
      player: 'black',
    })
    expect(badSide.ops).toEqual([])

    const badSize = makeRecorder()
    drawPreview(badSize.ctx, {
      side,
      boardSize: 0,
      cell: { row: 5, col: 6 },
      player: 'black',
    })
    expect(badSize.ops).toEqual([])
  })

  it('vẽ sau drawBoard ⇒ preview nằm trên cùng (thứ tự lệnh)', () => {
    const board = withStones(n, [
      [7, 7, 'black'],
      [5, 6, 'white'],
    ])

    const { ctx, ops, fills } = makeRecorder()
    drawBoard(ctx, { board, side })
    drawPreview(ctx, { side, boardSize: n, cell: { row: 5, col: 6 }, player: 'black' })

    // 2 quân thật + 1 preview; preview là lệnh fill cuối cùng trước chấm NFR-A5.
    expect(fills).toHaveLength(3)
    expect(fills[2]?.style).toBe(BOARD_THEME.previewBlack)
    expect(ops[ops.length - 1]).toBe('fillRect') // chấm trên preview Đen
    expect(ops.filter((op) => op === 'beginPath')).toHaveLength(3)
  })
})

// ---------------------------------------------------------------------------
// NFR-A5 — phân biệt quân bằng HÌNH DẠNG, không chỉ màu
// ---------------------------------------------------------------------------

describe('NFR-A5 — quân Đen có chấm, quân Trắng trơn', () => {
  it('quân Đen có thêm 1 fillRect màu blackMark tại tâm; quân Trắng không có', () => {
    const black = makeRecorder()
    drawBoard(black.ctx, { board: withStones(15, [[7, 7, 'black']]), side: 300 })
    const blackMarks = black.rects.filter((r) => r.style === BOARD_THEME.blackMark)
    expect(blackMarks).toHaveLength(1)
    // Chấm nằm đúng tâm ô (7,7).
    const mark = blackMarks[0]
    if (mark === undefined) throw new Error('thiếu chấm NFR-A5')
    const cs = cellSizeFor(300, 15)
    expect(mark.x + mark.width / 2).toBeCloseTo(7 * cs + cs / 2, 9)
    expect(mark.y + mark.height / 2).toBeCloseTo(7 * cs + cs / 2, 9)

    const white = makeRecorder()
    drawBoard(white.ctx, { board: withStones(15, [[7, 7, 'white']]), side: 300 })
    expect(white.rects.filter((r) => r.style === BOARD_THEME.blackMark)).toHaveLength(0)
  })

  it('mỗi quân Đen có đúng 1 chấm — bàn đầy 361 quân vẫn đếm đúng', () => {
    const stones: Array<readonly [number, number, Player]> = []
    for (let row = 0; row < 15; row += 1) {
      for (let col = 0; col < 15; col += 1) {
        stones.push([row, col, (row + col) % 2 === 0 ? 'black' : 'white'])
      }
    }
    const { ctx, rects, fills } = makeRecorder()
    drawBoard(ctx, { board: withStones(15, stones), side: 300 })
    expect(fills).toHaveLength(225)
    // Bàn 15×15 caro: (row+col) chẵn ⇒ 113 quân Đen, 112 quân Trắng.
    const blackCount = stones.filter(([, , p]) => p === 'black').length
    expect(blackCount).toBe(113)
    expect(rects.filter((r) => r.style === BOARD_THEME.blackMark)).toHaveLength(blackCount)
  })

  it('preview Đen cũng có chấm, preview Trắng thì không', () => {
    const black = makeRecorder()
    drawPreview(black.ctx, { side: 300, boardSize: 15, cell: { row: 5, col: 6 }, player: 'black' })
    expect(black.rects.filter((r) => r.style === BOARD_THEME.previewBlackMark)).toHaveLength(1)

    const white = makeRecorder()
    drawPreview(white.ctx, { side: 300, boardSize: 15, cell: { row: 5, col: 6 }, player: 'white' })
    expect(white.rects.filter((r) => r.style === BOARD_THEME.previewBlackMark)).toHaveLength(0)
  })
})

// ---------------------------------------------------------------------------
// AC8 — vòng focus trên canvas (story 2-3)
// ---------------------------------------------------------------------------

describe('AC8 — drawFocus', () => {
  const side = 300
  const n = 15

  it('vẽ đúng 4 fillRect, màu #d0402a', () => {
    const { ctx, rects } = makeRecorder()
    drawFocus(ctx, { side, boardSize: n, cell: { row: 5, col: 6 } })

    expect(rects).toHaveLength(4)
    for (const rect of rects) expect(rect.style).toBe(BOARD_THEME.lastMove)
  })

  it('vị trí bám đúng hình chữ nhật của ô', () => {
    const { rects } = (() => {
      const recorder = makeRecorder()
      drawFocus(recorder.ctx, { side, boardSize: n, cell: { row: 5, col: 6 } })
      return recorder
    })()

    // cellSize = 300/15 = 20; ô (5,6) ⇒ x=120, y=100, size=20
    expect(rects[0]).toEqual({
      x: 120, y: 100, width: 20, height: FOCUS_RING_WIDTH,
      style: BOARD_THEME.lastMove,
    })
    expect(rects[1]).toEqual({
      x: 120, y: 100 + 20 - FOCUS_RING_WIDTH, width: 20, height: FOCUS_RING_WIDTH,
      style: BOARD_THEME.lastMove,
    })
    expect(rects[2]).toEqual({
      x: 120, y: 100 + FOCUS_RING_WIDTH,
      width: FOCUS_RING_WIDTH, height: 20 - 2 * FOCUS_RING_WIDTH,
      style: BOARD_THEME.lastMove,
    })
    expect(rects[3]).toEqual({
      x: 120 + 20 - FOCUS_RING_WIDTH, y: 100 + FOCUS_RING_WIDTH,
      width: FOCUS_RING_WIDTH, height: 20 - 2 * FOCUS_RING_WIDTH,
      style: BOARD_THEME.lastMove,
    })
  })

  it('không dùng arc/stroke — khác vòng nước cuối (arc tròn)', () => {
    const { ctx, ops, fills, strokes } = makeRecorder()
    drawFocus(ctx, { side, boardSize: n, cell: { row: 0, col: 0 } })

    expect(fills).toHaveLength(0)
    expect(strokes).toHaveLength(0)
    expect(ops).not.toContain('arc')
  })

  it('ô ngoài bàn / không nguyên / side <= 0 / boardSize < 1 ⇒ không vẽ', () => {
    const bad: ReadonlyArray<{ side: number; boardSize: number; cell: { row: number; col: number } }> = [
      { side, boardSize: n, cell: { row: -1, col: 0 } },
      { side, boardSize: n, cell: { row: 0, col: 15 } },
      { side, boardSize: n, cell: { row: 15, col: 0 } },
      { side, boardSize: n, cell: { row: 1.5, col: 0 } },
      { side: 0, boardSize: n, cell: { row: 0, col: 0 } },
      { side: NaN, boardSize: n, cell: { row: 0, col: 0 } },
      { side, boardSize: 0, cell: { row: 0, col: 0 } },
    ]

    for (const input of bad) {
      const { ctx, rects } = makeRecorder()
      drawFocus(ctx, input)
      expect(rects).toHaveLength(0)
    }
  })

  it('vẽ sau drawPreview — focus ring nằm trên cùng', () => {
    const { ctx, ops, fills, rects } = makeRecorder()
    drawBoard(ctx, { board: emptyBoard(n), side })
    drawPreview(ctx, { side, boardSize: n, cell: { row: 5, col: 6 }, player: 'black' })
    drawFocus(ctx, { side, boardSize: n, cell: { row: 5, col: 6 } })

    expect(fills).toHaveLength(1)
    // +1 fillRect: chấm NFR-A5 trên preview Đen (vẽ trước focus ring).
    expect(rects).toHaveLength(2 + 2 * (n - 1) + 4 + 1)
    expect(ops[ops.length - 1]).toBe('fillRect')
  })
})
