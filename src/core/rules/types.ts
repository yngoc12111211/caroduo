/**
 * Kiểu dữ liệu của engine luật.
 *
 * ── Ranh giới I2 ──────────────────────────────────────────────────────────
 * File này CHỈ được import `type` từ `../../shared/types`. Không React, không
 * DB, không `node:*`. Lý do: engine phải chạy được trong `worker_threads`
 * (Gap G3), trong test thuần, và trong Next.js build — nếu kéo `pg` vào đây
 * thì cả ba đều hỏng.
 *
 * ── Vì sao kiểu nằm ở đây chứ không ở `shared/` ───────────────────────────
 * `shared/` là từ vựng mà CLIENT cũng cần (hiển thị bàn, hiện kết quả). Nhưng
 * `RulesetSpec` là chi tiết triển khai của engine — client không cần biết
 * "chuỗi 6 quân thì sao". Đặt ở `core/` giữ `shared/` nhỏ, và giữ được
 * invariant I1 (`client/` ↛ `core/rules`) có ý nghĩa thật: client **không
 * được** tự quyết định ai thắng.
 */

import type { GameState, Outcome, Player } from '../../shared/types'

// ---------------------------------------------------------------------------
// Danh mục luật — 2 trục độc lập
// ---------------------------------------------------------------------------

/**
 * Trục A — điều kiện thắng + nước cấm.
 *
 * Thứ tự khai báo khớp `CHECK (rule_set IN (...))` của `rooms` và `games`
 * trong `db/migrations/001_init.sql`.
 */
export type RulesetId = 'vn' | 'freestyle' | 'standard' | 'renju'

/**
 * Trục B — giao thức khai cuộc.
 *
 * Tách khỏi trục A vì Swap2 là **cách bắt đầu ván**, không phải điều kiện
 * thắng: nó kết hợp được với bất kỳ ruleset nào ("Swap2 + Renju" là hợp lệ).
 * Nếu nhét chung vào một enum phẳng thì tổ hợp đó không biểu diễn được.
 *
 * Thứ tự khớp `CHECK (opening_rule IN (...))`.
 */
export type OpeningRuleId = 'none' | 'swap2'

// ---------------------------------------------------------------------------
// Điều kiện thắng trên một đường
// ---------------------------------------------------------------------------

/**
 * Xử lý khi có chuỗi dài hơn `length` (overline).
 *
 * ── Vì sao BA trạng thái, không phải boolean ──────────────────────────────
 * `overlineWins: boolean` không diễn đạt được "Đen Renju đi 6 quân là THUA
 * NGAY". Với boolean, chỉ có hai lựa chọn: thắng hoặc không thắng — mà "thua
 * ngay" là kết quả thứ ba, khác hẳn "không thắng" (ván tiếp tục).
 *
 * Nhầm lẫn này là lỗi phổ biến nhất ở các clone caro: người chơi Renju đi 6
 * quân và thắng oan, trong khi luật RIF nói họ thua.
 *
 *   'wins'   → Free-style, Trắng Renju. Chuỗi 6 vẫn là thắng.
 *   'no-win' → VN, Standard. Chuỗi 6 KHÔNG tự thắng; ván tiếp tục.
 *   'loss'   → Đen Renju. Chuỗi 6 là THUA NGAY, ván kết thúc.
 */
export type OverlineBehaviour = 'wins' | 'no-win' | 'loss'

/**
 * Cách quét chuỗi liền mạch để tìm điều kiện thắng.
 *
 * ── Vì sao đây là trục RIÊNG, không suy ra từ `overline` ──────────────────
 * VN và Standard có **cùng** `overline: 'no-win'` nhưng cho kết quả **khác
 * nhau** ở thế cờ `_XXXXXX_`:
 *
 *   'whole-run'       → chỉ xét chuỗi liền mạch DÀI NHẤT. `_XXXXXX_` có chuỗi
 *                       dài nhất = 6 ⇒ overline ⇒ KHÔNG thắng. (Standard)
 *   'five-subsegment' → xét MỌI đoạn con dài đúng 5 trong chuỗi. `_XXXXXX_`
 *                       chứa đoạn 5 chỉ bị chặn 1 đầu ⇒ R2 ⇒ THẮNG. (VN)
 *
 * Vì `overline` giống nhau mà kết quả khác nhau, không thể suy ra — phải là
 * trường riêng. Quyết định của chủ sản phẩm ngày 2026-11-28 (PRD §8.0 R4).
 */
export type RunScan = 'whole-run' | 'five-subsegment'

/**
 * Trạng thái hai đầu của một đoạn 5 quân — ánh xạ 1-1 với R1/R2/R3 của PRD.
 *
 * Giữ cả `open` dù cả 4 ruleset hiện đều `true`: nó làm khai báo đọc được như
 * bảng luật (R1/R2/R3 hiện ra thành 3 dòng), và để sẵn chỗ cho biến thể "chỉ
 * thắng khi hai đầu trống" nếu sau này cần.
 *
 * Ngữ nghĩa: đánh giá trên **đoạn 5 đang xét** — đầu bị chặn là ô nằm ngay
 * ngoài đoạn đó và có quân của **bất kỳ bên nào** (kể cả quân mình: tự chặn
 * mình cũng là bị chặn), hoặc nằm ngoài biên bàn.
 */
export interface EndCondition {
  /** R1 — hai đầu đều trống. */
  readonly open: boolean
  /** R2 — đúng một đầu bị chặn. Đây là điểm khác biệt cốt lõi của luật VN. */
  readonly oneBlocked: boolean
  /** R3 — cả hai đầu bị chặn. Ở VN đây là "luật chặn hai đầu": KHÔNG thắng. */
  readonly bothBlocked: boolean
}

/** Điều kiện thắng của MỘT bên trên một đường (hàng / cột / chéo). */
export interface LineWinRule {
  /** Số quân phải có để thắng. Luôn là 5 ở mọi ruleset v1. */
  readonly length: number
  /** Chuỗi dài hơn `length` thì sao. */
  readonly overline: OverlineBehaviour
  /** Quét chuỗi dài nhất, hay quét mọi đoạn con dài `length`. */
  readonly scan: RunScan
  /** Đầu nào trống thì được tính thắng. */
  readonly ends: EndCondition
}

/**
 * Nước cấm theo mẫu hình.
 *
 * Ở v1 chỉ Renju-Đen bật (và Renju chưa implement). Khai báo sẵn để story 1-8
 * chỉ cần đọc cờ này, không phải sửa kiểu hay schema.
 */
export interface ForbiddenPatterns {
  /** Hai "ba" mở cùng lúc (double three). */
  readonly doubleThree: boolean
  /** Hai "bốn" cùng lúc (double four). */
  readonly doubleFour: boolean
}

/** Khai báo đầy đủ của một ruleset (trục A). */
export interface RulesetSpec {
  readonly id: RulesetId
  /**
   * Tên hiển thị. Là **danh từ riêng của luật** ("Vietnamese", "Renju"), không
   * phải chuỗi UI — bản dịch nằm ở tầng i18n (story 2-1 / 7-3).
   */
  readonly label: string
  readonly black: LineWinRule
  readonly white: LineWinRule
  readonly forbidden: {
    readonly black: ForbiddenPatterns
    readonly white: ForbiddenPatterns
  }
  /**
   * Cờ "đã implement chưa". `false` ⇒ khai báo có mặt nhưng engine chưa xử lý,
   * và `isImplementedRuleset()` sẽ chặn ở mức type.
   *
   * ⚠️ Đây là nguồn sự thật DUY NHẤT về "cái gì đã ship". Không viết tay danh
   * sách `['vn','freestyle','standard']` ở bất kỳ đâu khác.
   */
  readonly implemented: boolean
}

/** Khai báo một giao thức khai cuộc (trục B). */
export interface OpeningRuleSpec {
  readonly id: OpeningRuleId
  readonly label: string
  readonly implemented: boolean
}

// ---------------------------------------------------------------------------
// Kết quả nước đi — trả `Result`, KHÔNG throw
// ---------------------------------------------------------------------------

/**
 * Lý do một nước đi bị từ chối.
 *
 * ── Vì sao là union chuỗi, không phải enum/exception ──────────────────────
 * Nước đi không hợp lệ là **luồng bình thường** (người chơi chạm nhầm ô), không
 * phải lỗi hệ thống. Nếu throw thì WS handler phải `try/catch` quanh mọi nước
 * đi, log đầy false alarm, và không phân biệt được "chạm nhầm" với "bug".
 *
 * Union chuỗi còn serialize thẳng qua WebSocket được, không cần bảng ánh xạ.
 *
 * Chưa có `'forbidden_move'` cho Renju: thêm ở story 1-8 khi có logic phát hiện
 * thật. Khai báo trước một giá trị không bao giờ được sinh ra chỉ làm test khó
 * hiểu.
 */
export type MoveRejection =
  /** Ô đã có quân (F-00 AC4). */
  | 'occupied'
  /** Không phải lượt của người này. */
  | 'not_your_turn'
  /** Ván đã kết thúc (thắng / hòa / bỏ). */
  | 'game_over'
  /** Ngoài biên bàn. */
  | 'out_of_bounds'

/**
 * Kết quả của `applyMove` — xem `architecture-decision.md` §Error handling.
 *
 * Nhánh `ok: true` trả về `state` MỚI (bất biến, không sửa state cũ) và
 * `outcome` để caller biết có mở hộp kết quả không.
 *
 * Story 1-4 chỉ KHAI BÁO kiểu này; `applyMove` implement ở story 1-6.
 */
export type MoveResult =
  | {
      readonly ok: true
      readonly state: GameState
      readonly outcome: Outcome
    }
  | {
      readonly ok: false
      readonly reason: MoveRejection
    }

/**
 * Kết quả của `detectOutcome` — ai thắng sau nước đi vừa rồi.
 *
 * Tách khỏi `Outcome` (chỉ 3 giá trị) vì tầng gọi cần biết **ai** thắng để ghi
 * `games.status` là `'black_win'` hay `'white_win'`.
 *
 * Story 1-5 implement; ở đây chỉ khai báo.
 */
export type DetectedOutcome =
  | { readonly kind: 'win'; readonly winner: Player }
  | { readonly kind: 'draw' }
  | { readonly kind: 'continue' }
