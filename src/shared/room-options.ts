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
  { id: 'correspondence', label: 'Dành theo luật', implemented: true, note: 'Chơi khi rảnh, ván lưu nhiều ngày' },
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

export interface RoomSettings {
  readonly mode: RoomMode
  readonly ruleSet: RoomRulesetId
  readonly opening: RoomOpeningId
  readonly boardSize: BoardSize
}

export const DEFAULT_ROOM_SETTINGS: RoomSettings = {
  mode: 'realtime',
  ruleSet: 'vn',
  opening: 'none',
  boardSize: 15,
}

/** Nhãy đầy đủ 2 trục cho cả hai bên thấy (F-19 AC2). */
export function roomLabel(settings: Pick<RoomSettings, 'ruleSet' | 'opening'>): string {
  const ruleset = ROOM_RULESETS.find((option) => option.id === settings.ruleSet)
  const opening = ROOM_OPENINGS.find((option) => option.id === settings.opening)
  return `${ruleset?.label ?? settings.ruleSet} · ${opening?.label ?? settings.opening}`
}

/** `true` ⇒ settings hợp lệ để tạo phòng ở v1. */
export function isImplementedSettings(settings: RoomSettings): boolean {
  return (
    ROOM_MODES.some((option) => option.id === settings.mode && option.implemented) &&
    ROOM_RULESETS.some((option) => option.id === settings.ruleSet && option.implemented) &&
    ROOM_OPENINGS.some((option) => option.id === settings.opening && option.implemented) &&
    BOARD_SIZES.includes(settings.boardSize)
  )
}
