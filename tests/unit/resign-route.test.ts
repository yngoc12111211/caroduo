/**
 * POST /api/rooms/[code]/resign — xin thua trong phòng đánh theo lượt.
 *
 * Mock repo (cùng khuôn `correspondence-route.test.ts`): test hợp đồng HTTP
 * (xác thực header, kiểm mode, kiểm ván đang chơi) + dây nối tới
 * `resignGame` và cửa chung `applyGameFinished`.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'

const buildRoomView = vi.fn()
const findPlayingGameForRoom = vi.fn()
const resignGame = vi.fn()
const applyGameFinished = vi.fn()

vi.mock('../../src/server/db/pool', () => ({ getDb: () => ({ marker: 'mock-db' }) }))
vi.mock('../../src/server/repo/room-lookup', () => ({
  buildRoomView: (...args: unknown[]) => buildRoomView(...args),
}))
vi.mock('../../src/server/repo/moves', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/server/repo/moves')>()
  return {
    ...actual,
    findPlayingGameForRoom: (...args: unknown[]) => findPlayingGameForRoom(...args),
  }
})
vi.mock('../../src/server/repo/resign', () => ({
  resignGame: (...args: unknown[]) => resignGame(...args),
}))
vi.mock('../../src/server/repo/game-finish', () => ({
  applyGameFinished: (...args: unknown[]) => applyGameFinished(...args),
}))

import { POST as postResign } from '../../src/app/api/rooms/[code]/resign/route'

const ID = '8f14e45f-ea1b-4c3d-9f2a-1b6c4d8e0a11'
const CODE = '123456'
const MOCK_DB = { marker: 'mock-db' }

const playingView = {
  kind: 'playing',
  room: {
    id: 'room-1', code: CODE, mode: 'correspondence', ruleSet: 'vn',
    openingRule: 'none', boardSize: 15, status: 'playing',
  },
  state: { boardSize: 15, moves: [], board: [[]], turn: 'black', status: 'playing' },
  isAi: false,
}

function resignRequest(headerId: string | null = ID, code = CODE) {
  return new NextRequest(new URL(`/api/rooms/${code}/resign`, 'https://caroduo.com'), {
    method: 'POST',
    headers: headerId === null ? {} : { 'x-caroduo-player': headerId },
  })
}

const ctx = { params: Promise.resolve({ code: CODE }) }

beforeEach(() => {
  vi.clearAllMocks()
  buildRoomView.mockResolvedValue(playingView)
  findPlayingGameForRoom.mockResolvedValue('game-1')
  resignGame.mockResolvedValue({ ok: true, winner: 'white' })
  applyGameFinished.mockResolvedValue({
    leaderboard: true, wcm: true, flags: 0, roomClosed: true,
  })
})

describe('POST /resign', () => {
  it('thiếu playerId ⇒ 401, không gọi repo', async () => {
    const res = await postResign(resignRequest(null), ctx)
    expect(res.status).toBe(401)
    expect(await res.json()).toEqual({ error: 'missing_player_id' })
    expect(resignGame).not.toHaveBeenCalled()
  })

  it('mã sai ⇒ 400 invalid_code', async () => {
    const res = await postResign(resignRequest(), { params: Promise.resolve({ code: 'abc' }) })
    expect(res.status).toBe(400)
    expect((await res.json()).error).toBe('invalid_code')
    expect(buildRoomView).not.toHaveBeenCalled()
  })

  it('phòng không tồn tại ⇒ 404', async () => {
    buildRoomView.mockResolvedValueOnce({ kind: 'not_found' })
    const res = await postResign(resignRequest(), ctx)
    expect(res.status).toBe(404)
    expect((await res.json()).error).toBe('room_not_found')
    expect(resignGame).not.toHaveBeenCalled()
  })

  it('phòng realtime ⇒ 400 wrong_mode (không ghi DB)', async () => {
    buildRoomView.mockResolvedValueOnce({
      ...playingView,
      room: { ...playingView.room, mode: 'realtime' },
    })
    const res = await postResign(resignRequest(), ctx)
    expect(res.status).toBe(400)
    expect((await res.json()).error).toBe('wrong_mode')
    expect(resignGame).not.toHaveBeenCalled()
  })

  it('ván không còn chơi (view finished) ⇒ 409 game_not_playing', async () => {
    buildRoomView.mockResolvedValueOnce({
      kind: 'finished', room: playingView.room, gameStatus: 'white_win',
    })
    const res = await postResign(resignRequest(), ctx)
    expect(res.status).toBe(409)
    expect((await res.json()).error).toBe('game_not_playing')
    expect(resignGame).not.toHaveBeenCalled()
  })

  it('không tìm được ván đang chơi ⇒ 409 game_not_playing', async () => {
    findPlayingGameForRoom.mockResolvedValueOnce(null)
    const res = await postResign(resignRequest(), ctx)
    expect(res.status).toBe(409)
    expect((await res.json()).error).toBe('game_not_playing')
    expect(resignGame).not.toHaveBeenCalled()
  })

  it('người lạ (khán giả) ⇒ 403 not_a_player', async () => {
    resignGame.mockResolvedValueOnce({ ok: false, error: 'not_a_player' })
    const res = await postResign(resignRequest(), ctx)
    expect(res.status).toBe(403)
    expect((await res.json()).error).toBe('not_a_player')
    expect(applyGameFinished).not.toHaveBeenCalled()
  })

  it('ván đã xong (race) ⇒ 409 game_over', async () => {
    resignGame.mockResolvedValueOnce({ ok: false, error: 'game_over' })
    const res = await postResign(resignRequest(), ctx)
    expect(res.status).toBe(409)
    expect((await res.json()).error).toBe('game_over')
    expect(applyGameFinished).not.toHaveBeenCalled()
  })

  it('ván chưa bắt đầu ⇒ 409 game_not_started', async () => {
    resignGame.mockResolvedValueOnce({ ok: false, error: 'game_not_started' })
    const res = await postResign(resignRequest(), ctx)
    expect(res.status).toBe(409)
    expect((await res.json()).error).toBe('game_not_started')
  })

  it('thành công (Trắng xin thua) ⇒ 200, ghi Đen thắng + gọi applyGameFinished', async () => {
    resignGame.mockResolvedValueOnce({ ok: true, winner: 'black' })
    const res = await postResign(resignRequest(), ctx)
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ status: 'black_win', winner: 'black' })
    expect(resignGame).toHaveBeenCalledWith(MOCK_DB, 'game-1', ID)
    expect(applyGameFinished).toHaveBeenCalledWith(MOCK_DB, 'game-1', 'black')
  })

  it('thành công (Đen xin thua) ⇒ 200, ghi Trắng thắng + gọi applyGameFinished', async () => {
    const res = await postResign(resignRequest(), ctx)
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ status: 'white_win', winner: 'white' })
    expect(applyGameFinished).toHaveBeenCalledWith(MOCK_DB, 'game-1', 'white')
  })

  it('KHÔNG lộ UUID trong body (NFR-S2)', async () => {
    const res = await postResign(resignRequest(), ctx)
    const text = await res.text()
    expect(text).not.toContain('room-1')
    expect(text).not.toContain('game-1')
    expect(text).not.toContain(ID)
  })
})
