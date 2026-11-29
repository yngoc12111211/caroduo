/**
 * GET /api/daily/puzzle — tiến độ bài hôm nay + streak của player hiện tại.
 * SSR dùng cùng repo này ở trang chủ; endpoint cho client refresh sau solve.
 */

import { NextResponse, type NextRequest } from 'next/server'

import { getDb } from '../../../../server/db/pool'
import { puzzleProgress } from '../../../../server/repo/daily-puzzle'
import { PLAYER_HEADER } from '../../../../server/session'

export async function GET(request: NextRequest) {
  const playerId = request.headers.get(PLAYER_HEADER)
  if (playerId === null) return NextResponse.json({ error: 'missing_player_id' }, { status: 401 })
  return NextResponse.json(await puzzleProgress(getDb(), playerId))
}
