/**
 * Trang xem lại ván — story 7-4 (F-15).
 *
 * ── SSR, không spinner ────────────────────────────────────────────────────
 * Server đọc DB, `replay()` một lần, rồi render `ReplayViewer` với dữ liệu đã
 * dựng. Client không import engine (I1), không fetch lại để "tự replay".
 *
 * ── `?move=N` ─────────────────────────────────────────────────────────────
 * Query string là nguồn chỉ số nước, để link "xem lại nước thứ 12" hoạt động
 * khi share/refresh — hash thì server không đọc được. Giá trị do người dùng
 * sửa nên `parseMoveParam` clamp về `[0, N]`, không throw.
 *
 * ── 404 thay vì 500 ───────────────────────────────────────────────────────
 * Mã sai / ván chưa kết thúc / log hỏng / luật chưa ship đều `notFound()`.
 * Không lộ lý do nội bộ (NFR-S2), không cho xem ván đang chơi (D5).
 */

import { notFound } from 'next/navigation'
import type { Metadata } from 'next'

import { ReplayViewer } from '../../../client/replay/ReplayViewer'
import { getDb } from '../../../server/db/pool'
import { replayDataForCode } from '../../../server/repo/replay'
import { ogMetadata } from '../../../shared/og-meta'
import { isValidCode } from '../../../shared/join-code'
import { clampMove, parseMoveParam } from '../../../shared/replay'

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { code } = await params
  const base = ogMetadata('replay')
  const path = `/replay/${code}`
  return {
    ...base,
    // `?move=N` sinh ra nhiều URL cùng nội dung — canonical trỏ về bản không query.
    alternates: { canonical: path },
    // Mã phòng là link riêng tư (cùng lý do với `/r/`): `robots.txt` đã chặn
    // `/replay/`, đây là lớp thứ hai cho trường hợp crawler bỏ qua robots.txt.
    robots: { index: false, follow: false },
    // `ogMetadata` mặc định `url: '/'` — sai cho trang này: share link replay
    // mà og:url trỏ về trang chủ thì preview trỏ nhầm chỗ.
    openGraph: { ...base.openGraph, url: path },
  }
}

interface PageProps {
  params: Promise<{ code: string }>
  searchParams: Promise<{ move?: string | string[]; g?: string | string[] }>
}

const mainStyle: React.CSSProperties = {
  minHeight: '100svh',
  margin: 0,
  padding: '16px',
  boxSizing: 'border-box',
  background: '#f5f3ec',
}

const cardStyle: React.CSSProperties = {
  maxWidth: 560,
  margin: '0 auto',
  display: 'grid',
  gap: 12,
}

export default async function ReplayPage({ params, searchParams }: PageProps) {
  const { code } = await params
  if (!isValidCode(code)) notFound()

  const query = await searchParams
  const rawMove = Array.isArray(query.move) ? query.move[0] : query.move
  // `?g=N` — ván thứ N trong phòng (phòng có thể có nhiều ván do "Đấu lại").
  // Thiếu/sai ⇒ ván mới nhất, giữ link `/replay/<code>` trần còn hoạt động.
  const rawGameNo = Array.isArray(query.g) ? query.g[0] : query.g
  const parsedGameNo = rawGameNo !== undefined && /^\d+$/.test(rawGameNo.trim())
    ? Number.parseInt(rawGameNo.trim(), 10)
    : undefined
  const gameNo = parsedGameNo !== undefined && parsedGameNo >= 1 ? parsedGameNo : undefined

  const data = await replayDataForCode(getDb(), code, gameNo)
  if (data === null) notFound()

  // Không có `?move=` ⇒ mở ở nước cuối (xem kết quả trước, tua lui sau).
  const parsed = parseMoveParam(rawMove)
  const startMove = clampMove(data, parsed ?? data.moves.length)

  return (
    <main style={mainStyle}>
      <div style={cardStyle}>
        <ReplayViewer data={data} startMove={startMove} />
      </div>
    </main>
  )
}
