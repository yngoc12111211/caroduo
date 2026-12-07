/**
 * POST /api/session/restore — khôi phục cookie từ một hint do client tự giữ
 * (F-13 AC2).
 *
 * ── Hint KHÔNG phải credential ────────────────────────────────────────────
 * Server phải kiểm DB (`players` active) rồi TỰ set lại cookie đã ký. Không bao
 * giờ tin một playerId do client gửi để cấp quyền — nếu không, attacker gửi ID
 * người khác là chiếm luôn (architecture A4).
 *
 * ── Ai gọi route này ──────────────────────────────────────────────────────
 * Không có client code nào tự động gọi: cookie `httpOnly` 1 năm đã tự sống sót
 * khi localStorage bị xoá, nên F-13 AC2 được thoả ngay ở tầng cookie. Route
 * giữ lại làm đường khôi phục THỦ CÔNG (người dùng dán lại ID cũ) và cho
 * `scripts/e2e-session.mjs` kiểm bất biến "hint không phải credential".
 * Nếu sau này nối client bootstrap, nhớ sửa cả `privacy/page.tsx`.
 */

import { NextResponse, type NextRequest } from 'next/server'

import { getDb } from '../../../../server/db/pool'
import { findActivePlayer } from '../../../../server/repo/players'
import { COOKIE_NAME, cookieOptions, createSessionConfig, signPlayerId } from '../../../../server/session'

interface RestoreBody {
  hint?: unknown
}

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

function isHint(body: RestoreBody): body is { hint: string } {
  return typeof body.hint === 'string' && UUID_V4.test(body.hint)
}

export async function POST(request: NextRequest) {
  let body: RestoreBody
  try {
    body = (await request.json()) as RestoreBody
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 })
  }
  if (!isHint(body)) {
    return NextResponse.json({ error: 'invalid_hint' }, { status: 400 })
  }

  const player = await findActivePlayer(getDb(), body.hint)
  if (player === null) {
    // Không lộ thông tin "ID này từng tồn tại hay không" — cùng một lỗi 403.
    return NextResponse.json({ error: 'hint_not_found' }, { status: 403 })
  }

  const config = createSessionConfig()
  const signed = signPlayerId(config, body.hint)
  const response = NextResponse.json({ playerId: body.hint, restored: true })
  response.cookies.set(COOKIE_NAME, signed, cookieOptions(config))
  return response
}
