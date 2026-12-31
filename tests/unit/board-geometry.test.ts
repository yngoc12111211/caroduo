/**
 * Test hình học bàn cờ — story 2-1 AC1, AC2, AC5.
 *
 * Toàn bộ là toán thuần nên không cần DOM, không cần canvas. Đây chính là lý
 * do `geometry.ts` được tách khỏi `Board.tsx`: phần dễ sai nhất test được
 * trong vài ms.
 */

import { describe, it, expect } from 'vitest'

import {
  STONE_RADIUS_RATIO,
  cellAtPoint,
  cellRect,
  cellSizeFor,
  fitSide,
  gridLines,
  stoneRadius,
  syncCanvasSize,
} from '../../src/client/board/geometry'

// ---------------------------------------------------------------------------
// AC1 — bàn vuông, vừa container 320 → 2560
// ---------------------------------------------------------------------------

describe('AC1 — fitSide: bàn vuông vừa container', () => {
  it.each([
    ['điện thoại nhỏ 320×568', 320, 568, 320],
    ['iPhone SE 375×667', 375, 667, 375],
    ['điện thoại nằm ngang 667×375', 667, 375, 375],
    ['iPad 768×1024', 768, 1024, 768],
    ['laptop 1440×900', 1440, 900, 900],
    ['màn 4K 2560×1440', 2560, 1440, 1440],
    ['container vuông 800×800', 800, 800, 800],
  ])('%s ⇒ %d', (_label, width, height, expected) => {
    expect(fitSide(width, height)).toBe(expected)
  })

  it('container chưa có kích thước ⇒ 0 (bỏ qua lần vẽ đầu)', () => {
    expect(fitSide(0, 0)).toBe(0)
    expect(fitSide(0, 500)).toBe(0)
    expect(fitSide(500, 0)).toBe(0)
  })

  it('NaN ⇒ 0, không lan NaN xuống tầng vẽ', () => {
    expect(fitSide(Number.NaN, 500)).toBe(0)
    expect(fitSide(500, Number.NaN)).toBe(0)
  })

  it('kích thước âm ⇒ 0', () => {
    expect(fitSide(-1, 500)).toBe(0)
    expect(fitSide(500, -1)).toBe(0)
  })

  it('Infinity lấy theo cạnh còn lại', () => {
    expect(fitSide(Number.POSITIVE_INFINITY, 500)).toBe(500)
  })
})

describe('AC1 — cellSizeFor: cạnh ô', () => {
  it.each([
    [320, 15, 320 / 15],
    [375, 15, 375 / 15],
    [375, 19, 375 / 19],
    [1440, 19, 1440 / 19],
  ])('side=%d, bàn %d ⇒ %f', (side, size, expected) => {
    expect(cellSizeFor(side, size)).toBeCloseTo(expected, 12)
  })

  it('cellSize × boardSize === side (không lệch)', () => {
    for (const side of [320, 375, 667, 768, 1440, 2560]) {
      for (const n of [15, 19]) {
        expect(cellSizeFor(side, n) * n).toBeCloseTo(side, 9)
      }
    }
  })

  it('side <= 0 ⇒ 0, không trả Infinity', () => {
    expect(cellSizeFor(0, 15)).toBe(0)
    expect(cellSizeFor(-10, 15)).toBe(0)
  })

  it.each([0, -1, 1.5, Number.NaN])('boardSize=%s ⇒ RangeError', (bad) => {
    expect(() => cellSizeFor(320, bad)).toThrow(RangeError)
  })
})

describe('AC1 — cellRect: ô nằm trong bàn', () => {
  it('ô (0,0) ở góc trên-trái', () => {
    expect(cellRect(300, 15, 0, 0)).toEqual({ x: 0, y: 0, size: 20 })
  })

  it('ô cuối cùng kết thúc đúng ở cạnh bàn', () => {
    const rect = cellRect(300, 15, 14, 14)
    expect(rect.x + rect.size).toBeCloseTo(300, 9)
    expect(rect.y + rect.size).toBeCloseTo(300, 9)
  })

  it('mọi ô nằm trong [0, side]', () => {
    const side = 375
    const n = 19

    for (let row = 0; row < n; row += 1) {
      for (let col = 0; col < n; col += 1) {
        const rect = cellRect(side, n, row, col)
        expect(rect.x).toBeGreaterThanOrEqual(0)
        expect(rect.y).toBeGreaterThanOrEqual(0)
        expect(rect.x + rect.size).toBeLessThanOrEqual(side + 1e-9)
        expect(rect.y + rect.size).toBeLessThanOrEqual(side + 1e-9)
      }
    }
  })
})

// ---------------------------------------------------------------------------
// AC2 — ánh xạ điểm → ô
// ---------------------------------------------------------------------------

describe('AC2 — cellAtPoint', () => {
  it('tâm mỗi ô trả đúng ô đó (bàn 15, side 300)', () => {
    const side = 300
    const n = 15
    const size = side / n

    for (const [row, col] of [
      [0, 0],
      [0, 14],
      [14, 0],
      [14, 14],
      [7, 7],
    ] as const) {
      const point = cellAtPoint(side, n, col * size + size / 2, row * size + size / 2)
      expect(point).toEqual({ row, col })
    }
  })

  it('điểm sát mép trái trên của ô vẫn thuộc ô đó', () => {
    const side = 300
    const n = 15
    const size = side / n

    expect(cellAtPoint(side, n, 0, 0)).toEqual({ row: 0, col: 0 })
    expect(cellAtPoint(side, n, size - 1e-9, size - 1e-9)).toEqual({ row: 0, col: 0 })
    expect(cellAtPoint(side, n, size, size)).toEqual({ row: 1, col: 1 })
  })

  it('điểm sát mép phải dưới vẫn thuộc ô cuối', () => {
    const side = 300
    const n = 15

    expect(cellAtPoint(side, n, side - 1e-9, side - 1e-9)).toEqual({ row: 14, col: 14 })
  })

  it.each([
    ['x = side', 300, 150],
    ['y = side', 150, 300],
    ['x âm', -1, 150],
    ['y âm', 150, -1],
    ['x > side', 301, 150],
  ])('ngoài bàn (%s) ⇒ null', (_label, x, y) => {
    expect(cellAtPoint(300, 15, x, y)).toBeNull()
  })

  it('NaN ⇒ null', () => {
    expect(cellAtPoint(300, 15, Number.NaN, 150)).toBeNull()
    expect(cellAtPoint(300, 15, 150, Number.NaN)).toBeNull()
  })

  it('side <= 0 ⇒ null', () => {
    expect(cellAtPoint(0, 15, 0, 0)).toBeNull()
  })

  it('boardSize không hợp lệ ⇒ RangeError', () => {
    expect(() => cellAtPoint(300, 0, 10, 10)).toThrow(RangeError)
  })

  it('mọi điểm trong bàn đều ánh xạ vào ô hợp lệ (bàn 19)', () => {
    const side = 375
    const n = 19

    for (let i = 0; i < 2000; i += 1) {
      const x = ((i * 7919) % 1000) / 1000 * side
      const y = ((i * 104729) % 1000) / 1000 * side
      const point = cellAtPoint(side, n, x, y)

      expect(point).not.toBeNull()
      expect(point!.row).toBeGreaterThanOrEqual(0)
      expect(point!.row).toBeLessThan(n)
      expect(point!.col).toBeGreaterThanOrEqual(0)
      expect(point!.col).toBeLessThan(n)
    }
  })
})

// ---------------------------------------------------------------------------
// Bán kính quân + đường kẻ
// ---------------------------------------------------------------------------

describe('stoneRadius', () => {
  it('bằng 0,42 × cạnh ô', () => {
    expect(stoneRadius(20)).toBeCloseTo(20 * STONE_RADIUS_RATIO, 12)
    expect(stoneRadius(0)).toBe(0)
  })

  it('quân nhỏ hơn nửa ô ⇒ còn thấy đường kẻ giữa hai quân', () => {
    for (const cellSize of [16.84, 20, 21.33, 75.8]) {
      expect(stoneRadius(cellSize)).toBeLessThan(cellSize / 2)
    }
  })

  it('ở 320px bàn 19, quân vẫn đủ lớn để thấy (> 12px đường kính)', () => {
    const diameter = stoneRadius(cellSizeFor(320, 19)) * 2
    expect(diameter).toBeGreaterThan(12)
  })
})

describe('gridLines', () => {
  it('có boardSize + 1 đường', () => {
    expect(gridLines(300, 15)).toHaveLength(16)
    expect(gridLines(375, 19)).toHaveLength(20)
  })

  it('đường đầu ở 0, đường cuối đúng bằng side', () => {
    const lines = gridLines(100, 3)
    expect(lines[0]).toBe(0)
    expect(lines[3]).toBe(100)
  })

  it('cách đều', () => {
    const lines = gridLines(300, 15)
    const gaps = lines.slice(1).map((value, index) => value - (lines[index] as number))

    for (const gap of gaps) {
      expect(gap).toBeCloseTo(20, 12)
    }
  })

  it('boardSize không hợp lệ ⇒ RangeError', () => {
    expect(() => gridLines(300, 0)).toThrow(RangeError)
  })
})

// ---------------------------------------------------------------------------
// AC5 — backing store theo devicePixelRatio
// ---------------------------------------------------------------------------

describe('AC5 — syncCanvasSize', () => {
  it('dpr 2, side 360 ⇒ canvas 720×720', () => {
    const canvas = { width: 0, height: 0 }
    const used = syncCanvasSize(canvas, 360, 2)

    expect(used).toBe(2)
    expect(canvas).toEqual({ width: 720, height: 720 })
  })

  it('dpr 3, side 375 ⇒ 1125', () => {
    const canvas = { width: 0, height: 0 }
    syncCanvasSize(canvas, 375, 3)
    expect(canvas.width).toBe(1125)
  })

  it('dpr 1, side 320 ⇒ 320 (không phóng)', () => {
    const canvas = { width: 0, height: 0 }
    syncCanvasSize(canvas, 320, 1)
    expect(canvas.width).toBe(320)
  })

  it.each([
    ['0', 0],
    ['âm', -2],
    ['NaN', Number.NaN],
    ['Infinity', Number.POSITIVE_INFINITY],
  ])('dpr %s ⇒ dùng 1', (_label, dpr) => {
    const canvas = { width: 0, height: 0 }
    const used = syncCanvasSize(canvas, 100, dpr)

    expect(used).toBe(1)
    expect(canvas.width).toBe(100)
  })

  it('side 0 ⇒ canvas tối thiểu 1px, không phải 0', () => {
    const canvas = { width: 0, height: 0 }
    syncCanvasSize(canvas, 0, 2)

    expect(canvas.width).toBe(1)
    expect(canvas.height).toBe(1)
  })

  it('làm tròn: side 10,6 dpr 1 ⇒ 11', () => {
    const canvas = { width: 0, height: 0 }
    syncCanvasSize(canvas, 10.6, 1)
    expect(canvas.width).toBe(11)
  })

  it('kích thước đích KHÔNG đổi ⇒ không gán lại width/height (giữ backing store)', () => {
    let widthWrites = 0
    let heightWrites = 0
    let width = 0
    let height = 0
    const canvas = {
      get width() {
        return width
      },
      set width(value: number) {
        widthWrites += 1
        width = value
      },
      get height() {
        return height
      },
      set height(value: number) {
        heightWrites += 1
        height = value
      },
    }

    syncCanvasSize(canvas, 360, 2)
    expect(widthWrites).toBe(1)
    expect(heightWrites).toBe(1)

    // Cùng đích (360 CSS px × dpr 2) ⇒ trình duyệt không bị xoá/cấp phát lại
    // backing store. Đây là đường chạy mỗi lần cha re-render (đồng hồ…).
    syncCanvasSize(canvas, 360, 2)
    expect(widthWrites).toBe(1)
    expect(heightWrites).toBe(1)

    // Đổi kích thước thật ⇒ vẫn cập nhật bình thường.
    syncCanvasSize(canvas, 375, 2)
    expect(widthWrites).toBe(2)
    expect(heightWrites).toBe(2)
    expect(canvas.width).toBe(750)
  })
})
