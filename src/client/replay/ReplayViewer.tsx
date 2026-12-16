'use client'

/**
 * Trình xem lại ván — story 7-4 (F-15 AC1/AC2/AC3).
 *
 * ── Client KHÔNG replay luật (I1) ─────────────────────────────────────────
 * Toàn bộ dữ liệu (danh sách nước + ô thắng) do server dựng bằng `replay()`.
 * Component này chỉ đặt quân `moves[0..k]` lên một bảng trống để hiển thị —
 * không có luật, không có engine, không import `core/`.
 *
 * ── `?move=N` ─────────────────────────────────────────────────────────────
 * Chỉ số nước là state của URL, không phải state ẩn: refresh giữ nguyên nước
 * đang xem, và link chia sẻ mở đúng nước đó. Dùng `replaceState` (không
 * `pushState`) để tua bằng thanh trượt không làm ngập lịch sử Back của trình
 * duyệt — kéo 50 lần thì Back phải về trang trước, không phải 50 bước.
 *
 * ── Vì sao thanh trượt, không chỉ nút ────────────────────────────────────
 * Mobile-first: kéo ngón tay tới nước bất kỳ là một thao tác; bấm ⏮ 40 lần thì
 * không ai làm. Hai nút prev/next giữ lại cho thao tác chính xác từng nước.
 */

import { useCallback, useEffect, useMemo, useState } from 'react'

import { Board } from '../board/Board'
import { boardAt, clampMove, lastMoveAt, visibleWinningCells } from '../../shared/replay'
import type { ReplayData } from '../../shared/replay'
import { gameStatusLabel } from '../../shared/types'
import { tapButton } from '../ui/tap'

/** Nhịp tự phát, ms. 600ms đủ chậm để mắt theo kịp một nước trên mobile. */
export const AUTOPLAY_INTERVAL_MS = 600

export interface ReplayViewerProps {
  readonly data: ReplayData
  /** Nước bắt đầu (đã clamp ở server từ `?move=`). */
  readonly startMove: number
}

const buttonStyle: React.CSSProperties = {
  ...tapButton,
  padding: '10px 14px',
  borderRadius: 10,
  border: '1px solid #c7d2c9',
  background: '#fff',
  color: '#1b2a22',
  font: '600 15px/1.2 system-ui, sans-serif',
  cursor: 'pointer',
  minWidth: 48,
}

export function ReplayViewer({ data, startMove }: ReplayViewerProps) {
  const total = data.moves.length
  const [moveCount, setMoveCount] = useState(() => clampMove(data, startMove))
  const [playing, setPlaying] = useState(false)

  const goTo = useCallback(
    (next: number) => {
      setMoveCount(clampMove(data, next))
    },
    [data],
  )

  // Đồng bộ URL. `replaceState` để tua không tạo lịch sử Back.
  useEffect(() => {
    if (typeof window === 'undefined') return
    const url = new URL(window.location.href)
    url.searchParams.set('move', String(moveCount))
    window.history.replaceState(null, '', url.toString())
  }, [moveCount])

  // Tự phát. Tới nước cuối thì dừng — không quay vòng, vì quay vòng làm người
  // xem tưởng ván còn tiếp.
  //
  // ── Vì sao KHÔNG `setPlaying(false)` bên trong updater ────────────────────
  // Updater của `setMoveCount` phải là hàm THUẦN. React StrictMode gọi nó hai
  // lần ở dev, và React 19 có thể gọi lại khi re-render bị ngắt — side effect
  // trong đó chạy 2 lần. Tách thành effect riêng theo dõi `moveCount >= total`.
  useEffect(() => {
    if (!playing) return

    const id = setInterval(() => {
      setMoveCount((current) => Math.min(current + 1, total))
    }, AUTOPLAY_INTERVAL_MS)

    return () => {
      clearInterval(id)
    }
  }, [playing, total])

  // Chạm nước cuối ⇒ tự dừng.
  useEffect(() => {
    if (playing && moveCount >= total) setPlaying(false)
  }, [playing, moveCount, total])

  const board = useMemo(() => boardAt(data, moveCount), [data, moveCount])
  const lastMove = useMemo(() => lastMoveAt(data, moveCount), [data, moveCount])
  const highlight = useMemo(() => visibleWinningCells(data, moveCount), [data, moveCount])

  const atStart = moveCount === 0
  const atEnd = moveCount >= total
  // Ván bỏ dở trước khi đi nước nào: không có gì để phát. Ẩn nút play thay vì
  // để người dùng bấm "Phát lại" rồi không thấy gì xảy ra.
  const canPlay = total > 0

  const handlePlayPause = (): void => {
    if (!canPlay) return
    if (playing) {
      setPlaying(false)
      return
    }
    // Đang ở cuối ⇒ phát lại từ đầu, nếu không thì phát tiếp từ chỗ đang xem.
    if (atEnd) setMoveCount(0)
    setPlaying(true)
  }

  return (
    <section style={{ display: 'grid', gap: 12 }}>
      <header style={{ display: 'grid', gap: 4 }}>
        <h1 style={{ margin: 0, font: '700 22px/1.2 system-ui, sans-serif', color: '#1b2a22' }}>
          Xem lại ván · phòng {data.code}
        </h1>
        <p style={{ margin: 0, color: '#5c6b61', font: '400 14px/1.5 system-ui, sans-serif' }}>
          {gameStatusLabel(data.status)} · {total} nước · bàn {data.boardSize} × {data.boardSize}
        </p>
      </header>

      <Board
        board={board}
        lastMove={lastMove}
        highlight={highlight}
        interactive={false}
        label={`Xem lại ván phòng ${data.code}`}
      />

      <p
        role="status"
        style={{ margin: 0, color: '#5c6b61', font: '500 14px/1.4 system-ui, sans-serif' }}
      >
        Nước {moveCount} / {total}
      </p>

      {/*
        NFR-A2: thanh tua mặc định cao 16px — ngón tay khó trúng. Nới hộp chạm
        lên 44px; thumb vẫn nhỏ nhưng vùng kéo rộng hơn nhiều.
      */}
      <input
        type="range"
        min={0}
        max={total}
        step={1}
        value={moveCount}
        aria-label="Tua tới nước"
        onChange={(event) => {
          setPlaying(false)
          goTo(Number(event.currentTarget.value))
        }}
        style={{ width: '100%', minHeight: 44 }}
      />

      {/*
        5 nút × minWidth 48 + 4 khoảng 8 = 272px, cộng nút "Phát lại" dài hơn
        ⇒ ở màn 320px (nội dung còn ~273px) hàng nút đẩy trang trượt ngang 5px.
        Cho xuống dòng thay vì bóp nút: vùng chạm giữ ≥ 48px (NFR-A2).
      */}
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        <button
          type="button"
          style={buttonStyle}
          aria-label="Về nước đầu"
          disabled={atStart}
          onClick={() => {
            setPlaying(false)
            goTo(0)
          }}
        >
          ⏮
        </button>
        <button
          type="button"
          style={buttonStyle}
          aria-label="Nước trước"
          disabled={atStart}
          onClick={() => {
            setPlaying(false)
            goTo(moveCount - 1)
          }}
        >
          ◀
        </button>
        <button
          type="button"
          style={{ ...buttonStyle, background: '#1f7a3d', color: '#fff', borderColor: '#1f7a3d' }}
          disabled={!canPlay}
          onClick={handlePlayPause}
        >
          {playing ? 'Tạm dừng' : atEnd ? 'Phát lại' : 'Phát'}
        </button>
        <button
          type="button"
          style={buttonStyle}
          aria-label="Nước sau"
          disabled={atEnd}
          onClick={() => {
            setPlaying(false)
            goTo(moveCount + 1)
          }}
        >
          ▶
        </button>
        <button
          type="button"
          style={buttonStyle}
          aria-label="Tới nước cuối"
          disabled={atEnd}
          onClick={() => {
            setPlaying(false)
            goTo(total)
          }}
        >
          ⏭
        </button>
      </div>
    </section>
  )
}
