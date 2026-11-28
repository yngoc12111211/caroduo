/**
 * Minimax + alpha-beta — story 6-2. HÀM THUẦN, I2: chỉ import `core/rules`,
 * `core/ai/evaluate` và `shared`. Không worker_threads ở tầng này (6-3 lo).
 *
 * ── Chiến lược 3 tầng ──────────────────────────────────────────────────────
 *  1. THẮNG NGAY / CHẶN NGAY qua ENGINE (D2) — đảm bảo F-12 AC3/AC4 ≥90%
 *     độc lập độ sâu. Engine là nguồn sự thật (NFR-S1); evaluate chỉ ước lượng.
 *  2. ALPHA-BETA depth 2 (D3) trên top-10 nước theo `movePriority` để chọn
 *     nước phát triển/chặn dài hạn (tạo open_four từ open_three…).
 *  3. Tie-break bằng `movePriority` + rng injectable (D4).
 *
 * `maxNodes` hard-cap để NFR-P5 (<1s) không bị vượt dù bàn đặc; với cấu hình
 * mặc định (depth 2, top-10) số node thực tế ~100, nhanh hơn ngưỡng 800ms rất
 * nhiều. `rng` injectable để test deterministic, không dùng Math.random ngầm.
 */

import { applyMoveForSpec } from '../rules/engine'
import { RULESETS, type ImplementedRulesetId } from '../rules/rulesets'
import {
  evaluateBoard,
  evaluateMove,
  movePriority,
} from './evaluate'
import {
  otherPlayer,
  type Board,
  type BoardSize,
  type GameState,
  type Player,
  type Position,
} from '../../shared/types'

/** Cấu hình tìm kiếm — mọi thông số đều injectable để test. */
export interface MinimaxOptions {
  readonly ruleset?: ImplementedRulesetId
  /** Độ sâu cây (mặc định 2). */
  readonly depth?: number
  /** Giới hạn số node evaluate — hard cap (mặc định 6_000). */
  readonly maxNodes?: number
  /** Số ứng viên tối đa mỗi node (mặc định 10). */
  readonly candidateLimit?: number
  /** RNG ∈ [0,1) để phá tie. */
  readonly rng?: () => number
}

export interface MinimaxResult {
  readonly move: Position | null
  /** Số node đã evaluate — để test hard-cap & đo benchmark. */
  readonly nodes: number
}

const DEFAULT_DEPTH = 2
const DEFAULT_MAX_NODES = 6_000
const DEFAULT_CANDIDATE_LIMIT = 10

export { DEFAULT_DEPTH, DEFAULT_MAX_NODES, DEFAULT_CANDIDATE_LIMIT }

function emptyCells(state: GameState): Position[] {
  const cells: Position[] = []
  for (let row = 0; row < state.boardSize; row += 1) {
    for (let col = 0; col < state.boardSize; col += 1) {
      if (state.board[row]?.[col] === null) cells.push({ row, col })
    }
  }
  return cells
}

/**
 * Ô trống NẰM GẦN quân đã có (bán kính 2) — tối ưu kinh điển Gomoku.
 *
 * Nước đi ở xa mọi quân gần như luôn vô nghĩa; loại chúng giảm số ứng viên từ
 * ~225 xuống ~40 ở trung cuộc, giảm mạnh chi phí `evaluateBoard` ở node lá.
 * Bán kính 2 (không phải 1) để không bỏ lỡ nước "nhảy" tạo threat kép.
 *
 * Trả `null` khi bàn TRỐNG — caller xử lý riêng (đi trung tâm).
 */
function nearbyEmptyCells(board: Board, size: BoardSize, radius = 2): Position[] | null {
  let hasStone = false
  const near = new Set<number>()
  for (let row = 0; row < size; row += 1) {
    for (let col = 0; col < size; col += 1) {
      if (board[row]?.[col] === null) continue
      hasStone = true
      for (let dr = -radius; dr <= radius; dr += 1) {
        for (let dc = -radius; dc <= radius; dc += 1) {
          const r = row + dr
          const c = col + dc
          if (r < 0 || r >= size || c < 0 || c >= size) continue
          if (board[r]?.[c] === null) near.add(r * size + c)
        }
      }
    }
  }
  if (!hasStone) return null
  return [...near].map((key) => ({ row: Math.floor(key / size), col: key % size }))
}

/** Ô trung tâm — nước khai cuộc tốt nhất, tránh dựng cây cho bàn trống. */
function centerMove(size: BoardSize): Position {
  const center = Math.floor((size - 1) / 2)
  return { row: center, col: center }
}

/** Giả sử đã có quân `player` ở `move` — engine chặn nếu `move.player ≠ turn`. */
function wouldWin(
  state: GameState,
  move: Position,
  player: Player,
  ruleset: ImplementedRulesetId,
): boolean {
  const simulated: GameState = { ...state, turn: player }
  const result = applyMoveForSpec(simulated, { ...move, player }, RULESETS[ruleset])
  return result.ok && result.outcome === 'win'
}

function place(board: Board, move: Position, player: Player): Board {
  // Copy CHỈ hàng bị ảnh hưởng — nhất quán với engine (I2, không mutate).
  return board.map((line, rowIndex) =>
    rowIndex === move.row
      ? line.map((cell, colIndex) => (colIndex === move.col ? player : cell))
      : line,
  )
}

interface Counter {
  value: number
}

/**
 * Top-N ô trống theo `movePriority` — export cho 6-5 `calibratedMove` dùng chung
 * để lấy danh sách ứng viên khi cần "blunder" có kiểm soát.
 * KHÔNG mutate board; cùng input + cùng rng ⇒ cùng output.
 */
export function candidateMoves(
  board: Board,
  cells: readonly Position[],
  me: Player,
  size: BoardSize,
  limit = DEFAULT_CANDIDATE_LIMIT,
  rng: () => number = Math.random,
): Position[] {
  return orderedCandidates(board, cells, me, size, limit, rng)
}

/** Top-N ô trống theo `movePriority` (tấn công + chặn). */
function orderedCandidates(
  board: Board,
  cells: readonly Position[],
  me: Player,
  size: BoardSize,
  limit: number,
  rng: () => number,
): Position[] {
  const scored = cells.map((cell) => ({
    cell,
    score: movePriority(board, cell, me, size) + rng() * 0.001,
  }))
  scored.sort((a, b) => b.score - a.score)
  return scored.slice(0, limit).map((entry) => entry.cell)
}

/**
 * Alpha-beta. Trả điểm từ góc nhìn `me` (dương = me tốt).
 * `counter` đếm mỗi lần chạm node lá để hard-cap.
 */
function search(
  board: Board,
  cells: readonly Position[],
  depth: number,
  alpha: number,
  beta: number,
  maximizing: boolean,
  me: Player,
  opponent: Player,
  size: BoardSize,
  ruleset: ImplementedRulesetId,
  limit: number,
  maxNodes: number,
  counter: Counter,
  rng: () => number,
): number {
  if (depth === 0 || cells.length === 0 || counter.value >= maxNodes) {
    counter.value += 1
    return evaluateBoard(board, me, size)
  }

  const player = maximizing ? me : opponent
  const candidates = orderedCandidates(board, cells, player, size, limit, rng)
  let best = maximizing ? Number.NEGATIVE_INFINITY : Number.POSITIVE_INFINITY

  for (const cell of candidates) {
    if (counter.value >= maxNodes) break
    const spec = RULESETS[ruleset]
    const simulated: GameState = {
      boardSize: size,
      board,
      moves: [],
      turn: player,
      status: 'playing',
    }
    const result = applyMoveForSpec(simulated, { ...cell, player }, spec)
    const nextCells = cells.filter((c) => c.row !== cell.row || c.col !== cell.col)

    let value: number
    if (result.ok && result.outcome === 'win') {
      // Engine xác nhận thắng — không cần đi sâu; +1M đủ lớn để áp đảo heuristic.
      value = maximizing ? 1_000_000 : -1_000_000
    } else if (result.ok && result.outcome === 'draw') {
      value = 0
    } else {
      value = search(
        place(board, cell, player),
        nextCells,
        depth - 1,
        alpha,
        beta,
        !maximizing,
        me,
        opponent,
        size,
        ruleset,
        limit,
        maxNodes,
        counter,
        rng,
      )
    }

    if (maximizing) {
      best = Math.max(best, value)
      alpha = Math.max(alpha, best)
    } else {
      best = Math.min(best, value)
      beta = Math.min(beta, best)
    }
    if (beta <= alpha) break // alpha-beta prune
  }

  return best
}

/**
 * Chọn nước cho `state.turn`. Trả `null` khi ván kết thúc/bàn đầy.
 * KHÔNG mutate `state` hay `state.board` (I2).
 */
export function minimaxMove(
  state: GameState,
  options: MinimaxOptions = {},
): MinimaxResult {
  const ruleset = options.ruleset ?? 'vn'
  const depth = options.depth ?? DEFAULT_DEPTH
  const maxNodes = options.maxNodes ?? DEFAULT_MAX_NODES
  const limit = options.candidateLimit ?? DEFAULT_CANDIDATE_LIMIT
  const rng = options.rng ?? Math.random
  const counter: Counter = { value: 0 }

  if (state.status !== 'playing') return { move: null, nodes: 0 }
  const allEmpty = emptyCells(state)
  if (allEmpty.length === 0) return { move: null, nodes: 0 }

  // Bàn trống ⇒ trung tâm. Không dựng cây cho 225 ứng viên vô nghĩa.
  const nearby = nearbyEmptyCells(state.board, state.boardSize)
  if (nearby === null) return { move: centerMove(state.boardSize), nodes: 0 }

  const me = state.turn
  const opponent = otherPlayer(me)

  // 1&2. Thắng/chặn ngay xét TẤT CẢ ô trống — đúng tuyệt đối (F-12 AC3/AC4).
  // Chỉ tốn ~225 applyMove, rẻ hơn nhiều so với rủi ro bỏ lỡ nước thắng.
  const winning = allEmpty.filter((cell) => wouldWin(state, cell, me, ruleset))
  if (winning.length > 0) {
    return { move: winning[Math.floor(rng() * winning.length) % winning.length] ?? null, nodes: 0 }
  }

  const blocking = allEmpty.filter((cell) => wouldWin(state, cell, opponent, ruleset))
  if (blocking.length > 0) {
    return { move: blocking[Math.floor(rng() * blocking.length) % blocking.length] ?? null, nodes: 0 }
  }

  // 3. Cây tìm kiếm chỉ trên ô GẦN quân đã có (tối ưu, không đổi chất lượng).
  const cells = nearby

  // 3. Alpha-beta + tie-break bằng movePriority (D3/D4).
  const candidates = orderedCandidates(state.board, cells, me, state.boardSize, limit, rng)
  let bestScore = Number.NEGATIVE_INFINITY
  let bestMove: Position | null = null
  let bestPriority = Number.NEGATIVE_INFINITY

  for (const cell of candidates) {
    if (counter.value >= maxNodes) break
    const remaining = cells.filter((c) => c.row !== cell.row || c.col !== cell.col)
    const spec = RULESETS[ruleset]
    const simulated: GameState = { ...state, turn: me }
    const result = applyMoveForSpec(simulated, { ...cell, player: me }, spec)
    let value: number
    if (result.ok && result.outcome === 'win') {
      value = 1_000_000
    } else if (result.ok && result.outcome === 'draw') {
      value = 0
    } else {
      value = search(
        place(state.board, cell, me),
        remaining,
        Math.max(0, depth - 1),
        Number.NEGATIVE_INFINITY,
        Number.POSITIVE_INFINITY,
        false,
        me,
        opponent,
        state.boardSize,
        ruleset,
        limit,
        maxNodes,
        counter,
        rng,
      )
    }
    const priority = evaluateMove(state.board, cell, me, state.boardSize) + rng() * 0.001
    if (
      value > bestScore ||
      (value === bestScore && priority > bestPriority)
    ) {
      bestScore = value
      bestPriority = priority
      bestMove = cell
    }
  }

  return { move: bestMove, nodes: counter.value }
}
