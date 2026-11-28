/**
 * Phát hiện kết quả sau một nước đi — R1–R8 của PRD §8.0.
 *
 * ── Phạm vi ───────────────────────────────────────────────────────────────
 * File này trả lời DUY NHẤT một câu: "sau nước đi vừa rồi, ván tiếp tục, ai
 * thắng, hay hòa?". Không kiểm tra lượt, không kiểm tra ô đã có quân — đó là
 * việc của `applyMove` (story 1-6). Tách như vậy để hàm này thuần và test được
 * mà không cần dựng cả một ván.
 *
 * ── Nguyên tắc hiệu năng ──────────────────────────────────────────────────
 * Một nước đi chỉ có thể tạo chuỗi mới trên 4 đường đi qua nó (hàng, cột, hai
 * đường chéo). Không cần quét cả bàn — nên chi phí KHÔNG phụ thuộc kích thước
 * bàn. Đây là điều kiện để đạt NFR-P4 (< 5ms @ 19×19) kể cả khi bàn gần đầy.
 *
 * ── Ranh giới I2 ──────────────────────────────────────────────────────────
 * Chỉ import `type` từ `../../shared/types`, và giá trị từ `./rulesets`. Hàm
 * thuần: không throw, không I/O, không phụ thuộc thời gian.
 */

import { otherPlayer, type Board, type Cell, type Player, type Position } from '../../shared/types'
import type { DetectedOutcome, EndCondition, LineWinRule, RulesetSpec } from './types'
import { RULESETS, winRuleFor } from './rulesets'
import type { ImplementedRulesetId } from './rulesets'

// ---------------------------------------------------------------------------
// Hình học bàn cờ
// ---------------------------------------------------------------------------

/**
 * Bốn hướng cần kiểm tra. Chỉ cần bốn, không tám: mỗi hướng đã bao gồm cả
 * chiều ngược lại vì ta đếm về hai phía từ nước đi.
 *
 *   [0, 1]  hàng ngang
 *   [1, 0]  cột dọc
 *   [1, 1]  chéo xuống-phải
 *   [1, -1] chéo xuống-trái
 */
const DIRECTIONS = [
  [0, 1],
  [1, 0],
  [1, 1],
  [1, -1],
] as const

/**
 * Đọc một ô, phân biệt ba trạng thái.
 *
 * ── Vì sao `undefined` chứ không gộp vào `null` ───────────────────────────
 *   `undefined` → ngoài bàn  ⇒ BỊ CHẶN (không thể đặt quân vào đó)
 *   `null`      → ô trống    ⇒ KHÔNG bị chặn
 *   `'black'`   → có quân    ⇒ BỊ CHẶN
 *
 * Gộp ngoài-bàn vào "trống" sẽ khiến `|XXXXX|` trên bàn hẹp thành "hai đầu
 * trống" — sai. Biên bàn là chặn, và điều đó quyết định VN có thắng hay không.
 */
function cellAt(board: Board, row: number, col: number): Cell | undefined {
  const line = board[row]
  if (line === undefined) return undefined
  return line[col]
}

/**
 * Đoạn liền mạch chứa `pos` theo hướng `dir`, gồm cả hai phía.
 *
 * Trả về toạ độ hai đầu (bao gồm) và độ dài. Không cấp phát mảng — chỉ chạy
 * chỉ số, vì hàm này được gọi tối đa 4 lần mỗi nước đi.
 */
interface Run {
  readonly startRow: number
  readonly startCol: number
  readonly endRow: number
  readonly endCol: number
  readonly length: number
}

/** Đếm chuỗi quân liền mạch của `player` đi qua `pos` theo hướng `dir`. */
function runThrough(
  board: Board,
  row: number,
  col: number,
  dRow: number,
  dCol: number,
  player: Player,
): Run {
  // Lùi về đầu chuỗi.
  let startRow = row
  let startCol = col
  while (cellAt(board, startRow - dRow, startCol - dCol) === player) {
    startRow -= dRow
    startCol -= dCol
  }

  // Tiến tới cuối chuỗi.
  let endRow = row
  let endCol = col
  while (cellAt(board, endRow + dRow, endCol + dCol) === player) {
    endRow += dRow
    endCol += dCol
  }

  const length = Math.max(Math.abs(endRow - startRow), Math.abs(endCol - startCol)) + 1

  return { startRow, startCol, endRow, endCol, length }
}

/**
 * Trạng thái hai đầu của một đoạn `[start..end]` theo hướng `dir`.
 *
 * ── "Bị chặn" nghĩa là gì ─────────────────────────────────────────────────
 * Ô ngay ngoài đoạn mà **không phải ô trống** — tức là có quân (của BẤT KỲ bên
 * nào, kể cả quân mình) hoặc nằm ngoài bàn.
 *
 * Quân mình cũng tính là chặn. Đây không phải chi tiết vụn: với `OXXXXXXO`,
 * mọi đoạn con 5 đều có ít nhất một đầu là quân mình. Nếu coi quân mình là
 * "không chặn" thì mọi đoạn thành chặn-1-đầu ⇒ VN báo THẮNG — trái với R4
 * ("chặn hai đầu không thắng"). Đã kiểm chứng bằng test AC4.
 */
function endsOf(
  board: Board,
  startRow: number,
  startCol: number,
  endRow: number,
  endCol: number,
  dRow: number,
  dCol: number,
): EndCondition {
  const before = cellAt(board, startRow - dRow, startCol - dCol)
  const after = cellAt(board, endRow + dRow, endCol + dCol)

  // `null` là ô trống duy nhất ⇒ không bị chặn. `undefined` (ngoài bàn) bị chặn.
  const openBefore = before === null
  const openAfter = after === null

  return {
    open: openBefore && openAfter,
    oneBlocked: openBefore !== openAfter,
    bothBlocked: !openBefore && !openAfter,
  }
}

// ---------------------------------------------------------------------------
// Ánh xạ trạng thái đầu → thắng / không thắng
// ---------------------------------------------------------------------------

/** Kết quả đánh giá MỘT đường. */
type LineVerdict = 'win' | 'loss' | 'no-win'

/**
 * Đoạn đủ độ dài thì có thắng không, theo `EndCondition` của ruleset.
 *
 * Ánh xạ 1-1 với R1/R2/R3:
 *   `ends.open`        → R1 (hai đầu trống)
 *   `ends.oneBlocked`  → R2 (một đầu bị chặn) ← khác biệt cốt lõi của VN
 *   `ends.bothBlocked` → R3 (hai đầu bị chặn) ← "luật chặn hai đầu"
 */
function verdictForEnds(ends: EndCondition, rule: LineWinRule): LineVerdict {
  if (ends.open && rule.ends.open) return 'win'
  if (ends.oneBlocked && rule.ends.oneBlocked) return 'win'
  if (ends.bothBlocked && rule.ends.bothBlocked) return 'win'
  return 'no-win'
}

// ---------------------------------------------------------------------------
// Ba trục: length / overline / scan
// ---------------------------------------------------------------------------

/**
 * Đánh giá một chuỗi liền mạch theo ba trục của `LineWinRule`.
 *
 * ── Bảng quyết định ───────────────────────────────────────────────────────
 * Đọc từ trên xuống, dòng đầu khớp là kết quả:
 *
 *   1. `len <  length`                                     → no-win
 *   2. `len == length`                                     → theo `ends`
 *   3. `len >  length` ∧ `overline = 'wins'`                → win
 *   4. `len >  length` ∧ `overline = 'loss'`                → loss
 *   5. `len >  length` ∧ `overline = 'no-win'` ∧ whole-run  → no-win
 *   6. `len >  length` ∧ `overline = 'no-win'` ∧ subsegment → duyệt đoạn con
 */
function evaluateRun(
  board: Board,
  run: Run,
  dRow: number,
  dCol: number,
  rule: LineWinRule,
): LineVerdict {
  const { length, overline, scan, ends: allowedEnds } = rule

  // 1. Chưa đủ dài.
  if (run.length < length) return 'no-win'

  // 2. Đúng độ dài — đánh giá hai đầu của chính chuỗi này.
  if (run.length === length) {
    const ends = endsOf(board, run.startRow, run.startCol, run.endRow, run.endCol, dRow, dCol)
    return verdictForEnds(ends, rule)
  }

  // 3. Overline mà ruleset cho thắng.
  if (overline === 'wins') return 'win'

  // 4. Overline mà ruleset phạt thua ngay (Renju-Đen).
  if (overline === 'loss') return 'loss'

  // 5. Overline không thắng và chỉ xét chuỗi dài nhất ⇒ không thắng.
  if (scan === 'whole-run') return 'no-win'

  // 6. Overline không thắng NHƯNG phải duyệt mọi đoạn con dài `length`.
  return scanSubsegments(board, run, dRow, dCol, length, rule)
}

/**
 * Duyệt mọi đoạn con dài `length` trong chuỗi dài hơn, trả về đoạn nào thắng.
 *
 * Đây là luật VN cho `_XXXXXX_` (R4 + R2): chuỗi 6 không tự thắng, nhưng chứa
 * đoạn 5 chỉ bị chặn một đầu ⇒ thắng theo đoạn đó.
 *
 * ── Vì sao không cần xét "đoạn dài nhất" ──────────────────────────────────
 * Với `no-win`, mọi đoạn con đều được xét; chỉ cần MỘT đoạn thắng là đủ (R6
 * double threat áp dụng tương tự). Không có trường hợp "đoạn này thắng nhưng
 * đoạn khác lại phủ định" — vì mỗi đoạn được đánh giá độc lập theo R1/R2/R3.
 */
function scanSubsegments(
  board: Board,
  run: Run,
  dRow: number,
  dCol: number,
  length: number,
  rule: LineWinRule,
): LineVerdict {
  const total = run.length

  // Số đoạn con dài `length` trong chuỗi dài `total`.
  const windows = total - length + 1

  for (let offset = 0; offset < windows; offset += 1) {
    const startRow = run.startRow + dRow * offset
    const startCol = run.startCol + dCol * offset
    const endRow = startRow + dRow * (length - 1)
    const endCol = startCol + dCol * (length - 1)

    const ends = endsOf(board, startRow, startCol, endRow, endCol, dRow, dCol)
    if (verdictForEnds(ends, rule) === 'win') return 'win'
  }

  return 'no-win'
}

// ---------------------------------------------------------------------------
// Đánh giá toàn bộ nước đi
// ---------------------------------------------------------------------------

/**
 * Kết quả đánh giá một nước đi, trước khi ánh xạ sang `DetectedOutcome`.
 *
 * Tách khỏi `DetectedOutcome` vì `'loss'` cần biết AI thua để đảo người thắng,
 * còn `DetectedOutcome` chỉ nói ai thắng.
 */
type MoveVerdict = 'win' | 'loss' | 'no-win'

/**
 * Đánh giá một nước đi theo một spec luật bất kỳ.
 *
 * ── Vì sao xét HẾT 4 hướng rồi mới quyết ──────────────────────────────────
 * Không được dừng ở kết quả đầu tiên. Với Renju, một nước đi có thể đồng thời
 * tạo 5 ở hàng ngang (thắng) và 6 ở cột dọc (Đen ⇒ thua ngay). RIF quy định
 * nước cấm thua — nên `loss` phải thắng `win` khi gộp. Nếu dừng sớm ở hướng
 * ngang, engine báo thắng và người chơi được lợi từ nước đi phạm luật.
 *
 * Ở v1 chưa có ruleset nào dùng `'loss'` (Renju ở v1.1), nhưng viết đúng ngay
 * từ đầu rẻ hơn sửa sau — và nhánh này ĐƯỢC TEST bằng spec giả (AC8).
 */
function verdictOfMove(board: Board, move: Position, player: Player, spec: RulesetSpec): MoveVerdict {
  const rule = player === 'black' ? spec.black : spec.white

  let sawWin = false

  for (const [dRow, dCol] of DIRECTIONS) {
    const run = runThrough(board, move.row, move.col, dRow, dCol, player)
    const verdict = evaluateRun(board, run, dRow, dCol, rule)

    // `loss` thắng tuyệt đối — không cần xét tiếp.
    if (verdict === 'loss') return 'loss'
    if (verdict === 'win') sawWin = true
  }

  return sawWin ? 'win' : 'no-win'
}

/**
 * Bàn đã đầy chưa (R5).
 *
 * Dùng `every` để thoát ngay ở ô trống đầu tiên — trên bàn thật gần như luôn
 * thoát sau vài ô. Chỉ khi bàn thật sự đầy mới quét hết 361 ô, và đó là trường
 * hợp hiếm (một lần mỗi ván, ở nước cuối).
 */
function isBoardFull(board: Board): boolean {
  return board.every((line) => line.every((cell) => cell !== null))
}

/**
 * Tầng thấp: đánh giá theo một `RulesetSpec` bất kỳ.
 *
 * Export riêng để:
 *   1. Test được nhánh `overline: 'loss'` mà chưa cần implement Renju.
 *   2. Story 1-8 (Renju) chỉ cần bật `implemented: true` — logic đã sẵn.
 *
 * ⚠️ Tầng ứng dụng KHÔNG được gọi hàm này trực tiếp: nó không có guard, nên
 * có thể chạy với ruleset chưa implement và trả kết quả sai một cách im lặng.
 * Dùng `detectOutcome` bên dưới.
 */
export function detectOutcomeForSpec(
  board: Board,
  move: Position,
  player: Player,
  spec: RulesetSpec,
): DetectedOutcome {
  const verdict = verdictOfMove(board, move, player, spec)

  if (verdict === 'loss') {
    // Người đi nước này THUA ⇒ đối phương thắng.
    return { kind: 'win', winner: otherPlayer(player) }
  }

  if (verdict === 'win') {
    return { kind: 'win', winner: player }
  }

  // R5 — không ai thắng và bàn đầy.
  if (isBoardFull(board)) return { kind: 'draw' }

  return { kind: 'continue' }
}

/**
 * Các ô tạo nên chuỗi thắng của `player` đi qua `move` — để highlight ở UI
 * replay (story 7-4). Trả `[]` nếu nước này không phải nước thắng.
 *
 * ── Vì sao nằm ở ĐÂY, không ở `server/repo` ───────────────────────────────
 * "Ô nào là ô thắng" phụ thuộc `length` / `overline` / `scan` của từng ruleset
 * (VN `_XXXXXX_` thắng theo đoạn con 5; Standard cùng thế cờ KHÔNG thắng).
 * Viết lại phép chọn đoạn ở tầng repo là chép luật lần thứ hai — hai bản sẽ
 * lệch nhau, và bản ở repo sẽ không có test của engine. Dùng lại `evaluateRun`
 * và `endsOf` bảo đảm UI highlight đúng chuỗi mà engine đã phán thắng.
 *
 * ── Độ dài kết quả ────────────────────────────────────────────────────────
 * Thường là 5. Với Free-style, `_XXXXXX_` thắng bằng cả chuỗi 6 ⇒ trả 6 ô —
 * highlight đúng cái người chơi nhìn thấy, không cắt bớt cho tròn số.
 *
 * ── Renju 'loss' ──────────────────────────────────────────────────────────
 * Nước đi overline của Đen Renju là THUA, nên không có "chuỗi thắng" của người
 * đi. Trả `[]`: UI không highlight gì. Renju chưa ship ở v1 nên nhánh này chỉ
 * để hàm không nói dối nếu v1.1 bật nó lên.
 */
export function winningSegment(
  board: Board,
  move: Position,
  player: Player,
  spec: RulesetSpec,
): Position[] {
  const rule = winRuleFor(spec, player)

  for (const [dRow, dCol] of DIRECTIONS) {
    const run = runThrough(board, move.row, move.col, dRow, dCol, player)
    if (evaluateRun(board, run, dRow, dCol, rule) !== 'win') continue

    // Đúng độ dài, hoặc overline được tính thắng ⇒ cả chuỗi là chuỗi thắng.
    if (run.length === rule.length || rule.overline === 'wins') {
      return cellsOfRun(run)
    }

    // `five-subsegment`: chuỗi dài hơn nhưng một đoạn con 5 thắng (luật VN).
    const windows = run.length - rule.length + 1
    for (let offset = 0; offset < windows; offset += 1) {
      const startRow = run.startRow + dRow * offset
      const startCol = run.startCol + dCol * offset
      const endRow = startRow + dRow * (rule.length - 1)
      const endCol = startCol + dCol * (rule.length - 1)
      if (verdictForEnds(endsOf(board, startRow, startCol, endRow, endCol, dRow, dCol), rule) === 'win') {
        return Array.from({ length: rule.length }, (_, i) => ({
          row: startRow + dRow * i,
          col: startCol + dCol * i,
        }))
      }
    }
  }

  return []
}

/** Mọi ô của một `Run`, theo thứ tự từ đầu chuỗi. */
function cellsOfRun(run: Run): Position[] {
  const dRow = Math.sign(run.endRow - run.startRow)
  const dCol = Math.sign(run.endCol - run.startCol)
  return Array.from({ length: run.length }, (_, i) => ({
    row: run.startRow + dRow * i,
    col: run.startCol + dCol * i,
  }))
}

/**
 * Tầng ứng dụng: đánh giá nước đi vừa rồi theo ruleset đã ship.
 *
 * `ruleset` là `ImplementedRulesetId` nên `'renju'`/`'swap2'` không truyền vào
 * được — TypeScript chặn ở mức compile (AC8). Đây là lý do story 1-4 phải làm
 * guard thành type predicate chứ không phải `boolean` trần.
 *
 * @param board  bàn SAU khi đã đặt quân của `move`
 * @param move   nước đi vừa thực hiện
 * @param player bên vừa đi
 */
export function detectOutcome(
  board: Board,
  move: Position,
  player: Player,
  ruleset: ImplementedRulesetId,
): DetectedOutcome {
  return detectOutcomeForSpec(board, move, player, RULESETS[ruleset])
}
