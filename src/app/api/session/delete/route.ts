/**
 * POST /api/session/delete — "Xóa dữ liệu của tôi" (F-13 AC5, NFR-S6 < 24h).
 *
 * ── Không xoá cứng ────────────────────────────────────────────────────────
 * `anonymizePlayer` giữ games/leaderboard của đối thủ, chỉ đánh dấu deleted_at
 * và xoá consents. Cookie bị xóa để không tự đăng nhập lại ID cũ.
 *
 * ── `deletedAt` là mốc THẬT, không phải now+24h (sửa 2026-12-08) ──────────
 * NFR-S6 nói "xoá trong vòng 24h" — 24h là HẠN CHÓT, không phải thời điểm xoá.
 * Bản cũ trả `deletedUntil = now + 24h` trong khi `anonymizePlayer` đã xoá
 * xong ngay trong transaction ⇒ client nhận một mốc ở tương lai cho việc đã
 * rồi, và nếu ai đó tin con số đó là "lúc dữ liệu biến mất" thì sai.
 *
 * Giờ trả `deletedAt` đọc từ `RETURNING deleted_at` của DB. Vẫn giữ
 * `deadline` = now + 24h để client/audit đối chiếu hạn chót cam kết; hai
 * trường tách bạch nên không ai nhầm cái nào là cái nào.
 *
 * `deletedAt === null` nghĩa là không có gì để xoá (player không tồn tại hoặc
 * đã xoá trước đó — idempotent). Vẫn trả 200 vì mục tiêu cuối cùng đã đạt.
 */

import { NextResponse, type NextRequest } from 'next/server'

import { getDb } from '../../../../server/db/pool'
import { anonymizePlayer } from '../../../../server/repo/players'
import { EXPIRED_COOKIE, PLAYER_HEADER } from '../../../../server/session'

const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000

function toIso(value: Date | string | null): string | null {
  if (value === null) return null
  const date = value instanceof Date ? value : new Date(value)
  return Number.isNaN(date.getTime()) ? null : date.toISOString()
}

export async function POST(request: NextRequest) {
  const playerId = request.headers.get(PLAYER_HEADER)
  if (playerId === null) {
    return NextResponse.json({ error: 'missing_player_id' }, { status: 401 })
  }

  const now = Date.now()
  const result = await anonymizePlayer(getDb(), playerId)
  const response = NextResponse.json({
    ok: true,
    deletedAt: toIso(result.deletedAt),
    deadline: new Date(now + TWENTY_FOUR_HOURS_MS).toISOString(),
    gamesKept: result.gamesKept,
  })
  response.headers.set('set-cookie', EXPIRED_COOKIE)
  return response
}
