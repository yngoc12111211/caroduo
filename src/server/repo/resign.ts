/**
 * Xin thua — kết thúc ván ngay, đối thủ thắng, `end_reason = 'resign'`.
 *
 * ── Vì sao phải là UPDATE nguyên tử ───────────────────────────────────────
 * Cùng lúc người chơi bấm "Xin thua", đối thủ có thể vừa đi nước quyết định
 * hoặc AI vừa trả lời. Nếu đọc trạng thái trước rồi mới ghi, hai bên cùng
 * "thắng" và bên sau ghi đè bên trước. Điều kiện `status = 'playing'` nằm
 * TRONG câu UPDATE: chỉ một lệnh thắng, lệnh kia nhận 0 row rồi được chẩn
 * đoán thành lỗi `game_over`.
 *
 * Chỉ người THAM GIA ván mới xin thua được (`black_player`/`white_player`);
 * ván AI có `white_player = NULL` ⇒ người chơi (Đen) xin thua ⇒ Trắng thắng.
 *
 * Không gọi `applyGameFinished` ở đây: caller (gateway / route REST) gọi SAU
 * khi UPDATE thành công — đó là cửa chung cho MỌI đường kết thúc ván.
 */

import type { Db } from '../db/types'

export type ResignError = 'game_not_started' | 'not_a_player' | 'game_over'

export type ResignResult =
  | { readonly ok: true; readonly winner: 'black' | 'white' }
  | { readonly ok: false; readonly error: ResignError }

export async function resignGame(
  db: Db,
  gameId: string,
  playerId: string,
): Promise<ResignResult> {
  const { rows } = await db.query<{ status: string }>(
    `UPDATE games
        SET status = CASE WHEN black_player = $2 THEN 'white_win' ELSE 'black_win' END,
            end_reason = 'resign',
            ended_at = now()
      WHERE id = $1
        AND status = 'playing'
        AND (black_player = $2 OR white_player = $2)
      RETURNING status`,
    [gameId, playerId],
  )
  const row = rows[0]
  if (row !== undefined) {
    return { ok: true, winner: row.status === 'black_win' ? 'black' : 'white' }
  }

  // 0 row: phân biệt lý do để client nhận câu đúng (không lộ nội bộ).
  const { rows: info } = await db.query<{ status: string; is_player: boolean }>(
    `SELECT status,
            (black_player = $2 OR white_player = $2) AS is_player
       FROM games
      WHERE id = $1
      LIMIT 1`,
    [gameId, playerId],
  )
  const game = info[0]
  if (game === undefined) return { ok: false, error: 'game_not_started' }
  if (!game.is_player) return { ok: false, error: 'not_a_player' }
  return { ok: false, error: 'game_over' }
}
