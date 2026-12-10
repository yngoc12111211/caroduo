/**
 * Nhãn trạng thái ván — MỘT nguồn cho mọi chỗ hiển thị.
 *
 * ── Lỗi bắt được 2026-12-11 ────────────────────────────────────────────────
 * `/board/readonly` render thẳng `{state.status}` ⇒ người xem đọc "black_win".
 * `/replay` có bảng `RESULT_TEXT` RIÊNG trong `ReplayViewer.tsx`. Hai bảng cho
 * cùng một thứ: thêm `GameStatus` mới thì một nơi quên, và không test nào bắt.
 *
 * Test này khoá:
 *   1. `GAME_STATUSES` (nguồn type) và bảng nhãn phải phủ ĐÚNG nhau.
 *   2. Nhãn không được trùng id (trừ khi đó là từ tiếng Việt thật).
 *   3. Không `.tsx` nào còn tự khai bảng nhãn trạng thái riêng.
 */

import { describe, it, expect } from 'vitest'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { GAME_STATUSES, gameStatusLabel } from '../../src/shared/types'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')

const EXPECTED: ReadonlyArray<[string, string]> = [
  ['playing', 'Đang chơi'],
  ['black_win', 'Đen thắng'],
  ['white_win', 'Trắng thắng'],
  ['draw', 'Hòa'],
  ['abandoned', 'Ván bỏ dở'],
]

describe('gameStatusLabel — nhãn tiếng Việt cho mọi GameStatus', () => {
  for (const [status, label] of EXPECTED) {
    it(`${status} ⇒ "${label}"`, () => {
      expect(gameStatusLabel(status)).toBe(label)
    })
  }

  it('phủ ĐÚNG tập GAME_STATUSES — thêm status mới là đỏ ngay', () => {
    // `GAME_STATUSES` là nguồn type. Nếu ai thêm giá trị mà quên nhãn, hàm sẽ
    // trả lại id thô ⇒ test dưới bắt được. Đây là lý do phải đối chiếu TẬP.
    const covered = EXPECTED.map(([status]) => status).sort()
    expect(covered).toEqual([...GAME_STATUSES].sort())
  })

  it('không nhãn nào trả lại đúng id thô', () => {
    for (const status of GAME_STATUSES) {
      expect(gameStatusLabel(status)).not.toBe(status)
    }
  })

  it('status lạ ⇒ trả nguyên giá trị, không "undefined"', () => {
    expect(gameStatusLabel('weird_state')).toBe('weird_state')
  })
})

/**
 * Guard: không file `.tsx` nào tự khai lại bảng nhãn trạng thái.
 *
 * Đây chính là lỗi gốc — `ReplayViewer` có `RESULT_TEXT` riêng, và
 * `readonly-preview` render id thô vì không có bảng nào. Chặn ở source để lần
 * sau ai thêm trang mới buộc phải import `gameStatusLabel`.
 */
function tsxFiles(dir: string): string[] {
  const out: string[] = []
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry)
    if (statSync(full).isDirectory()) out.push(...tsxFiles(full))
    else if (entry.endsWith('.tsx')) out.push(full)
  }
  return out
}

describe('guard — không bảng nhãn trạng thái thứ hai', () => {
  const files = [
    ...tsxFiles(path.join(repoRoot, 'src/app')),
    ...tsxFiles(path.join(repoRoot, 'src/client')),
  ]

  it('quét được file thật (test không xanh rỗng)', () => {
    expect(files.length).toBeGreaterThan(15)
  })

  it('không file nào map cứng black_win/white_win sang chữ', () => {
    const offenders: string[] = []
    for (const file of files) {
      const source = readFileSync(file, 'utf8')
      // Bảng nhãn luôn có CẢ HAI khoá này cạnh nhau; một biểu thức so sánh đơn
      // lẻ (vd `status === 'black_win'`) thì hợp lệ nên chỉ bắt object literal.
      if (/black_win\s*:\s*['"]/.test(source) && /white_win\s*:\s*['"]/.test(source)) {
        offenders.push(path.relative(repoRoot, file))
      }
    }
    expect(offenders).toEqual([])
  })

  it('không file nào render `.status` thô làm chữ trong JSX', () => {
    const offenders: string[] = []
    for (const file of files) {
      const source = readFileSync(file, 'utf8')
      if (/\{\s*[A-Za-z_$][\w$]*(?:\.[\w$]+)*\.status\s*\}/.test(source)) {
        offenders.push(path.relative(repoRoot, file))
      }
    }
    expect(offenders).toEqual([])
  })
})
