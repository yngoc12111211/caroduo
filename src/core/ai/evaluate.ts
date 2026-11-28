/**
 * Heuristic chấm điểm thế cờ — story 6-1. HÀM THUẦN, I2: chỉ import
 * `shared/types`. Không gọi engine: evaluate là ƯỚC LƯỢNG (dùng cho minimax ở
 * 6-2), còn kết thúc ván vẫn do `applyMoveForSpec` quyết (4-2, NFR-S1).
 *
 * ── Vì sao tách khỏi `choose-move.ts` ─────────────────────────────────────
 * 4-5 có `shapeScore` private, đủ cho AI 1 tầng. 6-2 cần chấm node lá và phân
 * loại threat (open four / four / blocked five) để đạt ≥90% chặn. Nếu viết
 * thêm một hàm nữa sẽ có HAI nguồn heuristic lệch nhau ⇒ tách ra đây, để
 * `choose-move` NHẬP lại (một nguồn sự thật).
 */

import type { Board, BoardSize, Player, Position } from '../../shared/types'

/** 4 hướng Gomoku: ngang, dọc, chéo \, chéo /. */
export const DIRECTIONS: ReadonlyArray<readonly [number, number]> = [
  [0, 1],
  [1, 0],
  [1, 1],
  [1, -1],
]

/** Phân loại mối đe doạ theo độ dài chuỗi + số đầu còn mở. */
export const THREAT_KIND = {
  five: 'five',
  blocked_five: 'blocked_five',
  open_four: 'open_four',
  four: 'four',
  open_three: 'open_three',
  three: 'three',
  open_two: 'open_two',
  none: 'none',
} as const

export type ThreatKind = (typeof THREAT_KIND)[keyof typeof THREAT_KIND]

/**
 * Điểm thô cho mỗi loại threat.
 *
 * `blocked_five` chỉ 50 điểm: luật VN (D2, differentiator #1) không tính 5
 * hàng mà CẢ HAI đầu bị chặn là thắng. Engine vẫn là nguồn sự thật — ở đây
 * chỉ tránh cho AI "tưởng mình thắng" rồi bỏ lỡ nước thật.
 */
export const THREAT_SCORE: Readonly<Record<ThreatKind, number>> = {
  five: 1_000_000,
  open_four: 100_000,
  four: 10_000,
  open_three: 3_000,
  three: 300,
  open_two: 100,
  blocked_five: 50,
  none: 0,
}

/**
 * Phân loại threat từ độ dài chuỗi liên tiếp và số đầu còn trống (0..2).
 * `openEnds = 2` nghĩa là CẢ HAI đầu đều là ô trống trong bàn.
 */
export function classifyThreat(length: number, openEnds: number): ThreatKind {
  if (length >= 5) return openEnds === 0 ? THREAT_KIND.blocked_five : THREAT_KIND.five
  if (length === 4) {
    if (openEnds >= 2) return THREAT_KIND.open_four
    return openEnds === 1 ? THREAT_KIND.four : THREAT_KIND.none
  }
  if (length === 3) {
    if (openEnds >= 2) return THREAT_KIND.open_three
    return openEnds === 1 ? THREAT_KIND.three : THREAT_KIND.none
  }
  if (length === 2) return openEnds >= 2 ? THREAT_KIND.open_two : THREAT_KIND.none
  return THREAT_KIND.none
}

interface LineInfo {
  readonly length: number
  readonly openEnds: number
}

/** Đếm chuỗi qua `move` theo 1 hướng, giả sử `move` đã có quân `player`. */
function lineThrough(
  board: Board,
  move: Position,
  player: Player,
  size: BoardSize,
  dr: number,
  dc: number,
): LineInfo {
  let length = 1
  let openEnds = 0

  for (const sign of [1, -1]) {
    let count = 0
    let row = move.row + dr * sign
    let col = move.col + dc * sign
    while (row >= 0 && row < size && col >= 0 && col < size) {
      if (board[row]?.[col] !== player) break
      count += 1
      row += dr * sign
      col += dc * sign
    }
    length += count
    const endRow = row
    const endCol = col
    if (
      endRow >= 0 && endRow < size && endCol >= 0 && endCol < size &&
      board[endRow]?.[endCol] === null
    ) {
      openEnds += 1
    }
  }

  return { length, openEnds }
}

/** `true` nếu ô hợp lệ và đang trống. */
export function isPlayable(board: Board, move: Position, size: BoardSize): boolean {
  if (
    !Number.isInteger(move.row) || !Number.isInteger(move.col) ||
    move.row < 0 || move.row >= size || move.col < 0 || move.col >= size
  ) return false
  return board[move.row]?.[move.col] === null
}

/** Threat CAO NHẤT trong 4 hướng qua nước đi giả định. */
export function threatAt(
  board: Board,
  move: Position,
  player: Player,
  size: BoardSize,
): ThreatKind {
  if (!isPlayable(board, move, size)) return THREAT_KIND.none
  let best: ThreatKind = THREAT_KIND.none
  let bestScore = 0
  for (const [dr, dc] of DIRECTIONS) {
    const info = lineThrough(board, move, player, size, dr, dc)
    const kind = classifyThreat(info.length, info.openEnds)
    const score = THREAT_SCORE[kind]
    if (score > bestScore) {
      bestScore = score
      best = kind
    }
  }
  return best
}

/** Center bias kinh điển — giữ từ 4-5 để không làm thay đổi hành vi cũ. */
function centerBias(move: Position, size: BoardSize): number {
  const center = (size - 1) / 2
  return 4 - Math.abs(move.row - center) - Math.abs(move.col - center)
}

/**
 * Điểm của `player` nếu đặt quân ở `move`.
 * Ô không hợp lệ/đã có quân ⇒ `-Infinity` (caller KHÔNG được chọn).
 * KHÔNG mutate board — hàm thuần (share state an toàn cho worker ở 6-3).
 */
export function evaluateMove(
  board: Board,
  move: Position,
  player: Player,
  size: BoardSize,
): number {
  if (!isPlayable(board, move, size)) return Number.NEGATIVE_INFINITY
  let score = centerBias(move, size)
  for (const [dr, dc] of DIRECTIONS) {
    const info = lineThrough(board, move, player, size, dr, dc)
    score += THREAT_SCORE[classifyThreat(info.length, info.openEnds)]
  }
  return score
}

/**
 * Ưu tiên một nước đi: tấn công của mình + chặn đối thủ (hệ số 0.9).
 *
 * Hệ số 0.9 có ý nghĩa: five của mình (1M) > five đối thủ (900k) ⇒ vẫn thắng
 * ngay được ưu tiên; nhưng open_four đối thủ (90k) > open_three mình (3k)
 * ⇒ chặn 4 đúng (F-12 AC3). `chooseMove` vẫn kiểm thắng/chặn bằng engine
 * trước khi dùng hàm này để xếp hạng các nước còn lại.
 */
export function movePriority(
  board: Board,
  move: Position,
  me: Player,
  size: BoardSize,
  opponentWeight = 0.9,
): number {
  const mine = evaluateMove(board, move, me, size)
  if (mine === Number.NEGATIVE_INFINITY) return mine
  return mine + opponentWeight * evaluateMove(board, move, me === 'black' ? 'white' : 'black', size)
}

/**
 * Chấm cả thế cờ ở góc nhìn `me` — dùng cho node lá minimax (6-2).
 * Cộng điểm quân mình, trừ 0.9× điểm quân đối thủ trên TẤT CẢ ô trống.
 * Không gọi engine, không mutate, deterministic.
 */
export function evaluateBoard(
  board: Board,
  me: Player,
  size: BoardSize,
  opponentWeight = 0.9,
): number {
  const opponent = me === 'black' ? 'white' : 'black'
  let score = 0
  for (let row = 0; row < size; row += 1) {
    for (let col = 0; col < size; col += 1) {
      const move = { row, col }
      if (board[row]?.[col] !== null) continue
      score += evaluateMove(board, move, me, size)
      score -= opponentWeight * evaluateMove(board, move, opponent, size)
    }
  }
  return score
}
