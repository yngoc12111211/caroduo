/**
 * Story 2-3 AC2 — nhãn ô cho screen reader phải KHỚP `move_log`.
 *
 * ── Vì sao test đối chiếu, không test giá trị cố định ──────────────────────
 * `coordinateLabel` trả `H8`, `encodeMove` trả `H08`. Nếu viết test cố định ở
 * hai nơi, một bên đổi thì test vẫn xanh. Ở đây sinh nhãn từ `encodeMove` rồi
 * bỏ số 0 đệm — đúng quy tắc chuyển đổi duy nhất — nên lệch là đỏ ngay.
 */

import { describe, it, expect } from 'vitest'

import { coordinateLabel, COLUMN_LETTERS } from '../../src/shared/notation-lite'
import { encodeMove } from '../../src/core/rules/notation'
import { BOARD_SIZES } from '../../src/shared/types'
import type { BoardSize } from '../../src/shared/types'

describe('coordinateLabel — AC2', () => {
  for (const size of BOARD_SIZES) {
    it(`khớp encodeMove trên mọi ô của bàn ${size}×${size}`, () => {
      for (let row = 0; row < size; row += 1) {
        for (let col = 0; col < size; col += 1) {
          const encoded = encodeMove({ row, col }, size as BoardSize)
          const expected = `${encoded[0]}${Number(encoded.slice(1))}`
          expect(coordinateLabel(row, col, size)).toBe(expected)
        }
      }
    })
  }

  it('giữ chữ I — không bỏ như cờ vua', () => {
    expect(coordinateLabel(0, 8, 15)).toBe('I1')
    expect(COLUMN_LETTERS[8]).toBe('I')
  })

  it('1-based: hàng 0 là 1, hàng 14 là 15', () => {
    expect(coordinateLabel(0, 0, 15)).toBe('A1')
    expect(coordinateLabel(14, 18, 19)).toBe('S15')
    expect(coordinateLabel(18, 0, 19)).toBe('A19')
  })

  it('trả null cho toạ độ ngoài bàn / không nguyên', () => {
    expect(coordinateLabel(-1, 0, 15)).toBeNull()
    expect(coordinateLabel(0, -1, 15)).toBeNull()
    expect(coordinateLabel(15, 0, 15)).toBeNull()
    expect(coordinateLabel(0, 15, 15)).toBeNull()
    expect(coordinateLabel(1.5, 0, 15)).toBeNull()
    expect(coordinateLabel(0, 0.5, 15)).toBeNull()
    expect(coordinateLabel(NaN, 0, 15)).toBeNull()
  })
})
