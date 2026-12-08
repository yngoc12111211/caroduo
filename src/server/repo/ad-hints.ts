/**
 * Gợi ý nước đi đổi lấy reward — story 7-5. SQL CHỈ ở đây (I3).
 *
 * Hint CHỈ phát cho ván ĐÃ KẾT THÚC — lợi ích là "học lại nước nên đi",
 * không phải trợ giúp trong ván đang chơi (đối thủ không bị ảnh hưởng).
 * Không lộ UUID ra response: chỉ trả toạ độ A01..S19 dạng con người đọc được.
 */

import { chooseMoveForLog } from '../../core/ai/choose-move'
import { encodeMove } from '../../core/rules/notation'
import type { ImplementedRulesetId } from '../../core/rules/rulesets'
import type { BoardSize, Position } from '../../shared/types'
import type { Db } from '../db/types'
import { currentRoomIdForCode } from './room-lookup'

export type HintErrorCode = 'not_found' | 'not_finished' | 'not_a_player' | 'no_move' | 'corrupt_log'

export interface HintResult {
  readonly ok: boolean
  readonly hint?: { readonly col: string; readonly row: number; readonly notation: string }
  readonly error?: HintErrorCode
}

interface FinishedGameRow {
  readonly id: string
  readonly rule_set: string
  readonly board_size: number
  readonly move_log: string
  readonly status: string
  readonly black_player: string | null
  readonly white_player: string | null
}

/** Status của ván ĐÃ kết thúc THẬT (có kết quả để học lại). */
const RESULT_STATUS_SQL = "('black_win', 'white_win', 'draw')"

/**
 * Ván mà gợi ý sẽ nói về — ưu tiên ván ĐÃ KẾT THÚC, không phải ván mới nhất.
 *
 * ── Vì sao không `ORDER BY started_at DESC` trần (sửa 2026-12-03) ───────────
 * Phòng có thể chứa nhiều ván: "Đấu lại" (F-18 AC2) thêm ván MỚI cùng phòng.
 * Nếu chọn ván mới nhất bất kể trạng thái thì, trong lúc tab kia vừa tạo ván
 * mới (đang `playing`), người còn ở màn hình kết quả bấm "Xem gợi ý" sẽ nhận
 * `not_finished` — dù ngay đó CÓ một ván đã xong để học lại. Tệ hơn ở chế độ
 * GAM: họ đã xem xong quảng cáo (mất 1/3 lượt trong ngày) rồi mới bị từ chối.
 *
 * Xếp hạng 3 bậc: ván có kết quả (win/draw) > `abandoned` > `playing`.
 * `abandoned` đứng trên `playing` để gợi ý vẫn trả `not_finished` (đúng: ván
 * bỏ dở không có gì để học) thay vì im lặng chọn một ván đang chơi.
 */
async function loadHintGame(db: Db, code: string): Promise<FinishedGameRow | null> {
  // Chọn ĐÚNG phòng đang mang mã này (mã có thể đã bị phòng mới dùng lại) —
  // xem `currentRoomIdForCode`. Join thẳng `r.code = $1` sẽ lấy ván của phòng
  // CŨ và gợi ý nước đi trên bàn của người khác.
  const roomId = await currentRoomIdForCode(db, code)
  if (roomId === null) return null
  const { rows } = await db.query<FinishedGameRow>(
    `SELECT g.id, g.rule_set, g.board_size, g.move_log, g.status,
            g.black_player, g.white_player
       FROM games g
      WHERE g.room_id = $1
      ORDER BY CASE
                 WHEN g.status IN ${RESULT_STATUS_SQL} THEN 0
                 WHEN g.status = 'abandoned' THEN 1
                 ELSE 2
               END,
               g.started_at DESC, g.id DESC
      LIMIT 1`,
    [roomId],
  )
  return rows[0] ?? null
}

export type HintAvailability = 'ok' | 'not_found' | 'not_finished' | 'not_a_player'

/**
 * Có lấy được gợi ý hay không — RẺ, không chạy AI.
 *
 * Dùng để CHẶN TRƯỚC khi mở phiên quảng cáo: nếu ván chưa xong thì đừng để
 * người chơi xem một quảng cáo rồi mới nhận 409 (họ mất một lượt reward trong
 * ngày mà không có gì). Route `/api/ads/session` và `/api/ads/reward` gọi hàm này.
 */
export async function hintAvailability(
  db: Db,
  code: string,
  playerId?: string,
): Promise<HintAvailability> {
  const game = await loadHintGame(db, code)
  if (game === null) return 'not_found'
  if (
    playerId !== undefined &&
    game.black_player !== playerId &&
    game.white_player !== playerId
  ) {
    return 'not_a_player'
  }
  if (game.status === 'playing' || game.status === 'abandoned') return 'not_finished'
  return 'ok'
}

export async function hintForFinishedGame(
  db: Db,
  code: string,
  playerId?: string,
): Promise<{ readonly gameId: string; readonly result: HintResult } | null> {
  const game = await loadHintGame(db, code)
  if (game === null) return null
  if (
    playerId !== undefined &&
    game.black_player !== playerId &&
    game.white_player !== playerId
  ) {
    return { gameId: game.id, result: { ok: false, error: 'not_a_player' } }
  }
  if (game.status === 'playing' || game.status === 'abandoned') {
    return { gameId: game.id, result: { ok: false, error: 'not_finished' } }
  }

  // Replay từ move_log do SERVER lưu. Không tin bàn/phần log từ client.
  // Bỏ NƯỚC CUỐI: `chooseMove` trả null khi ván đã kết thúc. Gợi ý được tính
  // trên thế cờ NGAY TRƯỚC nước cuối — người chơi so sánh "nước mình đã đi"
  // với "nước nên đi", đúng mục đích học tập của F-16 AC1.
  const beforeLast = game.move_log.length >= 3 ? game.move_log.slice(0, -3) : ''
  let move: Position | null = null
  let notation = ''
  try {
    move = chooseMoveForLog(
      beforeLast,
      game.rule_set as ImplementedRulesetId,
      game.board_size as BoardSize,
    )
    // Định dạng `H08` phải do `encodeMove` sinh (nguồn sự thật DUY NHẤT của
    // `move_log`), không tự dựng bằng `String.fromCharCode(65 + col)`.
    //
    // ── Vì sao (sửa 2026-12-08) ───────────────────────────────────────────
    // Bản cũ chép lại công thức cột/hàng ở đây. Cột A..S liên tục nên hiện tại
    // ra cùng kết quả, nhưng đó là hai bản sao của một quy ước: đổi cách đánh
    // số hàng trong `notation.ts` (vd bỏ đệm 0) thì gợi ý vẫn ghi `H8` trong
    // khi log ghi `H08` — người chơi không đối chiếu được nước AI đề xuất với
    // ván thật, mà test parity duy nhất lại nằm ở `notation-lite`. Gọi thẳng
    // `encodeMove` thì không có bản sao nào để lệch.
    //
    // `encodeMove` ném `RangeError` khi toạ độ ngoài bàn; `chooseMoveForLog`
    // chỉ trả ô hợp lệ nên nhánh đó là bất khả — vẫn đặt trong `try` để một
    // lỗi lập trình biến thành `corrupt_log` (409) thay vì 500 cho người chơi.
    if (move !== null) notation = encodeMove(move, game.board_size as BoardSize)
  } catch {
    return { gameId: game.id, result: { ok: false, error: 'corrupt_log' } }
  }
  if (move === null) return { gameId: game.id, result: { ok: false, error: 'no_move' } }

  return {
    gameId: game.id,
    result: {
      ok: true,
      hint: {
        // Cột là ký tự đầu của notation do `encodeMove` sinh — không tự suy lại.
        col: notation.slice(0, 1),
        row: move.row + 1,
        notation,
      },
    },
  }
}
