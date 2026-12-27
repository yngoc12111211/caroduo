/**
 * F-18 AC2 — "Đấu lại": tạo ván MỚI trong cùng phòng, ĐỔI BÊN đi trước.
 *
 * ── Quy tắc ────────────────────────────────────────────────────────────────
 * - Chỉ participant của ván cuối được gọi (không cho spectator tạo ván).
 * - Đã có ván `playing` trong phòng ⇒ trả ván đó (idempotent, 2 người bấm
 *   cùng lúc vẫn chỉ có 1 ván mới).
 * - `SELECT ... FOR UPDATE` khóa row phòng: hai request cùng lúc không tạo
 *   được hai ván (PGlite serialize transaction, production pg dùng row lock).
 * - Kế thừa rule_set / opening_rule / board_size TỪ DB; KHÔNG tin client.
 * - Đổi màu: black/white của ván mới = hoán vị của ván trước ⇒ người từng
 *   đi sau (Trắng) giờ đi trước (Đen, R7).
 * - Ván AI: KHÔNG đổi bên được (AI luôn Trắng, người luôn Đen — 4-5 D2), nên
 *   đấu lại = một ván AI mới trong cùng phòng, người chơi vẫn đi Đen. Trước
 *   2026-12-13 nhánh này trả `no_finished_game`, nên sau mỗi ván solo người
 *   chơi chỉ còn đường "Tạo phòng mới" → form 4 lựa chọn. Đó là đường rơi
 *   chính của sản phẩm (nút "Đánh với AI" ở trang chủ), nên mất nó là mất
 *   vòng chơi lại rẻ nhất.
 *
 * I3: SQL chỉ ở `server/repo/`. Mọi thao tác ghi nằm trong 1 transaction.
 */

import type { Db } from '../db/types'
import { findActivePlayer } from './players'
import { currentRoomIdForCode } from './room-lookup'
import { loadSeriesInfo } from './series'

export type RematchError =
  | 'room_not_found'
  | 'not_a_player'
  | 'no_finished_game'
  | 'bad_mode'
  | 'unsupported_opening'

export interface RematchResult {
  readonly gameId: string
  readonly code: string
  readonly mode: 'realtime' | 'correspondence'
  readonly created: boolean
  /**
   * Row phòng THẬT của ván mới — dùng để thông báo SSE cho ĐÚNG phòng.
   * Mã phòng có thể bị phòng khác dùng lại; chỉ báo theo `code` sẽ đánh thức
   * cả tab đang chờ ở phòng không liên quan.
   */
  readonly roomId: string
}

export type RematchOutcome =
  | { readonly ok: true; readonly result: RematchResult }
  | { readonly ok: false; readonly error: RematchError }

interface GameRow {
  readonly id: string
  readonly black: string
  /** `null` khi là ván AI (Trắng không có player row). */
  readonly white: string | null
  readonly is_ai: boolean
  readonly series_no: number
}

/**
 * Tạo (hoặc trả lại) ván đấu lại. Idempotent để người thắng và người thua
 * cùng bấm "Đấu lại" vẫn chỉ sinh đúng 1 ván mới.
 */
export async function createRematch(
  db: Db,
  code: string,
  playerId: string,
): Promise<RematchOutcome> {
  return db.transaction(async (tx) => {
    // Khóa row phòng TRƯỚC mọi quyết định — race hai request cùng bấm.
    const roomRows = await tx.query<{
      id: string
      code: string
      mode: string
      rule_set: string
      opening_rule: string
      board_size: number
      best_of: number
      status: string
    }>(
      `SELECT id, code, mode, rule_set, opening_rule, board_size, best_of, status
         FROM rooms
        WHERE code = $1 AND status IN ('playing', 'waiting', 'finished')
        ORDER BY CASE status
                   WHEN 'playing' THEN 0
                   WHEN 'waiting' THEN 1
                   ELSE 2
                 END,
                 created_at DESC
        FOR UPDATE OF rooms
        LIMIT 1`,
      [code],
    )
    const room = roomRows.rows[0]
    if (room === undefined) return { ok: false, error: 'room_not_found' }
    /**
     * Bug (sửa 2026-12-03) — mã phòng đã bị phòng KHÁC dùng lại.
     *
     * Từ khi `rooms.status='finished'` được ghi thật, `idx_rooms_code_active`
     * (partial UNIQUE) nhả mã, nên một phòng mới có thể nhận đúng mã này và
     * đang `waiting`. Câu SELECT trên (có xếp hạng) giờ chọn phòng MỚI — đúng
     * ý người dùng link. Nhưng nếu phòng mới chưa có ván nào thì đây không thể
     * là phòng của `playerId`, và UPDATE `status='playing'` sau đó sẽ đụng
     * unique index ⇒ 23505 ⇒ route trả 500 (test
     * `tests/integration/rematch-code-reuse.test.ts` bắt được).
     *
     * Trả `room_not_found`: phòng mà người chơi đang xem KHÔNG còn tồn tại.
     */
    if (room.status === 'waiting') return { ok: false, error: 'room_not_found' }
    if (room.mode !== 'realtime' && room.mode !== 'correspondence') {
      return { ok: false, error: 'bad_mode' }
    }
    // Swap2 chưa ship ở v1 — replay dựng sai bàn nếu tạo ván mới.
    if (room.opening_rule !== 'none') return { ok: false, error: 'unsupported_opening' }

    // Ván trước: gần nhất đã kết thúc. Bao gồm cả ván AI (`white_player` NULL)
    // — xem ghi chú đầu file.
    const finished = await tx.query<GameRow>(
      `SELECT id, black_player AS black, white_player AS white, is_ai, series_no
         FROM games
        WHERE room_id = $1
          AND status IN ('black_win', 'white_win', 'draw', 'abandoned')
          AND black_player IS NOT NULL
          AND (is_ai = true OR white_player IS NOT NULL)
        ORDER BY COALESCE(ended_at, started_at) DESC, started_at DESC
        LIMIT 1`,
      [room.id],
    )
    const previous = finished.rows[0]
    if (previous === undefined) return { ok: false, error: 'no_finished_game' }
    if (playerId !== previous.black && playerId !== previous.white) {
      return { ok: false, error: 'not_a_player' }
    }
    // Player đã anonymize (NFR-S6) không được tạo ván mới.
    if (await findActivePlayer(tx, playerId) === null) {
      return { ok: false, error: 'not_a_player' }
    }
    // Ván AI chỉ tồn tại ở chế độ đánh ngay; nếu không, view sẽ dựng sai bàn.
    if (previous.is_ai && room.mode !== 'realtime') {
      return { ok: false, error: 'bad_mode' }
    }

    // Đã có ván đang chơi ⇒ đây là retry / người kia vừa bấm ⇒ trả ván đó.
    const playing = await tx.query<{ id: string }>(
      `SELECT id FROM games WHERE room_id = $1 AND status = 'playing'
        ORDER BY started_at DESC LIMIT 1`,
      [room.id],
    )
    if (playing.rows[0] !== undefined) {
      return {
        ok: true,
        result: {
          gameId: playing.rows[0].id,
          code: room.code,
          mode: room.mode,
          created: false,
          roomId: room.id,
        },
      }
    }

    // Đấu loạt: loạt chưa xong ⇒ ván kế tiếp CÙNG `series_no`; loạt đã xong
    // (đủ `winsNeeded` hoặc đủ `best_of` ván) ⇒ mở loạt mới `series_no + 1`.
    // Ván đơn / ván AI luôn `series_no = 1`.
    let nextSeriesNo = 1
    if (room.best_of > 1 && !previous.is_ai) {
      const series = await loadSeriesInfo(tx, room.id, room.best_of)
      nextSeriesNo =
        series !== null && series.complete ? series.seriesNo + 1 : previous.series_no
    }

    // F-18 AC2: đổi bên — người đi sau ở ván trước thành Đen (đi trước) ở ván mới.
    // Dùng VALUES thay vì INSERT..SELECT: dữ liệu đã đọc từ room (đang bị khóa),
    // không cần query lại rooms trong cùng transaction.
    //
    // Ván AI: không có người ở ghế Trắng để hoán vị. Người chơi luôn Đen (4-5
    // D2) nên ván mới cũng vậy — `white_player = NULL`, `is_ai = true`.
    const inserted = previous.is_ai
      ? await tx.query<{ id: string }>(
          `INSERT INTO games (room_id, black_player, white_player, rule_set, opening_rule,
                              board_size, status, started_at, is_ai, series_no)
           VALUES ($1, $2, NULL, $3, $4, $5, 'playing', now(), true, 1)
           RETURNING id`,
          [room.id, previous.black, room.rule_set, room.opening_rule, room.board_size],
        )
      : await tx.query<{ id: string }>(
          `INSERT INTO games (room_id, black_player, white_player, rule_set, opening_rule,
                              board_size, status, started_at, is_ai, series_no)
           VALUES ($1, $2, $3, $4, $5, $6, 'playing', now(), false, $7)
           RETURNING id`,
          [
            room.id, previous.white, previous.black, room.rule_set, room.opening_rule,
            room.board_size, nextSeriesNo,
          ],
        )
    const gameId = inserted.rows[0]?.id
    if (gameId === undefined) throw new Error('createRematch: INSERT game trả về 0 row')

    // Phòng đã bị đóng (`finished`) khi ván trước kết thúc để nhả mã phòng.
    // Ván mới đang chơi ⇒ phải mở lại, nếu không `seatAvailability`,
    // `findRoomMode` và `idx_rooms_code_active` đều coi phòng này đã xong.
    await tx.query("UPDATE rooms SET status = 'playing' WHERE id = $1", [room.id])

    return {
      ok: true,
      result: { gameId, code: room.code, mode: room.mode, created: true, roomId: room.id },
    }
  })
}

/**
 * GET nhẹ cho client đang đứng ở màn hình kết quả: biết phòng đã có ván mới
 * chưa để tự tải lại. SELECT-only, KHÔNG lộ playerId/UUID người chơi.
 *
 * ── Không được kéo người chơi sang phòng của NGƯỜI KHÁC (sửa 2026-12-03) ────
 * Mã phòng được NHẢ khi phòng cũ `finished` (partial unique index chỉ giữ một
 * phòng active mỗi mã). Một người hoàn toàn khác có thể nhận lại mã đó, vào
 * chơi, và phòng mới chuyển sang `playing`.
 *
 * Bản cũ lọc `status IN ('playing','finished') ORDER BY created_at DESC`, nên
 * lúc đó nó chọn phòng MỚI, trả `status:'playing'`, và tab đang chờ của người
 * chơi phòng CŨ gọi `location.reload()` — họ bị ném vào ván của người lạ.
 *
 * Vì vậy khi biết `playerId`, chỉ báo `'playing'` nếu người đó THỰC SỰ là
 * participant của ván đang chơi (đúng trường hợp "đối thủ vừa bấm Đấu lại").
 * Không phải participant ⇒ `'finished'`, tab không reload.
 */
export async function rematchStatus(
  db: Db,
  code: string,
  playerId?: string,
): Promise<{
  readonly gameId: string | null
  readonly status: 'playing' | 'finished' | 'unavailable'
} | null> {
  const roomId = await currentRoomIdForCode(db, code)
  if (roomId === null) return null
  const { rows: games } = await db.query<{
    id: string
    status: string
    black_player: string | null
    white_player: string | null
  }>(
    `SELECT id, status, black_player, white_player FROM games WHERE room_id = $1
      ORDER BY CASE WHEN status = 'playing' THEN 0 ELSE 1 END, started_at DESC, id DESC
      LIMIT 1`,
    [roomId],
  )
  const game = games[0]
  if (game === undefined) return { gameId: null, status: 'unavailable' }
  if (game.status !== 'playing') return { gameId: game.id, status: 'finished' }

  const mine =
    playerId === undefined ||
    game.black_player === playerId ||
    game.white_player === playerId
  return { gameId: game.id, status: mine ? 'playing' : 'finished' }
}
