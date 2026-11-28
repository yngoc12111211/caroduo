/**
 * Story 7-3 AC2/AC3 — trang luật phải KHỚP ENGINE, không chỉ "đọc hợp lý".
 *
 * Đây là test quan trọng nhất của story: trang luật là hợp đồng công khai, còn
 * engine là thứ thực sự phán thắng thua. Mỗi pattern minh hoạ trên trang được
 * dựng thành bàn thật rồi chạy `detectOutcomeForSpec` — nếu ai sửa engine mà
 * quên trang luật (hoặc ngược lại), test đỏ ngay.
 */

import { describe, it, expect } from 'vitest'

import { RULESETS, IMPLEMENTED_RULESET_IDS } from '../../src/core/rules/rulesets'
import { detectOutcomeForSpec } from '../../src/core/rules/detect-outcome'
import type { RulesetSpec } from '../../src/core/rules/types'
import { ROOM_RULESETS } from '../../src/shared/room-options'
import {
  COMPARISON_ROWS,
  RULESET_SUMMARIES,
  RULE_ROWS,
  outcomeLabel,
  parsePattern,
} from '../../src/shared/rule-sheet'
import type { Board, Cell, Player } from '../../src/shared/types'

const SIZE = 15
const ROW = 7

/** Dựng bàn từ một pattern 1 hàng (`X` = black, `O` = white, `_` = trống). */
function boardFromPattern(pattern: string, startCol = 1): { board: Board; lastCol: number } {
  const cells: Cell[][] = Array.from({ length: SIZE }, () =>
    Array.from({ length: SIZE }, (): Cell => null),
  )
  let lastCol = startCol
  ;[...pattern].forEach((char, index) => {
    const col = startCol + index
    if (char === 'X') (cells[ROW] as Cell[])[col] = 'black'
    if (char === 'O') (cells[ROW] as Cell[])[col] = 'white'
    if (char === 'X') lastCol = col
  })
  return { board: cells, lastCol }
}

/** Chạy engine cho nước cuối của pattern, trả 'win' | 'no-win' | 'draw'. */
function outcomeOf(pattern: string, ruleset: RulesetSpec): string {
  const { board, lastCol } = boardFromPattern(pattern)
  const detected = detectOutcomeForSpec(
    board,
    { row: ROW, col: lastCol },
    'black' as Player,
    ruleset,
  )
  return detected.kind === 'continue' ? 'no-win' : detected.kind
}

describe('AC2 — bảng R1–R8 đủ và đúng thứ tự', () => {
  it('có đúng R1..R8 theo thứ tự PRD §8.0', () => {
    expect(RULE_ROWS.map((row) => row.id)).toEqual([
      'R1', 'R2', 'R3', 'R4', 'R5', 'R6', 'R7', 'R8',
    ])
  })

  it('mỗi hàng có tình huống, verdict, ghi chú không rỗng', () => {
    for (const row of RULE_ROWS) {
      expect(row.situation.trim().length).toBeGreaterThan(0)
      expect(row.verdict.trim().length).toBeGreaterThan(0)
      expect(row.note.trim().length).toBeGreaterThan(0)
    }
  })

  it('R1/R2 thắng, R3 không thắng theo engine thật', () => {
    const r1 = RULE_ROWS.find((row) => row.id === 'R1')
    const r2 = RULE_ROWS.find((row) => row.id === 'R2')
    const r3 = RULE_ROWS.find((row) => row.id === 'R3')
    expect(outcomeOf(r1?.pattern ?? '', RULESETS.vn)).toBe('win')
    expect(outcomeOf(r2?.pattern ?? '', RULESETS.vn)).toBe('win')
    expect(outcomeOf(r3?.pattern ?? '', RULESETS.vn)).toBe('no-win')
  })

  it('R4 `_XXXXXX_` thắng ở VN nhưng KHÔNG thắng ở Standard', () => {
    const r4 = RULE_ROWS.find((row) => row.id === 'R4')
    const pattern = r4?.pattern ?? ''
    expect(outcomeOf(pattern, RULESETS.vn)).toBe('win')
    expect(outcomeOf(pattern, RULESETS.standard)).toBe('no-win')
  })

  it('R4 `OXXXXXXO` không thắng ở VN (mọi đoạn 5 bị chặn 2 đầu)', () => {
    expect(outcomeOf('OXXXXXXO', RULESETS.vn)).toBe('no-win')
  })

  it('pattern chỉ chứa ký tự hợp lệ X/O/_ và dài 5..8', () => {
    for (const row of RULE_ROWS) {
      if (row.pattern === undefined) continue
      expect(row.pattern).toMatch(/^[XO_]{5,8}$/)
    }
  })
})

describe('AC3 — bảng so sánh khớp engine cho từng ruleset', () => {
  /** Đọc kỳ vọng từ bảng so sánh theo nhãn tình huống. */
  function expectation(situation: string): (typeof COMPARISON_ROWS)[number] {
    const row = COMPARISON_ROWS.find((item) => item.situation === situation)
    if (row === undefined) throw new Error(`thiếu tình huống: ${situation}`)
    return row
  }

  it('có 5 tình huống so sánh, mỗi dòng đủ 4 luật', () => {
    expect(COMPARISON_ROWS).toHaveLength(5)
    for (const row of COMPARISON_ROWS) {
      for (const value of [row.vn, row.standard, row.freestyle, row.renju]) {
        expect(value.trim().length).toBeGreaterThan(0)
      }
    }
  })

  it('"hai đầu chặn": VN không thắng, Standard/Free-style thắng', () => {
    const row = expectation('5 quân, hai đầu chặn')
    expect(row.vn).toBe('Không thắng')
    expect(row.standard).toBe('Thắng')
    expect(row.freestyle).toBe('Thắng')
    // Đối chiếu engine — bảng không được nói khác engine.
    expect(outcomeOf('OXXXXXO', RULESETS.vn)).toBe('no-win')
    expect(outcomeOf('OXXXXXO', RULESETS.standard)).toBe('win')
    expect(outcomeOf('OXXXXXO', RULESETS.freestyle)).toBe('win')
  })

  it('"overline": Free-style thắng, Standard không thắng, VN tùy đoạn 5', () => {
    const row = expectation('6+ quân (overline)')
    expect(row.freestyle).toBe('Thắng')
    expect(row.standard).toBe('Không thắng')
    expect(outcomeOf('_XXXXXX_', RULESETS.freestyle)).toBe('win')
    expect(outcomeOf('_XXXXXX_', RULESETS.standard)).toBe('no-win')
    expect(outcomeOf('_XXXXXX_', RULESETS.vn)).toBe('win')
  })

  it('"5 quân, hai đầu trống" và "một đầu chặn" thắng ở mọi luật đã ship', () => {
    for (const row of [expectation('5 quân, hai đầu trống'), expectation('5 quân, một đầu chặn')]) {
      expect(row.vn).toBe('Thắng')
      expect(row.standard).toBe('Thắng')
      expect(row.freestyle).toBe('Thắng')
      expect(row.renju).toBe('Thắng')
    }
    expect(outcomeOf('_XXXXX_', RULESETS.standard)).toBe('win')
    expect(outcomeOf('OXXXXX_', RULESETS.standard)).toBe('win')
  })

  it('"nước cấm 3-3 / 4-4": chỉ Renju cấm, và Renju chưa ship', () => {
    const row = expectation('Nước cấm 3-3 / 4-4')
    expect(row.vn).toBe('Không cấm')
    expect(row.renju).toBe('Cấm với Đen')
    expect(RULESETS.renju.forbidden.black.doubleThree).toBe(true)
    expect(RULESETS.vn.forbidden.black.doubleThree).toBe(false)
    expect(IMPLEMENTED_RULESET_IDS).not.toContain('renju')
  })
})

describe('RULESET_SUMMARIES — parity với core + room-options', () => {
  it('4 luật, id khớp RULESETS', () => {
    expect(RULESET_SUMMARIES.map((r) => r.id).sort()).toEqual(
      Object.keys(RULESETS).sort(),
    )
  })

  it('cờ `available` khớp `implemented` của core', () => {
    for (const summary of RULESET_SUMMARIES) {
      const spec = RULESETS[summary.id as keyof typeof RULESETS]
      expect(spec.implemented).toBe(summary.available)
    }
  })

  it('id khớp danh sách chọn luật ở form tạo phòng', () => {
    expect(RULESET_SUMMARIES.map((r) => r.id).sort()).toEqual(
      ROOM_RULESETS.map((r) => r.id).sort(),
    )
  })
})

describe('parsePattern / outcomeLabel — hàm thuần', () => {
  it('dịch X/O/_ sang black/white/empty', () => {
    expect(parsePattern('_XO')).toEqual(['empty', 'black', 'white'])
  })

  it('độ dài giữ nguyên (kể cả ký tự lạ ⇒ empty, không crash)', () => {
    expect(parsePattern('X?O')).toHaveLength(3)
    expect(parsePattern('X?O')[1]).toBe('empty')
  })

  it('outcomeLabel đủ 4 nhánh', () => {
    expect(outcomeLabel('win')).toBe('Thắng')
    expect(outcomeLabel('no-win')).toBe('Không thắng')
    expect(outcomeLabel('draw')).toBe('Hòa')
    expect(outcomeLabel('info')).toBe('Thông tin')
  })
})
