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
import { finishedGames, type GameResult, type FinishedGameView } from '../../server/repo/stats'
import { PLAYER_HEADER } from '../../server/session'
import { ogMetadata } from '../../shared/og-meta'
import { formatAbsoluteVi } from '../../shared/relative-time'

export const metadata = ogMetadata('history')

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

const backLink: React.CSSProperties = {
  color: '#1f7a3d',
  font: '600 14px/1.4 system-ui, sans-serif',
}

const RESULT_LABEL: Record<GameResult, string> = {
  win: 'Thắng',
  loss: 'Thua',
  draw: 'Hòa',
}

const COLOR_LABEL = { black: 'Đen', white: 'Trắng' } as const

function historyCard(game: FinishedGameView): React.ReactNode {
  // Hai link riêng, KHÔNG lồng `<a>` trong `<a>` (HTML không hợp lệ, và trình
  // duyệt sẽ tự tách thẻ làm link ngoài mất vùng bấm).
  return (
    <div key={game.id} style={card}>
      <Link href={game.href} style={{ display: 'grid', gap: 6, textDecoration: 'none' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'center' }}>
          <strong style={{ font: '700 16px/1.3 system-ui, sans-serif', color: '#1b2a22' }}>
            Phòng {game.code}
          </strong>
          <span
            style={{
              padding: '3px 8px',
              borderRadius: 999,
              background: game.result === 'win' ? '#e3f5e8' : game.result === 'loss' ? '#fce8e6' : '#f0f0ee',
              color: game.result === 'win' ? '#12602e' : game.result === 'loss' ? '#8a2b22' : '#5c6b61',
              font: '600 12px/1.4 system-ui, sans-serif',
            }}
          >
            {RESULT_LABEL[game.result]}
          </span>
        </div>
        <p style={{ margin: 0, color: '#5c6b61', font: '400 14px/1.5 system-ui, sans-serif' }}>
          Bạn là {COLOR_LABEL[game.yourColor]}
          {game.isAi !== true ? ' · Đối thủ: người chơi' : ''}
        </p>
        {game.isAi && (
          <p style={{ margin: 0, color: '#7a5600', font: '600 12px/1.4 system-ui, sans-serif' }}>
            vs AI · không tính xếp hạng
          </p>
        )}
        <p style={{ margin: 0, color: '#8a948c', font: '400 12px/1.4 system-ui, sans-serif' }}>
          {game.ruleSet} · Bàn {game.boardSize} × {game.boardSize}
          {game.finishedAtMs !== null ? ` · ${formatAbsoluteVi(game.finishedAtMs)}` : ''}
        </p>
      </Link>
      <Link
        href={`/replay/${game.code}`}
        style={{ color: '#1f7a3d', font: '600 13px/1.4 system-ui, sans-serif' }}
      >
        Xem lại từng nước →
      </Link>
    </div>
  )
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
