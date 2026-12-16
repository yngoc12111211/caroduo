'use client'

/**
 * Chế độ "Xem ván" — mô phỏng server gửi GameState xuống (story 2-5).
 *
 * Không fetch, không polling, không replay: story này chỉ nhận state qua props.
 * Nút "Nước tiếp theo" giả lập việc polling 15s nhận được state mới từ server —
 * đủ để kiểm luồng cập nhật mà không cần endpoint chưa tồn tại.
 */

import { useState } from 'react'

import { Board } from '../../client/board/Board'
import { tapButton } from '../../client/ui/tap'
import { gameStatusLabel, type Board as BoardState, type Cell, type GameState, type Move, type Player } from '../../shared/types'

/** Nút giả lập của trang debug — vẫn phải chạm được trên điện thoại (NFR-A2). */
const simButton: React.CSSProperties = {
  ...tapButton,
  padding: '10px 14px',
  borderRadius: 8,
  border: '1px solid #c7d2c9',
  background: '#fff',
  color: '#3d352a',
  font: '600 14px/1.4 system-ui, sans-serif',
  cursor: 'pointer',
}

const SIZE = 15

/** Kịch bản cố định — mỗi lần bấm là server "gửi" thêm một nước. */
const SCRIPT: ReadonlyArray<readonly [number, number]> = [
  [7, 7],
  [7, 8],
  [8, 8],
  [6, 7],
  [3, 3],
  [12, 11],
]

function buildState(moveCount: number, status: GameState['status'] = 'playing'): GameState {
  const cells: Cell[][] = Array.from({ length: SIZE }, () =>
    Array.from({ length: SIZE }, (): Cell => null),
  )
  const moves: Move[] = []

  for (let i = 0; i < moveCount && i < SCRIPT.length; i += 1) {
    const [row, col] = SCRIPT[i] as readonly [number, number]
    const player: Player = i % 2 === 0 ? 'black' : 'white'
    ;(cells[row] as Cell[])[col] = player
    moves.push({ row, col, player })
  }

  const last = moves.length % 2 === 0 ? 'black' : 'white'
  return {
    boardSize: SIZE,
    board: cells as BoardState,
    moves,
    turn: last,
    status,
  }
}

export function ReadonlyPreview() {
  const [count, setCount] = useState(4)
  const [ended, setEnded] = useState(false)

  const state = buildState(count, ended ? 'black_win' : 'playing')

  return (
    <>
      <div style={{ maxWidth: 'min(100%, calc(100svh - 200px))', marginInline: 'auto', width: '100%' }}>
        <Board
          state={state}
          label="Bàn cờ xem ván — chỉ đọc, không đặt quân"
          interactive={false}
        />
      </div>

      <p
        data-testid="readonly-meta"
        style={{ font: '13px/1.5 system-ui, sans-serif', color: '#6b6152', margin: 0 }}
      >
        State từ server: {state.moves.length} nước · lượt {state.turn === 'black' ? 'Đen' : 'Trắng'} · {gameStatusLabel(state.status)}
      </p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
        <button type="button" style={simButton} onClick={() => setCount((n) => Math.min(n + 1, SCRIPT.length))}>
          Nước tiếp theo
        </button>
        <button type="button" style={simButton} onClick={() => setEnded((v) => !v)}>
          {ended ? 'Tiếp tục ván' : 'Giả lập ván kết thúc'}
        </button>
      </div>
    </>
  )
}
