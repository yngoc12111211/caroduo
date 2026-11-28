/**
 * Story 2-3 AC4/AC6 — điều hướng focus bàn phím.
 *
 * WAI-ARIA grid: dừng ở biên, KHÔNG wrap. Wrap làm người dùng mất phương hướng.
 */

import { describe, it, expect, vi } from 'vitest'

import {
  FOCUS_KEYS,
  focusKeyDown,
  isFocusKey,
  moveFocus,
} from '../../src/client/board/focus-navigation'
import type { FocusKey } from '../../src/client/board/focus-navigation'
import type { Position } from '../../src/shared/types'

describe('focus-navigation — AC4, AC6', () => {
  describe('4 mũi tên từ giữa bàn', () => {
    const center: Position = { row: 7, col: 7 }

    const cases: ReadonlyArray<readonly [FocusKey, Position]> = [
      ['ArrowLeft', { row: 7, col: 6 }],
      ['ArrowRight', { row: 7, col: 8 }],
      ['ArrowUp', { row: 6, col: 7 }],
      ['ArrowDown', { row: 8, col: 7 }],
    ]

    for (const [key, expected] of cases) {
      it(`${key} → (${expected.row},${expected.col})`, () => {
        expect(moveFocus(center, key, 15)).toEqual(expected)
      })
    }
  })

  describe('dừng ở biên — không wrap', () => {
    it('góc trên-trái (0,0): Up/Left giữ nguyên', () => {
      expect(moveFocus({ row: 0, col: 0 }, 'ArrowUp', 15)).toEqual({ row: 0, col: 0 })
      expect(moveFocus({ row: 0, col: 0 }, 'ArrowLeft', 15)).toEqual({ row: 0, col: 0 })
    })

    it('góc dưới-phải (14,14): Down/Right giữ nguyên', () => {
      expect(moveFocus({ row: 14, col: 14 }, 'ArrowDown', 15)).toEqual({ row: 14, col: 14 })
      expect(moveFocus({ row: 14, col: 14 }, 'ArrowRight', 15)).toEqual({ row: 14, col: 14 })
    })

    it('bàn 19 dùng biên 18, không phải 14', () => {
      expect(moveFocus({ row: 0, col: 18 }, 'ArrowRight', 19)).toEqual({ row: 0, col: 18 })
      expect(moveFocus({ row: 18, col: 0 }, 'ArrowDown', 19)).toEqual({ row: 18, col: 0 })
    })

    it('không sửa input', () => {
      const input: Position = { row: 0, col: 0 }
      moveFocus(input, 'ArrowLeft', 15)
      expect(input).toEqual({ row: 0, col: 0 })
    })
  })

  describe('Home / End / PageUp / PageDown — AC6', () => {
    const center: Position = { row: 7, col: 7 }

    it('Home → cột đầu, giữ hàng', () => {
      expect(moveFocus(center, 'Home', 15)).toEqual({ row: 7, col: 0 })
    })

    it('End → cột cuối, giữ hàng', () => {
      expect(moveFocus(center, 'End', 15)).toEqual({ row: 7, col: 14 })
    })

    it('PageUp → hàng đầu, giữ cột', () => {
      expect(moveFocus(center, 'PageUp', 15)).toEqual({ row: 0, col: 7 })
    })

    it('PageDown → hàng cuối, giữ cột', () => {
      expect(moveFocus(center, 'PageDown', 15)).toEqual({ row: 14, col: 7 })
    })

    it('trên bàn 19 dùng 18', () => {
      expect(moveFocus({ row: 9, col: 9 }, 'End', 19)).toEqual({ row: 9, col: 18 })
      expect(moveFocus({ row: 9, col: 9 }, 'PageDown', 19)).toEqual({ row: 18, col: 9 })
    })
  })

  describe('focusKeyDown', () => {
    it('phím điều hướng ⇒ gọi onFocus và trả true (để preventDefault)', () => {
      const onFocus = vi.fn()
      const result = focusKeyDown('ArrowRight', { row: 3, col: 3 }, 15, onFocus)
      expect(result).toBe(true)
      expect(onFocus).toHaveBeenCalledTimes(1)
      expect(onFocus).toHaveBeenCalledWith({ row: 3, col: 4 })
    })

    it('Enter / Space / Tab / chữ cái ⇒ trả false, KHÔNG gọi onFocus', () => {
      for (const key of ['Enter', ' ', 'Tab', 'a', 'Escape']) {
        const onFocus = vi.fn()
        expect(focusKeyDown(key, { row: 3, col: 3 }, 15, onFocus)).toBe(false)
        expect(onFocus).not.toHaveBeenCalled()
      }
    })

    it('isFocusKey nhận đúng 8 phím, không nhận phím khác', () => {
      expect(FOCUS_KEYS).toHaveLength(8)
      for (const key of FOCUS_KEYS) expect(isFocusKey(key)).toBe(true)
      expect(isFocusKey('Enter')).toBe(false)
      expect(isFocusKey('arrowleft')).toBe(false)
    })
  })
})
