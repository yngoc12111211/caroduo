/**
 * Test máy trạng thái đặt quân — story 2-2 AC1–AC6, AC8 (phần thuần).
 *
 * Mọi mốc thời gian là số cố định truyền vào. Không có `vi.useFakeTimers()`,
 * không có DOM — cùng một bảng thời gian chạy trong vài micro-giây.
 */

import { describe, it, expect } from 'vitest'

import {
  DOUBLE_TAP_MS,
  INITIAL_PLACEMENT,
  needsRearm,
  placementReducer,
} from '../../src/client/board/placement'
import type { PlacementEvent, PlacementState, PointerType } from '../../src/client/board/placement'

// ---------------------------------------------------------------------------
// Helper
// ---------------------------------------------------------------------------

const A = { row: 5, col: 6 }
const B = { row: 7, col: 8 }

function tap(
  cell: { row: number; col: number } | null,
  now: number,
  pointerType: PointerType = 'touch',
): PlacementEvent {
  return { type: 'tap', cell, now, pointerType }
}

function transition(state: PlacementState, event: PlacementEvent) {
  return placementReducer(state, event)
}

/** Chạm nhiều bước liên tiếp, trả transition của bước cuối. */
function sequence(events: ReadonlyArray<PlacementEvent>) {
  let state = INITIAL_PLACEMENT
  let place: { row: number; col: number } | null = null
  const places: Array<{ row: number; col: number }> = []

  for (const event of events) {
    const result = transition(state, event)
    state = result.state
    place = result.place
    if (place !== null) places.push(place)
  }

  return { state, place, places }
}

// ---------------------------------------------------------------------------
// AC1 — chạm một lần ⇒ preview, chưa đặt
// ---------------------------------------------------------------------------

describe('AC1 — chạm một lần ⇒ hiện preview, chưa đặt', () => {
  it('touch lần đầu ⇒ preview đúng ô, place = null', () => {
    const result = transition(INITIAL_PLACEMENT, tap(A, 1000))

    expect(result.state.preview).toEqual(A)
    expect(result.state.pending).toEqual({ ...A, at: 1000 })
    expect(result.place).toBeNull()
  })

  it('cần re-arm timer sau lần chạm đầu', () => {
    const result = transition(INITIAL_PLACEMENT, tap(A, 1000))
    expect(needsRearm(result)).toBe(true)
  })

  it('reducer thuần: input không bị sửa', () => {
    const state: PlacementState = { pending: { ...A, at: 1000 }, preview: A }
    const snapshot = JSON.parse(JSON.stringify(state))
    transition(state, tap(B, 1100))
    expect(state).toEqual(snapshot)
  })
})

// ---------------------------------------------------------------------------
// AC2 — chạm lần hai trong 1,5s ⇒ đặt đúng một quân
// ---------------------------------------------------------------------------

describe('AC2 — chạm lần hai cùng ô trong 1,5s ⇒ đặt', () => {
  it.each([
    ['liền tay (0ms)', 1000, 1000],
    ['1399ms', 1000, 2399],
    ['đúng 1400ms', 1000, 2400],
    ['đúng ngưỡng 1500ms', 1000, 2500],
  ])('%s ⇒ đặt đúng một quân', (_label, first, second) => {
    const result = sequence([tap(A, first), tap(A, second)])

    expect(result.place).toEqual(A)
    expect(result.places).toEqual([A])
    expect(result.state).toEqual(INITIAL_PLACEMENT)
    expect(needsRearm({ state: result.state, place: result.place })).toBe(false)
  })

  it('sau khi đặt, chạm lại ô đó là một lượt MỚI ⇒ chỉ preview', () => {
    const result = sequence([tap(A, 1000), tap(A, 2400), tap(A, 3000)])

    expect(result.places).toEqual([A])
    expect(result.state.preview).toEqual(A)
    expect(result.place).toBeNull()
  })
})

// ---------------------------------------------------------------------------
// AC3 — chạm ô khác ⇒ dời preview, không đặt
// ---------------------------------------------------------------------------

describe('AC3 — chạm ô khác ⇒ dời preview, không đặt', () => {
  it('A rồi B ⇒ preview = B, bộ đếm tính từ lần chạm B', () => {
    const result = sequence([tap(A, 1000), tap(B, 1100)])

    expect(result.place).toBeNull()
    expect(result.state.preview).toEqual(B)
    expect(result.state.pending).toEqual({ ...B, at: 1100 })
  })

  it('A(1000) → B(1100) → B(2400) ⇒ B thắng (không phải A hết hạn)', () => {
    // B cách B 1300ms, nhưng B cách A 1400ms — hai mốc gần như nhau.
    // Nếu quên re-arm timer của A, test này vẫn xanh; vì vậy thêm test dưới đây.
    const result = sequence([tap(A, 1000), tap(B, 1100), tap(B, 2400)])
    expect(result.place).toEqual(B)
  })

  it('A(1000) → B(1100) → A(2600): A không thắng (đã dời sang B)', () => {
    const result = sequence([tap(A, 1000), tap(B, 1100), tap(A, 2600)])

    expect(result.place).toBeNull()
    expect(result.state.preview).toEqual(A)
    expect(result.state.pending).toEqual({ ...A, at: 2600 })
  })
})

// ---------------------------------------------------------------------------
// AC4 — quá 1,5s ⇒ hết hiệu lực
// ---------------------------------------------------------------------------

describe('AC4 — hết 1,5s thì xóa CẢ preview lẫn pending', () => {
  it('expire đúng 1500ms ⇒ vẫn còn hiệu lực', () => {
    let state = transition(INITIAL_PLACEMENT, tap(A, 1000)).state
    state = transition(state, { type: 'expire', now: 2500 }).state

    expect(state.preview).toEqual(A)
    expect(state.pending).toEqual({ ...A, at: 1000 })
  })

  it.each([
    ['1501ms', 2501],
    ['rất lâu sau', 9000],
  ])('expire sau %s ⇒ về state rỗng', (_label, at) => {
    const pending = transition(INITIAL_PLACEMENT, tap(A, 1000)).state
    const result = transition(pending, { type: 'expire', now: at })

    expect(result.state).toEqual(INITIAL_PLACEMENT)
    expect(result.place).toBeNull()
    expect(needsRearm(result)).toBe(false)
  })

  it('expire khi không có pending ⇒ state không đổi (không tạo state mới)', () => {
    const result = transition(INITIAL_PLACEMENT, { type: 'expire', now: 5000 })
    expect(result.state).toBe(INITIAL_PLACEMENT)
  })

  it('sau expire, chạm lại cùng ô là lượt MỚI ⇒ không đặt', () => {
    const result = sequence([
      tap(A, 1000),
      { type: 'expire', now: 2501 },
      tap(A, 2600),
    ])

    expect(result.place).toBeNull()
    expect(result.state.preview).toEqual(A)
    expect(result.state.pending).toEqual({ ...A, at: 2600 })
  })

  it('cùng ô sau ngưỡng ⇒ coi như lượt mới, không đặt', () => {
    // Không có expire event — người chơi chạm lại sau 3s.
    const result = sequence([tap(A, 1000), tap(A, 4000)])

    expect(result.place).toBeNull()
    expect(result.state.pending).toEqual({ ...A, at: 4000 })
  })
})

// ---------------------------------------------------------------------------
// AC5 — chuột / bút ⇒ một lần là đặt
// ---------------------------------------------------------------------------

describe('AC5 — mouse/pen đặt ngay một lần', () => {
  it.each(['mouse', 'pen'] as const)('%s ⇒ đặt ngay', (pointerType) => {
    const result = transition(INITIAL_PLACEMENT, tap(A, 1000, pointerType))

    expect(result.place).toEqual(A)
    expect(result.state).toEqual(INITIAL_PLACEMENT)
    expect(needsRearm(result)).toBe(false)
  })

  it('mouse đặt ngay cả khi đang có preview touch của ô khác', () => {
    const pending = transition(INITIAL_PLACEMENT, tap(A, 1000)).state
    const result = transition(pending, tap(B, 1100, 'mouse'))

    expect(result.place).toEqual(B)
    expect(result.state).toEqual(INITIAL_PLACEMENT)
  })

  it('hai lần click chuột ⇒ đặt hai nước (mỗi click là một lượt)', () => {
    const result = sequence([tap(A, 1000, 'mouse'), tap(B, 1010, 'mouse')])
    expect(result.places).toEqual([A, B])
  })
})

// ---------------------------------------------------------------------------
// AC6 — ngoài bàn / ô có quân / enabled=false
// ---------------------------------------------------------------------------

describe('AC6 — bỏ qua ô không hợp lệ', () => {
  it('cell = null (ngoài bàn) ⇒ state không đổi', () => {
    const result = transition(INITIAL_PLACEMENT, tap(null, 1000))

    expect(result.state).toBe(INITIAL_PLACEMENT)
    expect(result.place).toBeNull()
  })

  it('cell = null không huỷ preview đang có', () => {
    const pending = transition(INITIAL_PLACEMENT, tap(A, 1000)).state
    const result = transition(pending, tap(null, 1100))

    expect(result.state).toBe(pending)
    expect(result.place).toBeNull()
  })

  it('reset ⇒ về rỗng, không đặt', () => {
    const pending = transition(INITIAL_PLACEMENT, tap(A, 1000)).state
    const result = transition(pending, { type: 'reset' })

    expect(result.state).toEqual(INITIAL_PLACEMENT)
    expect(result.place).toBeNull()
  })

  it('sau reset, timer expire cũ không làm gì', () => {
    const pending = transition(INITIAL_PLACEMENT, tap(A, 1000)).state
    const reset = transition(pending, { type: 'reset' }).state
    const expired = transition(reset, { type: 'expire', now: 9000 })

    expect(expired.state).toBe(INITIAL_PLACEMENT)
  })
})

// ---------------------------------------------------------------------------
// Hằng số
// ---------------------------------------------------------------------------

describe('DOUBLE_TAP_MS', () => {
  it('bằng 1500', () => {
    expect(DOUBLE_TAP_MS).toBe(1500)
  })
})
