/**
 * Lịch sử ván — story 6-4 (F-11 AC3). SSR SELECT-only, KHÔNG ghi DB.
 *
 * ── Nhãn "vs AI" ───────────────────────────────────────────────────────────
 * Ván AI VẪN hiện trong lịch sử (người chơi cần thấy đã chơi gì), nhưng gắn
 * nhãn + dòng ghi chú "không tính xếp hạng" để không ai nhầm. Không lộ UUID
 * đối thủ — kể cả đối thủ người (chỉ "Đen/Trắng", "Thắng/Thua/Hòa").
 */

import Link from 'next/link'
import { headers } from 'next/headers'

import { getDb } from '../../server/db/pool'
import { finishedGames, type FinishedGameView } from '../../server/repo/stats'
import { PLAYER_HEADER } from '../../server/session'
import { tapLink } from '../../client/ui/tap'
import { ogMetadata } from '../../shared/og-meta'
import { historyCard } from './history-card'

/**
 * `/history` là trang CÁ NHÂN HOÁ — nội dung là ván của đúng người đang xem.
 *
 * ── Vì sao `noindex` (sửa 2026-12-09) ───────────────────────────────────────
 * Crawler không có cookie nên chỉ thấy empty state; nếu index thì Google có
 * một trang rỗng cạnh tranh với `/` và `/leaderboard`. Tệ hơn: canonical
 * `/history` tuyên bố "bản chính của lịch sử ván nằm ở đây" trong khi nội dung
 * thật khác nhau theo từng người — đúng loại tín hiệu canonical sai. Vì vậy
 * `og:url` giữ đúng path (share link về đúng trang) nhưng `noindex`.
 */
export const metadata = {
  ...ogMetadata('history', '/history'),
  robots: { index: false, follow: true },
}

const mainStyle: React.CSSProperties = {
  minHeight: '100svh',
  margin: 0,
  padding: '24px 16px 48px',
  boxSizing: 'border-box',
  background: '#f5f3ec',
}

const wrap: React.CSSProperties = { maxWidth: 560, margin: '0 auto', display: 'grid', gap: 20 }

const backLink: React.CSSProperties = {
  ...tapLink,
  color: '#1f7a3d',
  font: '600 14px/1.4 system-ui, sans-serif',
}

export default async function HistoryPage() {
  let games: FinishedGameView[] = []

  const databaseReady = (process.env.DATABASE_URL ?? '') !== ''
  const requestHeaders = await headers()
  const playerId = requestHeaders.get(PLAYER_HEADER)
  if (databaseReady && playerId !== null) {
    games = await finishedGames(getDb(), playerId)
  }

  return (
    <main style={mainStyle}>
      <div style={wrap}>
        <header style={{ display: 'grid', gap: 6 }}>
          <h1 style={{ margin: 0, font: '700 26px/1.2 system-ui, sans-serif', color: '#1b2a22' }}>
            Lịch sử ván
          </h1>
          <p style={{ margin: 0, color: '#5c6b61', font: '400 15px/1.5 system-ui, sans-serif' }}>
            Ván với AI có nhãn riêng và không tính vào xếp hạng.
          </p>
        </header>

        {games.length > 0 ? (
          <section style={{ display: 'grid', gap: 10 }} aria-label="Lịch sử ván">
            {games.map(historyCard)}
          </section>
        ) : (
          <p style={{ margin: 0, color: '#5c6b61', font: '400 15px/1.5 system-ui, sans-serif' }}>
            Chưa có ván nào kết thúc.
          </p>
        )}

        <nav style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
          <Link href="/" style={backLink}>← Trang chủ</Link>
          <Link href="/new-room" style={backLink}>Tạo phòng →</Link>
        </nav>
      </div>
    </main>
  )
}
