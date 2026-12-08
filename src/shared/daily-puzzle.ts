/**
 * Bài caro mỗi ngày — dữ liệu dùng chung, KHÔNG có logic luật.
 *
 * ── Nguyên tắc ────────────────────────────────────────────────────────────
 * 1. `moveLog` chỉ là dữ liệu; engine (`core/rules`) mới quyết định nước đi
 *    hợp lệ và ai thắng. File này KHÔNG import `core/` (I2).
 * 2. `solution` là nước ĐEN kết thúc bài. Nó được CI đối chiếu với engine bằng
 *    `replay(moveLog)` → `applyMove(solution)` ⇒ `outcome === 'win'`. Không dùng
 *    AI calibration ở đây: bài học phải có lời giải CỐ ĐỊNH, không phải lời giải
 *    "có 32% chance đi sai" của đối thủ tập luyện.
 * 3. Không lộ UUID, không lưu trạng thái người chơi ở file này.
 */

export interface DailyPuzzle {
  readonly id: string
  readonly title: string
  readonly prompt: string
  /** Log của các nước ĐẢN TRƯỚC nước giải — luật `vn`, bàn 15. */
  readonly moveLog: string
  /** Nước Đen cần đi, dạng notation `H08` (chỉ dùng ở test/server). */
  readonly solution: string
}

import { COLUMN_LETTERS } from './notation-lite'
import type { Board } from './types'

/** Bản public gửi xuống client — KHÔNG chứa `solution` hay `moveLog`. */
export interface DailyPuzzleView {
  readonly id: string
  readonly title: string
  readonly prompt: string
  readonly board: Board
  readonly boardSize: number
}

/**
 * Đổi ô người chơi chạm thành notation `H08` — chỉ là định dạng toạ độ, không
 * phải luật.
 *
 * ── Vì sao lấy cột từ `COLUMN_LETTERS` (sửa 2026-12-08) ────────────────────
 * Bản cũ tự dựng `String.fromCharCode(65 + col)`, tức là bản sao thứ ba của quy
 * ước cột (sau `core/rules/notation.ts` và `shared/notation-lite.ts`) và KHÔNG
 * có test đối chiếu. `String.fromCharCode` chỉ đúng khi bảng chữ cái liền mạch
 * A..S — nếu ai đổi quy ước (bỏ chữ I như cờ vua, đánh số cột) thì route
 * `/api/daily/solve` sẽ gửi một ô KHÁC ô người chơi chạm, và bài giải đúng bị
 * báo sai. Dùng chung hằng của `notation-lite` thì chỉ còn một nguồn.
 *
 * Vẫn đệm 2 chữ số (`H08`, không phải `H8`) vì `decodeMove` đòi đúng 3 ký tự;
 * test parity với `encodeMove` khoá điều đó.
 */
export function positionToNotation(row: number, col: number): string {
  const letter = COLUMN_LETTERS[col]
  // Ngoài bàn / không nguyên: trả chuỗi không thể giải được thay vì ném lỗi —
  // caller là UI, và server sẽ từ chối nước sai bằng engine.
  if (letter === undefined || !Number.isInteger(row) || row < 0) return ''
  return `${letter}${String(row + 1).padStart(2, '0')}`
}

/**
 * 7 bài xoay theo ngày. Mỗi bài là một "bốn quân đã có", người chơi đi nước
 * thứ năm. Đảm bảo LUẬT VN: chặn 1 đầu vẫn thắng (bài 4), chặn 2 đầu không
 * thắng — nên không tạo bài có quân mình chặn cả hai đầu.
 */
export const DAILY_PUZZLES: ReadonlyArray<DailyPuzzle> = [
  {
    id: 'ngang-mo',
    title: 'Ngang như dao',
    prompt: 'Đen có bốn quân liền. Đi nước nào để chốt đường ngang?',
    moveLog: 'D08A01E08B01F08C01G08D01',
    solution: 'H08',
  },
  {
    id: 'doc-giua',
    title: 'Tháp giữa bàn',
    prompt: 'Bốn quân Đen xếp dọc. Chốt ở đầu nào?',
    moveLog: 'H05A15H06B15H07C15H08D15',
    solution: 'H09',
  },
  {
    id: 'cheo-xuong',
    title: 'Chéo xuống phải',
    prompt: 'Đường chéo đã có bốn quân. Nước thứ năm ở đâu?',
    moveLog: 'D05A01E06B02F07C03G08D04',
    solution: 'H09',
  },
  {
    id: 'mot-dau-chan',
    title: 'Một đầu bị chặn',
    prompt: 'Trắng đã chặn một đầu. Luật Việt Nam vẫn cho Đen thắng — đi ở đâu?',
    moveLog: 'A01C08D08B01E08A02F08B02G08C02',
    solution: 'H08',
  },
  {
    id: 'sát-bien-phai',
    title: 'Sát biên phải',
    prompt: 'Bốn quân Đen gần mép phải. Điền vào đầu còn trống.',
    moveLog: 'J08A01K08B01L08C01M08D01',
    solution: 'I08',
  },
  {
    id: 'cheo-nguoc',
    title: 'Chéo ngược',
    prompt: 'Đường chéo từ phải sang trái. Chọn đúng đầu để về đích.',
    moveLog: 'G05A15F06B15E07C15D08D15',
    solution: 'C09',
  },
  {
    id: 'doc-cot-j',
    title: 'Cột J',
    prompt: 'Cột J có bốn quân Đen. Nước cuối ở hàng nào?',
    moveLog: 'J05A01J06B01J07C01J08D01',
    solution: 'J09',
  },
] as const satisfies ReadonlyArray<DailyPuzzle>

/** Ngày UTC hiện tại, định dạng `YYYY-MM-DD` — cùng trục với cap reward. */
export function todayUtc(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10)
}

/** Ngày hôm trước — để repo tính streak liên tiếp mà không đụng timezone local. */
export function previousDay(day: string): string {
  const millis = Date.parse(`${day}T00:00:00.000Z`)
  if (Number.isNaN(millis)) throw new RangeError(`Ngày không hợp lệ: ${day}`)
  return new Date(millis - 86_400_000).toISOString().slice(0, 10)
}

/** Chọn bài theo ngày — cùng một ngày luôn ra cùng một bài. */
export function puzzleForDay(day: string): DailyPuzzle {
  const millis = Date.parse(`${day}T00:00:00.000Z`)
  if (Number.isNaN(millis)) throw new RangeError(`Ngày không hợp lệ: ${day}`)
  const index = Math.floor(millis / 86_400_000) % DAILY_PUZZLES.length
  const puzzle = DAILY_PUZZLES[index]
  if (puzzle === undefined) throw new Error('DAILY_PUZZLES rỗng')
  return puzzle
}

/** Thông tin streak trả về client — KHÔNG chứa player id. */
export interface DailyStreakView {
  readonly currentStreak: number
  readonly bestStreak: number
  readonly totalSolves: number
  readonly lastSolvedDay: string | null
}

export const EMPTY_STREAK: DailyStreakView = {
  currentStreak: 0,
  bestStreak: 0,
  totalSolves: 0,
  lastSolvedDay: null,
}
