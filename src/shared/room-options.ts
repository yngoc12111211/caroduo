/**
 * Tuỳ chọn tạo phòng — danh sách để UI render + copy tiếng Việt.
 *
 * ── I1/I2: KHÔNG import `core/rules` ───────────────────────────────────────
 * `RulesetId`/`OpeningRuleId` sống ở `core/rules/types.ts`. Nếu shared import
 * core thì core mất thuần (I2) và client kéo engine vào bundle (I1). Vì vậy
 * khai báo lại id ở đây dạng literal, ràng buộc bằng TEST PARITY với core
 * (`tests/unit/room-options.test.ts`) — cùng pattern `rulesets-db-parity`.
 *
 * Nguồn sự thật về "luật nào đã implement" VẪN LÀ `RULESETS`/`OPENING_RULES`
 * trong core. File này chỉ là bản chiếu cho UI; lệch là test đỏ ngay.
 */

import { BOARD_SIZES, type BoardSize } from './types'

export type RoomRulesetId = 'vn' | 'freestyle' | 'standard' | 'renju'
export type RoomOpeningId = 'none' | 'swap2'
export type RoomMode = 'realtime' | 'correspondence'

export interface RoomOption<T extends string> {
  readonly id: T
  /** Nhãn ngắn hiện trong form. */
  readonly label: string
  /** `false` ⇒ hiện "Sắp có ở v1.1" và disable (F-19 AC4). */
  readonly implemented: boolean
  readonly note?: string
}

export const ROOM_MODES: ReadonlyArray<RoomOption<RoomMode>> = [
  { id: 'realtime', label: 'Đánh ngay', implemented: true, note: 'Cả hai cùng online' },
  { id: 'correspondence', label: 'Đánh theo lượt', implemented: true, note: 'Chơi khi rảnh, ván lưu nhiều ngày' },
] as const

export const ROOM_RULESETS: ReadonlyArray<RoomOption<RoomRulesetId>> = [
  { id: 'vn', label: 'Caro Việt Nam', implemented: true, note: 'Chặn 2 đầu — luật mặc định' },
  { id: 'freestyle', label: 'Free-style', implemented: true, note: '5 quân trở lên thắng' },
  { id: 'standard', label: 'Standard (Gomoku)', implemented: true, note: 'Đúng 5 quân thắng' },
  {
    id: 'renju',
    label: 'Renju',
    implemented: false,
    note: 'Sắp có ở v1.1 — cần nước cấm 3-3 / 4-4 cho Đen',
  },
] as const

export const ROOM_OPENINGS: ReadonlyArray<RoomOption<RoomOpeningId>> = [
  { id: 'none', label: 'Bình thường', implemented: true, note: 'Đen đi trước' },
  {
    id: 'swap2',
    label: 'Swap2',
    implemented: false,
    note: 'Sắp có ở v1.1 — giao thức khai cuộc 3 quân',
  },
] as const

/**
 * Thời gian tối đa mỗi lượt (giây) — `0` = tắt. Chỉ áp dụng cho phòng
 * `realtime` PvP (ván AI và correspondence không có đồng hồ).
 *
 * Source of truth cho CHECK `rooms.turn_seconds` trong migration 017.
 */
export type TurnSeconds = 0 | 15 | 30 | 60

export const ROOM_TURN_SECONDS: ReadonlyArray<TurnSeconds> = [0, 15, 30, 60] as const

export const TURN_SECONDS_LABELS: Readonly<Record<TurnSeconds, string>> = {
  0: 'Tắt',
  15: '15 giây',
  30: '30 giây',
  60: '60 giây',
}

export function isTurnSeconds(value: unknown): value is TurnSeconds {
  return typeof value === 'number' && ROOM_TURN_SECONDS.includes(value as TurnSeconds)
}

/**
 * Nhãn hiển thị của một giá trị turn_seconds. Dữ liệu DB cũ/lạ fallback
 * `${n} giây` thay vì `undefined` — cùng triết lý `rulesetLabel`.
 */
export function turnSecondsLabel(value: number): string {
  return TURN_SECONDS_LABELS[value as TurnSeconds] ?? `${value} giây`
}

/**
 * Câu mô tả luật thời gian cho màn hình phòng / panel sau khi tạo phòng.
 * `null` khi không có đồng hồ (tắt, ván AI, hoặc đánh theo lượt) — nơi gọi
 * chỉ cần bỏ dòng này đi, không hiện "Mỗi lượt Tắt".
 */
export function turnLimitLabel(
  settings: Pick<RoomSettings, 'mode' | 'turnSeconds'>,
): string | null {
  if (settings.mode !== 'realtime' || settings.turnSeconds === 0) return null
  return `Mỗi lượt ${turnSecondsLabel(settings.turnSeconds)}`
}

/**
 * Đấu loạt: `1` = ván đơn, `3` = Bo3 (thắng 2 ván), `5` = Bo5 (thắng 3 ván).
 * Chỉ áp dụng cho phòng `realtime` PvP (ván AI và đánh theo lượt luôn 1 ván).
 *
 * Source of truth cho CHECK `rooms.best_of` trong migration 018.
 */
export type BestOf = 1 | 3 | 5

export const ROOM_BEST_OF: ReadonlyArray<BestOf> = [1, 3, 5] as const

export const BEST_OF_LABELS: Readonly<Record<BestOf, string>> = {
  1: '1 ván',
  3: 'Bo3',
  5: 'Bo5',
}

export function isBestOf(value: unknown): value is BestOf {
  return typeof value === 'number' && ROOM_BEST_OF.includes(value as BestOf)
}

/** Nhãn hiển thị; dữ liệu lạ fallback `${n} ván` thay vì `undefined`. */
export function bestOfLabel(value: number): string {
  return BEST_OF_LABELS[value as BestOf] ?? `${value} ván`
}

/**
 * Câu mô tả loạt cho settingsLine / panel sau khi tạo phòng. `null` khi ván
 * đơn (mặc định) hoặc chế độ không áp dụng loạt (đánh theo lượt).
 */
export function seriesLimitLabel(
  settings: Pick<RoomSettings, 'mode' | 'bestOf'>,
): string | null {
  if (settings.mode !== 'realtime' || settings.bestOf <= 1) return null
  return bestOfLabel(settings.bestOf)
}

export interface RoomSettings {
  readonly mode: RoomMode
  readonly ruleSet: RoomRulesetId
  readonly opening: RoomOpeningId
  readonly boardSize: BoardSize
  readonly turnSeconds: TurnSeconds
  readonly bestOf: BestOf
}

export const DEFAULT_ROOM_SETTINGS: RoomSettings = {
  mode: 'realtime',
  ruleSet: 'vn',
  opening: 'none',
  boardSize: 15,
  turnSeconds: 0,
  bestOf: 1,
}

/**
 * Nhãn tiếng Việt của MỘT luật, dùng ở mọi chỗ hiển thị luật của ván.
 *
 * ── Vì sao phải có hàm này (sửa 2026-12-10) ────────────────────────────────
 * Trang chủ (ván đang dở) và lịch sử ván từng render thẳng `game.ruleSet` —
 * id nội bộ `vn`/`freestyle`/`standard`. Người chơi thấy "vn · Bàn 15 × 15"
 * trong khi cùng sản phẩm, phòng `/r/<code>` lại ghi "Caro Việt Nam · Bình
 * thường" (qua `roomLabel`). Hai tên cho một thứ, và tên ở trang chủ là mã
 * nguồn không ai đọc được.
 *
 * Không test SSR nào bắt được vì chúng chỉ so `id` rồi tưởng đã kiểm nhãn.
 * Gom về MỘT nguồn (bảng `ROOM_RULESETS`) thì không còn chỗ thứ hai để lệch.
 *
 * Fallback trả nguyên id: dữ liệu cũ trong DB có thể mang luật đã bỏ (vd
 * `renju` trước v1.1) — thà hiện id còn hơn "undefined".
 */
export function rulesetLabel(id: string): string {
  return ROOM_RULESETS.find((option) => option.id === id)?.label ?? id
}

/** Nhãn đầy đủ 2 trục cho cả hai bên thấy (F-19 AC2). */
export function roomLabel(settings: Pick<RoomSettings, 'ruleSet' | 'opening'>): string {
  return `${rulesetLabel(settings.ruleSet)} · ${ROOM_OPENINGS.find((option) => option.id === settings.opening)?.label ?? settings.opening}`
}

/** `true` ⇒ settings hợp lệ để tạo phòng ở v1. */
export function isImplementedSettings(settings: RoomSettings): boolean {
  return (
    ROOM_MODES.some((option) => option.id === settings.mode && option.implemented) &&
    ROOM_RULESETS.some((option) => option.id === settings.ruleSet && option.implemented) &&
    ROOM_OPENINGS.some((option) => option.id === settings.opening && option.implemented) &&
    BOARD_SIZES.includes(settings.boardSize) &&
    isTurnSeconds(settings.turnSeconds) &&
    isBestOf(settings.bestOf) &&
    // Đồng hồ lượt chỉ có nghĩa ở phòng đánh ngay với người thật. Đánh theo
    // lượt (ván lưu nhiều ngày) và ván AI không bao giờ hết giờ.
    (settings.mode === 'realtime' || settings.turnSeconds === 0) &&
    // Đấu loạt Bo3/Bo5 cũng chỉ có nghĩa khi đánh ngay với người thật.
    (settings.mode === 'realtime' || settings.bestOf === 1)
  )
}
