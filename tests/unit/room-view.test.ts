/**
 * Story 3-3 AC3/AC4/AC5/AC7 — room view thuần (không DB).
 * DB integration nằm ở room-lookup.test.ts (PGlite).
 */

import { describe, it, expect } from 'vitest'

import {
  toGameState,
  turnDeadlineFor,
  viewAfterMove,
  viewFor,
  type GameInfo,
  type RoomInfo,
  type RoomView,
} from '../../src/server/repo/room-view'
import type { BoardSize, GameState } from '../../src/shared/types'

function room(overrides: Partial<RoomInfo> = {}): RoomInfo {
  return {
    id: '11111111-2222-4333-8444-555555555555',
    code: '123456',
    mode: 'realtime',
    ruleSet: 'vn',
    openingRule: 'none',
    boardSize: 15,
    status: 'waiting',
    turnSeconds: 0,
    bestOf: 1,
    ...overrides,
  }
}

function game(overrides: Partial<GameInfo> = {}): GameInfo {
  return {
    id: '22222222-3333-4444-8555-666666666666',
    roomId: '11111111-2222-4333-8444-555555555555',
    ruleSet: 'vn',
    openingRule: 'none',
    boardSize: 15,
    moveLog: 'H08J08',
    status: 'playing',
    isAi: false,
    lastMoveAtMs: null,
    startedAtMs: null,
    bothSeated: true,
    ...overrides,
  }
}

describe('AC3 — not_found / expired', () => {
  it('không có room ⇒ not_found', () => {
    expect(viewFor(null, null)).toEqual({ kind: 'not_found' })
  })

  it('room expired ⇒ expired (banner hết hạn)', () => {
    expect(viewFor(room({ status: 'expired' }), null)).toEqual({ kind: 'expired' })
  })

  /**
   * Hồi quy 2026-12-03 (bug #3) — 'finished' KHÔNG được coi là 'expired'.
   *
   * Phòng giờ được đóng (`rooms.status='finished'`) ngay khi ván cuối kết thúc
   * để partial index `idx_rooms_code_active` nhả mã phòng. Nếu 'finished' ánh
   * xạ sang `expired` thì người chơi mở lại link sẽ thấy banner "phòng đã hết
   * hạn" thay vì bàn cuối + kết quả + "Đấu lại" (F-18 AC1/AC2).
   *
   * Phân biệt bằng "có ván hay không": phòng 'finished' KHÔNG có ván nào mới
   * thật sự là phòng đã đóng trước khi ai vào.
   */
  it('room finished + không có ván ⇒ expired (hủy trước khi ai vào)', () => {
    expect(viewFor(room({ status: 'finished' }), null)).toEqual({ kind: 'expired' })
  })

  it('room finished + CÓ ván đã xong ⇒ finished (bàn cuối + kết quả, không phải banner hết hạn)', () => {
    const view = viewFor(room({ status: 'finished' }), game({ status: 'black_win' }))
    expect(view.kind).toBe('finished')
    if (view.kind !== 'finished') throw new Error('expected finished')
    expect(view.gameStatus).toBe('black_win')
    expect(view.state).toBeDefined()
  })
})

describe('AC4 — spectator', () => {
  it('game playing ⇒ kind=playing, state dựng từ move_log, KHÔNG có onPlace', () => {
    const view = viewFor(room(), game())
    expect(view.kind).toBe('playing')
    if (view.kind !== 'playing') throw new Error('expected playing')
    expect(view.state.board[7]?.[7]).toBe('black')
    expect(view.state.board[7]?.[9]).toBe('white')
    expect(view.state.turn).toBe('black')
    expect(view.state.status).toBe('playing')
    expect(view.state.moves).toHaveLength(2)
  })

  it('game đã kết thúc ⇒ finished, không render bàn chơi', () => {
    const view = viewFor(room({ status: 'playing' }), game({ status: 'black_win' }))
    expect(view.kind).toBe('finished')
  })

  it('game kết thúc ⇒ finished VẪN kèm state cuối (hồi quy bug 500 nước quyết định)', () => {
    const view = viewFor(
      room({ status: 'playing' }),
      game({ status: 'black_win', moveLog: 'D08A01E08C01F08E01G08G01H08' }),
    )
    expect(view.kind).toBe('finished')
    if (view.kind !== 'finished') throw new Error('expected finished')
    // Nếu thiếu state, route /moves trả 500 dù DB đã ghi xong ⇒ người đi nước
    // quyết định không bao giờ biết mình thắng.
    expect(view.state).toBeDefined()
    expect(view.state?.moves).toHaveLength(9)
    expect(view.state?.status).toBe('black_win')
  })

  it('game kết thúc nhưng log hỏng ⇒ finished KHÔNG kèm state (không ném)', () => {
    const view = viewFor(room({ status: 'playing' }), game({ status: 'black_win', moveLog: 'ZZZZ' }))
    expect(view.kind).toBe('finished')
    if (view.kind !== 'finished') throw new Error('expected finished')
    expect(view.state).toBeUndefined()
    expect(view.gameStatus).toBe('black_win')
  })

  // Hồi quy E2E disconnect thắng: DB ghi black_win nhưng bàn chỉ có 1 nước
  // ⇒ replay state.status vẫn 'playing'. SSR phải đọc gameStatus từ DB.
  it('thắng do disconnect (bàn chưa có 5 quân) ⇒ gameStatus vẫn là black_win', () => {
    const view = viewFor(
      room({ status: 'playing' }),
      game({ status: 'black_win', moveLog: 'H08' }),
    )
    expect(view.kind).toBe('finished')
    if (view.kind !== 'finished') throw new Error('expected finished')
    expect(view.state?.status).toBe('playing') // replay suy từ bàn — KHÔNG dùng làm kết quả
    expect(view.gameStatus).toBe('black_win') // nguồn sự thật
  })

  it('room waiting, chưa có game ⇒ waiting (KHÔNG tự join)', () => {
    expect(viewFor(room(), null)).toEqual({ kind: 'waiting', room: room() })
  })
})

/**
 * Hồi quy 2026-12-09 — `isAi` phải có mặt trong `RoomView.playing`.
 *
 * `createAiGame` tạo phòng `mode='realtime'` y hệt phòng PvP ⇒ chỉ còn
 * `games.is_ai` phân biệt được. Thiếu trường này ở view nội bộ thì
 * `toWireView` không có gì để chuyển tiếp, client không bao giờ biết đang đấu
 * với AI (banner story 4-5 D3 + `ai_thinking` thành vô nghĩa).
 */
describe('ván AI — isAi trong playing view', () => {
  it('game.isAi=true ⇒ view.isAi=true', () => {
    const view = viewFor(room(), game({ isAi: true }))
    expect(view.kind).toBe('playing')
    if (view.kind !== 'playing') throw new Error('expected playing')
    expect(view.isAi).toBe(true)
  })

  it('game.isAi=false ⇒ view.isAi=false (PvP không bị gắn nhãn AI)', () => {
    const view = viewFor(room(), game({ isAi: false }))
    expect(view.kind).toBe('playing')
    if (view.kind !== 'playing') throw new Error('expected playing')
    expect(view.isAi).toBe(false)
  })

  it('ván AI đã kết thúc ⇒ finished KHÔNG mang isAi (nhãn do trang lịch sử lo)', () => {
    const view = viewFor(room({ status: 'finished' }), game({ status: 'black_win', isAi: true }))
    expect(view.kind).toBe('finished')
    expect(view).not.toHaveProperty('isAi')
  })
})

describe('turn timer — turnDeadlineFor / viewFor / viewAfterMove', () => {
  const NOW = 1_700_000_000_000
  const started = NOW - 10_000
  const state = {
    boardSize: 15, moves: [], board: [[]], turn: 'black', status: 'playing',
  } as unknown as GameState

  it('realtime PvP + turnSeconds > 0 ⇒ hạn = mốc cuối + turnSeconds, còn lại = hạn − now', () => {
    const view = viewFor(
      room({ status: 'playing', mode: 'realtime', turnSeconds: 30 }),
      game({ lastMoveAtMs: NOW - 5_000, startedAtMs: started }),
      NOW,
    )
    expect(view.kind).toBe('playing')
    if (view.kind !== 'playing') throw new Error('expected playing')
    expect(view.turnDeadlineMs).toBe(NOW - 5_000 + 30_000)
    expect(view.turnRemainingMs).toBe(25_000)
  })

  it('chưa có nước đi ⇒ mốc gốc là startedAt', () => {
    const deadline = turnDeadlineFor(
      { mode: 'realtime', turnSeconds: 15 },
      { isAi: false, lastMoveAtMs: null, startedAtMs: started, bothSeated: true },
    )
    expect(deadline).toBe(started + 15_000)
  })

  it.each([
    ['tắt (0)', { mode: 'realtime', turnSeconds: 0 }, { isAi: false, lastMoveAtMs: null, startedAtMs: started, bothSeated: true }],
    ['ván AI', { mode: 'realtime', turnSeconds: 30 }, { isAi: true, lastMoveAtMs: null, startedAtMs: started, bothSeated: true }],
    ['correspondence', { mode: 'correspondence', turnSeconds: 30 }, { isAi: false, lastMoveAtMs: null, startedAtMs: started, bothSeated: true }],
    ['không có mốc thời gian', { mode: 'realtime', turnSeconds: 30 }, { isAi: false, lastMoveAtMs: null, startedAtMs: null, bothSeated: true }],
    ['phòng mới có 1 ghế (chờ đối thủ)', { mode: 'realtime', turnSeconds: 30 }, { isAi: false, lastMoveAtMs: null, startedAtMs: started, bothSeated: false }],
  ] as const)('%s ⇒ không có hạn (null)', (_label, r, g) => {
    expect(turnDeadlineFor(r, g)).toBeNull()
    const view = viewFor(
      room({ status: 'playing', mode: r.mode, turnSeconds: r.turnSeconds }),
      game({ ...g }),
      NOW,
    )
    expect(view.kind).toBe('playing')
    if (view.kind !== 'playing') throw new Error('expected playing')
    expect(view.turnDeadlineMs).toBeNull()
    expect(view.turnRemainingMs).toBeNull()
  })

  it('quá hạn ⇒ turnRemainingMs kẹp về 0 (không âm)', () => {
    const view = viewFor(
      room({ status: 'playing', turnSeconds: 15 }),
      game({ lastMoveAtMs: NOW - 20_000, startedAtMs: started }),
      NOW,
    )
    expect(view.kind).toBe('playing')
    if (view.kind !== 'playing') throw new Error('expected playing')
    expect(view.turnRemainingMs).toBe(0)
  })

  it('viewAfterMove: realtime PvP có đồng hồ ⇒ đặt lại đủ turnSeconds tính từ nowMs', () => {
    const prev: RoomView = {
      kind: 'playing',
      room: room({ status: 'playing', turnSeconds: 30 }),
      state,
      isAi: false,
      turnDeadlineMs: NOW - 1000,
      turnRemainingMs: 1000,
      series: null,
    }
    const next = viewAfterMove(prev, state, 'playing', NOW + 500)
    expect(next.kind).toBe('playing')
    if (next.kind !== 'playing') throw new Error('expected playing')
    expect(next.turnDeadlineMs).toBe(NOW + 500 + 30_000)
    expect(next.turnRemainingMs).toBe(30_000)
  })

  it('viewAfterMove: ván AI / tắt / correspondence ⇒ không đặt đồng hồ', () => {
    const cases: ReadonlyArray<RoomView> = [
      {
        kind: 'playing', room: room({ status: 'playing', turnSeconds: 30 }), state,
        isAi: true, turnDeadlineMs: null, turnRemainingMs: null, series: null,
      },
      {
        kind: 'playing', room: room({ status: 'playing', turnSeconds: 0 }), state,
        isAi: false, turnDeadlineMs: null, turnRemainingMs: null, series: null,
      },
      {
        kind: 'playing', room: room({ status: 'playing', mode: 'correspondence', turnSeconds: 30 }), state,
        isAi: false, turnDeadlineMs: null, turnRemainingMs: null, series: null,
      },
    ]
    for (const prev of cases) {
      const next = viewAfterMove(prev, state, 'playing', NOW)
      expect(next.kind).toBe('playing')
      if (next.kind !== 'playing') throw new Error('expected playing')
      expect(next.turnDeadlineMs).toBeNull()
      expect(next.turnRemainingMs).toBeNull()
    }
  })

  it('viewAfterMove: nước quyết định ⇒ finished không deadline/remaining', () => {
    const prev: RoomView = {
      kind: 'playing',
      room: room({ status: 'playing', turnSeconds: 30 }),
      state,
      isAi: false,
      turnDeadlineMs: NOW,
      turnRemainingMs: 0,
      series: null,
    }
    const next = viewAfterMove(prev, state, 'white_win', NOW)
    expect(next.kind).toBe('finished')
    expect(next).not.toHaveProperty('turnDeadlineMs')
    expect(next).not.toHaveProperty('turnRemainingMs')
  })
})

describe('viewAfterMove — snapshot sau nước đi không build lại từ DB', () => {
  const state = { boardSize: 15, moves: [], board: [[]], turn: 'black', status: 'playing' } as unknown as GameState

  it('ván còn tiếp ⇒ playing, giữ room + isAi, state server vừa trả', () => {
    const prevRoom = room({ status: 'playing' })
    const prev: RoomView = {
      kind: 'playing',
      room: prevRoom,
      state,
      isAi: true,
      turnDeadlineMs: null,
      turnRemainingMs: null,
      series: null,
    }
    const next = viewAfterMove(prev, state, 'playing')
    expect(next.kind).toBe('playing')
    if (next.kind !== 'playing') throw new Error('expected playing')
    expect(next.room).toBe(prevRoom)
    expect(next.state).toBe(state)
    expect(next.isAi).toBe(true)
  })

  it('nước quyết định ⇒ finished kèm state cuối + gameStatus từ DB status', () => {
    const finalState = { ...state, status: 'black_win' } as unknown as GameState
    const prevRoom = room({ status: 'playing' })
    const prev: RoomView = {
      kind: 'playing',
      room: prevRoom,
      state,
      isAi: false,
      turnDeadlineMs: null,
      turnRemainingMs: null,
      series: null,
    }
    const next = viewAfterMove(prev, finalState, 'black_win')
    expect(next.kind).toBe('finished')
    if (next.kind !== 'finished') throw new Error('expected finished')
    expect(next.room).toBe(prevRoom)
    expect(next.state).toBe(finalState)
    expect(next.gameStatus).toBe('black_win')
    expect(next).not.toHaveProperty('isAi')
  })

  it('view trước chưa playing (vd. waiting) ⇒ playing với isAi=false', () => {
    const prev: RoomView = { kind: 'waiting', room: room() }
    const next = viewAfterMove(prev, state, 'playing')
    expect(next.kind).toBe('playing')
    if (next.kind !== 'playing') throw new Error('expected playing')
    expect(next.isAi).toBe(false)
  })

  it('view không có room (not_found/expired) ⇒ trả nguyên, không bịa room', () => {
    expect(viewAfterMove({ kind: 'not_found' }, state, 'playing')).toEqual({ kind: 'not_found' })
    expect(viewAfterMove({ kind: 'expired' }, state, 'playing')).toEqual({ kind: 'expired' })
  })
})

describe('AC5 — board size', () => {
  it.each([15, 19] as BoardSize[])('%s×%s ⇒ state.boardSize đúng, board.length đúng', (size) => {
    const view = viewFor(room({ boardSize: size }), game({ boardSize: size }))
    expect(view.kind).toBe('playing')
    if (view.kind !== 'playing') throw new Error('expected playing')
    expect(view.state.boardSize).toBe(size)
    expect(view.state.board).toHaveLength(size)
  })
})

describe('AC7 — rule/support', () => {
  it('rule_set=renju ⇒ unsupported_rule, KHÔNG gọi replay', () => {
    const view = viewFor(room({ ruleSet: 'renju' }), game({ ruleSet: 'renju' }))
    expect(view.kind).toBe('unsupported_rule')
  })

  it('opening_rule=swap2 ⇒ unsupported_rule', () => {
    const view = viewFor(room({ openingRule: 'swap2' }), game({ openingRule: 'swap2' }))
    expect(view.kind).toBe('unsupported_rule')
  })

  it('freestyle / standard được replay bình thường', () => {
    for (const ruleSet of ['freestyle', 'standard'] as const) {
      const state = toGameState(game({ ruleSet }))
      expect(typeof state).not.toBe('string')
    }
  })
})

describe('AC3 — corrupt log', () => {
  it('log cụt (H08J0) ⇒ corrupt_log, không ném 500', () => {
    const view = viewFor(room(), game({ moveLog: 'H08J0' }))
    expect(view.kind).toBe('corrupt_log')
  })

  it('log có ký tự lạ ⇒ corrupt_log', () => {
    const view = viewFor(room(), game({ moveLog: 'H08Z08' }))
    expect(view.kind).toBe('corrupt_log')
  })

  it('log nước đi bị từ chối (cùng ô 2 lần) ⇒ corrupt_log', () => {
    const view = viewFor(room(), game({ moveLog: 'H08H08' }))
    expect(view.kind).toBe('corrupt_log')
  })

  it('log rỗng ⇒ bàn trống hợp lệ (KHÔNG phải corrupt)', () => {
    const state = toGameState(game({ moveLog: '' }))
    expect(typeof state).not.toBe('string')
    if (typeof state === 'string') throw new Error('expected state')
    expect(state.moves).toHaveLength(0)
    expect(state.turn).toBe('black')
  })
})
