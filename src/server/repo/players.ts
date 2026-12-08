/**
 * Repo `players` — I3: chỉ file trong `server/repo/` được chạy SQL.
 *
 * ── Lazy create (D5) ───────────────────────────────────────────────────────
 * Middleware KHÔNG gọi repo này: mỗi page view là một write DB, vừa chậm vừa
 * tốn. Row chỉ được tạo khi route cần ghi (tạo phòng, đặt nước...).
 *
 * ── Anonymize, không xoá cứng (D6) ────────────────────────────────────────
 * `games` và `leaderboard_weekly` phải giữ lại cho đối thủ. Chỉ đánh dấu
 * `deleted_at`, xoá `consents`, xoá `display_name`.
 */

import type { Db } from '../db/types'
import { resetLeaderboardCache } from './leaderboard'

export interface PlayerRow {
  readonly id: string
  readonly display_name: string | null
  readonly created_at: Date | string
  readonly last_seen_at: Date | string
  readonly deleted_at: Date | string | null
}

/**
 * Người chơi đã "Xóa dữ liệu của tôi" mà vẫn dùng lại cookie cũ.
 *
 * ── Vì sao phải NÉM thay vì lặng lẽ bỏ qua (sửa 2026-12-07) ────────────────
 * Cookie là HMAC stateless: chữ ký không mang thông tin "đã xoá", nên mọi
 * request sau khi anonymize vẫn qua được middleware với ĐÚNG playerId cũ.
 * Bản cũ chỉ chặn `deleted_at` ở vài chỗ (`issueReward`, `solveForDay`), còn
 * `setDisplayName`, `createRoom`, `joinRoomSeat`, `createAiGame`,
 * `createMatchRoom` thì gọi `ensurePlayer` rồi ghi tiếp.
 *
 * Đo trên DB production: người chơi bấm "Xóa dữ liệu của tôi", rồi PATCH
 * `/api/player/name` — `players.deleted_at` ĐÃ set nhưng `display_name` được
 * ghi lại thành "SauKhiXoa". Đúng thứ F-13 AC5/NFR-S6 hứa là đã xoá.
 *
 * Ném ở đây biến "quên kiểm" thành lỗi ồn ào thay vì ghi dữ liệu cá nhân trở
 * lại. Caller nào chưa xử lý sẽ 500 — vẫn fail-closed, không âm thầm ghi.
 */
export class PlayerDeletedError extends Error {
  readonly playerId: string
  constructor(playerId: string) {
    super('player_deleted: người chơi đã xoá dữ liệu, không được ghi mới')
    this.name = 'PlayerDeletedError'
    this.playerId = playerId
  }
}

/**
 * Tạo row nếu chưa có; nếu có thì chỉ cập nhật `last_seen_at`.
 * Row đã anonymize ⇒ ném `PlayerDeletedError` (xem giải thích ở trên).
 *
 * ── Vì sao dùng RETURNING để phát hiện ────────────────────────────────────
 * `ON CONFLICT ... DO UPDATE ... WHERE deleted_at IS NULL` trả 0 row trong
 * ĐÚNG một trường hợp: row đã tồn tại và `deleted_at IS NOT NULL`. Trường hợp
 * INSERT mới và UPDATE thành công đều trả 1 row. Đã kiểm bằng psql:
 * `INSERT 0 0` + 0 row cho player đã xoá, `INSERT 0 1` + 1 row cho player sống.
 */
export async function ensurePlayer(db: Db, playerId: string): Promise<void> {
  const result = await db.query<{ id: string }>(
    `INSERT INTO players (id) VALUES ($1)
     ON CONFLICT (id) DO UPDATE SET last_seen_at = now()
     WHERE players.deleted_at IS NULL
     RETURNING id`,
    [playerId],
  )
  if (result.rows.length === 0) throw new PlayerDeletedError(playerId)
}

/**
 * Tìm player còn active. Dùng cho `POST /api/session/restore` — hint client gửi
 * lên chỉ được tin nếu row tồn tại VÀ chưa bị anonymize.
 */
export async function findActivePlayer(db: Db, playerId: string): Promise<PlayerRow | null> {
  const result = await db.query<PlayerRow>(
    'SELECT id, display_name, created_at, last_seen_at, deleted_at FROM players WHERE id = $1 AND deleted_at IS NULL',
    [playerId],
  )
  return result.rows[0] ?? null
}

export interface AnonymizeResult {
  readonly gamesKept: number
  readonly consentsDeleted: boolean
  /**
   * Thời điểm DB thật sự đặt `deleted_at` (nguồn sự thật), `null` khi không có
   * gì để xoá (player không tồn tại hoặc đã xoá trước đó).
   *
   * ── Vì sao trả mốc thật thay vì để route tự tính (sửa 2026-12-08) ──────────
   * Route `/api/session/delete` từng trả `deletedUntil = now + 24h`. NFR-S6 yêu
   * cầu "xoá trong vòng 24h" — đó là HẠN CHÓT, không phải thời điểm xoá. Việc
   * xoá xảy ra NGAY trong transaction này, nên con số `now + 24h` là một lời
   * hứa về tương lai mà thực tế đã hoàn tất. Người dùng đọc "xoá lúc X" còn
   * hiểu đúng hơn "sẽ xoá trước X" — và ta không phải bịa mốc.
   */
  readonly deletedAt: Date | string | null
}

/**
 * Xoá dữ liệu ngay (NFR-S6 cho phép tới 24h, ta làm sớm hơn hạn). Trả về số
 * ván được GIỮ LẠI để endpoint có thể khẳng định với client rằng lịch sử đối
 * thủ không mất.
 */
export async function anonymizePlayer(db: Db, playerId: string): Promise<AnonymizeResult> {
  const result = await db.transaction(async (tx) => {
    // Phải có RETURNING: PGlite (và pg) trả `rows: []` cho UPDATE không RETURNING.
    // Dùng rows.length để detect no-op ⇒ không RETURNING là luôn tưởng là no-op.
    const updated = await tx.query<{ id: string; deleted_at: Date | string }>(
      `UPDATE players
          SET deleted_at = now(), display_name = NULL
        WHERE id = $1 AND deleted_at IS NULL
        RETURNING id, deleted_at`,
      [playerId],
    )
    if (updated.rows.length === 0) {
      return { gamesKept: 0, consentsDeleted: false, deletedAt: null }
    }
    await tx.query('DELETE FROM consents WHERE player_id = $1', [playerId])
    // P1: tiến độ/streak cũng là dữ liệu cá nhân — xoá cùng transaction.
    await tx.query('DELETE FROM daily_puzzle_progress WHERE player_id = $1', [playerId])
    await tx.query('DELETE FROM daily_streaks WHERE player_id = $1', [playerId])
    await tx.query('DELETE FROM suspicious_activity WHERE player_id = $1', [playerId])
    const games = await tx.query<{ count: number }>(
      'SELECT count(*)::int AS count FROM games WHERE black_player = $1 OR white_player = $1',
      [playerId],
    )
    return { gamesKept: games.rows[0]?.count ?? 0, consentsDeleted: true, deletedAt: updated.rows[0]?.deleted_at ?? null }
  })
  /**
   * Xoá cache bảng xếp hạng SAU khi commit.
   *
   * ── Vì sao bắt buộc (PII, sửa 2026-12-07) ─────────────────────────────────
   * `weeklyTop` cache 5 phút cả `display_name` đã JOIN sẵn. `anonymizePlayer`
   * đặt `display_name = NULL`, nhưng nếu cache đang giữ row cũ thì bảng xếp
   * hạng công khai vẫn hiện TÊN THẬT của người vừa xoá dữ liệu thêm 5 phút —
   * đúng thứ F-13 AC5 / NFR-S6 hứa là đã chấm dứt.
   *
   * Đặt SAU transaction: nếu transaction rollback thì cache cũ vẫn đúng, không
   * cần xoá (chỉ tốn một lần đọc lại).
   */
  resetLeaderboardCache()
  return result
}
