/**
 * `DailyPuzzleCard` — câu báo lỗi phải đúng ngữ cảnh.
 *
 * ── Lỗi bắt được 2026-12-11 ────────────────────────────────────────────────
 * Bản cũ: `if (!response.ok) throw new Error('solve failed')` rồi `catch` đặt
 * `setError(true)`. Mọi lỗi — kể cả 401 `missing_player_id` khi cookie hết hạn
 * — đều hiện cùng một câu "thử ô khác".
 *
 * Người chơi sẽ thử ô khác mãi mãi: vấn đề không phải ô, mà là phiên chơi.
 * Chỉ `wrong_move` mới thật sự nghĩa là "thử ô khác".
 */

import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const source = readFileSync(
  path.join(repoRoot, 'src/client/daily/DailyPuzzleCard.tsx'),
  'utf8',
)

describe('DailyPuzzleCard — lỗi phải theo mã, không gộp một câu', () => {
  it('có nhánh riêng cho `wrong_move` (câu duy nhất được khuyên thử ô khác)', () => {
    expect(source).toMatch(/body\.error === 'wrong_move'/)
  })

  it('mã khác đi qua `apiErrorMessage`, không rơi vào câu "thử ô khác"', () => {
    expect(source).toContain('apiErrorMessage')
  })

  it('KHÔNG còn `throw new Error(\'solve failed\')` — ném lỗi là mất mã', () => {
    expect(source).not.toContain("throw new Error('solve failed')")
  })

  it('KHÔNG còn khẳng định "Chưa đúng. Thử ô khác." vô điều kiện trong JSX', () => {
    // Câu này chỉ được xuất hiện trong nhánh `wrong_move`.
    const occurrences = source.split('Chưa đúng. Thử ô khác.').length - 1
    expect(occurrences).toBe(1)
    expect(source).toMatch(/'wrong_move'\s*\?\s*'Chưa đúng\. Thử ô khác\.'/)
  })

  it('`error` là chuỗi (không phải boolean) để chở được câu cụ thể', () => {
    expect(source).toMatch(/useState<string \| null>\(null\)/)
    expect(source).toMatch(/\{error !== null &&/)
  })
})
