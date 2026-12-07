/**
 * POST /api/ads/reward — nhận token reward ĐÃ ĐƯỢC SSV XÁC NHẬN (story 7-5).
 *
 *   demo — E2E/dev: phát token ngay (không tiền thật).
 *   gam  — BẮT BUỘC `sessionId`; token chỉ tồn tại sau callback
 *          GET /api/ads/ssv từ server Google. Client KHÔNG tự xác nhận.
 *
 * Một token đổi được đúng một hint (xem /api/rooms/[code]/hint).
 */

import { NextResponse, type NextRequest } from 'next/server'

import { adsConfig } from '../../../../server/ads/config'
import { AD_DAILY_CAP } from '../../../../shared/ads'
import { getDb } from '../../../../server/db/pool'
import { isPlayerDeleted, playerDeletedResponse } from '../../../../server/player-deleted'
import { hintAvailability } from '../../../../server/repo/ad-hints'
import { issueReward } from '../../../../server/repo/ad-rewards'
import { tokenForSession } from '../../../../server/repo/ad-sessions'
import { ensurePlayer } from '../../../../server/repo/players'
import { cookieSecret, PLAYER_HEADER } from '../../../../server/session'
import { isValidCode } from '../../../../shared/join-code'

interface RewardBody {
  sessionId?: unknown
}

export async function POST(request: NextRequest) {
  const playerId = request.headers.get(PLAYER_HEADER)
  if (playerId === null) return NextResponse.json({ error: 'missing_player_id' }, { status: 401 })

  const config = adsConfig()
  if (config.provider === 'none') {
    return NextResponse.json({ error: 'ads_disabled', note: 'Chưa chọn đối tác quảng cáo.' }, { status: 403 })
  }

  let body: RewardBody = {}
  try {
    body = (await request.json()) as RewardBody
  } catch {
    // demo không cần body.
  }
  const db = getDb()
  try {
    await ensurePlayer(db, playerId)
  } catch (err) {
    if (isPlayerDeleted(err)) return playerDeletedResponse()
    throw err
  }

  /**
   * Chặn TRƯỚC khi cấp token (sửa 2026-12-03): token chỉ đổi được thành gợi ý
   * của một ván ĐÃ kết thúc. Nếu client xin token cho một ván chưa xong, token
   * đó vô dụng — nhưng nó vẫn bị tính vào cap 3/ngày (`ad_rewards` INSERT) và
   * người chơi mất một lượt. Stopping it here keeps the daily cap honest.
   *
   * `code` tuỳ chọn: thiếu thì giữ hành vi cũ (route hint vẫn kiểm lần cuối).
   */
  const code = request.nextUrl.searchParams.get('code')
  if (code !== null && isValidCode(code)) {
    const availability = await hintAvailability(db, code, playerId)
    if (availability !== 'ok') {
      const status =
        availability === 'not_a_player' ? 403 : availability === 'not_found' ? 404 : 409
      return NextResponse.json({ error: availability }, { status })
    }
  }

  if (config.provider === 'gam') {
    if (typeof body.sessionId !== 'string' || body.sessionId.length === 0 || body.sessionId.length > 256) {
      return NextResponse.json({ error: 'missing_session' }, { status: 400 })
    }
    const token = await tokenForSession(db, playerId, body.sessionId, cookieSecret())
    if (token === null) {
      return NextResponse.json({ error: 'ad_not_verified' }, { status: 403 })
    }
    const status = await rewardRemaining(db, playerId)
    return NextResponse.json({ token, remaining: status })
  }

  const result = await issueReward(db, playerId, { enabled: true })
  if (!result.ok) {
    const status = result.error === 'minor' ? 403 : result.error === 'player_missing' ? 401 : 429
    return NextResponse.json({ error: result.error }, { status })
  }
  return NextResponse.json({ token: result.token, remaining: result.remaining })
}

async function rewardRemaining(db: ReturnType<typeof getDb>, playerId: string): Promise<number> {
  const { rows } = await db.query<{ count: number }>(
    `SELECT count(*)::int AS count FROM ad_rewards
      WHERE player_id = $1 AND day = (now() AT TIME ZONE 'UTC')::date`,
    [playerId],
  )
  return Math.max(0, AD_DAILY_CAP - (rows[0]?.count ?? 0))
}
