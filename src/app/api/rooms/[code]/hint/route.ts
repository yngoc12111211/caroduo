/**
 * POST /api/rooms/[code]/hint — đổi 1 reward token lấy gợi ý nước đi (F-16 AC2).
 *
 * Server replay `move_log` do chính DB lưu, tính nước nên đi bằng AI core,
 * rồi trả toạ độ dạng `H08`. Không tin bàn hay log từ client; không lộ UUID.
 * Token chỉ tiêu được MỘT lần — consume atomic ở repo.
 */

import { NextResponse, type NextRequest } from 'next/server'

import { adsProviderFromEnv } from '../../../../../server/ads/config'
import { getDb } from '../../../../../server/db/pool'
import { hintForFinishedGame } from '../../../../../server/repo/ad-hints'
import { consumeReward } from '../../../../../server/repo/ad-rewards'
import { PLAYER_HEADER } from '../../../../../server/session'
import { isValidCode } from '../../../../../shared/join-code'

interface HintBody {
  token?: unknown
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ code: string }> },
) {
  const playerId = request.headers.get(PLAYER_HEADER)
  if (playerId === null) return NextResponse.json({ error: 'missing_player_id' }, { status: 401 })
  if (adsProviderFromEnv() === 'none') {
    return NextResponse.json({ error: 'ads_disabled' }, { status: 403 })
  }

  const { code } = await context.params
  if (!isValidCode(code)) return NextResponse.json({ error: 'invalid_code' }, { status: 400 })

  let body: HintBody
  try {
    body = (await request.json()) as HintBody
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 })
  }
  if (typeof body.token !== 'string' || body.token.length === 0 || body.token.length > 256) {
    return NextResponse.json({ error: 'invalid_token' }, { status: 400 })
  }

  const db = getDb()
  const found = await hintForFinishedGame(db, code, playerId)
  if (found === null) return NextResponse.json({ error: 'not_found' }, { status: 404 })
  if (!found.result.ok || found.result.hint === undefined) {
    return NextResponse.json({ error: found.result.error ?? 'no_move' }, { status: 409 })
  }

  // Tiêu token TRƯỚC khi trả hint. Nếu token đã dùng/sai player ⇒ KHÔNG trả hint
  // (AC3: bỏ ad giữa chừng không nhận lợi ích, cũng không bị phạt).
  const spent = await consumeReward(db, playerId, body.token, found.gameId)
  if (!spent) return NextResponse.json({ error: 'token_invalid_or_used' }, { status: 403 })

  return NextResponse.json({ hint: found.result.hint })
}
