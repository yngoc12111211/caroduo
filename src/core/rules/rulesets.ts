/**
 * Khai báo luật chơi dưới dạng DỮ LIỆU.
 *
 * File này là bản chép trung thực của bảng luật PRD §8.0.1. Đọc file này và
 * đọc bảng trong PRD phải thấy **cùng một thứ** — nếu lệch, đó là bug.
 *
 * ── Vì sao dữ liệu, không phải `switch` ───────────────────────────────────
 * 4 ruleset × 2 opening = 8 tổ hợp, nhân với 6 điều kiện thắng ⇒ `switch` lồng
 * ba tầng không đọc được, và mỗi lần thêm biến thể phải sửa nhiều nơi. Khai báo
 * thành object thì code **chính là** bảng luật, và story 1-5 chỉ việc đọc.
 */

import type { Player } from '../../shared/types'
import type {
  LineWinRule,
  OpeningRuleId,
  OpeningRuleSpec,
  RulesetId,
  RulesetSpec,
} from './types'

// ---------------------------------------------------------------------------
// Mảnh dùng chung — mục đích là để 3 ruleset đối xứng KHÔNG THỂ lệch hai bên
// ---------------------------------------------------------------------------

/**
 * Nước cấm: không cấm gì. Dùng chung một object cho mọi chỗ "không cấm" —
 * object bất biến (`as const`) nên chia sẻ reference là an toàn tuyệt đối.
 */
const NO_FORBIDDEN = { doubleThree: false, doubleFour: false } as const

/**
 * R1/R2/R3 đầy đủ — "chặn 2 đầu vẫn thắng". Dùng cho Free-style, Standard,
 * Renju (cả hai bên).
 */
const ENDS_ALL = { open: true, oneBlocked: true, bothBlocked: true } as const

/**
 * Luật VN: "chặn hai đầu" — chỉ thua khi CẢ HAI đầu bị chặn.
 *
 * `open` và `oneBlocked` vẫn giữ `true` dù đọc có vẻ thừa: nhờ vậy 3 dòng khai
 * báo ánh xạ 1-1 với R1/R2/R3 trong PRD, và người đọc đối chiếu được ngay mà
 * không phải suy luận "chắc R1 luôn thắng".
 */
const ENDS_VN = { open: true, oneBlocked: true, bothBlocked: false } as const

// ---------------------------------------------------------------------------
// Điều kiện thắng của từng ruleset
// ---------------------------------------------------------------------------

/**
 * VN — định vị cốt lõi của sản phẩm.
 *
 * `scan: 'five-subsegment'` là điểm khác biệt so với Standard: VN quét MỌI đoạn
 * con dài 5, nên `_XXXXXX_` **thắng** (chứa đoạn 5 chỉ bị chặn 1 đầu → R2).
 * Standard chỉ xét chuỗi dài nhất (= 6) nên `_XXXXXX_` **không thắng**.
 *
 * Chốt bởi chủ sản phẩm ngày 2026-11-28 — PRD §8.0 R4.
 */
const VN_LINE = {
  length: 5,
  overline: 'no-win',
  scan: 'five-subsegment',
  ends: ENDS_VN,
} as const satisfies LineWinRule

/**
 * Free-style — "5 trở lên là thắng". Overline thắng, nên `scan` không ảnh
 * hưởng kết quả; khai `'whole-run'` cho nhất quán với phần còn lại.
 *
 * ⚠️ Đây KHÔNG phải "Gomoku mặc định". Gomoku mặc định quốc tế = Standard.
 * Gọi sai tên sẽ khiến người chơi quốc tế chơi sai luật họ biết.
 */
const FREESTYLE_LINE = {
  length: 5,
  overline: 'wins',
  scan: 'whole-run',
  ends: ENDS_ALL,
} as const satisfies LineWinRule

/** Standard — Gomoku mặc định quốc tế: đúng 5, overline không thắng, đối xứng. */
const STANDARD_LINE = {
  length: 5,
  overline: 'no-win',
  scan: 'whole-run',
  ends: ENDS_ALL,
} as const satisfies LineWinRule

/**
 * Renju-ĐEN — bất đối xứng: đúng 5, và đi overline là **THUA NGAY**.
 *
 * `overline: 'loss'` là giá trị không xuất hiện ở bất kỳ ruleset nào khác.
 * Đây chính là chỗ mà `overlineWins: boolean` sẽ diễn đạt sai.
 */
const RENJU_BLACK_LINE = {
  length: 5,
  overline: 'loss',
  scan: 'whole-run',
  ends: ENDS_ALL,
} as const satisfies LineWinRule

/** Renju-TRẮNG — 5 trở lên, không bị cấm gì. Khác hẳn Đen cùng ruleset. */
const RENJU_WHITE_LINE = {
  length: 5,
  overline: 'wins',
  scan: 'whole-run',
  ends: ENDS_ALL,
} as const satisfies LineWinRule

// ---------------------------------------------------------------------------
// RULESETS
// ---------------------------------------------------------------------------

/**
 * `as const satisfies Record<RulesetId, RulesetSpec>` — cả hai vế đều cần:
 *
 *   `satisfies` ⇒ kiểm tra đủ 4 khoá (không thiếu, không thừa) và mỗi giá trị
 *                 đúng hình dạng `RulesetSpec`.
 *   `as const`  ⇒ `implemented: true/false` giữ kiểu **literal**, nhờ đó suy ra
 *                 được `ImplementedRulesetId` ở mức type. Thiếu `as const` thì
 *                 `implemented` thành `boolean` và guard mất khả năng thu hẹp
 *                 kiểu — AC3 sẽ fail.
 *
 * ── Vì sao `black` và `white` dùng CHUNG reference khi đối xứng ────────────
 * `black: VN_LINE, white: VN_LINE` ⇒ không thể sửa một bên mà quên bên kia.
 * Nếu viết hai object riêng thì chúng sẽ lệch nhau vào một ngày nào đó, và
 * người chơi Trắng sẽ thắng theo luật khác người chơi Đen.
 */
export const RULESETS = {
  vn: {
    id: 'vn',
    label: 'Vietnamese',
    black: VN_LINE,
    white: VN_LINE,
    forbidden: { black: NO_FORBIDDEN, white: NO_FORBIDDEN },
    implemented: true,
  },
  freestyle: {
    id: 'freestyle',
    label: 'Free-style',
    black: FREESTYLE_LINE,
    white: FREESTYLE_LINE,
    forbidden: { black: NO_FORBIDDEN, white: NO_FORBIDDEN },
    implemented: true,
  },
  standard: {
    id: 'standard',
    label: 'Standard',
    black: STANDARD_LINE,
    white: STANDARD_LINE,
    forbidden: { black: NO_FORBIDDEN, white: NO_FORBIDDEN },
    implemented: true,
  },
  renju: {
    id: 'renju',
    label: 'Renju',
    // ⚠️ BẤT ĐỐI XỨNG — hai object khác nhau, cố ý.
    black: RENJU_BLACK_LINE,
    white: RENJU_WHITE_LINE,
    // Cấm 3-3 / 4-4 chỉ áp cho Đen (luật RIF).
    forbidden: {
      black: { doubleThree: true, doubleFour: true },
      white: NO_FORBIDDEN,
    },
    // Chưa implement: cần phát hiện nước cấm ĐỆ QUY (story 1-8, v1.1).
    implemented: false,
  },
} as const satisfies Record<RulesetId, RulesetSpec>

// ---------------------------------------------------------------------------
// OPENING_RULES — trục B
// ---------------------------------------------------------------------------

/**
 * Giao thức khai cuộc. Độc lập hoàn toàn với `RULESETS`: "Swap2 + Renju" là
 * tổ hợp hợp lệ, và đó là lý do phải có hai trục thay vì một enum phẳng.
 */
export const OPENING_RULES = {
  none: {
    id: 'none',
    label: 'Standard opening',
    implemented: true,
  },
  swap2: {
    id: 'swap2',
    label: 'Swap2',
    // Cần state machine khai cuộc riêng (story 1-9, v1.1).
    implemented: false,
  },
} as const satisfies Record<OpeningRuleId, OpeningRuleSpec>

// ---------------------------------------------------------------------------
// Suy ra "cái gì đã implement" từ cờ `implemented` — KHÔNG viết tay danh sách
// ---------------------------------------------------------------------------

/**
 * Lấy các khoá của `T` mà `implemented` là `true` (literal), ở mức TYPE.
 *
 * Cơ chế: với mỗi khoá `K`, nếu `T[K]['implemented']` là `true` thì giữ `K`,
 * ngược lại là `never`. Sau đó `[keyof T]` gộp union lại, và `never` tự biến
 * mất trong union.
 */
type ImplementedKeys<T> = {
  [K in keyof T]: T[K] extends { readonly implemented: true } ? K : never
}[keyof T]

/**
 * Tập ruleset đã implement, suy ra từ `RULESETS`.
 *
 * ⚠️ Nếu ai đó đổi `renju.implemented` thành `true` trong `RULESETS` mà chưa
 * viết logic, type này tự mở rộng ra và `detectOutcome` (story 1-5) sẽ không
 * compile — đúng như mong muốn. Ngược lại, nếu viết tay danh sách ở đây, nó
 * sẽ lệch với cờ thật và không ai phát hiện.
 *
 * Kiểu kết quả ở v1: `'vn' | 'freestyle' | 'standard'`.
 */
export type ImplementedRulesetId = ImplementedKeys<typeof RULESETS>

/**
 * Tập opening đã implement, suy ra từ `OPENING_RULES`. Ở v1: `'none'`.
 */
export type ImplementedOpeningId = ImplementedKeys<typeof OPENING_RULES>

/**
 * Tập ruleset đã implement, ở mức RUNTIME — lọc từ cờ, không chép tay.
 *
 * `filter` cần một predicate; dùng `Object.entries` để giữ kiểu khoá.
 */
export const IMPLEMENTED_RULESET_IDS: ReadonlyArray<ImplementedRulesetId> = (
  Object.keys(RULESETS) as ReadonlyArray<RulesetId>
).filter((id): id is ImplementedRulesetId => RULESETS[id].implemented)

/** Tập opening đã implement, ở mức runtime. */
export const IMPLEMENTED_OPENING_IDS: ReadonlyArray<ImplementedOpeningId> = (
  Object.keys(OPENING_RULES) as ReadonlyArray<OpeningRuleId>
).filter((id): id is ImplementedOpeningId => OPENING_RULES[id].implemented)

// ---------------------------------------------------------------------------
// Danh sách đầy đủ (kể cả chưa implement) — dùng cho test đối chiếu DB (AC5)
// ---------------------------------------------------------------------------

/**
 * Mọi ruleset id, kể cả chưa implement.
 *
 * Ép kiểu qua `RulesetId[]` là cần thiết vì `Object.keys` trả `string[]`.
 * AC5 kiểm tra mảng này khớp đúng `CHECK (rule_set IN (...))` của DB — nên nếu
 * ai thêm khoá mà quên migration, test đỏ ngay.
 */
export const RULESET_IDS: ReadonlyArray<RulesetId> = Object.keys(RULESETS) as ReadonlyArray<RulesetId>

/** Mọi opening id, kể cả chưa implement. */
export const OPENING_IDS: ReadonlyArray<OpeningRuleId> = Object.keys(
  OPENING_RULES,
) as ReadonlyArray<OpeningRuleId>

// ---------------------------------------------------------------------------
// Guard — type predicate, KHÔNG phải boolean trần
// ---------------------------------------------------------------------------

/**
 * `true` nếu ruleset đã implement, đồng thời **thu hẹp kiểu** của `id`.
 *
 * ── Vì sao phải là type predicate ─────────────────────────────────────────
 * Chữ ký `(id: RulesetId) => boolean` cho phép viết:
 *
 *   if (isImplementedRuleset(id)) { playWith(id) }   // id vẫn là RulesetId
 *
 * Tức là `playWith` vẫn nhận được `'renju'` — engine sẽ chạy vào nhánh chưa
 * implement và trả kết quả sai một cách im lặng. Với `id is RulesetIds`,
 * TypeScript thu hẹp `id` xuống `'vn' | 'freestyle' | 'standard'`, nên mọi
 * hàm nhận `RulesetIds` **không compile được** nếu truyền `'renju'`.
 *
 * Kiểm tra ở mức type không thay được kiểm tra runtime (dữ liệu đến từ HTTP /
 * DB là `string`), nên hàm này vẫn phải đọc cờ thật.
 */
export function isImplementedRuleset(id: RulesetId): id is ImplementedRulesetId {
  return RULESETS[id].implemented
}

/** Như `isImplementedRuleset`, cho trục opening. */
export function isImplementedOpening(id: OpeningRuleId): id is ImplementedOpeningId {
  return OPENING_RULES[id].implemented
}

// ---------------------------------------------------------------------------
// Truy vấn
// ---------------------------------------------------------------------------

/**
 * Điều kiện thắng áp cho một bên trong một ruleset.
 *
 * Tồn tại để `detect-outcome` không phải tự viết `spec[player]` — và để chỗ
 * duy nhất biết "black/white là hai trường" là file này. Nếu sau này Renju
 * cần thêm trục bất đối xứng khác, chỉ sửa ở đây.
 */
export function winRuleFor(spec: RulesetSpec, player: Player): LineWinRule {
  return player === 'black' ? spec.black : spec.white
}

/**
 * So sánh hai `LineWinRule` theo GIÁ TRỊ (không phải reference).
 *
 * Dùng cho `isSymmetric`. So sánh từng trường thay vì `JSON.stringify` vì
 * thứ tự khoá của `JSON.stringify` phụ thuộc thứ tự khai báo — hai object
 * tương đương về ngữ nghĩa vẫn có thể ra chuỗi khác nhau.
 */
function sameLineRule(a: LineWinRule, b: LineWinRule): boolean {
  return (
    a.length === b.length &&
    a.overline === b.overline &&
    a.scan === b.scan &&
    a.ends.open === b.ends.open &&
    a.ends.oneBlocked === b.ends.oneBlocked &&
    a.ends.bothBlocked === b.ends.bothBlocked
  )
}

/**
 * Ruleset có đối xứng hai bên không — **suy ra**, không lưu trường.
 *
 * ── Vì sao không có trường `symmetric: boolean` ───────────────────────────
 * Cùng bài học với cột `winner` ở story 1-3: dữ liệu suy ra được mà lưu riêng
 * thì sẽ có ngày mâu thuẫn với nguồn gốc. Nếu có `symmetric: true` mà ai đó
 * sửa `white.overline` thì trường đó thành lời nói dối, và không test nào bắt
 * được nếu test cũng tin trường đó.
 *
 * Ở đây so `black` với `white` nên **không thể** mâu thuẫn.
 */
export function isSymmetric(spec: RulesetSpec): boolean {
  return sameLineRule(spec.black, spec.white)
}
