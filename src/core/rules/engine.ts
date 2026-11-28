/**
 * Vòng đời một ván — `initialState`, `applyMove`, `replay`.
 *
 * ── Phân chia trách nhiệm ─────────────────────────────────────────────────
 *   `detect-outcome.ts` → "sau nước đi này, ai thắng?" (thuần hình học)
 *   `engine.ts` (file này) → "nước đi này có hợp lệ không, và state mới là gì?"
 *   `notation.ts`        → "ghi/đọc nước đi thành chuỗi"
 *
 * Tách ba tầng như vậy vì mỗi tầng có loại lỗi khác nhau: hình học sai là bug
 * luật, hợp lệ sai là bug bảo mật (client đi nước bất hợp lệ), định dạng sai là
 * bug dữ liệu vĩnh viễn. Gộp lại thì một test đỏ không cho biết hỏng ở đâu.
 *
 * ── Ranh giới I2 ──────────────────────────────────────────────────────────
 * Chỉ import `type` từ `../../shared/types` và giá trị từ `./rulesets`,
 * `./detect-outcome`, `./notation`. Không `pg`, không `node:*`, không React —
 * nhờ vậy chạy được trong `worker_threads` (Gap G3) và trong test thuần.
 */

import {
  otherPlayer,
  type Board,
  type BoardSize,
  type Cell,
  type GameState,
  type GameStatus,
  type Move,
  type Outcome,
  type Player,
  type Position,
} from '../../shared/types'
import type { DetectedOutcome, MoveRejection, MoveResult, RulesetSpec } from './types'
import { RULESETS } from './rulesets'
import type { ImplementedRulesetId } from './rulesets'
import { detectOutcomeForSpec } from './detect-outcome'
import { MOVE_CHUNK_LENGTH, MoveLogCorruptError, parseMoveLog } from './notation'

// ---------------------------------------------------------------------------
// Trạng thái ban đầu
// ---------------------------------------------------------------------------

/**
 * Bàn trống `boardSize × boardSize` — mỗi hàng là một mảng riêng.
 *
 * ⚠️ Không dùng `Array(size).fill(Array(size).fill(null))`: cách đó làm mọi
 * hàng trỏ vào **cùng một mảng**. Sửa một hàng sẽ sửa tất cả, và bug này chỉ lộ
 * ra khi đã có quân — rất khó truy.
 */
function emptyBoard(boardSize: BoardSize): Board {
  return Array.from({ length: boardSize }, () =>
    Array.from({ length: boardSize }, (): Cell => null),
  )
}

/**
 * Ván mới ở trạng thái bắt đầu: bàn trống, Đen đi trước (R7).
 *
 * `turn: 'black'` là hằng số, không phải "người tạo phòng". Với `opening:
 * 'none'` thì Đen luôn đi trước; Swap2 (v1.1) sẽ có `initialState` riêng vì nó
 * đổi cả thứ tự lẫn người đi.
 */
export function initialState(boardSize: BoardSize): GameState {
  return {
    boardSize,
    board: emptyBoard(boardSize),
    moves: [],
    turn: 'black',
    status: 'playing',
  }
}

// ---------------------------------------------------------------------------
// Kiểm tra hợp lệ
// ---------------------------------------------------------------------------

/**
 * Toạ độ có nằm trên bàn không.
 *
 * ── Vì sao phải kiểm tra `Number.isInteger` ───────────────────────────────
 * `board[7.5]` trả `undefined` chứ không throw, nên nếu chỉ so `< 0` và
 * `>= boardSize` thì `7.5` lọt qua và ta đọc `undefined` như một ô trống — rồi
 * ghi quân vào "hàng 7.5" mà không ai thấy. `NaN` cũng vậy: mọi so sánh với
 * `NaN` đều `false`, nên `NaN >= boardSize` là `false` ⇒ lọt.
 *
 * Toạ độ đến từ JSON qua WebSocket, nên `7.5` và `NaN` là input **có thật** —
 * không phải lo xa. AC4 kiểm cả hai.
 */
function isOnBoard(pos: Position, boardSize: BoardSize): boolean {
  return (
    Number.isInteger(pos.row) &&
    Number.isInteger(pos.col) &&
    pos.row >= 0 &&
    pos.row < boardSize &&
    pos.col >= 0 &&
    pos.col < boardSize
  )
}

/**
 * Kiểm tra một nước đi theo thứ tự ưu tiên, trả `null` nếu hợp lệ.
 *
 * ── Thứ tự và lý do ───────────────────────────────────────────────────────
 *   1. `game_over`     — ván xong thì mọi thứ khác vô nghĩa
 *   2. `out_of_bounds` — PHẢI trước khi chạm mảng: `board[20]` là `undefined`,
 *                        `.map` trên đó sẽ throw
 *   3. `not_your_turn` — khi client lệch state, đây là thông tin đúng bản chất
 *                        hơn "ô này có quân"
 *   4. `occupied`      — ô trống hay không
 */
function rejectionFor(state: GameState, move: Move): MoveRejection | null {
  if (state.status !== 'playing') return 'game_over'
  if (!isOnBoard(move, state.boardSize)) return 'out_of_bounds'
  if (move.player !== state.turn) return 'not_your_turn'

  const line = state.board[move.row]
  // `line` chắc chắn tồn tại vì `isOnBoard` đã chặn, nhưng `noUncheckedIndexedAccess`
  // buộc phải kiểm — và kiểm là đúng, rẻ hơn là ép kiểu.
  if (line === undefined || line[move.col] !== null) return 'occupied'

  return null
}

// ---------------------------------------------------------------------------
// Ánh xạ kết quả → trạng thái ván
// ---------------------------------------------------------------------------

/** `DetectedOutcome` → `GameStatus` (bản ghi xuống DB). */
function statusFor(outcome: DetectedOutcome): GameStatus {
  if (outcome.kind === 'continue') return 'playing'
  if (outcome.kind === 'draw') return 'draw'
  return outcome.winner === 'black' ? 'black_win' : 'white_win'
}

/** `DetectedOutcome` → `Outcome` (bản cho UI: mở hộp kết quả hay không). */
function outcomeFor(outcome: DetectedOutcome): Outcome {
  if (outcome.kind === 'continue') return 'continue'
  if (outcome.kind === 'draw') return 'draw'
  return 'win'
}

// ---------------------------------------------------------------------------
// applyMove
// ---------------------------------------------------------------------------

/**
 * Tầng thấp: áp một nước đi theo `RulesetSpec` bất kỳ, **không guard**.
 *
 * Export để `replay` dùng được với spec bất kỳ (kể cả Renju trước khi story 1-8
 * xong), và để test được nhánh `overline: 'loss'`.
 *
 * ⚠️ Tầng ứng dụng dùng `applyMove` bên dưới, không gọi hàm này trực tiếp.
 */
export function applyMoveForSpec(
  state: GameState,
  move: Move,
  spec: RulesetSpec,
): MoveResult {
  const rejection = rejectionFor(state, move)
  if (rejection !== null) return { ok: false, reason: rejection }

  // ── Đặt quân, chỉ copy HÀNG BỊ ẢNH HƯỞNG ────────────────────────────────
  // Các hàng khác giữ nguyên reference. Đây không phải tối ưu sớm: nó là hệ quả
  // tự nhiên của bàn bất biến, và cho phép React.memo bỏ qua 14/15 hàng khi
  // render. Test AC5 dùng `toBe` để khẳng định — ai đổi sang deep-clone sẽ đỏ.
  const board: Board = state.board.map((line, rowIndex) => {
    if (rowIndex !== move.row) return line
    return line.map((cell, colIndex) => (colIndex === move.col ? move.player : cell))
  })

  // ── detectOutcome SAU khi đặt quân ──────────────────────────────────────
  // `detectOutcome` giả định bàn ĐÃ có quân của `move`. Gọi trước thì nó đếm
  // thiếu một quân ⇒ mọi ván đều `continue` và không bao giờ có người thắng.
  // Đây là lỗi dễ mắc nhất khi viết hàm này.
  const detected = detectOutcomeForSpec(board, move, move.player, spec)
  const status = statusFor(detected)

  return {
    ok: true,
    state: {
      boardSize: state.boardSize,
      board,
      moves: [...state.moves, move],
      // Ván kết thúc thì KHÔNG đổi lượt — `turn` nghĩa là "ai đi tiếp", mà ván
      // xong thì không có "tiếp". Giữ nguyên tránh UI hiện "đến lượt bạn" trên
      // màn hình kết quả.
      turn: status === 'playing' ? otherPlayer(move.player) : state.turn,
      status,
    },
    outcome: outcomeFor(detected),
  }
}

/**
 * Tầng ứng dụng: áp một nước đi theo ruleset đã ship.
 *
 * `ruleset` là `ImplementedRulesetId` nên `'renju'` không truyền vào được —
 * TypeScript chặn ở mức compile, cùng cơ chế với `detectOutcome`.
 *
 * Trả `MoveResult`, **không throw**: nước đi sai là luồng bình thường (người
 * chơi chạm nhầm ô), không phải lỗi hệ thống.
 */
export function applyMove(
  state: GameState,
  move: Move,
  ruleset: ImplementedRulesetId,
): MoveResult {
  return applyMoveForSpec(state, move, RULESETS[ruleset])
}

// ---------------------------------------------------------------------------
// replay
// ---------------------------------------------------------------------------

/**
 * Dựng lại `GameState` từ `move_log`.
 *
 * ── Vì sao THROW, không trả `Result` ──────────────────────────────────────
 * Khác `applyMove`. Nước đi sai từ người chơi là chuyện thường; còn log hỏng
 * nghĩa là **dữ liệu đã ghi bị sai** — bug ở tầng ghi, migration lỗi, hoặc can
 * thiệp trực tiếp DB. Đó là lỗi hệ thống và phải nổi lên ầm ĩ.
 *
 * Nuốt lỗi sẽ tạo ra đúng loại bug tệ nhất: người chơi mở ván cũ và thấy bàn
 * cờ **khác** với ván họ đã chơi, không có thông báo gì.
 *
 * ── Vì sao nhận `boardSize` riêng ────────────────────────────────────────
 * `RulesetSpec` KHÔNG có `boardSize` — story 1-4 tách board size thành trục
 * độc lập (`BOARD_SIZES = [15, 19]`). Code mẫu cũ trong `architecture-decision.md`
 * giả định `ruleset.boardSize` tồn tại; đó là tàn dư của kiểu `Ruleset` phẳng.
 *
 * ── Người đi lấy từ đâu ──────────────────────────────────────────────────
 * Từ `state.turn`, KHÔNG từ log. Log không chứa thông tin người đi, nên nó
 * không thể diễn đạt một thứ tự lượt sai. Xem `notation.ts`.
 */
export function replay(
  moveLog: string,
  ruleset: ImplementedRulesetId,
  boardSize: BoardSize,
): GameState {
  return replayForSpec(moveLog, RULESETS[ruleset], boardSize)
}

/** Tầng thấp của `replay` — nhận spec bất kỳ. */
export function replayForSpec(
  moveLog: string,
  spec: RulesetSpec,
  boardSize: BoardSize,
): GameState {
  // Ném `MoveLogCorruptError` nếu log cụt hoặc có ký tự lạ.
  const positions = parseMoveLog(moveLog, boardSize)

  let state = initialState(boardSize)

  for (const [index, position] of positions.entries()) {
    const move: Move = { ...position, player: state.turn }
    const result = applyMoveForSpec(state, move, spec)

    if (!result.ok) {
      // Log ghi một nước mà luật từ chối ⇒ dữ liệu hỏng. Kèm chỉ số nước để
      // debug được từ log production: biết ngay nước thứ mấy hỏng.
      throw new MoveLogCorruptError(
        index,
        `nước ${encodeForMessage(position)} bị từ chối: ${result.reason}`,
      )
    }

    state = result.state
  }

  return state
}

/**
 * Mô tả toạ độ cho thông báo lỗi. Không dùng `encodeMove` vì nó throw khi toạ
 * độ ngoài bàn — mà đây chính là lúc ta cần in ra một toạ độ xấu.
 */
function encodeForMessage(pos: Position): string {
  return `(${pos.row},${pos.col})`
}

/**
 * Số nước trong một `move_log`, kiểm tra luôn tính hợp lệ của độ dài.
 *
 * Dùng cho `games.move_count` khi chỉ cần đếm, không cần dựng state.
 */
export function moveLogLength(moveLog: string): number {
  if (moveLog.length % MOVE_CHUNK_LENGTH !== 0) {
    throw new MoveLogCorruptError(
      -1,
      `độ dài ${moveLog.length} không chia hết cho ${MOVE_CHUNK_LENGTH}`,
    )
  }
  return moveLog.length / MOVE_CHUNK_LENGTH
}
