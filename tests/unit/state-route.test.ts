/** Story 5-5 AC3 — GET /api/rooms/[code]/state, mock repo. */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'

const isCorrespondenceRoom = vi.fn()
const buildRoomView = vi.fn()
const findLastMoveAtMs = vi.fn()

vi.mock('../../src/server/db/pool', () => ({ getDb: () => ({ marker: 'mock-db' }) }))
vi.mock('../../src/server/repo/correspondence', () => ({
  isCorrespondenceRoom: (...args: unknown[]) => isCorrespondenceRoom(...args),
}))
vi.mock('../../src/server/repo/room-lookup', () => ({
  buildRoomView: (...args: unknown[]) => buildRoomView(...args),
  findLastMoveAtMs: (...args: unknown[]) => findLastMoveAtMs(...args),
}))

import { GET } from '../../src/app/api/rooms/[code]/state/route'

const CODE = '123456'
const STATE = { boardSize: 15, moves: [], board: [[]], turn: 'black', status: 'playing' }
const ROOM = { id: 'room-1', code: CODE, mode: 'correspondence', ruleSet: 'vn',
               openingRule: 'none', boardSize: 15, status: 'playing' }

function request(code = CODE) {
  return new NextRequest(new URL(`/api/rooms/${code}/state`, 'https://caroduo.com'))
}
function context(code = CODE) {
  return { params: Promise.resolve({ code }) }
}

beforeEach(() => {
  vi.clearAllMocks()
  isCorrespondenceRoom.mockResolvedValue(true)
  buildRoomView.mockResolvedValue({ kind: 'playing', room: ROOM, state: STATE })
  findLastMoveAtMs.mockResolvedValue(1_800_000_000_000)
})

describe('GET /state', () => {
  it('mã sai ⇒ 400', async () => {
    const res = await GET(request('abc'), context('abc'))
    expect(res.status).toBe(400)
    expect(isCorrespondenceRoom).not.toHaveBeenCalled()
  })

  it('phòng realtime ⇒ 400 wrong_mode', async () => {
    isCorrespondenceRoom.mockResolvedValueOnce(false)
    const res = await GET(request(), context())
    expect(res.status).toBe(400)
    expect((await res.json()).error).toBe('wrong_mode')
  })

  it('playing ⇒ 200 kèm state, status, lastMoveAtMs', async () => {
    const res = await GET(request(), context())
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.state).toEqual(STATE)
    expect(body.status).toBe('playing')
    expect(body.lastMoveAtMs).toBe(1_800_000_000_000)
    expect(findLastMoveAtMs).toHaveBeenCalledWith(expect.anything(), 'room-1')
  })

  it('không lộ UUID player', async () => {
    const res = await GET(request(), context())
    const text = await res.text()
    expect(text).not.toContain('8f14e45f')
    expect(text).not.toContain('playerId')
  })

  it('waiting ⇒ 200 status waiting, KHÔNG gọi findLastMoveAtMs', async () => {
    buildRoomView.mockResolvedValueOnce({ kind: 'waiting', room: ROOM })
    const res = await GET(request(), context())
    expect(res.status).toBe(200)
    expect((await res.json()).status).toBe('waiting')
    expect(findLastMoveAtMs).not.toHaveBeenCalled()
  })

  it('finished ⇒ 200 status finished', async () => {
    buildRoomView.mockResolvedValueOnce({ kind: 'finished', room: ROOM })
    const res = await GET(request(), context())
    expect(res.status).toBe(200)
    expect((await res.json()).status).toBe('finished')
  })

  // Hồi quy: đối thủ đang poll 15s phải thấy bàn cuối sau khi ván kết thúc.
  it('finished có state ⇒ trả state cuối cho poll', async () => {
    const finalState = { boardSize: 15, board: [], moves: [], turn: 'black', status: 'black_win' }
    buildRoomView.mockResolvedValueOnce({ kind: 'finished', room: ROOM, state: finalState })
    const res = await GET(request(), context())
    const body = await res.json()
    expect(res.status).toBe(200)
    expect(body.status).toBe('finished')
    expect(body.state).toEqual(finalState)
  })

  it('not_found ⇒ 404', async () => {
    buildRoomView.mockResolvedValueOnce({ kind: 'not_found' })
    const res = await GET(request(), context())
    expect(res.status).toBe(404)
  })

  it('expired / corrupt_log / unsupported_rule ⇒ 409', async () => {
    for (const kind of ['expired', 'corrupt_log', 'unsupported_rule'] as const) {
      buildRoomView.mockResolvedValueOnce({ kind, room: ROOM })
      const res = await GET(request(), context())
      expect(res.status).toBe(409)
    }
  })
})
