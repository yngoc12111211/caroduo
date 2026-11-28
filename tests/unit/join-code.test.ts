/** Story 3-3 AC2 — chuẩn hoá mã nhập tay. */

import { describe, it, expect } from 'vitest'

import { isValidCode, normalizeCode, parseCode } from '../../src/shared/join-code'

describe('normalizeCode', () => {
  it.each([
    ['123456', '123456'],
    [' 123456 ', '123456'],
    ['12 34 56', '123456'],
    ['12-34-56', '123456'],
    ['12a34b56', '123456'],
    ['1234567', '123456'],
    ['000123', '000123'],
    ['abc', ''],
    ['', ''],
  ])('%o ⇒ %o', (input, expected) => {
    expect(normalizeCode(input)).toBe(expected)
  })
})

describe('isValidCode', () => {
  it('đúng 6 chữ số ⇒ true, kể cả leading zero', () => {
    expect(isValidCode('000000')).toBe(true)
    expect(isValidCode('999999')).toBe(true)
  })

  it('thiếu / thừa / có chữ ⇒ false', () => {
    for (const bad of ['12345', '1234567', '12a456', '', ' 123456']) {
      expect(isValidCode(bad)).toBe(false)
    }
  })
})

describe('parseCode', () => {
  it('chuẩn hoá rồi validate — " 12a34-5 " ⇒ 12345 (thiếu 1 số ⇒ null)', () => {
    expect(parseCode(' 12a34-5 ')).toBeNull()
    expect(parseCode(' 12a34-56 ')).toBe('123456')
  })
})
