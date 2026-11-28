/**
 * Test Ở MỨC COMPILE — chứng minh AC3 của story 1-4.
 *
 * ── Cơ chế ────────────────────────────────────────────────────────────────
 * `@ts-expect-error` báo cho TypeScript: "dòng dưới ĐÂY PHẢI có lỗi". Nếu
 * dòng đó **không** còn lỗi, TypeScript báo "Unused '@ts-expect-error'
 * directive" và `pnpm typecheck` đỏ.
 *
 * Nghĩa là file này kiểm tra theo CẢ HAI chiều:
 *   - Guard hoạt động  → dòng có `@ts-expect-error` fail compile → comment được
 *                        "dùng" → typecheck XANH.
 *   - Guard bị hỏng    → dòng đó compile được → comment "không dùng" →
 *                        typecheck ĐỎ.
 *
 * Đây là lý do không dùng file tạm: bằng chứng phải tồn tại lâu dài, nếu không
 * lần refactor sau sẽ âm thầm làm mất khả năng thu hẹp kiểu mà không ai biết.
 *
 * File không export gì và không được import ở đâu — nó chỉ tồn tại để `tsc`
 * đọc. Vitest bỏ qua vì tên không khớp `*.test.ts`.
 */

import { isImplementedRuleset } from '../../src/core/rules/rulesets'
import type {
  ImplementedOpeningId,
  ImplementedRulesetId,
} from '../../src/core/rules/rulesets'
import type { RulesetId } from '../../src/core/rules/types'
import { detectOutcome } from '../../src/core/rules/detect-outcome'
import type { Board, Player } from '../../src/shared/types'

/** Hàm giả lập "chỉ chấp nhận ruleset đã implement". */
declare function playWith(id: ImplementedRulesetId): void

/** Id đến từ nguồn ngoài (HTTP/DB) nên kiểu rộng là `RulesetId`. */
const idFromRequest = 'renju' as RulesetId

// ── Chiều 1: TRONG guard, kiểu được THU HẸP ⇒ compile được ─────────────────
if (isImplementedRuleset(idFromRequest)) {
  // Không có @ts-expect-error ở đây — nếu dòng này lỗi, typecheck đỏ.
  playWith(idFromRequest)
}

// ── Chiều 2: truyền thẳng 'renju' ⇒ PHẢI compile fail ─────────────────────
// @ts-expect-error — 'renju' chưa implement nên không gán được vào ImplementedRulesetId.
playWith('renju')

// ── Chiều 3: 'swap2' cũng không lọt qua guard opening ─────────────────────
declare function startWith(id: ImplementedOpeningId): void

// @ts-expect-error — 'swap2' chưa implement (story 1-9, v1.1).
startWith('swap2')

// ── Chiều 4: guard vẫn trả boolean đúng ở runtime ─────────────────────────
// (kiểm ở runtime nằm trong tests/unit/rulesets.test.ts; ở đây chỉ cần type)
const narrowed: ImplementedRulesetId | null = isImplementedRuleset(idFromRequest)
  ? idFromRequest
  : null
void narrowed

// ── Chiều 5 (story 1-5 AC8): detectOutcome cũng chặn 'renju' ──────────────
declare const anyBoard: Board
declare const anyMove: { row: number; col: number }
declare const anyPlayer: Player

// Gọi được với ruleset đã ship.
detectOutcome(anyBoard, anyMove, anyPlayer, 'vn')
detectOutcome(anyBoard, anyMove, anyPlayer, 'standard')

// @ts-expect-error — 'renju' chưa implement ⇒ detectOutcome không nhận.
detectOutcome(anyBoard, anyMove, anyPlayer, 'renju')

