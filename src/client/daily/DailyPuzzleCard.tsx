'use client'

/**
 * Card bài caro mỗi ngày — P1. SSR nhận sẵn bàn + streak từ server; client chỉ
 * đưa ô người chơi chạm lên API. Không import `core/` hay engine (I1): client
 * KHÔNG tự kiểm luật, server là nguồn sự thật.
 */

import { useState } from 'react'

import { Board } from '../board/Board'
import { apiErrorMessage } from '../../shared/api-error-copy'
import { positionToNotation, type DailyPuzzleView, type DailyStreakView } from '../../shared/daily-puzzle'
import { PLACEMENT_HINT } from '../../shared/placement-hint'
import type { Position } from '../../shared/types'

export interface DailyPuzzleCardProps {
  readonly puzzle: DailyPuzzleView
  readonly solved: boolean
  readonly streak: DailyStreakView
}

const card: React.CSSProperties = {
  display: 'grid',
  gap: 10,
  padding: '14px 16px',
  borderRadius: 12,
  border: '1px solid #d7ded8',
  background: '#fff',
}

export function DailyPuzzleCard({ puzzle, solved, streak }: DailyPuzzleCardProps) {
  const [pending, setPending] = useState(false)
  /** `null` = không lỗi; chuỗi = câu báo cho người chơi. */
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(solved)
  const [currentStreak, setCurrentStreak] = useState(streak.currentStreak)
  const [bestStreak, setBestStreak] = useState(streak.bestStreak)

  const submit = async (cell: Position): Promise<void> => {
    if (pending || done) return
    setPending(true)
    setError(null)
    try {
      const response = await fetch('/api/daily/solve', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ move: positionToNotation(cell.row, cell.col) }),
      })
      if (!response.ok) {
        /**
         * Bản cũ ném lỗi chung rồi luôn hiện câu "thử ô khác" — kể cả
         * khi 401 `missing_player_id` (cookie hết hạn) hay 400 `invalid_json`.
         * Người chơi thử ô khác mãi mà không bao giờ thành công.
         *
         * `wrong_move` là lỗi DUY NHẤT thật sự nghĩa là "thử ô khác".
         */
        const body = (await response.json().catch(() => ({}))) as { error?: string }
        setError(
          body.error === 'wrong_move'
            ? 'Chưa đúng. Thử ô khác.'
            : apiErrorMessage(body.error, 'Chưa gửi được nước. Thử lại.'),
        )
        return
      }
      const view = (await response.json()) as DailyStreakView
      setDone(true)
      setCurrentStreak(view.currentStreak)
      setBestStreak(view.bestStreak)
    } catch {
      setError('Mất kết nối. Thử lại.')
    } finally {
      setPending(false)
    }
  }

  return (
    <section style={card} aria-label="Bài caro hôm nay">
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'center' }}>
        <strong style={{ font: '700 16px/1.3 system-ui, sans-serif', color: '#1b2a22' }}>
          Bài caro hôm nay
        </strong>
        <span style={{ font: '600 13px/1.3 system-ui, sans-serif', color: '#1f7a3d' }}>
          🔥 {currentStreak} ngày · tốt nhất {bestStreak}
        </span>
      </div>
      <p style={{ margin: 0, color: '#5c6b61', font: '400 14px/1.5 system-ui, sans-serif' }}>
        {done ? 'Đã giải hôm nay. Hẹn gặp lại ngày mai!' : `${puzzle.title} — ${puzzle.prompt}`}
      </p>
      {!done && (
        <div style={{ maxWidth: 300, margin: '0 auto', width: '100%' }}>
          <Board
            board={puzzle.board}
            interactive={!pending}
            inactive={pending}
            placementPlayer="black"
            onPlace={submit}
            label="Bài caro hôm nay — chọn nước đi của Đen"
          />
        </div>
      )}
      {error !== null && (
        <p role="status" style={{ margin: 0, color: '#a4262c', font: '500 13px/1.4 system-ui, sans-serif' }}>
          {error}
        </p>
      )}
      {!done && (
        <p style={{ margin: 0, color: '#8a948c', font: '400 12px/1.4 system-ui, sans-serif' }}>
          {PLACEMENT_HINT} Giải đúng để giữ chuỗi ngày.
        </p>
      )}
    </section>
  )
}
