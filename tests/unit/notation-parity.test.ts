/**
 * Hồi quy 2026-12-08 — mọi công thức notation phải khớp `encodeMove`.
 *
 * ── Lỗi gốc ────────────────────────────────────────────────────────────────
 * Quy ước "cột = chữ cái, hàng = 2 chữ số" được chép tay ở bốn nơi:
 *
 *   `core/rules/notation.ts`      → `encodeMove` (nguồn sự thật)
 *   `shared/notation-lite.ts`     → `coordinateLabel` (có test parity ✅)
 *   `shared/daily-puzzle.ts`      → `positionToNotation` (KHÔNG có test parity ❌)
 *   `server/repo/ad-hints.ts`     → gợi ý nước đi (KHÔNG có test parity ❌)
 *
 * Chỉ một nơi được khoá. Hai nơi còn lại tự dựng bằng
 * `String.fromCharCode(65 + col)` — đúng hôm nay vì A..S liền mạch, nhưng là
 * bản sao của một quy ước: đổi `notation.ts` là chúng lệch trong im lặng.
 *
 * Hệ quả thật nếu lệch:
 *   - `positionToNotation` sai ⇒ người chơi chạm ô X, route `/api/daily/solve`
 *     nhận ô Y, bài giải ĐÚNG bị báo "Chưa đúng" (streak không tăng).
 *   - gợi ý sai ⇒ nước AI đề xuất không tra được trong `move_log` của ván.
 *
 * Test này sinh giá trị kỳ vọng TỪ `encodeMove` rồi so sánh — không viết số
 * cố định ở hai nơi (làm vậy thì đổi một bên test vẫn xanh).
 */

import { describe, it, expect } from 'vitest'

import { encodeMove } from '../../src/core/rules/notation'
import { positionToNotation } from '../../src/shared/daily-puzzle'
import { BOARD_SIZES } from '../../src/shared/types'
import type { BoardSize } from '../../src/shared/types'
import { isWinningSolution } from '../../src/server/repo/daily-puzzle'
import { DAILY_PUZZLES } from '../../src/shared/daily-puzzle'

describe('positionToNotation — parity với encodeMove', () => {
  for (const size of BOARD_SIZES) {
    it(`khớp encodeMove trên mọi ô của bàn ${size}×${size}`, () => {
      for (let row = 0; row < size; row += 1) {
        for (let col = 0; col < size; col += 1) {
          expect(positionToNotation(row, col)).toBe(
            encodeMove({ row, col }, size as BoardSize),
          )
        }
      }
    })
  }

  it('giữ đệm 0 — `H08` chứ không phải `H8` (decodeMove đòi đúng 3 ký tự)', () => {
    expect(positionToNotation(7, 7)).toBe('H08')
    expect(positionToNotation(0, 0)).toBe('A01')
  })

  it('giữ chữ I — không bỏ như cờ vua', () => {
    expect(positionToNotation(0, 8)).toBe('I01')
  })

  it('toạ độ ngoài bàn / không nguyên ⇒ chuỗi rỗng (server từ chối, UI không crash)', () => {
    expect(positionToNotation(0, 19)).toBe('')
    expect(positionToNotation(0, -1)).toBe('')
    expect(positionToNotation(-1, 0)).toBe('')
    expect(positionToNotation(1.5, 0)).toBe('')
  })
})

describe('isWinningSolution — hình dạng notation do decodeMove quyết định', () => {
  const puzzle = DAILY_PUZZLES[0]
  if (puzzle === undefined) throw new Error('DAILY_PUZZLES rỗng')

  it('lời giải khai báo của MỌI bài đều thắng', () => {
    for (const entry of DAILY_PUZZLES) {
      expect(isWinningSolution(entry, entry.solution), `bài ${entry.id}`).toBe(true)
    }
  })

  it('chuỗi không phải notation hợp lệ ⇒ false, không ném', () => {
    expect(isWinningSolution(puzzle, '')).toBe(false)
    expect(isWinningSolution(puzzle, 'H8')).toBe(false)
    expect(isWinningSolution(puzzle, 'h08')).toBe(false)
    expect(isWinningSolution(puzzle, 'ZZZ')).toBe(false)
    expect(isWinningSolution(puzzle, 'H08X')).toBe(false)
  })

  it('hàng/cột ngoài bàn 15 bị từ chối — kể cả khi regex cũ cho qua', () => {
    // Bản cũ mở đầu bằng `/^[A-S](0[1-9]|1[0-9])$/` ⇒ `A19` LỌT regex (S ≤ 18,
    // hàng 19 ≤ 19) rồi `decodeMove('A19', 15)` ném. Kết quả cuối vẫn false,
    // nhưng phải khoá lại: bỏ `decodeMove` hoặc nới bàn thì lỗi quay lại.
    expect(isWinningSolution(puzzle, 'A19')).toBe(false)
    expect(isWinningSolution(puzzle, 'S15')).toBe(false)
    expect(isWinningSolution(puzzle, 'A16')).toBe(false)
  })

  it('ô hợp lệ nhưng sai ⇒ false (không phải mọi cú chạm đều thắng)', () => {
    expect(isWinningSolution(puzzle, puzzle.solution)).toBe(true)
    const wrong = DAILY_PUZZLES[1]
    if (wrong === undefined) throw new Error('thiếu bài thứ 2')
    // Lời giải của bài khác không thể thắng bài này (cùng bàn 15).
    expect(isWinningSolution(puzzle, wrong.solution)).toBe(false)
  })
})
