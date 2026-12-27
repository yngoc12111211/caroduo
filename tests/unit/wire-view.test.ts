/**
 * `toWireView` — lớp lọc DUY NHẤT giữa `RoomView` (nội bộ) và payload WS.
 *
 * ── Lỗi gốc (2026-12-04) ────────────────────────────────────────────────────
 * `sendJson(socket, { type: 'snapshot', view })` gửi nguyên struct nội bộ, mà
 * `RoomView.room.id` là UUID phòng. Đo trên stack thật bằng
 * `scripts/probe-snapshot-uuid.mjs`:
 *
 *     "room":{"id":"b79ec750-7cf6-43c2-a3c5-dee12280d23d",...}
 *
 * Mọi khung `snapshot` đều mang UUID phòng — vi phạm bất biến "`roomId` bị cấm,
 * `gameId` được phép". Không test nào cũ bắt được vì test đọc `view.state` chứ
 * không soi byte gửi đi.
 *
 * ── Vì sao test đọc JSON đã serialize ──────────────────────────────────────
 * Kiểm `wire.room.id === undefined` sẽ bỏ sót trường hợp ai đó spread
 * `{ ...view.room }` rồi gán lại. Soi byte JSON là đúng thứ trình duyệt nhận.
 */

import { describe, it, expect } from 'vitest'

import type { RoomView } from '../../src/server/repo/room-view'
import { toWireView } from '../../src/server/ws/wire-view'
import type { GameState } from '../../src/shared/types'

const ROOM_ID = 'b79ec750-7cf6-43c2-a3c5-dee12280d23d'
const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i

const room = {
  id: ROOM_ID,
  code: '316893',
  mode: 'realtime',
  ruleSet: 'vn',
  openingRule: 'none',
  boardSize: 15 as const,
  status: 'playing',
  turnSeconds: 30,
  bestOf: 1,
}

const state: GameState = {
  boardSize: 15,
  board: Array.from({ length: 15 }, () => Array.from({ length: 15 }, () => null)),
  moves: [],
  turn: 'black',
  status: 'playing',
}

/** Băm nhỏ để chắc không trường nào lọt ra, bất kể hình dạng view. */
function jsonOf(value: unknown): string {
  return JSON.stringify(value)
}

describe('toWireView — không rò UUID phòng', () => {
  const cases: ReadonlyArray<readonly [string, RoomView]> = [
    ['waiting', { kind: 'waiting', room }],
    [
      'playing',
      { kind: 'playing', room, state, isAi: false, turnDeadlineMs: null, turnRemainingMs: null, series: null },
    ],
    [
      'playing có đồng hồ lượt',
      {
        kind: 'playing', room, state, isAi: false,
        turnDeadlineMs: 1_700_000_030_000, turnRemainingMs: 12_345, series: null,
      },
    ],
    [
      'playing với AI',
      { kind: 'playing', room, state, isAi: true, turnDeadlineMs: null, turnRemainingMs: null, series: null },
    ],
    ['finished có state', { kind: 'finished', room, state, gameStatus: 'black_win', series: null }],
    ['finished không state', { kind: 'finished', room, gameStatus: 'black_win', series: null }],
    ['unsupported_rule', { kind: 'unsupported_rule', room }],
    ['corrupt_log', { kind: 'corrupt_log', room }],
  ]

  for (const [label, view] of cases) {
    it(`${label}: JSON gửi đi KHÔNG chứa roomId`, () => {
      const wire = toWireView(view)
      const raw = jsonOf(wire)
      expect(raw).not.toContain(ROOM_ID)
      expect(raw).not.toMatch(UUID)
      expect(wire).not.toHaveProperty('room.id')
    })
  }

  it('not_found / expired: không có trường room', () => {
    expect(toWireView({ kind: 'not_found' })).toEqual({ kind: 'not_found' })
    expect(toWireView({ kind: 'expired' })).toEqual({ kind: 'expired' })
    expect(jsonOf(toWireView({ kind: 'not_found' }))).not.toMatch(UUID)
  })

  it('vẫn giữ đủ trường client cần để vẽ bàn', () => {
    const wire = toWireView({
      kind: 'playing', room, state, isAi: false,
      turnDeadlineMs: 1_700_000_030_000, turnRemainingMs: 12_345, series: null,
    })
    expect(wire).toEqual({
      kind: 'playing',
      room: {
        code: '316893',
        mode: 'realtime',
        ruleSet: 'vn',
        openingRule: 'none',
        boardSize: 15,
        status: 'playing',
        turnSeconds: 30,
        bestOf: 1,
      },
      state,
      isAi: false,
      turnDeadlineMs: 1_700_000_030_000,
      turnRemainingMs: 12_345,
      series: null,
    })
  })

  it('đấu loạt: bestOf + series đi qua wire nguyên vẹn', () => {
    const series = {
      bestOf: 3, winsNeeded: 2, seriesNo: 1, gameNumber: 2,
      gamesPlayed: 1, blackWins: 1, whiteWins: 0, complete: false, winner: null,
    }
    const wire = toWireView({
      kind: 'playing', room: { ...room, bestOf: 3 }, state, isAi: false,
      turnDeadlineMs: null, turnRemainingMs: null, series,
    })
    expect(wire).toHaveProperty('room.bestOf', 3)
    expect(wire).toHaveProperty('series', series)
    expect(jsonOf(wire)).not.toMatch(UUID)
  })

  it('đồng hồ lượt: deadline/remaining tới client đúng giá trị, null khi tắt', () => {
    const timed = toWireView({
      kind: 'playing', room, state, isAi: false,
      turnDeadlineMs: 1_700_000_030_000, turnRemainingMs: 0, series: null,
    })
    expect(timed).toHaveProperty('turnDeadlineMs', 1_700_000_030_000)
    expect(timed).toHaveProperty('turnRemainingMs', 0)

    const off = toWireView({
      kind: 'playing', room, state, isAi: false, turnDeadlineMs: null, turnRemainingMs: null, series: null,
    })
    expect(off).toHaveProperty('turnDeadlineMs', null)
    expect(off).toHaveProperty('turnRemainingMs', null)
  })

  /**
   * Hồi quy 2026-12-09 — cờ "đang đấu với AI" phải đi qua wire.
   *
   * `createAiGame` tạo phòng `mode: 'realtime'` GIỐNG phòng PvP, nên `mode`
   * không phân biệt được. Trước bản sửa, `games.is_ai` không có mặt trong
   * `RoomView` lẫn payload ⇒ client luôn coi đối thủ là người: banner "Đang
   * chơi với AI" không hiện và mọi `ai_thinking` bị bỏ đi vô ích (story 4-5 D3).
   * Test này khoá cả HAI chiều: `true` tới client, `false` không bị đảo.
   */
  it('isAi đi qua wire đúng giá trị (ván AI ⇒ true, PvP ⇒ false)', () => {
    const ai = toWireView({
      kind: 'playing', room, state, isAi: true, turnDeadlineMs: null, turnRemainingMs: null, series: null,
    })
    expect(ai).toHaveProperty('isAi', true)

    const pvp = toWireView({
      kind: 'playing', room, state, isAi: false, turnDeadlineMs: null, turnRemainingMs: null, series: null,
    })
    expect(pvp).toHaveProperty('isAi', false)
  })

  it('cột THÊM vào RoomInfo sau này không tự lọt ra (danh sách tường minh)', () => {
    // Mô phỏng một cột nội bộ mới (vd. `created_by` — UUID người tạo phòng).
    const roomWithSecret = {
      ...room,
      createdBy: '4b96dc83-56d2-4e1c-9791-470f41b3e9ec',
      internalNote: 'do not leak',
    } as unknown as typeof room

    const raw = jsonOf(toWireView({ kind: 'waiting', room: roomWithSecret }))
    expect(raw).not.toContain('4b96dc83-56d2-4e1c-9791-470f41b3e9ec')
    expect(raw).not.toContain('do not leak')
    expect(raw).not.toContain('createdBy')
  })

  it('finished: bỏ hẳn khoá undefined thay vì gửi null', () => {
    const wire = toWireView({ kind: 'finished', room, gameStatus: 'draw', series: null })
    expect(wire).toHaveProperty('kind', 'finished')
    expect(wire).not.toHaveProperty('state')
    expect(jsonOf(wire)).not.toContain('"state"')
  })

  it('finished: giữ state khi có (người không đi nước quyết định cần thấy bàn cuối)', () => {
    const wire = toWireView({ kind: 'finished', room, state, gameStatus: 'black_win', series: null })
    expect(wire).toMatchObject({ kind: 'finished', gameStatus: 'black_win' })
    expect(wire).toHaveProperty('state')
  })
})
