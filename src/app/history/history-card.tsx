/**
 * Một dòng lịch sử ván — story 6-4 + link xem lại của 7-4.
 *
 * ── Vì sao tách khỏi `page.tsx` ───────────────────────────────────────────
 * Hai lý do, cả hai đều thật:
 *   1. Next.js chỉ cho `page.tsx` export đúng bộ tên quy định (`default`,
 *      `metadata`, `generateMetadata`, …). Export thêm `historyCard` làm
 *      `tsc` đỏ ở `.next/types/app/history/page.ts` — đã gặp thật.
 *   2. Tách ra thì test SSR được markup của một thẻ mà không phải dựng DB và
 *      `headers()` (trang là async server component).
 *
 * ── Vì sao KHÔNG lồng link ────────────────────────────────────────────────
 * Card từng là một `<Link>` bọc toàn bộ. Thêm link "Xem lại" vào trong sẽ tạo
 * `<a>` lồng `<a>` — HTML không hợp lệ, trình duyệt tự tách thẻ và vùng bấm
 * của link ngoài bị hỏng. Vì vậy: `<div>` chứa hai `<Link>` song song.
 */

import Link from 'next/link'

import type { FinishedGameView, GameResult } from '../../server/repo/stats'
import { tapLink } from '../../client/ui/tap'
import { formatAbsoluteVi } from '../../shared/relative-time'
import { rulesetLabel } from '../../shared/room-options'

const card: React.CSSProperties = {
  display: 'grid',
  gap: 6,
  padding: '14px 16px',
  borderRadius: 12,
  border: '1px solid #d7ded8',
  background: '#fff',
}

const RESULT_LABEL: Record<GameResult, string> = {
  win: 'Thắng',
  loss: 'Thua',
  draw: 'Hòa',
  abandoned: 'Bỏ dở',
}

const COLOR_LABEL = { black: 'Đen', white: 'Trắng' } as const

/** Màu badge theo kết quả — tách ra để không lặp ba lần ternary trong JSX. */
const RESULT_STYLE: Record<GameResult, { background: string; color: string }> = {
  win: { background: '#e3f5e8', color: '#12602e' },
  loss: { background: '#fce8e6', color: '#8a2b22' },
  draw: { background: '#f0f0ee', color: '#5c6b61' },
  abandoned: { background: '#f0f0ee', color: '#5c6b61' },
}

export function historyCard(game: FinishedGameView): React.ReactNode {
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
              ...RESULT_STYLE[game.result],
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
          {rulesetLabel(game.ruleSet)} · Bàn {game.boardSize} × {game.boardSize}
          {game.finishedAtMs !== null ? ` · ${formatAbsoluteVi(game.finishedAtMs)}` : ''}
        </p>
      </Link>
      <Link
        href={game.replayHref}
        style={{
          // NFR-A2: link "Xem lại từng nước" cao 18px (đo thật) ⇒ mở lên 44px.
          ...tapLink,
          color: '#1f7a3d',
          font: '600 13px/1.4 system-ui, sans-serif',
        }}
      >
        Xem lại từng nước →
      </Link>
    </div>
  )
}
