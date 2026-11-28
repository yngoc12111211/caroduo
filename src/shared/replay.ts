/**
 * Dữ liệu replay gửi từ SERVER xuống client — story 7-4.
 *
 * ── Tại sao không gửi `GameState[]` ────────────────────────────────────────
 * Một ván 19×19 đầy 361 nước; mỗi `GameState` chứa 361 ô ⇒ ~130k ô (~600KB
 * JSON). Quá nặng cho mobile. Thay đó server gửi:
 *   - `moves`: 361 phần tử × { row, col, player } (~8KB)
 *   - `winningCells`: tối đa 5 ô thắng
 *   - `boardSize`, `status`
 * Client dựng bàn tại nước k bằng cách đặt `moves[0..k]` — đây KHÔNG phải
 * replay luật (I1 cấm client import core), chỉ là dựng lại bàn từ dữ liệu đã
 * được server validate bằng `replay()`.
 *
 * File này KHÔNG import `core/` — chỉ `shared/types`.
 */

import type { Board, Cell, GameStatus, Move, Player, Position } from './types'

/** Toạ độ ô thắng kèm màu quân — để highlight đúng cả khi tua lui. */
export interface WinningCell extends Position {
  readonly player: Player
}

export interface ReplayData {
  readonly code: string
  readonly boardSize: 15 | 19
  readonly status: GameStatus
  readonly moves: ReadonlyArray<Move>
  /** Ô trong chuỗi thắng; rỗng nếu ván hòa/bỏ cuộc. */
  readonly winningCells: ReadonlyArray<WinningCell>
}

/**
 * Dựng bàn tại thời điểm `moveCount` nước đầu. Thuần, không luật, không I/O.
 *
 * `moveCount` được clamp về [0, moves.length] — không throw: giá trị tới từ
 * query string (`?move=...`) do người dùng sửa, phải graceful.
 */
export function boardAt(data: ReplayData, moveCount: number): Board {
  const count = clampMove(data, moveCount)
  const board: Cell[][] = Array.from({ length: data.boardSize }, () =>
    Array.from({ length: data.boardSize }, (): Cell => null),
  )
  for (let i = 0; i < count; i += 1) {
    const move = data.moves[i]
    if (move === undefined) continue
    const row = board[move.row]
    if (row === undefined) continue
    row[move.col] = move.player
  }
  return board
}

/** Nước cuối đã đặt tại thời điểm `moveCount` — để vẽ vòng tròn. */
export function lastMoveAt(data: ReplayData, moveCount: number): Position | null {
  const count = clampMove(data, moveCount)
  if (count <= 0) return null
  const move = data.moves[count - 1]
  // Trả `{row, col}` chứ KHÔNG trả `move`: `Move` có thêm `player`, và mọi so
  // sánh `toEqual({row, col})` của caller sẽ fail vì thuộc tính thừa.
  return move === undefined ? null : { row: move.row, col: move.col }
}

/**
 * Ô thắng chỉ nên highlight sau khi đã phát tới nước cuối.
 * Nếu tua lui, người chơi đang xem "diễn biến" — hiện chuỗi thắng từ sớm làm
 * mất ý nghĩa của việc tua.
 */
export function visibleWinningCells(
  data: ReplayData,
  moveCount: number,
): ReadonlyArray<WinningCell> {
  if (clampMove(data, moveCount) < data.moves.length) return []
  return data.winningCells
}

/**
 * Đọc `?move=` thành số nguyên. Trả `null` khi không có / không hợp lệ để
 * trang biết "không có ý định tua" và mặc định về nước cuối.
 *
 * Nhận cả `''` (query `?move=`) ⇒ `null`. Số âm giữ nguyên dấu để `clampMove`
 * xử lý — `parseInt('-3')` là `-3`, không phải `NaN`.
 */
export function parseMoveParam(raw: string | undefined | null): number | null {
  if (raw === undefined || raw === null) return null
  const trimmed = raw.trim()
  if (trimmed === '') return null
  if (!/^-?\d+$/.test(trimmed)) return null
  const value = Number.parseInt(trimmed, 10)
  return Number.isSafeInteger(value) ? value : null
}

/** Kẹp chỉ số nước về `[0, moves.length]`. `NaN` ⇒ 0. */
export function clampMove(data: ReplayData, moveCount: number): number {
  if (!Number.isFinite(moveCount)) return 0
  return Math.max(0, Math.min(Math.trunc(moveCount), data.moves.length))
}
