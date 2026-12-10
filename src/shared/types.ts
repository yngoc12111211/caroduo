/**
 * Từ vựng dùng chung — thứ DUY NHẤT mà cả `client/`, `core/` và `server/` được
 * cùng import (invariant I2). Vì vậy file này phải hoàn toàn "trơ": không
 * import gì cả, chỉ khai báo kiểu và hằng số nguyên thuỷ.
 *
 * ── Nguyên tắc: một nguồn sự thật ─────────────────────────────────────────
 * Mỗi tập giá trị (người chơi, kích thước bàn, trạng thái ván) được khai báo
 * MỘT LẦN dưới dạng `as const` tuple, rồi type được SUY RA từ tuple đó.
 * Không viết union bằng tay lần thứ hai — vì hai chỗ viết tay sẽ có ngày lệch
 * nhau, và lỗi đó chỉ lộ ra ở production ("engine trả 'black_win', DB CHECK
 * không nhận").
 *
 * Các tuple này cũng là thứ test AC5 (story 1-4) đối chiếu với `CHECK (... IN
 * (...))` trong `db/migrations/001_init.sql`.
 */

// ---------------------------------------------------------------------------
// Người chơi
// ---------------------------------------------------------------------------

/** Hai bên. Đen luôn đi trước (R7) — trừ khi có giao thức khai cuộc Swap2. */
export const PLAYERS = ['black', 'white'] as const

export type Player = (typeof PLAYERS)[number]

/**
 * Trả về bên còn lại. Hàm thuần, không phụ thuộc gì.
 *
 * Viết bằng ternary chứ không phải `PLAYERS.find(...)`: giữ được kiểu trả về
 * chính xác là `Player` mà không cần ép kiểu, và không cấp phát gì.
 */
export function otherPlayer(player: Player): Player {
  return player === 'black' ? 'white' : 'black'
}

// ---------------------------------------------------------------------------
// Bàn cờ
// ---------------------------------------------------------------------------

/**
 * Kích thước bàn hỗ trợ. 15 là mặc định, 19 theo R8 (cùng luật R1–R6).
 *
 * Dùng số chứ không phải chuỗi vì `games.board_size` là `smallint` — đối chiếu
 * ở AC5 so trực tiếp được, không phải qua bước chuyển đổi.
 */
export const BOARD_SIZES = [15, 19] as const

export type BoardSize = (typeof BOARD_SIZES)[number]

/** Một ô: có quân của ai, hoặc trống. */
export type Cell = Player | null

/**
 * Bàn cờ bất biến.
 *
 * `ReadonlyArray` ở CẢ HAI chiều là cố ý: engine là hàm thuần, nếu cho phép
 * `board[0][0] = 'black'` thì mọi "state cũ" mà caller đang giữ sẽ bị sửa
 * ngầm — loại bug không thể tìm ra bằng đọc code. TypeScript chặn ngay tại
 * chỗ viết.
 *
 * Chỉ số: `board[row][col]`, gốc ở góc trên-trái.
 */
export type Board = ReadonlyArray<ReadonlyArray<Cell>>

/** Toạ độ một ô. */
export interface Position {
  readonly row: number
  readonly col: number
}

/** Một nước đi đã xảy ra. */
export interface Move extends Position {
  readonly player: Player
}

// ---------------------------------------------------------------------------
// Trạng thái ván
// ---------------------------------------------------------------------------

/**
 * Trạng thái của MỘT VÁN (`games.status`).
 *
 * ⚠️ Không có `'waiting'` — đó là trạng thái của PHÒNG (`rooms.status`), không
 * phải của ván. Trộn hai khái niệm này sẽ làm CHECK của DB và type của engine
 * lệch nhau, và AC5 bắt được ngay.
 *
 * Thứ tự khai báo khớp đúng thứ tự trong `CHECK (status IN (...))` của
 * `db/migrations/001_init.sql` để diff khi đối chiếu dễ đọc.
 */
export const GAME_STATUSES = [
  'playing',
  'black_win',
  'white_win',
  'draw',
  'abandoned',
] as const

export type GameStatus = (typeof GAME_STATUSES)[number]

/**
 * Nhãn tiếng Việt của trạng thái ván — nguồn DUY NHẤT cho mọi chỗ hiển thị.
 *
 * ── Vì sao phải có (sửa 2026-12-11) ────────────────────────────────────────
 * `/board/readonly` render thẳng `{state.status}` ⇒ người xem đọc
 * "black_win" / "playing". `/replay` có bảng `RESULT_TEXT` riêng trong
 * `client/replay/ReplayViewer.tsx`. Hai nơi, hai bảng, một nơi quên là lệch.
 *
 * Gom về `shared/` để cả trang debug lẫn replay dùng chung, và để test parity
 * bắt được khi ai thêm `GameStatus` mới mà quên nhãn (xem
 * `tests/unit/game-status-label.test.ts`).
 */
const GAME_STATUS_LABELS: Record<GameStatus, string> = {
  playing: 'Đang chơi',
  black_win: 'Đen thắng',
  white_win: 'Trắng thắng',
  draw: 'Hòa',
  abandoned: 'Ván bỏ dở',
}

/** Nhãn hiển thị của trạng thái ván. Nhận `string` để chịu được dữ liệu cũ. */
export function gameStatusLabel(status: string): string {
  return GAME_STATUS_LABELS[status as GameStatus] ?? status
}

/**
 * Kết quả của một nước đi, ở góc nhìn "ván còn tiếp hay không".
 *
 * Khác `GameStatus`: `Outcome` là bản chiếu 3 giá trị dùng cho luồng chơi
 * (`continue` → đi tiếp, `win`/`draw` → mở hộp kết quả), còn `GameStatus` là
 * bản ghi đầy đủ xuống DB (cần biết AI thắng).
 */
export type Outcome = 'win' | 'draw' | 'continue'

/**
 * Toàn bộ trạng thái một ván tại một thời điểm — đủ để đi nước tiếp theo.
 *
 * ── Vì sao có `turn` dù suy ra được từ `moves.length` ──────────────────────
 * Với `opening: 'none'` thì `turn` luôn bằng `moves.length % 2 === 0 ? 'black'
 * : 'white'`. Nhưng giao thức Swap2 (v1.1) làm Đen **không** còn luôn đi trước
 * — người cầm Trắng đi nước đầu sau khi chốt màu. Nếu để `turn` là dữ liệu suy
 * ra, story 1-9 sẽ phải sửa kiểu này và mọi nơi khởi tạo state.
 *
 * Đây là lý do story 1-4 tồn tại: khai báo đủ ngay từ v1 để v1.1 chỉ thêm dữ
 * liệu, không sửa hợp đồng.
 *
 * ── Vì sao có `status` ────────────────────────────────────────────────────
 * `status` KHÔNG suy ra rẻ được: biết ván đã kết thúc hay chưa đòi hỏi phải
 * quét bàn cờ (chính là `detectOutcome`). Lưu lại là hợp lý — khác với cột
 * `winner` ở story 1-3, thứ suy ra được từ `status` + hai cột player.
 */
export interface GameState {
  readonly boardSize: BoardSize
  readonly board: Board
  readonly moves: ReadonlyArray<Move>
  readonly turn: Player
  readonly status: GameStatus
}
