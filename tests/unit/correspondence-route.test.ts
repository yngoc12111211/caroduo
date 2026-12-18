/** Story 5-4 D2/D6 — HTTP route `/moves` và `/seat`, mock repo. */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'

const commitMove = vi.fn()
const findPlayingGameForRoom = vi.fn()
const buildRoomView = vi.fn()
const joinCorrespondenceGame = vi.fn()
const findRoomMode = vi.fn()
const joinRoomSeat = vi.fn()

vi.mock('../../src/server/db/pool', () => ({ getDb: () => ({ marker: 'mock-db' }) }))
vi.mock('../../src/server/repo/moves', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/server/repo/moves')>()
  return {
    ...actual,
    commitMove: (...args: unknown[]) => commitMove(...args),
    findPlayingGameForRoom: (...args: unknown[]) => findPlayingGameForRoom(...args),
  }
})
vi.mock('../../src/server/repo/correspondence', () => ({
  joinCorrespondenceGame: (...args: unknown[]) => joinCorrespondenceGame(...args),
  findRoomMode: (...args: unknown[]) => findRoomMode(...args),
}))
vi.mock('../../src/server/repo/room-seat', () => ({
  joinRoomSeat: (...args: unknown[]) => joinRoomSeat(...args),
}))
vi.mock('../../src/server/repo/room-lookup', () => ({
  buildRoomView: (...args: unknown[]) => buildRoomView(...args),
}))

import { POST as postMove } from '../../src/app/api/rooms/[code]/moves/route'
import { POST as postSeat } from '../../src/app/api/rooms/[code]/seat/route'
import { MoveError } from '../../src/server/repo/moves'

const ID = '8f14e45f-ea1b-4c3d-9f2a-1b6c4d8e0a11'
const CODE = '123456'
const STATE = { boardSize: 15, moves: [], board: [[]], turn: 'black', status: 'playing' }

function moveRequest(body: unknown, headerId: string | null = ID, code = CODE) {
  return new NextRequest(new URL(`/api/rooms/${code}/moves`, 'https://caroduo.com'), {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(headerId === null ? {} : { 'x-caroduo-player': headerId }),
    },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  })
}

const ctx = { params: Promise.resolve({ code: CODE }) }

const playingView = {
  kind: 'playing',
  room: { id: 'room-1', code: CODE, mode: 'correspondence', ruleSet: 'vn',
          openingRule: 'none', boardSize: 15, status: 'playing' },
  state: STATE,
}

beforeEach(() => {
  vi.clearAllMocks()
  buildRoomView.mockResolvedValue(playingView)
  findPlayingGameForRoom.mockResolvedValue('game-1')
  commitMove.mockResolvedValue({
    moveNumber: 1, player: 'black', outcome: 'continue', status: 'playing', state: STATE,
  })
  joinCorrespondenceGame.mockResolvedValue({ gameId: 'game-1', created: true })
  findRoomMode.mockResolvedValue('correspondence')
  joinRoomSeat.mockResolvedValue({ gameId: 'game-1', created: true })
})

describe('POST /moves', () => {
  it('thiếu playerId ⇒ 401', async () => {
    const res = await postMove(moveRequest({ col: 7, row: 7, expectedMoveCount: 0 }, null), ctx)
    expect(res.status).toBe(401)
    expect(commitMove).not.toHaveBeenCalled()
  })

  it('mã sai ⇒ 400, không gọi repo', async () => {
    const res = await postMove(moveRequest({ col: 7, row: 7, expectedMoveCount: 0 }, ID, 'abc'), {
      params: Promise.resolve({ code: 'abc' }),
    })
    expect(res.status).toBe(400)
    expect(buildRoomView).not.toHaveBeenCalled()
  })

  it('phòng không tồn tại ⇒ 404 room_not_found', async () => {
    buildRoomView.mockResolvedValueOnce({ kind: 'not_found' })
    const res = await postMove(moveRequest({ col: 7, row: 7, expectedMoveCount: 0 }), ctx)
    expect(res.status).toBe(404)
    expect((await res.json()).error).toBe('room_not_found')
    expect(commitMove).not.toHaveBeenCalled()
  })

  it('phòng realtime ⇒ 400 wrong_mode', async () => {
    buildRoomView.mockResolvedValueOnce({
      ...playingView,
      room: { ...playingView.room, mode: 'realtime' },
    })
    const res = await postMove(moveRequest({ col: 7, row: 7, expectedMoveCount: 0 }), ctx)
    expect(res.status).toBe(400)
    expect((await res.json()).error).toBe('wrong_mode')
    expect(commitMove).not.toHaveBeenCalled()
  })

  it('ván chưa bắt đầu / đã xong ⇒ 409 game_not_playing', async () => {
    buildRoomView.mockResolvedValueOnce({ kind: 'waiting', room: playingView.room })
    const res = await postMove(moveRequest({ col: 7, row: 7, expectedMoveCount: 0 }), ctx)
    expect(res.status).toBe(409)
    expect((await res.json()).error).toBe('game_not_playing')
    expect(commitMove).not.toHaveBeenCalled()
  })

  it('body sai ⇒ 400 invalid_move', async () => {
    const res = await postMove(moveRequest({ col: -1, row: 7, expectedMoveCount: 0 }), ctx)
    expect(res.status).toBe(400)
    expect((await res.json()).error).toBe('invalid_move')
    expect(commitMove).not.toHaveBeenCalled()
  })

  it('JSON hỏng ⇒ 400 invalid_json', async () => {
    const res = await postMove(moveRequest('{oops'), ctx)
    expect(res.status).toBe(400)
    expect((await res.json()).error).toBe('invalid_json')
  })

  it('commit thành công ⇒ 200 kèm state server', async () => {
    const res = await postMove(moveRequest({ col: 7, row: 7, expectedMoveCount: 0 }), ctx)
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.moveNumber).toBe(1)
    expect(body.state).toEqual(STATE)
    expect(commitMove).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ gameId: 'game-1', playerId: ID, col: 7, row: 7 }),
    )
  })

  it('MOVE_REJECTED not_your_turn ⇒ 400 kèm message tiếng Việt', async () => {
    commitMove.mockRejectedValueOnce(new MoveError({ code: 'MOVE_REJECTED', reason: 'not_your_turn' }))
    const res = await postMove(moveRequest({ col: 7, row: 7, expectedMoveCount: 0 }), ctx)
    expect(res.status).toBe(400)
    expect((await res.json()).message).toBe('Chưa tới lượt của bạn.')
  })

  it('MOVE_CONFLICT ⇒ 409', async () => {
    commitMove.mockRejectedValueOnce(new MoveError({ code: 'MOVE_CONFLICT' }))
    const res = await postMove(moveRequest({ col: 7, row: 7, expectedMoveCount: 0 }), ctx)
    expect(res.status).toBe(409)
  })

  it('NOT_A_PLAYER ⇒ 403', async () => {
    commitMove.mockRejectedValueOnce(new MoveError({ code: 'NOT_A_PLAYER' }))
    const res = await postMove(moveRequest({ col: 7, row: 7, expectedMoveCount: 0 }), ctx)
    expect(res.status).toBe(403)
  })

  // Hồi quy: nước đi QUYẾT ĐỊNH làm ván kết thúc ⇒ route vẫn trả 200 + state
  // cuối, không phải 500 `view_unavailable` dù DB đã ghi black_win (người thắng
  // không bao giờ thấy mình thắng — phát hiện bằng E2E thật). Nay state lấy
  // thẳng từ `commitMove`, không gọi `buildRoomView` lần hai.
  it('nước quyết định ⇒ 200 + state cuối, KHÔNG phải 500', async () => {
    const finalState = { ...STATE, moves: [{ col: 7, row: 7, player: 'black' }], status: 'black_win' }
    commitMove.mockResolvedValueOnce({
      moveNumber: 9, player: 'black', outcome: 'win', status: 'black_win', state: finalState,
    })
    const res = await postMove(moveRequest({ col: 7, row: 7, expectedMoveCount: 8 }), ctx)
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.status).toBe('black_win')
    expect(body.outcome).toBe('win')
    expect(body.state).toEqual(finalState)
    // Chỉ tra view MỘT lần (trước commit) — state sau nước lấy từ `commitMove`,
    // không replay toàn bộ `move_log` thêm lần nữa.
    expect(buildRoomView).toHaveBeenCalledTimes(1)
  })
})

describe('POST /seat', () => {
  function seatRequest(headerId: string | null = ID, code = CODE) {
    return new NextRequest(new URL(`/api/rooms/${code}/seat`, 'https://caroduo.com'), {
      method: 'POST',
      headers: headerId === null ? {} : { 'x-caroduo-player': headerId },
    })
  }

  it('thiếu playerId ⇒ 401', async () => {
    const res = await postSeat(seatRequest(null), ctx)
    expect(res.status).toBe(401)
    expect(joinRoomSeat).not.toHaveBeenCalled()
  })

  it('mã sai ⇒ 400', async () => {
    const res = await postSeat(seatRequest(ID, 'nope'), { params: Promise.resolve({ code: 'nope' }) })
    expect(res.status).toBe(400)
  })

  it('phòng không còn sẵn ⇒ 409', async () => {
    findRoomMode.mockResolvedValueOnce(null)
    const res = await postSeat(seatRequest(), ctx)
    expect(res.status).toBe(409)
    expect(joinRoomSeat).not.toHaveBeenCalled()
  })

  it('thành công ⇒ trả gameId + created', async () => {
    const res = await postSeat(seatRequest(), ctx)
    expect(res.status).toBe(200)
    expect((await res.json()).gameId).toBe('game-1')
    expect(joinRoomSeat).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ code: CODE, playerId: ID, mode: 'correspondence' }),
    )
  })

  // Hồi quy: phòng REALTIME (Đánh ngay) cũng nhận ghế qua /seat.
  it('phòng realtime ⇒ nhận ghế, mode lấy từ DB', async () => {
    findRoomMode.mockResolvedValueOnce('realtime')
    const res = await postSeat(seatRequest(), ctx)
    expect(res.status).toBe(200)
    expect((await res.json()).mode).toBe('realtime')
    expect(joinRoomSeat).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ code: CODE, playerId: ID, mode: 'realtime' }),
    )
  })

  it('phòng hết ghế ⇒ 409', async () => {
    joinRoomSeat.mockResolvedValueOnce(null)
    const res = await postSeat(seatRequest(), ctx)
    expect(res.status).toBe(409)
  })
})
