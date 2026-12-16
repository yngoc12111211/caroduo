/**
 * Bảng xếp hạng tuần — story 7-1 (F-14). SSR SELECT-only.
 *
 * ── Không lộ UUID ────────────────────────────────────────────────────────
 * Chỉ render `displayName` (mặc định "Người chơi Ẩn danh"), rank, wins/games.
 * Ván AI đã bị `recordLeaderboardForGame` bỏ qua trước khi vào bảng.
 */

import Link from 'next/link'
import { headers } from 'next/headers'

import { getDb } from '../../server/db/pool'
import { DisplayNameForm } from '../../client/player/DisplayNameForm'
import { tapLink } from '../../client/ui/tap'
import { myRank, weeklyTop } from '../../server/repo/leaderboard'
import { getDisplayName } from '../../server/repo/names'
import { PLAYER_HEADER } from '../../server/session'
import { ogMetadata } from '../../shared/og-meta'

export const metadata = {
  ...ogMetadata('leaderboard', '/leaderboard'),
  alternates: { canonical: '/leaderboard' },
}

const mainStyle: React.CSSProperties = {
  minHeight: '100svh',
  margin: 0,
  padding: '24px 16px 48px',
  boxSizing: 'border-box',
  background: '#f5f3ec',
}

const wrap: React.CSSProperties = { maxWidth: 560, margin: '0 auto', display: 'grid', gap: 20 }

const rowStyle: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  gap: 10,
  alignItems: 'center',
  padding: '10px 12px',
  borderRadius: 10,
  border: '1px solid #d7ded8',
  background: '#fff',
  /**
   * `minWidth: 0` — bắt buộc trên mobile (sửa 2026-12-15).
   *
   * Grid/flex item mặc định `min-width: auto` ⇒ không co nhỏ hơn min-content.
   * Tên hiển thị cho phép tới 24 ký tự, `white-space: nowrap` ⇒ min-content
   * của dòng ≈ 370px. Trang `/leaderboard` vì thế rộng 393px trên màn 320px:
   * người chơi đặt tên dài làm CẢ trang (kể cả tiêu đề) trượt ngang. Cho phép
   * co + ellipsis thì bề rộng dòng chỉ còn phụ thuộc phần "N thắng / M ván".
   */
  minWidth: 0,
}

const backLink: React.CSSProperties = {
  ...tapLink,
  color: '#1f7a3d',
  font: '600 14px/1.4 system-ui, sans-serif',
}

function rankRow(
  entry: { rank: number; displayName: string; wins: number; games: number; isYou: boolean },
): React.ReactNode {
  return (
    <div
      key={entry.rank}
      style={{
        ...rowStyle,
        borderColor: entry.isYou ? '#1f7a3d' : '#d7ded8',
        background: entry.isYou ? '#eef7f0' : '#fff',
      }}
    >
      <span style={{ display: 'flex', gap: 10, alignItems: 'center', minWidth: 0, flex: '1 1 auto' }}>
        <strong style={{ font: '700 14px/1.3 system-ui, sans-serif', color: '#1b2a22', width: 28 }}>
          #{entry.rank}
        </strong>
        <span
          style={{
            font: '600 14px/1.3 system-ui, sans-serif',
            color: '#1b2a22',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            // Cùng lý do `minWidth` ở `rowStyle`: text `nowrap` phải co được
            // thì mới ellipsis thay vì đẩy cả trang rộng ra.
            minWidth: 0,
            flex: '1 1 auto',
          }}
        >
          {entry.displayName}
          {entry.isYou ? ' (bạn)' : ''}
        </span>
      </span>
      <span style={{ color: '#5c6b61', font: '600 13px/1.3 system-ui, sans-serif', whiteSpace: 'nowrap' }}>
        {entry.wins} thắng / {entry.games} ván
      </span>
    </div>
  )
}

export default async function LeaderboardPage() {
  let top: Awaited<ReturnType<typeof weeklyTop>> = []
  let mine: Awaited<ReturnType<typeof myRank>> = null
  /**
   * Tên THÔ (null = chưa đặt), đưa vào ô nhập của `DisplayNameForm`.
   *
   * KHÔNG truyền chuỗi đã qua `displayNameOf` ("Người chơi Ẩn danh") vào ô
   * nhập: người dùng bấm lưu là tên thật biến thành đúng chữ đó, và không còn
   * cách quay lại ẩn danh. Trước 2026-12-11 trang này chỉ có biến đã qua
   * `displayNameOf` và không có ô nhập nào — nên lỗi không lộ ra.
   */
  let myRawName: string | null = null

  const databaseReady = (process.env.DATABASE_URL ?? '') !== ''
  const requestHeaders = await headers()
  const playerId = requestHeaders.get(PLAYER_HEADER)
  if (databaseReady && playerId !== null) {
    const db = getDb()
    top = await weeklyTop(db, new Date(), 50, playerId)
    mine = await myRank(db, playerId)
    myRawName = await getDisplayName(db, playerId)
  }

  return (
    <main style={mainStyle}>
      <div style={wrap}>
        <header style={{ display: 'grid', gap: 6 }}>
          <h1 style={{ margin: 0, font: '700 26px/1.2 system-ui, sans-serif', color: '#1b2a22' }}>
            Xếp hạng tuần
          </h1>
          <p style={{ margin: 0, color: '#5c6b61', font: '400 15px/1.5 system-ui, sans-serif' }}>
            Tính từ số ván thắng giữa người với người. Ván với AI không tính.
            Reset thứ Hai 00:00 UTC.
          </p>
        </header>

        {mine !== null && (
          <section style={{ display: 'grid', gap: 6, padding: 12, borderRadius: 12, background: '#eef7f0' }}>
            <strong style={{ font: '700 15px/1.3 system-ui, sans-serif', color: '#1b2a22' }}>
              Bạn: #{mine.rank} · {mine.wins} thắng / {mine.games} ván
            </strong>
            <span style={{ color: '#5c6b61', font: '400 13px/1.4 system-ui, sans-serif' }}>
              {mine.inTop
                ? 'Bạn đang trong top 50.'
                : `Cách top 50: ${mine.gapToTop} trận thắng.`}
            </span>
          </section>
        )}

        {/*
          F-14 AC5 — đặt tên hiển thị. Trước 2026-12-11 khối này KHÔNG tồn tại:
          route `PATCH /api/player/name` có, repo có, 13 test tích hợp có, nhưng
          người chơi không có ô nào để gõ tên. Dòng "Tên hiển thị: Người chơi Ẩn
          danh" chỉ là chữ đọc, không sửa được.
        */}
        <section
          aria-label="Tên hiển thị"
          style={{ display: 'grid', gap: 8, padding: 12, borderRadius: 12, border: '1px solid #d7ded8', background: '#fff' }}
        >
          <DisplayNameForm initialName={myRawName} />
        </section>

        {top.length > 0 ? (
          <section style={{ display: 'grid', gap: 6 }} aria-label="Top 50 tuần">
            {top.map(rankRow)}
          </section>
        ) : (
          <p style={{ margin: 0, color: '#5c6b61', font: '400 15px/1.5 system-ui, sans-serif' }}>
            Tuần này chưa có ván nào được xếp hạng.
          </p>
        )}

        <nav style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
          <Link href="/" style={backLink}>← Trang chủ</Link>
          <Link href="/history" style={backLink}>Lịch sử ván →</Link>
        </nav>
      </div>
    </main>
  )
}
