/**
 * Unit test — định dạng `move_log` (AC8 của story 1-6).
 *
 * ── Vì sao test này phải EXHAUSTIVE ───────────────────────────────────────
 * `move_log` là append-only (I6, cưỡng chế bằng DB trigger). Định dạng sai thì
 * mọi ván đã ghi sẽ vĩnh viễn không đọc lại được — không sửa được, không
 * migrate được. Test "vài ô mẫu" không đủ: một lỗi off-by-one ở hàng 10 chỉ lộ
 * ra khi chạm đúng hàng đó.
 *
 * Vì vậy: round-trip **toàn bộ 225 ô** bàn 15 và **toàn bộ 361 ô** bàn 19.
 * Chi phí gần như bằng 0, còn giá trị là tuyệt đối.
 */
import { describe, it, expect } from 'vitest'
import {
  MOVE_CHUNK_LENGTH,
  MoveLogCorruptError,
  decodeMove,
  encodeMove,
  parseMoveLog,
  validColumns,
} from '../../src/core/rules/notation'
import type { BoardSize } from '../../src/shared/types'

/** Sinh mọi ô của bàn `size × size`. */
function allCells(size: BoardSize): Array<{ row: number; col: number }> {
  const cells: Array<{ row: number; col: number }> = []
  for (let row = 0; row < size; row += 1) {
    for (let col = 0; col < size; col += 1) cells.push({ row, col })
  }
  return cells
}

// ---------------------------------------------------------------------------
// AC8 — round-trip toàn bộ
// ---------------------------------------------------------------------------

describe('AC8 — encode/decode round-trip', () => {
  it('toàn bộ 225 ô bàn 15×15', () => {
    for (const cell of allCells(15)) {
      const encoded = encodeMove(cell, 15)
      expect(encoded, `ô (${cell.row},${cell.col})`).toHaveLength(MOVE_CHUNK_LENGTH)
      expect(decodeMove(encoded, 15), `giải mã "${encoded}"`).toEqual(cell)
    }
  })

  it('toàn bộ 361 ô bàn 19×19', () => {
    for (const cell of allCells(19)) {
      const encoded = encodeMove(cell, 19)
      expect(encoded, `ô (${cell.row},${cell.col})`).toHaveLength(MOVE_CHUNK_LENGTH)
      expect(decodeMove(encoded, 19), `giải mã "${encoded}"`).toEqual(cell)
    }
  })

  it('mọi mã đều là 3 ký tự, không có mã trùng trong cùng một bàn', () => {
    for (const size of [15, 19] as const) {
      const codes = new Set<string>()
      for (const cell of allCells(size)) codes.add(encodeMove(cell, size))
      // Số mã duy nhất phải đúng bằng số ô — nếu hai ô cho cùng mã thì
      // round-trip sẽ "đúng" cho một ô và sai cho ô kia.
      expect(codes.size, `bàn ${size}`).toBe(size * size)
    }
  })

  describe('mốc biên — 1-based, chữ cái cột', () => {
    it('góc trên-trái = A01', () => {
      expect(encodeMove({ row: 0, col: 0 }, 15)).toBe('A01')
      expect(decodeMove('A01', 15)).toEqual({ row: 0, col: 0 })
    })

    it('góc dưới-phải bàn 15 = O15', () => {
      expect(encodeMove({ row: 14, col: 14 }, 15)).toBe('O15')
      expect(decodeMove('O15', 15)).toEqual({ row: 14, col: 14 })
    })

    it('góc dưới-phải bàn 19 = S19', () => {
      expect(encodeMove({ row: 18, col: 18 }, 19)).toBe('S19')
      expect(decodeMove('S19', 19)).toEqual({ row: 18, col: 18 })
    })

    it('H8 trong PRD (NFR-A6) = hàng 8, cột H ⇒ (7, 7) 0-based', () => {
      // Đây là mốc đối chiếu với PRD: "đối thủ vừa đi H8".
      expect(decodeMove('H08', 15)).toEqual({ row: 7, col: 7 })
      expect(encodeMove({ row: 7, col: 7 }, 15)).toBe('H08')
    })

    it('hàng một chữ số vẫn đủ 2 ký tự (A01, không phải A1)', () => {
      expect(encodeMove({ row: 0, col: 0 }, 15)).toBe('A01')
      expect(encodeMove({ row: 8, col: 0 }, 15)).toBe('A09')
    })

    it('hàng hai chữ số không bị cắt (A10, A19)', () => {
      expect(encodeMove({ row: 9, col: 0 }, 15)).toBe('A10')
      expect(encodeMove({ row: 18, col: 0 }, 19)).toBe('A19')
    })

    it('cột cuối bàn 15 là O, bàn 19 là S', () => {
      expect(validColumns(15)).toBe('ABCDEFGHIJKLMNO')
      expect(validColumns(19)).toBe('ABCDEFGHIJKLMNOPQRS')
    })

    it('chữ I vẫn là cột hợp lệ (không bỏ như cờ vua)', () => {
      expect(decodeMove('I05', 15)).toEqual({ row: 4, col: 8 })
    })
  })
})

// ---------------------------------------------------------------------------
// AC8 — encode từ chối toạ độ vô lý (lỗi lập trình ⇒ throw RangeError)
// ---------------------------------------------------------------------------

describe('AC8 — encodeMove ném RangeError khi toạ độ không hợp lệ', () => {
  it('toạ độ âm', () => {
    expect(() => encodeMove({ row: -1, col: 0 }, 15)).toThrow(RangeError)
    expect(() => encodeMove({ row: 0, col: -1 }, 15)).toThrow(RangeError)
  })

  it('toạ độ bằng đúng kích thước bàn', () => {
    expect(() => encodeMove({ row: 15, col: 0 }, 15)).toThrow(RangeError)
    expect(() => encodeMove({ row: 0, col: 15 }, 15)).toThrow(RangeError)
  })

  it('toạ độ không nguyên', () => {
    expect(() => encodeMove({ row: 7.5, col: 0 }, 15)).toThrow(RangeError)
    expect(() => encodeMove({ row: 0, col: NaN }, 15)).toThrow(RangeError)
  })

  it('thông báo lỗi nêu toạ độ và kích thước bàn', () => {
    expect(() => encodeMove({ row: 20, col: 3 }, 15)).toThrow(/20, 3.*15×15/)
  })
})

// ---------------------------------------------------------------------------
// AC8 — decode từ chối log hỏng
// ---------------------------------------------------------------------------

describe('AC8 — decodeMove ném MoveLogCorruptError khi dữ liệu hỏng', () => {
  it('chunk sai độ dài', () => {
    expect(() => decodeMove('H8', 15)).toThrow(MoveLogCorruptError)
    expect(() => decodeMove('H088', 15)).toThrow(MoveLogCorruptError)
    expect(() => decodeMove('', 15)).toThrow(MoveLogCorruptError)
  })

  it('cột không phải chữ cái', () => {
    expect(() => decodeMove('108', 15)).toThrow(MoveLogCorruptError)
    expect(() => decodeMove('@08', 15)).toThrow(MoveLogCorruptError)
  })

  it('cột ngoài phạm vi bàn 15 (P..S chỉ có ở bàn 19)', () => {
    expect(() => decodeMove('P08', 15)).toThrow(/ngoài bàn 15×15/)
    expect(() => decodeMove('S19', 15)).toThrow(/ngoài bàn 15×15/)
  })

  it('cột S hợp lệ trên bàn 19 nhưng không trên bàn 15', () => {
    expect(decodeMove('S19', 19)).toEqual({ row: 18, col: 18 })
    expect(() => decodeMove('S19', 15)).toThrow(MoveLogCorruptError)
  })

  it('hàng không phải 2 chữ số', () => {
    expect(() => decodeMove('H8A', 15)).toThrow(MoveLogCorruptError)
    expect(() => decodeMove('H-8', 15)).toThrow(MoveLogCorruptError)
    expect(() => decodeMove('H 8', 15)).toThrow(MoveLogCorruptError)
  })

  it('hàng 00 ngoài phạm vi (1-based)', () => {
    expect(() => decodeMove('H00', 15)).toThrow(/hàng 0 ngoài bàn/)
  })

  it('hàng 16 ngoài bàn 15', () => {
    expect(() => decodeMove('A16', 15)).toThrow(/hàng 16 ngoài bàn 15×15/)
  })

  it('hàng 17..19 hợp lệ trên bàn 19, không trên bàn 15', () => {
    expect(decodeMove('A17', 19)).toEqual({ row: 16, col: 0 })
    expect(() => decodeMove('A17', 15)).toThrow(MoveLogCorruptError)
  })

  it('lỗi có tên riêng để phân biệt với lỗi hệ thống khác', () => {
    try {
      decodeMove('P08', 15)
      expect.unreachable('phải throw')
    } catch (error) {
      expect(error).toBeInstanceOf(MoveLogCorruptError)
      expect((error as MoveLogCorruptError).name).toBe('MoveLogCorruptError')
    }
  })
})

// ---------------------------------------------------------------------------
// AC8 — parseMoveLog: log cụt bị chặn TRƯỚC khi parse
// ---------------------------------------------------------------------------

describe('AC8 — parseMoveLog', () => {
  it('log rỗng ⇒ mảng rỗng (ván mới)', () => {
    expect(parseMoveLog('', 15)).toEqual([])
  })

  it('tách đúng nhiều nước', () => {
    expect(parseMoveLog('H08I09J10', 15)).toEqual([
      { row: 7, col: 7 },
      { row: 8, col: 8 },
      { row: 9, col: 9 },
    ])
  })

  it('log bị cắt cụt ⇒ lỗi ngay, KHÔNG parse một phần', () => {
    // Đây là toàn bộ lý do chọn định dạng cố định 3 ký tự: `H08I0` không thể
    // là "H08 + I0 thiếu" hay "H08 + I0x" — nó chỉ có thể là hỏng.
    expect(() => parseMoveLog('H08I0', 15)).toThrow(/không chia hết cho 3.*cắt cụt/)
    expect(() => parseMoveLog('H', 15)).toThrow(MoveLogCorruptError)
    expect(() => parseMoveLog('H08I', 15)).toThrow(MoveLogCorruptError)
  })

  it('lỗi ở giữa log báo đúng chỉ số nước', () => {
    // Nước 0 tốt, nước 1 có cột ngoài bàn 15.
    try {
      parseMoveLog('A01P05C03', 15)
      expect.unreachable('phải throw')
    } catch (error) {
      expect(error).toBeInstanceOf(MoveLogCorruptError)
      expect((error as MoveLogCorruptError).moveIndex).toBe(1)
      expect((error as MoveLogCorruptError).detail).toMatch(/ngoài bàn 15×15/)
    }
  })

  it('log dài 225 nước parse đúng số lượng và không mất nước', () => {
    const cells = allCells(15)
    const log = cells.map((c) => encodeMove(c, 15)).join('')
    expect(log).toHaveLength(225 * MOVE_CHUNK_LENGTH)

    const parsed = parseMoveLog(log, 15)
    expect(parsed).toHaveLength(225)
    // So từng ô, không chỉ độ dài — nếu thứ tự bị đảo thì độ dài vẫn đúng.
    expect(parsed).toEqual(cells)
  })
})
