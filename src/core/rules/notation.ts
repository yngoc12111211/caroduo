/**
 * Định dạng `move_log` — cách ghi nước đi thành chuỗi ký tự.
 *
 * ── Vì sao file này tồn tại riêng ──────────────────────────────────────────
 * `move_log` là cột **append-only** trong `games`, cưỡng chế bằng DB trigger
 * (I6). Nghĩa là: định dạng chốt sai thì MỌI ván đã ghi sẽ vĩnh viễn không đọc
 * lại được — không có cách sửa, không có cách migrate. Đây là quyết định một
 * chiều, nên nó xứng đáng có file riêng, test riêng, và comment giải thích.
 *
 * ── Định dạng: ĐÚNG 3 KÝ TỰ mỗi nước ──────────────────────────────────────
 *
 *     H08S19A01
 *     ││ └┴─ hàng: 2 chữ số, 01..19 (1-based)
 *     │└──── (không có ký tự phân cách)
 *     └───── cột: chữ cái A..S (A = cột 0, S = cột 18)
 *
 * ── Vì sao độ dài CỐ ĐỊNH, không phải 2 hay 3 ký tự ───────────────────────
 * Định dạng biến độ dài (`H8`, `J10`) tiết kiệm ~200 byte mỗi ván, nhưng có
 * một lỗi chí mạng: **không phát hiện được log bị cắt cụt**.
 *
 *   "H8J1"  →  là nước `J1`, hay `J10` bị mất số 0?
 *
 * Không có cách nào phân biệt. Log hỏng sẽ replay thành một **ván khác** mà
 * không báo lỗi — loại bug tệ nhất: sai mà im lặng.
 *
 * Với độ dài cố định, `length % 3 !== 0` là phát hiện ngay lập tức, trước khi
 * parse. Đổi 225 byte (0,2 KB/ván) lấy khả năng phát hiện hỏng hóc là lời.
 *
 * ── Vì sao 1-BASED, trong khi toạ độ engine là 0-based ────────────────────
 *   - PRD NFR-A6 viết "đối thủ vừa đi **H8**" — người chơi đọc H8, không H7.
 *   - `SELECT move_log FROM games` phải đọc được ngay, không phải nhẩm +1.
 *   - Bàn caro truyền thống đánh số từ 1.
 *
 * ⚠️ Quy ước chuyển đổi 0-based ↔ 1-based nằm DUY NHẤT ở file này. Không chỗ
 * nào khác được cộng/trừ 1. Lệch một ô sẽ làm mọi ván replay sai, và test
 * round-trip toàn bộ 225 ô (AC8) là thứ bắt được lỗi đó.
 *
 * ── Vì sao log KHÔNG chứa "ai đi" ─────────────────────────────────────────
 * `Move` có trường `player` nhưng log thì không. Người đi suy ra từ thứ tự
 * lượt (`state.turn`). Nhờ vậy định dạng **không thể diễn đạt** một thứ tự
 * lượt sai — kẻ tấn công muốn ghi "Trắng đi 2 nước liên tiếp" thì không có
 * cú pháp nào để viết. Cả một lớp tấn công bị loại bỏ ở tầng dữ liệu.
 */

import type { BoardSize, Position } from '../../shared/types'

/** Số ký tự của một nước trong `move_log`. Hằng số này dùng ở mọi chỗ tách chuỗi. */
export const MOVE_CHUNK_LENGTH = 3

/**
 * Chữ cái cột, chỉ số = cột 0-based.
 *
 * Bỏ chữ `I`? **Không.** Bàn caro dùng A..S liên tục kể cả `I` — bỏ `I` là quy
 * ước của cờ vua quốc tế (tránh nhầm với số 1), không áp dụng ở đây. Đã cân
 * nhắc: giữ `I` cho đơn giản (cột = `charCode - 65`), và vì log là chuỗi máy
 * đọc, không ai gõ tay.
 */
const COLUMN_LETTERS = 'ABCDEFGHIJKLMNOPQRS'

/** Chữ cái cột hợp lệ cho một kích thước bàn. */
function columnsFor(boardSize: BoardSize): string {
  return COLUMN_LETTERS.slice(0, boardSize)
}

/**
 * Lỗi khi `move_log` không đọc được.
 *
 * ── Vì sao là Error (throw), không phải `Result` ──────────────────────────
 * Nước đi sai từ người chơi là luồng bình thường ⇒ `applyMove` trả `Result`.
 * Nhưng log hỏng nghĩa là **dữ liệu đã ghi bị sai** — bug ở tầng ghi, migration
 * lỗi, hoặc can thiệp trực tiếp vào DB. Đó là lỗi hệ thống, phải nổi lên ầm ĩ.
 *
 * Nuốt lỗi ở đây sẽ tạo ra đúng loại bug tệ nhất: người chơi mở lại ván cũ và
 * thấy bàn cờ **khác** với ván họ đã chơi, không có thông báo gì.
 */
export class MoveLogCorruptError extends Error {
  /** Chỉ số nước trong log (0-based) — `-1` nếu lỗi ở mức toàn chuỗi. */
  readonly moveIndex: number
  /** Mô tả ngắn để log production đọc được. */
  readonly detail: string

  constructor(moveIndex: number, detail: string) {
    super(
      moveIndex >= 0
        ? `move_log hỏng tại nước ${moveIndex}: ${detail}`
        : `move_log hỏng: ${detail}`,
    )
    this.name = 'MoveLogCorruptError'
    this.moveIndex = moveIndex
    this.detail = detail
  }
}

// ---------------------------------------------------------------------------
// Mã hoá
// ---------------------------------------------------------------------------

/**
 * Đổi toạ độ 0-based thành 3 ký tự.
 *
 * @throws `RangeError` nếu toạ độ ngoài bàn — đây là lỗi LẬP TRÌNH, không phải
 *         dữ liệu người dùng, nên throw là đúng (khác với `decodeMove`).
 */
export function encodeMove(pos: Position, boardSize: BoardSize): string {
  if (!Number.isInteger(pos.row) || !Number.isInteger(pos.col)) {
    throw new RangeError(`Toạ độ phải là số nguyên: (${pos.row}, ${pos.col})`)
  }

  if (pos.row < 0 || pos.row >= boardSize || pos.col < 0 || pos.col >= boardSize) {
    throw new RangeError(
      `Toạ độ (${pos.row}, ${pos.col}) ngoài bàn ${boardSize}×${boardSize}`,
    )
  }

  const column = COLUMN_LETTERS[pos.col] as string
  // +1 vì log dùng 1-based. `padStart(2, '0')` cho hàng 1..9 thành `01`..`09`.
  const row = String(pos.row + 1).padStart(2, '0')

  return `${column}${row}`
}

// ---------------------------------------------------------------------------
// Giải mã
// ---------------------------------------------------------------------------

/**
 * Đổi 3 ký tự thành toạ độ 0-based.
 *
 * @param moveIndex Vị trí nước trong log, dùng cho thông báo lỗi. Mặc định `-1`
 *        (gọi lẻ một chunk). `parseMoveLog` truyền chỉ số thật để lỗi nêu được
 *        "nước thứ mấy hỏng" — nếu để `parseMoveLog` bọc lại lỗi thì phải có
 *        nhánh `catch`, và nhánh đó không bao giờ chạy vì hàm này chỉ ném đúng
 *        một loại lỗi.
 *
 * @throws `MoveLogCorruptError` nếu chunk không đọc được — dữ liệu từ DB là
 *         dữ liệu không tin được, nên đây là lỗi dữ liệu, không phải lỗi lập
 *         trình.
 */
export function decodeMove(chunk: string, boardSize: BoardSize, moveIndex = -1): Position {
  if (chunk.length !== MOVE_CHUNK_LENGTH) {
    throw new MoveLogCorruptError(
      moveIndex,
      `mỗi nước phải dài ${MOVE_CHUNK_LENGTH} ký tự, nhận "${chunk}" (${chunk.length})`,
    )
  }

  const columnChar = chunk[0] as string
  const rowDigits = chunk.slice(1)

  // --- Cột ---
  const col = COLUMN_LETTERS.indexOf(columnChar)
  if (col === -1) {
    throw new MoveLogCorruptError(moveIndex, `cột "${columnChar}" không phải chữ cái A..S`)
  }
  if (col >= boardSize) {
    throw new MoveLogCorruptError(
      moveIndex,
      `cột "${columnChar}" ngoài bàn ${boardSize}×${boardSize} (hợp lệ: A..${COLUMN_LETTERS[boardSize - 1]})`,
    )
  }

  // --- Hàng ---
  // `Number('08')` = 8. Không dùng `parseInt` vì nó nhận cả `'8x'` → 8, che mất lỗi.
  const rowOneBased = Number(rowDigits)
  if (!/^[0-9]{2}$/.test(rowDigits) || Number.isNaN(rowOneBased)) {
    throw new MoveLogCorruptError(moveIndex, `hàng "${rowDigits}" không phải 2 chữ số`)
  }

  if (rowOneBased < 1 || rowOneBased > boardSize) {
    throw new MoveLogCorruptError(
      moveIndex,
      `hàng ${rowOneBased} ngoài bàn ${boardSize}×${boardSize} (hợp lệ: 1..${boardSize})`,
    )
  }

  // -1 vì log 1-based, engine 0-based.
  return { row: rowOneBased - 1, col }
}

/**
 * Tách toàn bộ `move_log` thành danh sách toạ độ.
 *
 * ── Vì sao kiểm tra độ dài TRƯỚC khi tách ─────────────────────────────────
 * Đây chính là lợi ích của định dạng cố định 3 ký tự. Log cụt (`length % 3 !==
 * 0`) bị chặn ngay ở đây, không cần đọc từng nước. Với định dạng biến độ dài
 * thì không có phép kiểm tra nào tương đương — phải parse hết rồi mới biết,
 * và nhiều trường hợp không bao giờ biết.
 *
 * @throws `MoveLogCorruptError` nếu log hỏng. Thông báo có **chỉ số nước** để
 *         debug được từ log production.
 */
export function parseMoveLog(moveLog: string, boardSize: BoardSize): Position[] {
  if (moveLog.length % MOVE_CHUNK_LENGTH !== 0) {
    throw new MoveLogCorruptError(
      -1,
      `độ dài ${moveLog.length} không chia hết cho ${MOVE_CHUNK_LENGTH} — log bị cắt cụt`,
    )
  }

  const positions: Position[] = []

  for (let offset = 0; offset < moveLog.length; offset += MOVE_CHUNK_LENGTH) {
    const chunk = moveLog.slice(offset, offset + MOVE_CHUNK_LENGTH)
    const index = offset / MOVE_CHUNK_LENGTH

    // Không `try/catch`: `decodeMove` chỉ ném `MoveLogCorruptError` và nhận
    // sẵn chỉ số nước, nên nó tự nêu đúng "nước thứ mấy hỏng". Bọc lại ở đây
    // sẽ tạo nhánh `catch` không bao giờ chạy — code chết, coverage không đạt
    // 100%, và lần sau đọc file phải tự hỏi "nhánh này để làm gì".
    positions.push(decodeMove(chunk, boardSize, index))
  }

  return positions
}

/**
 * Các cột hợp lệ của một bàn — dùng cho test và thông báo lỗi.
 *
 * Export để test AC8 khẳng định bàn 15 chỉ cho A..O, bàn 19 cho A..S.
 */
export function validColumns(boardSize: BoardSize): string {
  return columnsFor(boardSize)
}
