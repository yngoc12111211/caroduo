/**
 * Unit test — khai báo ruleset (AC1–AC4 của story 1-4).
 *
 * ── Nguyên tắc quan trọng nhất của file này ────────────────────────────────
 * Bảng kỳ vọng dưới đây được **chép từ PRD §8.0.1**, KHÔNG chép từ code.
 * Nếu chép từ code thì test chỉ chứng minh "code bằng chính nó" — vô nghĩa.
 *
 * Đây là bản dịch của bảng luật trong PRD thành dữ liệu test độc lập. Khi ai
 * đó sửa `rulesets.ts` sai, test đỏ vì nó so với PRD, không so với code.
 */
import { describe, it, expect } from 'vitest'
import {
  RULESETS,
  OPENING_RULES,
  RULESET_IDS,
  OPENING_IDS,
  IMPLEMENTED_RULESET_IDS,
  IMPLEMENTED_OPENING_IDS,
  isImplementedRuleset,
  isImplementedOpening,
  isSymmetric,
  winRuleFor,
} from '../../src/core/rules/rulesets'
import type { RulesetId, OpeningRuleId, OverlineBehaviour, RunScan } from '../../src/core/rules/types'
import type { Player } from '../../src/shared/types'

// ---------------------------------------------------------------------------
// Bảng kỳ vọng — chép từ PRD §8.0.1 (nguồn sự thật)
// ---------------------------------------------------------------------------

interface ExpectedRule {
  readonly blackOverline: OverlineBehaviour
  readonly whiteOverline: OverlineBehaviour
  readonly scan: RunScan
  readonly bothBlocked: boolean
  readonly oneBlocked: boolean
  readonly open: boolean
  readonly blackDoubleThree: boolean
  readonly blackDoubleFour: boolean
  readonly whiteDoubleThree: boolean
  readonly whiteDoubleFour: boolean
  readonly implemented: boolean
}

const EXPECTED: Record<RulesetId, ExpectedRule> = {
  // VN: đúng 5, không bị chặn 2 đầu, quét mọi đoạn con 5, đối xứng.
  vn: {
    blackOverline: 'no-win',
    whiteOverline: 'no-win',
    scan: 'five-subsegment',
    bothBlocked: false,
    oneBlocked: true,
    open: true,
    blackDoubleThree: false,
    blackDoubleFour: false,
    whiteDoubleThree: false,
    whiteDoubleFour: false,
    implemented: true,
  },
  // Free-style: 5 trở lên, overline THẮNG, đối xứng.
  freestyle: {
    blackOverline: 'wins',
    whiteOverline: 'wins',
    scan: 'whole-run',
    bothBlocked: true,
    oneBlocked: true,
    open: true,
    blackDoubleThree: false,
    blackDoubleFour: false,
    whiteDoubleThree: false,
    whiteDoubleFour: false,
    implemented: true,
  },
  // Standard: đúng 5, overline không thắng, đối xứng.
  standard: {
    blackOverline: 'no-win',
    whiteOverline: 'no-win',
    scan: 'whole-run',
    bothBlocked: true,
    oneBlocked: true,
    open: true,
    blackDoubleThree: false,
    blackDoubleFour: false,
    whiteDoubleThree: false,
    whiteDoubleFour: false,
    implemented: true,
  },
  // Renju: BẤT ĐỐI XỨNG. Đen overline = THUA NGAY; Trắng overline = thắng.
  renju: {
    blackOverline: 'loss',
    whiteOverline: 'wins',
    scan: 'whole-run',
    bothBlocked: true,
    oneBlocked: true,
    open: true,
    blackDoubleThree: true,
    blackDoubleFour: true,
    whiteDoubleThree: false,
    whiteDoubleFour: false,
    implemented: false,
  },
}

/** Thứ tự khoá khớp `CHECK (... IN (...))` trong `db/migrations/001_init.sql`. */
const EXPECTED_RULESET_IDS: ReadonlyArray<RulesetId> = ['vn', 'freestyle', 'standard', 'renju']
const EXPECTED_OPENING_IDS: ReadonlyArray<OpeningRuleId> = ['none', 'swap2']

// ---------------------------------------------------------------------------
// AC1 — 4 ruleset khai báo đúng bảng luật PRD
// ---------------------------------------------------------------------------

describe('AC1 — RULESETS khai báo đúng bảng luật PRD §8.0.1', () => {
  it('có đúng 4 khoá, đúng thứ tự CHECK của DB', () => {
    expect(RULESET_IDS).toEqual(EXPECTED_RULESET_IDS)
    expect(Object.keys(RULESETS)).toEqual(EXPECTED_RULESET_IDS)
  })

  // Sinh một test cho mỗi ruleset — khi fail, tên test chỉ đúng ruleset bị sai.
  for (const id of EXPECTED_RULESET_IDS) {
    describe(`ruleset "${id}"`, () => {
      const spec = RULESETS[id]
      const exp = EXPECTED[id]

      it('id tự khai khớp khoá', () => {
        expect(spec.id).toBe(id)
      })

      it(`overline: Đen = ${exp.blackOverline}, Trắng = ${exp.whiteOverline}`, () => {
        expect(spec.black.overline).toBe(exp.blackOverline)
        expect(spec.white.overline).toBe(exp.whiteOverline)
      })

      it(`scan = ${exp.scan}`, () => {
        expect(spec.black.scan).toBe(exp.scan)
        expect(spec.white.scan).toBe(exp.scan)
      })

      it('length = 5 (R1–R8 dùng chung một độ dài)', () => {
        expect(spec.black.length).toBe(5)
        expect(spec.white.length).toBe(5)
      })

      it(`ends: open=${exp.open}, oneBlocked=${exp.oneBlocked}, bothBlocked=${exp.bothBlocked}`, () => {
        expect(spec.black.ends).toEqual({
          open: exp.open,
          oneBlocked: exp.oneBlocked,
          bothBlocked: exp.bothBlocked,
        })
        expect(spec.white.ends).toEqual(spec.black.ends)
      })

      it('forbidden 3-3 / 4-4 đúng luật', () => {
        expect(spec.forbidden.black).toEqual({
          doubleThree: exp.blackDoubleThree,
          doubleFour: exp.blackDoubleFour,
        })
        expect(spec.forbidden.white).toEqual({
          doubleThree: exp.whiteDoubleThree,
          doubleFour: exp.whiteDoubleFour,
        })
      })

      it(`implemented = ${exp.implemented}`, () => {
        expect(spec.implemented).toBe(exp.implemented)
      })
    })
  }

  it('VN là ruleset DUY NHẤT có bothBlocked = false ("luật chặn hai đầu")', () => {
    const withBothBlockedFalse = RULESET_IDS.filter((id) => !RULESETS[id].black.ends.bothBlocked)
    expect(withBothBlockedFalse).toEqual(['vn'])
  })

  it('VN là ruleset DUY NHẤT quét theo đoạn con 5', () => {
    const withSubsegment = RULESET_IDS.filter((id) => RULESETS[id].black.scan === 'five-subsegment')
    expect(withSubsegment).toEqual(['vn'])
  })

  it('chỉ Renju có nước cấm, và chỉ áp cho Đen', () => {
    for (const id of RULESET_IDS) {
      const spec = RULESETS[id]
      const blackForbidden = spec.forbidden.black.doubleThree || spec.forbidden.black.doubleFour
      const whiteForbidden = spec.forbidden.white.doubleThree || spec.forbidden.white.doubleFour

      expect(whiteForbidden).toBe(false)
      expect(blackForbidden).toBe(id === 'renju')
    }
  })

  it('chỉ Renju có overline = "loss" (thua ngay)', () => {
    const withLoss = RULESET_IDS.filter((id) => RULESETS[id].black.overline === 'loss')
    expect(withLoss).toEqual(['renju'])
  })
})

// ---------------------------------------------------------------------------
// AC2 — 2 opening, Swap2 chưa implement
// ---------------------------------------------------------------------------

describe('AC2 — OPENING_RULES khai báo 2 giao thức khai cuộc', () => {
  it('có đúng 2 khoá, đúng thứ tự CHECK của DB', () => {
    expect(OPENING_IDS).toEqual(EXPECTED_OPENING_IDS)
    expect(Object.keys(OPENING_RULES)).toEqual(EXPECTED_OPENING_IDS)
  })

  it('none đã implement, swap2 chưa', () => {
    expect(OPENING_RULES.none.implemented).toBe(true)
    expect(OPENING_RULES.swap2.implemented).toBe(false)
  })

  it('id tự khai khớp khoá', () => {
    expect(OPENING_RULES.none.id).toBe('none')
    expect(OPENING_RULES.swap2.id).toBe('swap2')
  })

  it('isImplementedOpening: none → true, swap2 → false', () => {
    expect(isImplementedOpening('none')).toBe(true)
    expect(isImplementedOpening('swap2')).toBe(false)
  })
})

// ---------------------------------------------------------------------------
// AC3 — guard `implemented` là type predicate
// ---------------------------------------------------------------------------

describe('AC3 — guard `implemented` ở mức type', () => {
  it('isImplementedRuleset trả đúng cho cả 4 ruleset', () => {
    expect(isImplementedRuleset('vn')).toBe(true)
    expect(isImplementedRuleset('freestyle')).toBe(true)
    expect(isImplementedRuleset('standard')).toBe(true)
    expect(isImplementedRuleset('renju')).toBe(false)
  })

  it('IMPLEMENTED_RULESET_IDS suy ra từ cờ, không chép tay', () => {
    expect(IMPLEMENTED_RULESET_IDS).toEqual(['vn', 'freestyle', 'standard'])

    // Đối chiếu chéo: tập runtime phải khớp tập tính từ bảng kỳ vọng.
    const expectedFromFlag = EXPECTED_RULESET_IDS.filter((id) => EXPECTED[id].implemented)
    expect([...IMPLEMENTED_RULESET_IDS]).toEqual(expectedFromFlag)
  })

  it('IMPLEMENTED_OPENING_IDS chỉ có "none"', () => {
    expect(IMPLEMENTED_OPENING_IDS).toEqual(['none'])
  })

  it('mỗi id trong IMPLEMENTED_RULESET_IDS đều thật sự implemented = true', () => {
    // Bắt lỗi "viết tay danh sách rồi lệch với cờ".
    for (const id of IMPLEMENTED_RULESET_IDS) {
      expect(RULESETS[id].implemented).toBe(true)
    }
    for (const id of RULESET_IDS) {
      if (!RULESETS[id].implemented) {
        expect(IMPLEMENTED_RULESET_IDS).not.toContain(id)
      }
    }
  })
})

// ---------------------------------------------------------------------------
// AC4 — tính đối xứng được SUY RA
// ---------------------------------------------------------------------------

describe('AC4 — isSymmetric suy ra từ black/white', () => {
  it('vn, freestyle, standard đối xứng', () => {
    expect(isSymmetric(RULESETS.vn)).toBe(true)
    expect(isSymmetric(RULESETS.freestyle)).toBe(true)
    expect(isSymmetric(RULESETS.standard)).toBe(true)
  })

  it('renju bất đối xứng', () => {
    expect(isSymmetric(RULESETS.renju)).toBe(false)
  })

  it('3 ruleset đối xứng dùng CHUNG reference cho black và white', () => {
    // Cùng reference ⇒ không thể sửa một bên mà quên bên kia.
    expect(RULESETS.vn.black).toBe(RULESETS.vn.white)
    expect(RULESETS.freestyle.black).toBe(RULESETS.freestyle.white)
    expect(RULESETS.standard.black).toBe(RULESETS.standard.white)
  })

  it('renju dùng HAI object khác nhau', () => {
    expect(RULESETS.renju.black).not.toBe(RULESETS.renju.white)
  })

  it('không có trường `symmetric` trong spec (suy ra, không lưu)', () => {
    for (const id of RULESET_IDS) {
      expect(RULESETS[id]).not.toHaveProperty('symmetric')
    }
  })

  it('isSymmetric không tin reference — hai object bằng giá trị vẫn là đối xứng', () => {
    // Chứng minh hàm so GIÁ TRỊ chứ không so `===` reference. Nếu so reference,
    // Renju-White (giá trị khác Đen) sẽ ra false đúng, nhưng một ruleset đối
    // xứng viết bằng hai object riêng sẽ ra false SAI.
    const twin = { ...RULESETS.standard.black }
    expect(twin).not.toBe(RULESETS.standard.black)
    expect(
      isSymmetric({
        ...RULESETS.standard,
        black: twin,
        white: RULESETS.standard.white,
      }),
    ).toBe(true)
  })
})

// ---------------------------------------------------------------------------
// `scan` là trục độc lập với `overline` — chứng minh không suy ra được
// ---------------------------------------------------------------------------

describe('`scan` là trục độc lập, không suy ra được từ `overline`', () => {
  it('VN và Standard có CÙNG overline nhưng KHÁC scan', () => {
    expect(RULESETS.vn.black.overline).toBe(RULESETS.standard.black.overline)
    expect(RULESETS.vn.black.scan).not.toBe(RULESETS.standard.black.scan)
  })

  it('⇒ `_XXXXXX_` cho kết quả khác nhau giữa VN và Standard', () => {
    // Đây là hệ quả ngữ nghĩa của hai trường trên. Bản thân test này không chạy
    // engine (story 1-5 mới có), nhưng ghi lại kỳ vọng ngay tại nơi khai báo.
    const vn = RULESETS.vn.black
    const std = RULESETS.standard.black

    // VN: quét mọi đoạn con 5 ⇒ _XXXXXX_ chứa đoạn 5 chặn-1-đầu ⇒ thắng.
    expect(vn.scan).toBe('five-subsegment')
    expect(vn.ends.oneBlocked).toBe(true)

    // Standard: chuỗi dài nhất = 6 ⇒ overline ⇒ không thắng.
    expect(std.scan).toBe('whole-run')
    expect(std.overline).toBe('no-win')
  })
})

// ---------------------------------------------------------------------------
// winRuleFor
// ---------------------------------------------------------------------------

describe('winRuleFor', () => {
  it('trả đúng nhánh cho từng bên', () => {
    expect(winRuleFor(RULESETS.renju, 'black')).toBe(RULESETS.renju.black)
    expect(winRuleFor(RULESETS.renju, 'white')).toBe(RULESETS.renju.white)
  })

  it('với ruleset đối xứng thì hai bên trả cùng một object', () => {
    const players: ReadonlyArray<Player> = ['black', 'white']
    for (const id of ['vn', 'freestyle', 'standard'] as const) {
      const [a, b] = players.map((p) => winRuleFor(RULESETS[id], p))
      expect(a).toBe(b)
    }
  })
})
