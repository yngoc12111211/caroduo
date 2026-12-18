/**
 * POST /api/rooms/[code]/moves — đi nước correspondence (story 5-4 AC1).
 *
 * ── Dùng CHUNG `commitMove` của 4-2 ───────────────────────────────────────
 * Không viết lại luật/validate/concurrency ở route. Route chỉ: xác thực
 * (middleware đã verify cookie → header), chặn sai chế độ, parse body, gọi
 * `commitMove`, rồi trả `GameState` MỚI do server replay (I1 — client KHÔNG tự
 * replay). Không mở WebSocket, không cần opponent online.
 *
 * ── Lỗi ───────────────────────────────────────────────────────────────────
 * `MoveError` map sang HTTP rõ ràng: sai lượt/ô ⇒ 400; conflict/game over ⇒
 * 409; người lạ ⇒ 403; ván chưa bắt đầu ⇒ 409. Mọi case đều có message tiếng
 * Việt, không lộ UUID hay stack.
 */

import { NextResponse, type NextRequest } from 'next/server'

import { getDb } from '../../../../../server/db/pool'
import { applyGameFinished, type FinishedWinner } from '../../../../../server/repo/game-finish'
import {
  commitMove,
  findPlayingGameForRoom,
  MoveError,
  type MoveErrorCode,
} from '../../../../../server/repo/moves'
import { buildRoomView } from '../../../../../server/repo/room-lookup'
import { PLAYER_HEADER } from '../../../../../server/session'
import { isValidCode } from '../../../../../shared/join-code'

interface MoveBody {
  col?: unknown
  row?: unknown
  expectedMoveCount?: unknown
}

const STATUS_BY_CODE: Record<MoveErrorCode, number> = {
  MOVE_REJECTED: 400,
  MOVE_CONFLICT: 409,
  NOT_A_PLAYER: 403,
  GAME_NOT_STARTED: 409,
  GAME_OVER: 409,
  CORRUPT_LOG: 500,
}

function messageFor(error: MoveError): string {
  const code = error.info.code
  if (code === 'MOVE_REJECTED') {
    switch (error.info.reason) {
      case 'not_your_turn': return 'Chưa tới lượt của bạn.'
      case 'occupied': return 'Ô này đã có quân.'
      case 'out_of_bounds': return 'Nước đi ngoài bàn.'
      default: return 'Nước đi bị từ chối.'
    }
  }
  if (code === 'MOVE_CONFLICT') return 'Có nước đi khác vừa được ghi. Bàn sẽ được làm mới.'
  if (code === 'NOT_A_PLAYER') return 'Bạn không phải người chơi trong ván này.'
  if (code === 'GAME_OVER') return 'Ván đã kết thúc.'
  if (code === 'GAME_NOT_STARTED') return 'Ván này chưa bắt đầu.'
  return 'Dữ liệu ván bị lỗi, tạm thời không ghi được nước.'
}

function isNonNegativeInt(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0
}

/** `games.status` sau nước cuối ⇒ người thắng mà leaderboard cần biết. */
function winnerFromStatus(status: string): FinishedWinner {
  if (status === 'black_win') return 'black'
  if (status === 'white_win') return 'white'
  return 'draw'
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ code: string }> },
) {
  const playerId = request.headers.get(PLAYER_HEADER)
  if (playerId === null) {
    return NextResponse.json({ error: 'missing_player_id' }, { status: 401 })
  }

  const { code } = await context.params
  if (!isValidCode(code)) {
    return NextResponse.json({ error: 'invalid_code' }, { status: 400 })
  }

  const db = getDb()
  // Một lần tra phòng thay vì `isCorrespondenceRoom` + `buildRoomView` (cùng
  // bảng rooms, cùng thứ tự chọn phòng). Mode nằm sẵn trong `view.room` — như
  // `state/route.ts`; nhờ vậy route không thể kiểm mode trên phòng này rồi ghi
  // nước vào phòng khác cùng mã.
  const view = await buildRoomView(db, code)
  if (view.kind === 'not_found') {
    return NextResponse.json({ error: 'room_not_found' }, { status: 404 })
  }
  if ('room' in view && view.room.mode !== 'correspondence') {
    return NextResponse.json(
      { error: 'wrong_mode', note: 'Phòng này dùng kết nối trực tiếp — hãy mở lại link phòng.' },
      { status: 400 },
    )
  }
  if (view.kind !== 'playing') {
    return NextResponse.json({ error: 'game_not_playing' }, { status: 409 })
  }

  let body: MoveBody
  try {
    body = (await request.json()) as MoveBody
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 })
  }
  const { col, row, expectedMoveCount } = body
  if (!isNonNegativeInt(col) || !isNonNegativeInt(row) || !isNonNegativeInt(expectedMoveCount)) {
    return NextResponse.json({ error: 'invalid_move' }, { status: 400 })
  }

  const gameId = await findPlayingGameForRoom(db, view.room.id)
  if (gameId === null) {
    return NextResponse.json({ error: 'game_not_playing' }, { status: 409 })
  }

  try {
    const result = await commitMove(db, {
      gameId,
      playerId,
      col,
      row,
      expectedMoveCount,
    })
    // `commitMove` đã trả state MỚI sau khi replay + validate ở server (I1).
    // Trước đây route gọi `buildRoomView` lần nữa sau commit ⇒ SELECT phòng+ván
    // + replay toàn bộ `move_log` thêm lần nữa cho mỗi nước đi correspondence.
    if (result.status === 'playing') {
      return NextResponse.json({
        moveNumber: result.moveNumber,
        player: result.player,
        outcome: result.outcome,
        status: result.status,
        state: result.state,
      })
    }
    // Nước vừa đi làm ván KẾT THÚC (`result.status` là black_win/white_win/draw).
    // Bug #1 (sửa 2026-12-03): ván correspondence kết thúc qua REST KHÔNG đi
    // qua gateway, nên trước đây không ai ghi leaderboard/WCM/end_reason cho
    // nó. `applyGameFinished` là cửa chung cho mọi đường kết thúc ván.
    await applyGameFinished(db, gameId, winnerFromStatus(result.status))
    return NextResponse.json({
      moveNumber: result.moveNumber,
      player: result.player,
      outcome: result.outcome,
      status: result.status,
      state: result.state,
    })
  } catch (err) {
    if (err instanceof MoveError) {
      return NextResponse.json(
        { error: err.info.code, reason: err.info.reason, message: messageFor(err) },
        { status: STATUS_BY_CODE[err.info.code] ?? 500 },
      )
    }
    throw err
  }
}
