/**
 * Story 7-4 — replay: reducer thuần, chuỗi thắng, vẽ highlight, SSR viewer.
 *
 * ── Vì sao không cần jsdom ────────────────────────────────────────────────
 * Bốn thứ cần kiểm đều thuần hoặc render tĩnh:
 *   1. `boardAt` / `lastMoveAt` / `visibleWinningCells` — hàm thuần.
 *   2. `winningSegment` — luật, test bằng thế cờ dựng tay.
 *   3. `drawHighlight` — stub ghi lệnh vẽ (pattern của story 2-1).
 *   4. `ReplayViewer` — `renderToStaticMarkup` cho HTML thật mà crawler thấy.
 */

import { describe, it, expect } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

import { winningSegment } from '../../src/core/rules/detect-outcome'
import { RULESETS } from '../../src/core/rules/rulesets'
import { decodeMove } from '../../src/core/rules/notation'
import { replay } from '../../src/core/rules/engine'
import { ReplayViewer } from '../../src/client/replay/ReplayViewer'
import { drawHighlight, HIGHLIGHT_BORDER_RATIO } from '../../src/client/board/draw-highlight'
import type { BoardCtx } from '../../src/client/board/draw'
import { BOARD_THEME } from '../../src/client/board/theme'
import {
  boardAt,
  clampMove,
  lastMoveAt,
  parseMoveParam,
  visibleWinningCells,
} from '../../src/shared/replay'
import type { ReplayData } from '../../src/shared/replay'
import type { Board, Cell, Move, Player } from '../../src/shared/types'

// ---------------------------------------------------------------------------
// Dữ liệu dựng tay
// ---------------------------------------------------------------------------

/**
 * `_XXXXXX_` — chuỗi 6 Đen ở hàng 8 (G..L), chặn một đầu bởi Trắng F08, đầu kia
 * (M08) trống.
 *
 * ── Vì sao phải điền ô GIỮA cuối cùng ─────────────────────────────────────
 * Nếu điền liền G,H,I,J,K thì nước thứ 5 đã tạo đoạn 5 chặn-một-đầu ⇒ VN thắng
 * ngay, ván kết thúc, không bao giờ có chuỗi 6. Điền J (ô giữa) sau cùng thì
 * trước đó bàn chỉ có hai đoạn 3 và 2 — chưa ai thắng — và nước cuối tạo ra
 * chuỗi 6. Đây là thế cờ DUY NHẤT chạm được nhánh `five-subsegment`.
 *
 * Cùng bàn này, kết luận khác nhau theo luật:
 *   VN        `five-subsegment` ⇒ đoạn H..L chặn một đầu ⇒ THẮNG.
 *   Standard  `whole-run`       ⇒ chuỗi dài nhất = 6 ⇒ overline ⇒ KHÔNG thắng.
 *   Free-style `overline: 'wins'` ⇒ THẮNG với cả 6 quân.
 */
const SIX_RUN_ONE_BLOCKED = [
  'G08', // 1 Đen
  'F08', // 2 Trắng — chặn đầu trái
  'H08', // 3 Đen
  'A15', // 4 Trắng (xa)
  'I08', // 5 Đen
  'O01', // 6 Trắng (xa)
  'K08', // 7 Đen
  'O15', // 8 Trắng (xa)
  'L08', // 9 Đen
  'A08', // 10 Trắng (xa)
  'J08', // 11 Đen — lấp ô giữa ⇒ chuỗi 6
]

function movesOf(log: string[], boardSize: 15 | 19 = 15): Move[] {
  return log.map((chunk, index) => ({
    ...decodeMove(chunk, boardSize, index),
    player: (index % 2 === 0 ? 'black' : 'white') as Player,
  }))
}

function emptyBoard(size: number): Cell[][] {
  return Array.from({ length: size }, () => Array.from({ length: size }, (): Cell => null))
}

function boardFromMoves(moves: ReadonlyArray<Move>, size = 15): Board {
  const board = emptyBoard(size)
  for (const move of moves) {
    ;(board[move.row] as Cell[])[move.col] = move.player
  }
  return board
}

function replayData(overrides: Partial<ReplayData> = {}): ReplayData {
  const moves = movesOf(SIX_RUN_ONE_BLOCKED)
  return {
    code: '123456',
    boardSize: 15,
    status: 'black_win',
    moves,
    winningCells: [
      { row: 7, col: 7, player: 'black' },
      { row: 7, col: 8, player: 'black' },
      { row: 7, col: 9, player: 'black' },
      { row: 7, col: 10, player: 'black' },
      { row: 7, col: 11, player: 'black' },
    ],
    ...overrides,
  }
}

// ---------------------------------------------------------------------------
// AC1/AC2 — dựng bàn tại nước bất kỳ
// ---------------------------------------------------------------------------

describe('boardAt — dựng bàn tại nước k', () => {
  const data = replayData()

  it('nước 0 ⇒ bàn trống', () => {
    const board = boardAt(data, 0)
    expect(board).toHaveLength(15)
    expect(board.every((line) => line.every((cell) => cell === null))).toBe(true)
  })

  it('nước k ⇒ đúng k quân, đúng màu, đúng thứ tự', () => {
    const board = boardAt(data, 3)
    const stones: Array<[number, number, Cell]> = []
    board.forEach((line, row) =>
      line.forEach((cell, col) => {
        if (cell !== null) stones.push([row, col, cell])
      }),
    )
    expect(stones).toHaveLength(3)
    // 3 nước đầu: G08 (Đen), F08 (Trắng), H08 (Đen)
    expect(board[7]?.[6]).toBe('black')
    expect(board[7]?.[5]).toBe('white')
    expect(board[7]?.[7]).toBe('black')
  })

  it('k vượt tổng số nước ⇒ kẹp về nước cuối, không throw', () => {
    const board = boardAt(data, 999)
    expect(board).toEqual(boardAt(data, data.moves.length))
  })

  it('k âm / NaN ⇒ bàn trống', () => {
    expect(boardAt(data, -5)).toEqual(boardAt(data, 0))
    expect(boardAt(data, Number.NaN)).toEqual(boardAt(data, 0))
  })

  it('bàn 19×19 dựng đúng kích thước', () => {
    const big = replayData({ boardSize: 19, moves: [] })
    expect(boardAt(big, 0)).toHaveLength(19)
  })
})

describe('lastMoveAt', () => {
  const data = replayData()

  it('nước 0 ⇒ null (không có vòng đánh dấu)', () => {
    expect(lastMoveAt(data, 0)).toBeNull()
  })

  it('nước k ⇒ toạ độ nước thứ k', () => {
    expect(lastMoveAt(data, 1)).toEqual({ row: 7, col: 6 })
    expect(lastMoveAt(data, 2)).toEqual({ row: 7, col: 5 })
  })

  it('k vượt tổng ⇒ nước cuối', () => {
    expect(lastMoveAt(data, 99)).toEqual(lastMoveAt(data, data.moves.length))
  })
})

// ---------------------------------------------------------------------------
// AC3 — highlight ô thắng
// ---------------------------------------------------------------------------

describe('visibleWinningCells — chỉ hiện khi đã tới nước cuối', () => {
  const data = replayData()

  it('đang tua giữa ván ⇒ không highlight', () => {
    expect(visibleWinningCells(data, 5)).toEqual([])
  })

  it('ở nước cuối ⇒ highlight đủ 5 ô', () => {
    expect(visibleWinningCells(data, data.moves.length)).toHaveLength(5)
  })

  it('ván không có nước thắng ⇒ luôn rỗng', () => {
    const draw = replayData({ winningCells: [], status: 'draw' })
    expect(visibleWinningCells(draw, draw.moves.length)).toEqual([])
  })
})

describe('winningSegment — chọn đoạn thắng theo ĐÚNG luật', () => {
  const moves = movesOf(SIX_RUN_ONE_BLOCKED)
  const board = boardFromMoves(moves)
  const last = moves[moves.length - 1]!

  it('VN: chuỗi 6 bị chặn một đầu ⇒ thắng bằng đoạn con 5 (R2)', () => {
    const cells = winningSegment(board, last, 'black', RULESETS.vn)
    expect(cells).toHaveLength(5)
    // Đoạn thắng là H..L (bỏ G ở đầu bị chặn bởi quân Trắng F).
    expect(cells).toEqual([
      { row: 7, col: 7 },
      { row: 7, col: 8 },
      { row: 7, col: 9 },
      { row: 7, col: 10 },
      { row: 7, col: 11 },
    ])
  })

  it('Standard: CÙNG thế cờ ⇒ không thắng, không highlight', () => {
    expect(winningSegment(board, last, 'black', RULESETS.standard)).toEqual([])
  })

  it('Free-style: overline thắng ⇒ highlight cả chuỗi 6', () => {
    const cells = winningSegment(board, last, 'black', RULESETS.freestyle)
    expect(cells).toHaveLength(6)
    expect(cells[0]).toEqual({ row: 7, col: 6 })
  })

  it('nước không tạo chuỗi ⇒ rỗng', () => {
    expect(winningSegment(board, { row: 0, col: 0 }, 'black', RULESETS.vn)).toEqual([])
  })

  it('5 quân hai đầu trống ⇒ đúng 5 ô, thắng cả 4 ruleset đối xứng', () => {
    const log = ['H08', 'A01', 'I08', 'A02', 'J08', 'A03', 'K08', 'A04', 'L08']
    const fiveMoves = movesOf(log)
    const fiveBoard = boardFromMoves(fiveMoves)
    const fiveLast = fiveMoves[fiveMoves.length - 1]!
    for (const id of ['vn', 'freestyle', 'standard'] as const) {
      expect(winningSegment(fiveBoard, fiveLast, 'black', RULESETS[id])).toHaveLength(5)
    }
  })
})

// ---------------------------------------------------------------------------
// AC2 — `?move=N`
// ---------------------------------------------------------------------------

describe('parseMoveParam', () => {
  it('số hợp lệ ⇒ số nguyên', () => {
    expect(parseMoveParam('12')).toBe(12)
    expect(parseMoveParam(' 7 ')).toBe(7)
    expect(parseMoveParam('0')).toBe(0)
    expect(parseMoveParam('-3')).toBe(-3)
  })

  it('thiếu / rỗng / không phải số ⇒ null', () => {
    expect(parseMoveParam(undefined)).toBeNull()
    expect(parseMoveParam(null)).toBeNull()
    expect(parseMoveParam('')).toBeNull()
    expect(parseMoveParam('   ')).toBeNull()
    expect(parseMoveParam('abc')).toBeNull()
    expect(parseMoveParam('1.5')).toBeNull()
    expect(parseMoveParam('1e3')).toBeNull()
  })
})

describe('clampMove', () => {
  const data = replayData()

  it('kẹp về [0, tổng số nước]', () => {
    expect(clampMove(data, -1)).toBe(0)
    expect(clampMove(data, 5)).toBe(5)
    expect(clampMove(data, 1e9)).toBe(data.moves.length)
  })

  it('số lẻ bị cắt phần thập phân', () => {
    expect(clampMove(data, 3.9)).toBe(3)
  })
})

// ---------------------------------------------------------------------------
// AC3 — vẽ highlight
// ---------------------------------------------------------------------------

interface RectCall {
  x: number
  y: number
  width: number
  height: number
  style: string | CanvasGradient | CanvasPattern
}

function makeRecorder(): { ctx: BoardCtx; rects: RectCall[] } {
  const rects: RectCall[] = []
  let fillStyle = ''
  let strokeStyle = ''
  let lineWidth = 0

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
      rects.push({ x, y, width, height, style: fillStyle })
    },
    beginPath() {},
    arc() {},
    fill() {},
    stroke() {},
  }

  return { ctx, rects }
}

describe('drawHighlight', () => {
  const cells = [
    { row: 7, col: 7 },
    { row: 7, col: 8 },
  ]

  it('mỗi ô ⇒ 1 nền + 4 cạnh viền, đúng màu theme', () => {
    const { ctx, rects } = makeRecorder()
    drawHighlight(ctx, { side: 300, boardSize: 15, cells })

    expect(rects).toHaveLength(cells.length * 5)
    const fills = rects.filter((r) => r.style === BOARD_THEME.winFill)
    const borders = rects.filter((r) => r.style === BOARD_THEME.winBorder)
    expect(fills).toHaveLength(2)
    expect(borders).toHaveLength(8)
  })

  it('viền nằm trong ô — không tràn sang ô bên cạnh', () => {
    const { ctx, rects } = makeRecorder()
    drawHighlight(ctx, { side: 300, boardSize: 15, cells })

    const cellSize = 300 / 15
    const background = rects[0]!
    expect(background.x).toBeGreaterThanOrEqual(7 * cellSize)
    expect(background.x + background.width).toBeLessThanOrEqual(8 * cellSize + 1e-9)
  })

  it('độ dày viền tối thiểu 2px kể cả bàn 19×19 nhỏ', () => {
    const { ctx, rects } = makeRecorder()
    drawHighlight(ctx, { side: 190, boardSize: 19, cells: [{ row: 0, col: 0 }] })
    // Cạnh trên của viền = fillRect thứ 2 (sau nền).
    const topBorder = rects[1]!
    expect(topBorder.height).toBeGreaterThanOrEqual(2)
    expect(topBorder.height).toBeCloseTo(Math.max(2, (190 / 19) * HIGHLIGHT_BORDER_RATIO), 5)
  })

  it('ô ngoài bàn bị bỏ qua, không throw', () => {
    const { ctx, rects } = makeRecorder()
    drawHighlight(ctx, { side: 300, boardSize: 15, cells: [{ row: -1, col: 0 }, { row: 15, col: 3 }] })
    expect(rects).toHaveLength(0)
  })

  it('không có ô thắng / bàn 0px ⇒ không vẽ gì', () => {
    const empty = makeRecorder()
    drawHighlight(empty.ctx, { side: 300, boardSize: 15, cells: [] })
    expect(empty.rects).toHaveLength(0)

    const zero = makeRecorder()
    drawHighlight(zero.ctx, { side: 0, boardSize: 15, cells })
    expect(zero.rects).toHaveLength(0)
  })
})

// ---------------------------------------------------------------------------
// AC1/AC2/AC4 — HTML thật của viewer
// ---------------------------------------------------------------------------

describe('ReplayViewer — SSR markup', () => {
  const data = replayData()
  const html = renderToStaticMarkup(
    createElement(ReplayViewer, { data, startMove: 4 }),
  )

  it('hiện đúng nước bắt đầu từ `?move=4`', () => {
    expect(html).toContain('Nước 4 / 11')
  })

  it('có thanh trượt 0..N và các nút phát/tua', () => {
    expect(html).toContain('type="range"')
    expect(html).toContain('min="0"')
    expect(html).toContain('max="11"')
    expect(html).toContain('aria-label="Tua tới nước"')
    expect(html).toContain('Phát') // chưa tự phát ⇒ nhãn là Phát
    expect(html).toContain('aria-label="Nước trước"')
    expect(html).toContain('aria-label="Tới nước cuối"')
  })

  it('hiện kết quả ván và số nước', () => {
    expect(html).toContain('Đen thắng')
    expect(html).toContain('11 nước')
  })

  it('KHÔNG chứa UUID người chơi (NFR-S2)', () => {
    expect(html).not.toMatch(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i)
  })

  it('ván hòa ⇒ nhãn Hòa, không highlight', () => {
    const drawData = replayData({ status: 'draw', winningCells: [] })
    const drawHtml = renderToStaticMarkup(
      createElement(ReplayViewer, { data: drawData, startMove: drawData.moves.length }),
    )
    expect(drawHtml).toContain('Hòa')
    expect(visibleWinningCells(drawData, drawData.moves.length)).toEqual([])
  })

  it('startMove vượt tổng ⇒ kẹp về nước cuối', () => {
    const over = renderToStaticMarkup(createElement(ReplayViewer, { data, startMove: 500 }))
    expect(over).toContain('Nước 11 / 11')
  })

  it('ván 0 nước ⇒ nút phát bị disable, không có gì để phát', () => {
    const empty = replayData({ moves: [], winningCells: [], status: 'abandoned' })
    const emptyHtml = renderToStaticMarkup(createElement(ReplayViewer, { data: empty, startMove: 0 }))

    expect(emptyHtml).toContain('Nước 0 / 0')
    expect(emptyHtml).toContain('Ván bỏ dở')
    expect(emptyHtml).toMatch(/disabled=""[^>]*>Phát lại/)
  })
})

// ---------------------------------------------------------------------------
// Chéo: replay() của engine phải khớp highlight (không lệch luật)
// ---------------------------------------------------------------------------

describe('winningSegment khớp replay() của engine', () => {
  it('VN: log 11 nước ⇒ engine báo Đen thắng, highlight 5 ô', () => {
    const state = replay(SIX_RUN_ONE_BLOCKED.join(''), 'vn', 15)
    expect(state.status).toBe('black_win')
    const last = state.moves[state.moves.length - 1]!
    expect(winningSegment(state.board, last, 'black', RULESETS.vn)).toHaveLength(5)
  })

  it('Standard: cùng log ⇒ ván CHƯA kết thúc (khác VN)', () => {
    const state = replay(SIX_RUN_ONE_BLOCKED.join(''), 'standard', 15)
    expect(state.status).toBe('playing')
  })
})
