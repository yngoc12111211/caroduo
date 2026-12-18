/**
 * Trang chủ — story 3-4 F-22.
 * SSR từ header cookie 3-1, KHÔNG ghi DB, KHÔNG client fetch.
 */

import Link from 'next/link'
import { headers } from 'next/headers'

import { DailyPuzzleCard } from '../client/daily/DailyPuzzleCard'
import { QuickPlay } from '../client/room/QuickPlay'
import { DeleteDataButton } from '../client/session/DeleteDataButton'
import { tapLink } from '../client/ui/tap'
import { getDb } from '../server/db/pool'
import { puzzleProgress } from '../server/repo/daily-puzzle'
import { findOngoingGames } from '../server/repo/dashboard'
import { PLAYER_HEADER } from '../server/session'
import { ogMetadata } from '../shared/og-meta'
import { rulesetLabel } from '../shared/room-options'

export const metadata = ogMetadata('home')

const mainStyle: React.CSSProperties = {
  minHeight: '100svh',
  margin: 0,
  padding: '24px 16px 48px',
  boxSizing: 'border-box',
  background: '#f5f3ec',
}

const wrap: React.CSSProperties = { maxWidth: 560, margin: '0 auto', display: 'grid', gap: 20 }

const card: React.CSSProperties = {
  display: 'grid',
  gap: 6,
  padding: '14px 16px',
  borderRadius: 12,
  border: '1px solid #d7ded8',
  background: '#fff',
}

/**
 * Link điều hướng cuối trang. `tapLink` mở vùng chạm lên 44px — trước đây mỗi
 * link chỉ cao 20px, bấm trên điện thoại hay trượt (NFR-A2).
 */
const navLink: React.CSSProperties = {
  ...tapLink,
  color: '#1f7a3d',
  font: '600 14px/1.4 system-ui, sans-serif',
}

export default async function HomePage() {
  let games: Awaited<ReturnType<typeof findOngoingGames>> = []
  let daily: Awaited<ReturnType<typeof puzzleProgress>> | null = null

  // ENV1: DB chưa cấu hình ⇒ vẫn render empty state thay vì 500 trần.
  // Khi đã có DATABASE_URL, middleware 3-1 đã verify cookie và gán header.
  const databaseReady = (process.env.DATABASE_URL ?? '') !== ''
  const requestHeaders = await headers()
  const playerId = requestHeaders.get(PLAYER_HEADER)
  if (databaseReady && playerId !== null) {
    const db = getDb()
    // Hai query độc lập — chạy song song để TTFB không cộng dồn hai roundtrip.
    const [nextGames, nextDaily] = await Promise.all([
      findOngoingGames(db, playerId),
      puzzleProgress(db, playerId),
    ])
    games = nextGames
    daily = nextDaily
  }

  return (
    <main style={mainStyle}>
      <div style={wrap}>
        <header style={{ display: 'grid', gap: 6 }}>
          <h1 style={{ margin: 0, font: '700 28px/1.2 system-ui, sans-serif', color: '#1b2a22' }}>
            CaroDuo
          </h1>
          <p style={{ margin: 0, color: '#5c6b61', font: '400 15px/1.5 system-ui, sans-serif' }}>
            Caro chặn 2 đầu — mở link là đánh, không cài app, không đăng ký.
          </p>
        </header>

        {/* P0: chơi ngay là hành động đầu tiên, không bắt người mới điền form. */}
        <QuickPlay />

        {daily !== null && (
          <DailyPuzzleCard
            puzzle={daily.puzzle}
            solved={daily.solved}
            streak={{
              currentStreak: daily.currentStreak,
              bestStreak: daily.bestStreak,
              totalSolves: daily.totalSolves,
              lastSolvedDay: daily.lastSolvedDay,
            }}
          />
        )}

        {games.length > 0 ? (
          <section style={{ display: 'grid', gap: 10 }} aria-label="Ván đang dở">
            <h2 style={{ margin: 0, font: '700 18px/1.3 system-ui, sans-serif', color: '#1b2a22' }}>
              Ván đang dở ({games.length})
            </h2>
            {games.map((game) => (
              <Link key={game.id} href={game.href} style={{ ...card, textDecoration: 'none' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'center' }}>
                  <strong style={{ font: '700 16px/1.3 system-ui, sans-serif', color: '#1b2a22' }}>
                    Phòng {game.code}
                  </strong>
                  <span style={{ display: 'inline-flex', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                    {game.isAi && (
                      <span
                        style={{
                          padding: '3px 8px',
                          borderRadius: 999,
                          background: '#e8eefc',
                          color: '#274a8a',
                          font: '600 12px/1.4 system-ui, sans-serif',
                        }}
                      >
                        vs AI
                      </span>
                    )}
                    {game.stale && (
                      <span
                        style={{
                          padding: '3px 8px',
                          borderRadius: 999,
                          background: '#fff2d6',
                          color: '#7a5600',
                          font: '600 12px/1.4 system-ui, sans-serif',
                        }}
                      >
                        sắp hết hạn
                      </span>
                    )}
                  </span>
                </div>
                <p style={{ margin: 0, color: '#5c6b61', font: '400 14px/1.5 system-ui, sans-serif' }}>
                  Bạn là {game.yourColor === 'black' ? 'Đen' : 'Trắng'} ·{' '}
                  {game.yourTurn ? 'Lượt của bạn' : 'Lượt đối thủ'}
                </p>
                <p style={{ margin: 0, color: '#8a948c', font: '400 12px/1.4 system-ui, sans-serif' }}>
                  {rulesetLabel(game.ruleSet)} · Bàn {game.boardSize} × {game.boardSize}
                </p>
              </Link>
            ))}
          </section>
        ) : (
          <section style={{ display: 'grid', gap: 8 }}>
            <p style={{ margin: 0, color: '#5c6b61', font: '400 14px/1.5 system-ui, sans-serif' }}>
              Muốn chơi với luật khác hoặc gửi link riêng? Tạo phòng — chỉ 1 chạm.
            </p>
            <Link
              href="/new-room"
              style={{
                display: 'inline-grid', placeItems: 'center', minHeight: 44, padding: '10px 16px',
                borderRadius: 10, border: '1px solid #c7d2c9', background: '#fff',
                color: '#1b2a22', font: '600 15px/1.2 system-ui, sans-serif', textDecoration: 'none',
              }}
            >
              Tạo phòng riêng →
            </Link>
          </section>
        )}

        <nav style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
          <Link href="/join" style={navLink}>
            Có mã phòng? Vào ngay →
          </Link>
          <Link href="/new-room" style={navLink}>
            Tạo phòng →
          </Link>
          <Link href="/history" style={navLink}>
            Lịch sử ván →
          </Link>
          <Link href="/leaderboard" style={navLink}>
            Xếp hạng tuần →
          </Link>
          <Link href="/rules" style={navLink}>
            Luật chơi →
          </Link>
          <Link href="/how-to-play" style={navLink}>
            Cách chơi →
          </Link>
          <Link href="/privacy" style={navLink}>
            Quyền riêng tư →
          </Link>
          <DeleteDataButton />
        </nav>
      </div>
    </main>
  )
}
