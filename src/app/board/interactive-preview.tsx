'use client'

/**
 * Phần tương tác của trang xem thử — tách ra để giữ `page.tsx` là server
 * component (Next.js mặc định), và để chứng minh `onPlace` chạy được trong
 * trình duyệt thật mà không cần dựng luồng phòng chơi.
 */

import { useState } from 'react'

import type { Board as BoardState, Cell, GameStatus, Player, Position } from '../../shared/types'
import { Board } from '../../client/board/Board'
import { ResultDialog } from '../../client/board/ResultDialog'
import { RewardedHint } from '../../client/ads/RewardedHint'
import { tapButton } from '../../client/ui/tap'
import { describeResult, nextFirstPlayer } from '../../shared/result-copy'
import { GUIDE_LABELS } from '../../shared/guide-numbers'

const SIZE = 15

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

const INITIAL_BLACK: ReadonlyArray<readonly [number, number]> = [
  [7, 7],
  [8, 8],
  [6, 8],
  [7, 9],
  [9, 7],
]

const INITIAL_WHITE: ReadonlyArray<readonly [number, number]> = [
  [7, 8],
  [8, 7],
  [6, 7],
  [8, 9],
]

function initialBoard(): { board: BoardState; lastMove: Position } {
  const board: Cell[][] = Array.from({ length: SIZE }, () =>
    Array.from({ length: SIZE }, (): Cell => null),
  )

  for (const [row, col] of INITIAL_BLACK) {
    ;(board[row] as Cell[])[col] = 'black'
  }
  for (const [row, col] of INITIAL_WHITE) {
    ;(board[row] as Cell[])[col] = 'white'
  }

  const last = INITIAL_BLACK[INITIAL_BLACK.length - 1] as readonly [number, number]
  return { board, lastMove: { row: last[0], col: last[1] } }
}

export function InteractivePreview() {
  const [initial] = useState(initialBoard)
  const [board, setBoard] = useState<BoardState>(initial.board)
  const [lastMove, setLastMove] = useState<Position>(initial.lastMove)
  const [turn, setTurn] = useState<Player>('black')
  const [firstPlayer, setFirstPlayer] = useState<Player>('black')
  const [result, setResult] = useState<{ id: string; status: GameStatus } | null>(null)
  const [seen, setSeen] = useState(0)
  const [moves, setMoves] = useState(0)

  const handlePlace = (cell: Position): void => {
    setBoard((current) => {
      const next: Cell[][] = current.map((row) => [...row])
      const target = next[cell.row]
      if (!target || target[cell.col] !== null) return current
      target[cell.col] = turn
      return next
    })
    setLastMove(cell)
    setMoves((count) => count + 1)
    setTurn((current) => (current === 'black' ? 'white' : 'black'))
  }

  const openResult = (status: GameStatus): void => {
    setResult({ id: `${status}-${Date.now()}`, status })
  }

  const handleRematch = (): void => {
    const next = nextFirstPlayer(firstPlayer)
    setFirstPlayer(next)
    setTurn(next)
    setBoard(initial.board)
    setLastMove(initial.lastMove)
    setMoves(0)
    setResult(null)
  }

  const handleHome = (): void => {
    setResult(null)
  }

  const copy = result
    ? describeResult(result.status, 'black', true, moves)
    : null

  return (
    <>
      <div style={{ maxWidth: 'min(100%, calc(100svh - 168px))', marginInline: 'auto', width: '100%' }}>
        <Board
          board={board}
          lastMove={lastMove}
          placementPlayer={turn}
          onPlace={handlePlace}
          label="Bàn cờ xem thử, có thể đặt quân"
          announcement={`Đã đặt ${moves} nước. Đến lượt ${turn === 'black' ? 'Đen' : 'Trắng'}.`}
          inactive={copy !== null}
        />
      </div>

      <p
        data-testid="move-count"
        style={{ font: '13px/1.5 system-ui, sans-serif', color: '#6b6152', margin: 0 }}
      >
        Đã đặt {moves} nước · lượt {turn === 'black' ? 'Đen' : 'Trắng'} · lượt đầu: {firstPlayer === 'black' ? 'Đen' : 'Trắng'} · chuột: 1 click / cảm ứng: chạm 2 lần trong {GUIDE_LABELS.doubleTap}
      </p>
      <p data-testid="seen-count" style={{ font: '13px/1.5 system-ui, sans-serif', color: '#6b6152', margin: '4px 0 0' }}>
        Đã xác nhận kết quả: {seen} lần
      </p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
        <button type="button" style={simButton} onClick={() => openResult('black_win')}>Giả lập thắng</button>
        <button type="button" style={simButton} onClick={() => openResult('white_win')}>Giả lập thua</button>
        <button type="button" style={simButton} onClick={() => openResult('draw')}>Giả lập hòa</button>
        <button type="button" style={simButton} onClick={() => openResult('abandoned')}>Giả lập bỏ ván</button>
      </div>

      {result !== null && copy !== null && (
        <ResultDialog
          copy={copy}
          resultId={result.id}
          onRematch={handleRematch}
          onHome={handleHome}
          onResultSeen={() => setSeen((n) => n + 1)}
          beforeActions={<RewardedHint />}
        />
      )}
    </>
  )
}
