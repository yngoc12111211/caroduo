/**
 * Repo `rooms` — I3: chỉ file trong `server/repo/` được chạy SQL.
 *
 * ── Mã 6 số: retry, KHÔNG select-then-insert ────────────────────────────────
 * `SELECT` rồi `INSERT` có race condition: hai request cùng thấy mã trống rồi
 * cùng insert. Partial unique index `idx_rooms_code_active` là nguồn chặn cuối;
 * ta cứ insert, gặp 23505 thì sinh mã khác. Tối đa 5 lần.
 *
 * ── Partial index ⇒ mã được tái dùng ngay ─────────────────────────────────
 * Index chỉ áp `status IN ('waiting','playing')`. Phòng `finished`/`expired`
 * nhả mã về để dùng lại — tránh cạn 1.000.000 mã sau ~11 tháng (story 1-3
 * đã sửa thiết kế này so với architecture-decision.md bản đầu).
 */

import type { Db } from '../db/types'
import type { RoomSettings } from '../../shared/room-options'

export const MAX_CODE_ATTEMPTS = 5

export interface RoomRow {
  readonly id: string
  readonly code: string
  readonly mode: RoomSettings['mode']
  readonly rule_set: RoomSettings['ruleSet']
  readonly opening_rule: RoomSettings['opening']
  readonly board_size: RoomSettings['boardSize']
  readonly status: string
  readonly created_by: string | null
  readonly created_at: Date | string
  readonly expires_at: Date | string
}

export interface CreateRoomInput extends RoomSettings {
  readonly creatorId: string
  /** Injectable để test — production truyền `() => randomInt(0, 1_000_000)`. */
  readonly codeGenerator: () => number
}

export class RoomCodeExhaustedError extends Error {
  constructor() {
    super('room_code_exhausted: không sinh được mã sau 5 lần thử')
    this.name = 'RoomCodeExhaustedError'
  }
}

/** `23505` = unique_violation của PostgreSQL. */
function isUniqueViolation(err: unknown): boolean {
  return (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    (err as { code?: unknown }).code === '23505'
  )
}

/** Sinh mã 6 chữ số, GIỮ leading zero (`000123` hợp lệ). */
export function formatCode(value: number): string {
  return String(value).padStart(6, '0')
}

/**
 * Tạo phòng. Trả row đã insert. Nếu generator trả số ngoài [0, 999999] ⇒ ném
 * (lỗi lập trình, không phải va chạm mã — không retry).
 */
export async function createRoom(db: Db, input: CreateRoomInput): Promise<RoomRow> {
  for (let attempt = 0; attempt < MAX_CODE_ATTEMPTS; attempt += 1) {
    const raw = input.codeGenerator()
    if (!Number.isInteger(raw) || raw < 0 || raw > 999_999) {
      throw new Error(`createRoom: mã sinh ra ${raw} không nằm trong [0, 999999]`)
    }
    const code = formatCode(raw)
    try {
      const result = await db.query<RoomRow>(
        `INSERT INTO rooms (code, mode, rule_set, opening_rule, board_size, created_by)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING id, code, mode, rule_set, opening_rule, board_size, status,
                   created_by, created_at, expires_at`,
        [code, input.mode, input.ruleSet, input.opening, input.boardSize, input.creatorId],
      )
      const row = result.rows[0]
      if (row === undefined) throw new Error('createRoom: INSERT RETURNING trả về 0 row')
      return row
    } catch (err) {
      if (isUniqueViolation(err)) continue
      throw err
    }
  }
  throw new RoomCodeExhaustedError()
}

export interface ExpireResult {
  readonly expired: number
}

/**
 * Hết hạn phòng TRỐNG: `waiting`, quá `now`, chưa có game. Không xóa row —
 * partial index cần status `expired` để nhả mã lại (D7).
 *
 * Không expire phòng `playing` dù quá hạn: ván đang diễn ra không bị cắt.
 */
export async function expireStaleRooms(db: Db, now: Date): Promise<ExpireResult> {
  const result = await db.query<{ id: string }>(
    `UPDATE rooms
        SET status = 'expired'
      WHERE status = 'waiting'
        AND expires_at < $1
        AND NOT EXISTS (SELECT 1 FROM games g WHERE g.room_id = rooms.id)
      RETURNING id`,
    [now],
  )
  return { expired: result.rows.length }
}
