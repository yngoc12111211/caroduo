/**
 * POST /api/errors — NFR-O2 error tracking cho client.
 *
 * `playerId` LUÔN lấy từ header do middleware verify (3-1/A4) — KHÔNG tin
 * body. Attacker gửi body giả cũng không gắn được ID của người khác.
 * Mọi nội dung (message/stack/url) được sanitize trước khi log (NFR-S1/S5).
 *
 * Không ghi DB, không trả lỗi cho client — error reporter KHÔNG ĐƯỢC làm hỏng
 * trải nghiệm người chơi. Rate limit bounded để không spam log/RAM.
 */

import { NextResponse, type NextRequest } from 'next/server'

import { logJson } from '../../../server/log'
import {
  ErrorReportLimiter,
  normalizeErrorReport,
  type RawErrorReport,
} from '../../../server/error-report'
import { PLAYER_HEADER } from '../../../server/session'

/** Module-level: giữ limiter qua các request (giống metrics.ts). */
const limiter = new ErrorReportLimiter()

export async function POST(request: NextRequest): Promise<NextResponse> {
  const playerId = request.headers.get(PLAYER_HEADER)
  if (playerId === null) {
    // Middleware luôn gán — nhưng nếu bị bypass, vẫn không log report rác.
    return NextResponse.json({ ok: false }, { status: 401 })
  }

  let raw: RawErrorReport
  try {
    raw = (await request.json()) as RawErrorReport
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 })
  }

  const report = normalizeErrorReport(raw)
  if (report === null) return NextResponse.json({ ok: false }, { status: 400 })
  if (!limiter.check(playerId)) return NextResponse.json({ ok: false, rateLimited: true }, { status: 429 })

  logJson('error', 'error.client', {
    source: report.source,
    playerId,
    message: report.message,
    ...(report.stack === undefined ? {} : { stack: report.stack }),
    ...(report.url === undefined ? {} : { url: report.url }),
    clientAt: new Date(report.atMs).toISOString(),
  })

  return NextResponse.json({ ok: true })
}
