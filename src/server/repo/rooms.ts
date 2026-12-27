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
import type { BestOf, RoomSettings, TurnSeconds } from '../../shared/room-options'
import { STALE_AFTER_DAYS } from '../../shared/game-list'
import type { RoomSource } from '../../shared/rate-limit'

export const MAX_CODE_ATTEMPTS = 5

export interface RoomRow {
  readonly id: string
  readonly code: string
  readonly mode: RoomSettings['mode']
  readonly rule_set: RoomSettings['ruleSet']
  readonly opening_rule: RoomSettings['opening']
  readonly board_size: RoomSettings['boardSize']
  readonly turn_seconds: number
  /** `rooms.best_of` — 1 = ván đơn, 3 = Bo3, 5 = Bo5. */
  readonly best_of: number
  readonly status: string
  readonly created_by: string | null
  readonly created_at: Date | string
  readonly expires_at: Date | string
}

export interface CreateRoomInput extends Omit<RoomSettings, 'turnSeconds' | 'bestOf'> {
  /**
   * Thời gian tối đa mỗi lượt (giây), 0 = tắt. Tuỳ chọn để caller cũ
   * (ván AI, ghép trận, test) không phải sửa — mặc định 0.
   */
  readonly turnSeconds?: TurnSeconds
  /**
   * Đấu loạt 1/3/5 ván. Tuỳ chọn để caller cũ (ván AI, ghép trận, test)
   * không phải sửa — mặc định 1 (ván đơn).
   */
  readonly bestOf?: BestOf
  readonly creatorId: string
  /** Injectable để test — production truyền `() => randomInt(0, 1_000_000)`. */
  readonly codeGenerator: () => number
  /**
   * Nguồn tạo phòng — quyết định quota nào áp (migration 015).
   * Mặc định `'invite'` để caller cũ không phải sửa; `play_ai`/`match` phải
   * truyền nguồn thật, nếu không phòng của họ bị tính vào quota 20/giờ.
   */
  readonly source?: RoomSource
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
        `INSERT INTO rooms (code, mode, rule_set, opening_rule, board_size, turn_seconds, best_of, created_by, created_via)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         RETURNING id, code, mode, rule_set, opening_rule, board_size, turn_seconds, best_of, status,
                   created_by, created_at, expires_at`,
        [
          code, input.mode, input.ruleSet, input.opening, input.boardSize,
          input.turnSeconds ?? 0, input.bestOf ?? 1, input.creatorId,
          input.source ?? 'invite',
        ],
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
 * Ván KẸT vĩnh viễn — không có bất kỳ đường nào làm nó kết thúc.
 *
 * ── Ba nhóm đo được trên DB thật (2026-12-03) ─────────────────────────────
 *   51 ván realtime PvP thiếu `white_player` (0–1 nước): người tạo phòng mở
 *      link một mình rồi đóng tab. Không có đối thủ ⇒ `markDisconnected` không
 *      bao giờ chạy (nó cần `$2 = black_player OR $2 = white_player`), sweep
 *      10 phút cũng cần `disconnected_at IS NOT NULL`. Kẹt MÃI.
 *   45 ván AI: `is_ai = true` bị `sweepAbandonedGames` loại thẳng, và ván AI
 *      không có socket để rớt. Người chơi đóng tab giữa ván ⇒ kẹt MÃI.
 *   12 ván correspondence thiếu người: không có khái niệm "rớt mạng" ở chế độ
 *      này (đóng tab là bình thường), nên cũng không có gì kết thúc nó.
 *
 * Hệ quả kép: phòng kẹt ở `status='playing'` ⇒ `idx_rooms_code_active` giữ mã
 * phòng VĨNH VIỄN; và người chơi thấy ván "đang chơi" trong dashboard mãi mãi.
 *
 * ── Ngưỡng ────────────────────────────────────────────────────────────────
 * 7 ngày, khớp `STALE_AFTER_DAYS` mà dashboard đã dùng để gắn badge "sắp hết
 * hạn". Dưới ngưỡng đó, một ván correspondence 6 ngày chưa đi vẫn là ván sống.
 *
 * ── Vì sao `abandoned` ────────────────────────────────────────────────────
 * `abandoned` = "ván bỏ dở", đúng nghĩa nhất trong 5 trạng thái. KHÔNG dùng
 * `draw`/`black_win`: không ai thắng, và ghi thắng cho một bên sẽ làm sai
 * leaderboard (ván AI còn bị loại khỏi leaderboard bằng `AI_EXCLUDED`).
 *
 * Hàm này KHÔNG gọi `applyGameFinished`: ván `abandoned` không được tính
 * leaderboard/WCM (`AI_EXCLUDED` + danh sách status), nên chỉ cần đóng phòng.
 */
export async function abandonStaleGames(
  db: Db,
  now: Date = new Date(),
  staleAfterMs: number = STALE_AFTER_DAYS * 24 * 60 * 60 * 1000,
): Promise<{ readonly abandoned: number; readonly roomsClosed: number }> {
  const cutoff = new Date(now.getTime() - staleAfterMs)

  // "Hoạt động cuối": có nước đi thì `last_move_at`, chưa đi nước nào thì
  // `started_at`. Dùng mốc này chứ không phải `started_at` để ván correspondence
  // đang chơi thật (đi chậm nhưng vẫn đi) không bị coi là bỏ hoang.
  const { rows } = await db.query<{ id: string }>(
    `UPDATE games
        SET status = 'abandoned',
            ended_at = now()
      WHERE status = 'playing'
        AND COALESCE(last_move_at, started_at) < $1
        AND (
          -- Không đủ 2 người chơi PvP ⇒ không ai có thể đi tiếp.
          (is_ai = false AND (black_player IS NULL OR white_player IS NULL))
          -- Ván AI không có đối thủ thật ⇒ không có sự kiện nào kết thúc nó.
          OR is_ai = true
        )
      RETURNING id`,
    [cutoff],
  )

  if (rows.length === 0) return { abandoned: 0, roomsClosed: 0 }

  const gameIds = rows.map((row) => row.id)
  const closed = await db.query<{ id: string }>(
    `UPDATE rooms
        SET status = 'finished'
      WHERE status = 'playing'
        AND id IN (SELECT room_id FROM games WHERE id = ANY($1::uuid[]))
        AND NOT EXISTS (
              SELECT 1 FROM games g
               WHERE g.room_id = rooms.id AND g.status = 'playing'
            )
      RETURNING id`,
    [gameIds],
  )

  return { abandoned: gameIds.length, roomsClosed: closed.rows.length }
}

/**
 * Đóng một ván CHƯA AI ĐI NƯỚC NÀO và phòng của nó — dùng khi ván vừa tạo mà
 * người chơi đổi ý (xem `roomIntent` trong gateway).
 *
 * ── Vì sao cần (sửa 2026-12-06) ────────────────────────────────────────────
 * `match` tạo bàn ở `createMatchRoom` RỒI mới `buildRoomView`. Trong khoảng
 * await đó người chơi có thể đã bấm "Chơi với AI" / mở phòng khác. Nếu bỏ ngang
 * mà không dọn, ván vừa tạo ở lại `playing` VĨNH VIỄN: đối thủ bị treo chờ
 * người không bao giờ tới, và `idx_rooms_code_active` giữ mã phòng mãi.
 *
 * ── Chỉ đụng ván 0 nước ───────────────────────────────────────────────────
 * `move_count = 0` là điều kiện an toàn: nếu ai đó đã kịp đi (không thể trong
 * luồng này, nhưng giữ guard cho tương lai), KHÔNG được xoá — phải dùng
 * `abandonStaleGames` để không mất dữ liệu ván thật.
 */
export async function abandonEmptyGame(db: Db, gameId: string): Promise<boolean> {
  const closed = await db.query<{ id: string }>(
    `UPDATE games
        SET status = 'abandoned',
            end_reason = 'disconnect',
            ended_at = now()
      WHERE id = $1
        AND status = 'playing'
        AND move_count = 0
        AND is_ai = false
      RETURNING id`,
    [gameId],
  )
  if (closed.rows.length === 0) return false
  await db.query(
    `UPDATE rooms
        SET status = 'finished'
      WHERE status = 'playing'
        AND id = (SELECT room_id FROM games WHERE id = $1)
        AND NOT EXISTS (
              SELECT 1 FROM games g
               WHERE g.room_id = rooms.id AND g.status = 'playing'
            )`,
    [gameId],
  )
  return true
}

/**
 * Hết hạn phòng TRỐNG: `waiting`, quá `now`, chưa có game. Không xóa row —
 * partial index cần status `expired` để nhả mã lại (D7).
 *
 * Không expire phòng `playing` dù quá hạn: ván đang diễn ra không bị cắt.
 *
 * ── Ngoại lệ: ván CHƯA BAO GIỜ BẮT ĐẦU (2026-12-03) ───────────────────────
 * `joinRoomSeat` đẩy phòng sang `playing` ngay khi CREATOR mở link một mình
 * (`white_player = NULL`), nên phòng riêng vừa tạo không còn ở `waiting` nữa.
 * Nhánh UPDATE bên dưới vì thế KHÔNG BAO GIỜ chạm tới nó, dù `expires_at` đã
 * qua từ lâu — đo trên DB thật: **164 phòng realtime quá hạn 30 phút** vẫn giữ
 * mã vĩnh viễn, cộng 12 phòng correspondence.
 *
 * Ván thiếu người chơi REALTIME thì không ai có thể đi tiếp: nó "trống" đúng
 * nghĩa như phòng `waiting`, nên áp cùng ngưỡng `expires_at` (30 phút). Ván đánh
 * với AI bị LOẠI (`is_ai = false`) — người chơi có thể quay lại sau nhiều ngày;
 * ván đó do `abandonStaleGames` xử lý theo ngưỡng 7 ngày.
 *
 * ── Sửa 2026-12-09: LOẠI `correspondence` khỏi nhánh này ────────────────────
 * Nhánh `stuck` được thêm 2026-12-03 (sau khi story 5-4 đã chốt D5) và vô tình
 * áp ngưỡng 30 phút lên CẢ ván đánh theo lượt. Hệ quả: người tạo phòng
 * correspondence mở link một mình (⇒ `white_player = NULL`), bạn của họ mở link
 * sau 40 phút ⇒ ván đã thành `abandoned`/`finished`. Vi phạm trực tiếp F-09 AC2
 * ("mở lại link sau 24 giờ vẫn chơi tiếp"), AC3 (7 ngày) và D5 của story 5-4
 * ("chỉ không gọi expire trên room có game"). Nhóm này KHÔNG bị mất dấu: nó
 * vẫn do `abandonStaleGames` dọn, nhưng theo mốc hoạt động thật là
 * `COALESCE(last_move_at, started_at)` + 7 ngày (`STALE_AFTER_DAYS`).
 *
 * Đánh dấu `abandoned` trước (không ai thắng — không được cộng leaderboard),
 * rồi đóng phòng để nhả mã.
 */
/**
 * Thời gian tối đa phòng đấu loạt được "đứng im" giữa hai ván (không có ván
 * nào đang chơi). Quá ngưỡng ⇒ đóng phòng để nhả mã (`idx_rooms_code_active`).
 * Không dùng `expires_at` (tạo phòng + 30 phút): một loạt Bo5 hợp lệ kéo dài
 * hơn 30 phút là bình thường. Mốc tính từ ván CUỐI cùng kết thúc.
 */
export const SERIES_IDLE_AFTER_MS = 30 * 60 * 1000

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

  // Ván REALTIME đã tạo nhưng CHƯA từng có đủ 2 người ⇒ cùng ngưỡng 30 phút.
  // `correspondence` bị loại: ván đánh theo lượt sống nhiều ngày (F-09 AC2/AC3),
  // và người tạo phòng mở link một mình là hành vi BÌNH THƯỜNG ở chế độ đó
  // (`white_player = NULL` cho tới khi bạn họ mở link). Nhóm này do
  // `abandonStaleGames` dọn theo `last_move_at` + 7 ngày.
  const stuck = await db.query<{ id: string }>(
    `UPDATE games g
        SET status = 'abandoned', ended_at = now()
      WHERE g.status = 'playing'
        AND g.is_ai = false
        AND (g.black_player IS NULL OR g.white_player IS NULL)
        AND g.room_id IN (
          SELECT r.id FROM rooms r
           WHERE r.status = 'playing'
             AND r.mode <> 'correspondence'
             AND r.expires_at < $1
        )
      RETURNING g.id`,
    [now],
  )

  let roomsClosed = 0
  if (stuck.rows.length > 0) {
    const closed = await db.query<{ id: string }>(
      `UPDATE rooms
          SET status = 'finished'
        WHERE status = 'playing'
          AND expires_at < $1
          AND id IN (SELECT room_id FROM games WHERE id = ANY($2::uuid[]))
          AND NOT EXISTS (
                SELECT 1 FROM games g
                 WHERE g.room_id = rooms.id AND g.status = 'playing'
              )
        RETURNING id`,
      [now, stuck.rows.map((row) => row.id)],
    )
    roomsClosed = closed.rows.length
  }

  // Phòng đấu loạt đứng im giữa hai ván: không còn ván `playing` nhưng loạt
  // chưa xong nên `finishRoomForGame` cố ý không đóng phòng. Nếu không ai bấm
  // "Ván tiếp theo", phòng giữ mã vĩnh viễn. Đóng khi ván cuối đã xong quá
  // `SERIES_IDLE_AFTER_MS`. `createRematch` vẫn mở lại được phòng `finished`.
  const idleSeries = await db.query<{ id: string }>(
    `UPDATE rooms r
        SET status = 'finished'
      WHERE r.status = 'playing'
        AND r.best_of > 1
        AND EXISTS (SELECT 1 FROM games g WHERE g.room_id = r.id)
        AND NOT EXISTS (
              SELECT 1 FROM games g WHERE g.room_id = r.id AND g.status = 'playing'
            )
        AND (
              SELECT max(COALESCE(g.ended_at, g.started_at))
                FROM games g WHERE g.room_id = r.id
            ) < $1
      RETURNING r.id`,
    [new Date(now.getTime() - SERIES_IDLE_AFTER_MS)],
  )

  return { expired: result.rows.length + roomsClosed + idleSeries.rows.length }
}
