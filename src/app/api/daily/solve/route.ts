/**
 * POST /api/daily/solve — nộp nước giải bài hôm nay.
 *
 * Không tin `day` từ client: server lấy `todayUtc()`. Engine kiểm nước thật trước
 * khi ghi DB — client có gửi nước sai cũng chỉ nhận `wrong_move`, không tăng
 * streak. Không lộ UUID trong response.
 */

import { NextResponse, type NextRequest } from 'next/server'

import { getDb } from '../../../../server/db/pool'
import { isPlayerDeleted, playerDeletedResponse } from '../../../../server/player-deleted'
import { solveForDay } from '../../../../server/repo/daily-puzzle'
import { ensurePlayer } from '../../../../server/repo/players'
import { PLAYER_HEADER } from '../../../../server/session'

interface SolveBody {
  move?: unknown
}

export async function POST(request: NextRequest) {
  const playerId = request.headers.get(PLAYER_HEADER)
  if (playerId === null) return NextResponse.json({ error: 'missing_player_id' }, { status: 401 })

  let body: SolveBody
  try {
    body = (await request.json()) as SolveBody
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 })
  }
  if (typeof body.move !== 'string' || body.move.length > 5) {
    return NextResponse.json({ error: 'invalid_move' }, { status: 400 })
  }

  const db = getDb()
  try {
    await ensurePlayer(db, playerId)
  } catch (err) {
    if (isPlayerDeleted(err)) return playerDeletedResponse()
    throw err
  }
  const result = await solveForDay(db, playerId, body.move)
  if (!result.ok) {
    const status = result.error === 'player_missing' ? 401 : 400
    return NextResponse.json({ error: result.error ?? 'wrong_move', view: result.view }, { status })
  }
  return NextResponse.json(result.view)
}
