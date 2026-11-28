/**
 * Trang chủ — story 3-4 F-22.
 * SSR từ header cookie 3-1, KHÔNG ghi DB, KHÔNG client fetch.
 */

import Link from 'next/link'
import { headers } from 'next/headers'

import { getDb } from '../server/db/pool'
import { findOngoingGames } from '../server/repo/dashboard'
import { PLAYER_HEADER } from '../server/session'
import { ogMetadata } from '../shared/og-meta'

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

const primaryBtn: React.CSSProperties = {
  display: 'inline-grid',
  placeItems: 'center',
  minHeight: 48,
  padding: '12px 18px',
  borderRadius: 10,
  background: '#1f7a3d',
  color: '#fff',
  font: '700 16px/1.2 system-ui, sans-serif',
  textDecoration: 'none',
}

export default async function HomePage() {
  let games: Awaited<ReturnType<typeof findOngoingGames>> = []

  // ENV1: DB chưa cấu hình ⇒ vẫn render empty state thay vì 500 trần.
  // Khi đã có DATABASE_URL, middleware 3-1 đã verify cookie và gán header.
  const databaseReady = (process.env.DATABASE_URL ?? '') !== ''
  const requestHeaders = await headers()
  const playerId = requestHeaders.get(PLAYER_HEADER)
  if (databaseReady && playerId !== null) {
    games = await findOngoingGames(getDb(), playerId)
  }

  return (
    <main style={mainStyle}>
      <div style={wrap}>
        <header style={{ display: 'grid', gap: 6 }}>
          <h1 style={{ margin: 0, font: '700 28px/1.2 system-ui, sans-serif', color: '#1b2a22' }}>
            CaroDuo
          </h1>
          <p style={{ margin: 0, color: '#5c6b61', font: '400 15px/1.5 system-ui, sans-serif' }}>
            Chơi caro đúng luật Việt Nam — mở link là chơi, không cần đăng ký.
          </p>
        </header>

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
                  {game.ruleSet} · Bàn {game.boardSize} × {game.boardSize}
                </p>
              </Link>
            ))}
          </section>
        ) : (
          <section style={{ display: 'grid', gap: 14 }}>
            <p style={{ margin: 0, color: '#5c6b61', font: '400 15px/1.5 system-ui, sans-serif' }}>
              Chưa có ván nào đang dở. Bắt đầu một ván mới nhé.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
              <Link href="/new-room" style={primaryBtn}>Tạo phòng</Link>
              <button
                type="button"
                disabled
                title="Tính năng ghép trận đang phát triển"
                style={{
                  minHeight: 48,
                  padding: '12px 18px',
                  borderRadius: 10,
                  border: '1px solid #c7d2c9',
                  background: '#eceee9',
                  color: '#7a847c',
                  font: '600 16px/1.2 system-ui, sans-serif',
                }}
              >
                Chơi ngay — sắp ra mắt
              </button>
            </div>
          </section>
        )}

        <nav style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
          <Link href="/join" style={{ color: '#1f7a3d', font: '600 14px/1.4 system-ui, sans-serif' }}>
            Có mã phòng? Vào ngay →
          </Link>
          <Link href="/new-room" style={{ color: '#1f7a3d', font: '600 14px/1.4 system-ui, sans-serif' }}>
            Tạo phòng →
          </Link>
          <Link href="/history" style={{ color: '#1f7a3d', font: '600 14px/1.4 system-ui, sans-serif' }}>
            Lịch sử ván →
          </Link>
          <Link href="/leaderboard" style={{ color: '#1f7a3d', font: '600 14px/1.4 system-ui, sans-serif' }}>
            Xếp hạng tuần →
          </Link>
          <Link href="/rules" style={{ color: '#1f7a3d', font: '600 14px/1.4 system-ui, sans-serif' }}>
            Luật chơi →
          </Link>
        </nav>
      </div>
    </main>
  )
}
