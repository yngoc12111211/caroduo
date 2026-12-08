/**
 * Story 3-2 AC3/AC4/AC9 — options/parity/label thuần.
 *
 * ── Parity là mạng lưới an toàn I1/I2 ─────────────────────────────────────
 * Shared KHÔNG import core, nhưng phải khớp core. Test này đọc thẳng hai
 * nguồn và so sánh — cùng triết lý với rulesets-db-parity.test.ts.
 */

import { describe, it, expect } from 'vitest'

import {
  DEFAULT_ROOM_SETTINGS,
  isImplementedSettings,
  ROOM_MODES,
  ROOM_OPENINGS,
  ROOM_RULESETS,
  roomLabel,
  type RoomSettings,
} from '../../src/shared/room-options'
import { BOARD_SIZES, PLAYERS } from '../../src/shared/types'
import { OPENING_RULES, RULESETS } from '../../src/core/rules/rulesets'

describe('AC9 — parity shared ↔ core', () => {
  it('ruleset: cùng id, cùng cờ implemented', () => {
    const core = Object.values(RULESETS).map((r) => ({ id: r.id, implemented: r.implemented }))
    const shared = ROOM_RULESETS.map((r) => ({ id: r.id, implemented: r.implemented }))
    expect(shared).toEqual(core)
  })

  it('opening: cùng id, cùng cờ implemented', () => {
    const core = Object.values(OPENING_RULES).map((o) => ({ id: o.id, implemented: o.implemented }))
    const shared = ROOM_OPENINGS.map((o) => ({ id: o.id, implemented: o.implemented }))
    expect(shared).toEqual(core)
  })

  it('chỉ Renju + Swap2 là chưa implement', () => {
    expect(ROOM_RULESETS.filter((o) => !o.implemented).map((o) => o.id)).toEqual(['renju'])
    expect(ROOM_OPENINGS.filter((o) => !o.implemented).map((o) => o.id)).toEqual(['swap2'])
  })
})

describe('AC3 — disabled option có nhãn "Sắp có ở v1.1"', () => {
  it('Renju / Swap2 note chứa "Sắp có ở v1.1"', () => {
    for (const id of ['renju'] as const) {
      const option = ROOM_RULESETS.find((o) => o.id === id)
      expect(option?.implemented).toBe(false)
      expect(option?.note).toContain('Sắp có ở v1.1')
    }
    const swap2 = ROOM_OPENINGS.find((o) => o.id === 'swap2')
    expect(swap2?.implemented).toBe(false)
    expect(swap2?.note).toContain('Sắp có ở v1.1')
  })

  it('isImplementedSettings chặn Renju / Swap2', () => {
    expect(isImplementedSettings(DEFAULT_ROOM_SETTINGS)).toBe(true)
    expect(isImplementedSettings({ ...DEFAULT_ROOM_SETTINGS, ruleSet: 'renju' })).toBe(false)
    expect(isImplementedSettings({ ...DEFAULT_ROOM_SETTINGS, opening: 'swap2' })).toBe(false)
  })

  it('isImplementedSettings chặn id lạ ép kiểu từ JSON', () => {
    expect(isImplementedSettings({ ...DEFAULT_ROOM_SETTINGS, ruleSet: 'holeinone' as RoomSettings['ruleSet'] })).toBe(false)
    expect(isImplementedSettings({ ...DEFAULT_ROOM_SETTINGS, mode: 'ranked' as RoomSettings['mode'] })).toBe(false)
    expect(isImplementedSettings({ ...DEFAULT_ROOM_SETTINGS, boardSize: 21 as RoomSettings['boardSize'] })).toBe(false)
  })
})

describe('AC4 — roomLabel đúng 2 trục', () => {
  const cases: ReadonlyArray<{ ruleSet: RoomSettings['ruleSet']; opening: RoomSettings['opening']; expected: string }> = [
    { ruleSet: 'vn', opening: 'none', expected: 'Caro Việt Nam · Bình thường' },
    { ruleSet: 'freestyle', opening: 'none', expected: 'Free-style · Bình thường' },
    { ruleSet: 'standard', opening: 'none', expected: 'Standard (Gomoku) · Bình thường' },
    { ruleSet: 'standard', opening: 'swap2', expected: 'Standard (Gomoku) · Swap2' },
    { ruleSet: 'renju', opening: 'swap2', expected: 'Renju · Swap2' },
  ]

  for (const { ruleSet, opening, expected } of cases) {
    it(`${ruleSet} × ${opening} ⇒ "${expected}"`, () => {
      expect(roomLabel({ ruleSet, opening })).toBe(expected)
    })
  }

  it('fallback khi id lạ — không trả "undefined · undefined"', () => {
    const label = roomLabel({
      ruleSet: 'weird' as RoomSettings['ruleSet'],
      opening: 'odd' as RoomSettings['opening'],
    })
    expect(label).toBe('weird · odd')
  })
})

describe('AC5 — mặc định', () => {
  it('VN · none · realtime · 15', () => {
    expect(DEFAULT_ROOM_SETTINGS).toEqual({
      mode: 'realtime',
      ruleSet: 'vn',
      opening: 'none',
      boardSize: 15,
    })
  })

  it('BOARD_SIZES vẫn [15,19] — không hard-code thêm', () => {
    expect(BOARD_SIZES).toEqual([15, 19])
  })

  it('PLAYERS vẫn 2 — đối chiếu kiểu shared', () => {
    expect(PLAYERS).toEqual(['black', 'white'])
  })
})

describe('ROOM_MODES — F-03 AC2', () => {
  it('2 mode, cả hai implement', () => {
    expect(ROOM_MODES.map((m) => m.id)).toEqual(['realtime', 'correspondence'])
    expect(ROOM_MODES.every((m) => m.implemented)).toBe(true)
  })

  /**
   * Nhãn `correspondence` từng là "Dành theo luật" — sai chính tả + sai nghĩa
   * ("dành" = để riêng), hiện thẳng trên form tạo phòng và trên trang chủ.
   *
   * Test khoá NGHĨA, không chỉ khoá chuỗi: nhãn này phải trùng cụm từ mà phần
   * còn lại của sản phẩm dùng cho cùng chế độ (`/r/[code]`,
   * `CorrespondenceRoom`) — nếu ai đổi một nơi mà quên nơi kia, người chơi gặp
   * hai tên cho một thứ.
   */
  it('nhãn correspondence = "Đánh theo lượt", trùng cụm dùng trong phòng', () => {
    const correspondence = ROOM_MODES.find((m) => m.id === 'correspondence')
    expect(correspondence?.label).toBe('Đánh theo lượt')
    expect(correspondence?.label).not.toContain('Dành')
  })

  it('nhãn realtime = "Đánh ngay"', () => {
    expect(ROOM_MODES.find((m) => m.id === 'realtime')?.label).toBe('Đánh ngay')
  })

  it('mọi option: label/note không rỗng, không có khoảng trắng thừa', () => {
    for (const group of [ROOM_MODES, ROOM_RULESETS, ROOM_OPENINGS]) {
      for (const option of group) {
        expect(option.label).toBe(option.label.trim())
        expect(option.label.length).toBeGreaterThan(0)
        expect(option.note).toBe(option.note?.trim())
        expect(option.note?.length ?? 0).toBeGreaterThan(0)
      }
    }
  })

  it('label không trùng nhau trong cùng một nhóm', () => {
    for (const group of [ROOM_MODES, ROOM_RULESETS, ROOM_OPENINGS]) {
      const labels = group.map((option) => option.label)
      expect(new Set(labels).size).toBe(labels.length)
    }
  })
})
