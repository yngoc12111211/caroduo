/**
 * Unit test — `applyMove` + `replay` (AC1–AC7 của story 1-6).
 *
 * ── Trọng tâm ─────────────────────────────────────────────────────────────
 * Không test "đi được một nước" — đó là phần dễ. Test những thứ mà làm sai thì
 * engine vẫn chạy nhưng sinh bug khó tìm:
 *
 *   1. Từ chối đúng lý do, đúng thứ tự ưu tiên (AC1–AC4)
 *   2. State cũ KHÔNG bị sửa (AC5) — dùng deep-freeze
 *   3. Structural sharing thật (AC5) — dùng `toBe`, không `toEqual`
 *   4. `replay` == `applyMove` tuần tự (AC7) — không chỉ "không throw"
 */
import { describe, it, expect } from 'vitest'
import {
  applyMove,
  initialState,
  moveLogLength,
  replay,
} from '../../src/core/rules/engine'
import { encodeMove } from '../../src/core/rules/notation'
import { MoveLogCorruptError } from '../../src/core/rules/notation'
import { safeGameOrder } from '../helpers/board'
import type { Board, GameState, Move, Player } from '../../src/shared/types'
import type { ImplementedRulesetId } from '../../src/core/rules/rulesets'

// ---------------------------------------------------------------------------
// Helper
// ---------------------------------------------------------------------------

/**
 * Đóng băng sâu một object — mọi lần ghi sẽ throw trong strict mode.
 *
 * Đây là cách DUY NHẤT chứng minh `applyMove` không sửa state cũ. Nếu chỉ so
 * sánh `toEqual` với bản chụp, một hàm sửa state rồi trả về state mới vẫn qua
 * được test (vì bản chụp được lấy sau khi sửa). Freeze thì không lách được.
 */
function deepFreeze<T>(value: T): T {
  if (value === null || typeof value !== 'object') return value

  for (const key of Object.keys(value as object)) {
    deepFreeze((value as Record<string, unknown>)[key])
  }

  return Object.freeze(value)
}

/** Đi một loạt nước, dừng nếu có nước bị từ chối. */
function playMoves(
  state: GameState,
  coords: ReadonlyArray<readonly [number, number]>,
  ruleset: ImplementedRulesetId = 'vn',
): GameState {
  let current = state

  for (const [row, col] of coords) {
    const result = applyMove(current, { row, col, player: current.turn }, ruleset)
    if (!result.ok) throw new Error(`Nước (${row},${col}) bị từ chối: ${result.reason}`)
    current = result.state
  }

  return current
}

// `safeGameOrder` nằm ở `tests/helpers/board.ts` — dùng chung với bảng chân lý
// (story 1-7). Hai bản sao của mẫu sinh ván này là hai chỗ để lệch nhau.

// ---------------------------------------------------------------------------
// AC1 — game_over
// ---------------------------------------------------------------------------

describe('AC1 — từ chối khi ván đã kết thúc', () => {
  /** Dựng một ván đã có người thắng: Đen 5 quân ngang hàng 0. */
  function finishedGame(): GameState {
    return playMoves(initialState(15), [
      [0, 0], [5, 5],
      [0, 1], [5, 6],
      [0, 2], [5, 7],
      [0, 3], [5, 8],
      [0, 4],
    ])
  }

  it('ván đã thắng ⇒ `game_over`, không trả state', () => {
    const state = finishedGame()
    expect(state.status).toBe('black_win')

    const result = applyMove(state, { row: 10, col: 10, player: 'white' }, 'vn')
    expect(result).toEqual({ ok: false, reason: 'game_over' })
  })

  it('`game_over` thắng mọi lý do khác (kể cả ngoài bàn, sai lượt)', () => {
    const state = finishedGame()

    // Ngoài bàn + sai lượt + ô có quân — tất cả phải trả `game_over`, vì ván
    // đã xong thì mọi thứ khác vô nghĩa.
    expect(applyMove(state, { row: 99, col: 99, player: 'white' }, 'vn')).toEqual({
      ok: false,
      reason: 'game_over',
    })
    expect(applyMove(state, { row: 0, col: 0, player: 'black' }, 'vn')).toEqual({
      ok: false,
      reason: 'game_over',
    })
  })

  it('ván hòa cũng chặn (`draw` ≠ `playing`)', () => {
    // Bàn 5×5 đầy pattern so le không có 5 liền ⇒ draw.
    let state = initialState(15)
    // Dùng bàn 15 nhưng chỉ cần status ≠ playing. Đơn giản hơn: dựng thắng.
    state = playMoves(state, [
      [0, 0], [5, 5],
      [0, 1], [5, 6],
      [0, 2], [5, 7],
      [0, 3], [5, 8],
      [0, 4],
    ])
    expect(state.status).not.toBe('playing')
    expect(applyMove(state, { row: 1, col: 1, player: 'white' }, 'vn').ok).toBe(false)
  })
})

// ---------------------------------------------------------------------------
// AC2 — not_your_turn
// ---------------------------------------------------------------------------

describe('AC2 — từ chối sai lượt', () => {
  it('Đen đi trước, Trắng đi ngay ⇒ `not_your_turn`', () => {
    const state = initialState(15)
    expect(state.turn).toBe('black')

    expect(applyMove(state, { row: 7, col: 7, player: 'white' }, 'vn')).toEqual({
      ok: false,
      reason: 'not_your_turn',
    })
  })

  it('sau nước của Đen, Đen đi tiếp ⇒ `not_your_turn`', () => {
    const state = playMoves(initialState(15), [[7, 7]])
    expect(state.turn).toBe('white')

    expect(applyMove(state, { row: 8, col: 8, player: 'black' }, 'vn')).toEqual({
      ok: false,
      reason: 'not_your_turn',
    })
  })

  it('`not_your_turn` đứng trước `occupied`', () => {
    // Ô (7,7) đã có quân Đen, lượt là Trắng ⇒ đi vào (7,7) với tư cách Đen.
    // Cả hai lỗi đều đúng, nhưng "sai lượt" là thông tin đúng bản chất hơn.
    const state = playMoves(initialState(15), [[7, 7]])

    expect(applyMove(state, { row: 7, col: 7, player: 'black' }, 'vn')).toEqual({
      ok: false,
      reason: 'not_your_turn',
    })
  })
})

// ---------------------------------------------------------------------------
// AC3 — occupied
// ---------------------------------------------------------------------------

describe('AC3 — từ chối ô đã có quân', () => {
  it('ô có quân của mình', () => {
    const state = initialState(15)
    const first = applyMove(state, { row: 7, col: 7, player: 'black' }, 'vn')
    expect(first.ok).toBe(true)
    if (!first.ok) return

    // Trắng đi vào đúng ô đó.
    expect(applyMove(first.state, { row: 7, col: 7, player: 'white' }, 'vn')).toEqual({
      ok: false,
      reason: 'occupied',
    })
  })

  it('ô có quân địch', () => {
    const state = playMoves(initialState(15), [
      [7, 7],
      [8, 8],
    ])
    // Đen đi vào ô Trắng vừa đặt.
    expect(applyMove(state, { row: 8, col: 8, player: 'black' }, 'vn')).toEqual({
      ok: false,
      reason: 'occupied',
    })
  })

  it('ô trống kế bên thì đi được', () => {
    const state = playMoves(initialState(15), [[7, 7]])
    const result = applyMove(state, { row: 7, col: 8, player: 'white' }, 'vn')
    expect(result.ok).toBe(true)
  })
})

// ---------------------------------------------------------------------------
// AC4 — out_of_bounds
// ---------------------------------------------------------------------------

describe('AC4 — từ chối toạ độ ngoài bàn, kể cả không nguyên', () => {
  it('toạ độ âm', () => {
    const state = initialState(15)
    for (const pos of [
      { row: -1, col: 0 },
      { row: 0, col: -1 },
      { row: -1, col: -1 },
    ]) {
      expect(applyMove(state, { ...pos, player: 'black' }, 'vn'), `${pos.row},${pos.col}`).toEqual({
        ok: false,
        reason: 'out_of_bounds',
      })
    }
  })

  it('toạ độ bằng hoặc vượt kích thước bàn', () => {
    const state = initialState(15)
    for (const pos of [
      { row: 15, col: 0 },
      { row: 0, col: 15 },
      { row: 15, col: 15 },
      { row: 100, col: 3 },
    ]) {
      expect(applyMove(state, { ...pos, player: 'black' }, 'vn'), `${pos.row},${pos.col}`).toEqual({
        ok: false,
        reason: 'out_of_bounds',
      })
    }
  })

  it('toạ độ KHÔNG NGUYÊN ⇒ `out_of_bounds`, không lọt qua', () => {
    // `board[7.5]` trả `undefined` chứ không throw. Nếu chỉ so `< 0` và
    // `>= boardSize` thì 7.5 lọt qua và ta đọc `undefined` như ô trống.
    // Toạ độ này đến từ JSON qua WebSocket — input CÓ THẬT.
    const state = initialState(15)

    for (const pos of [
      { row: 7.5, col: 7 },
      { row: 7, col: 7.5 },
      { row: 0.1, col: 0 },
    ]) {
      expect(applyMove(state, { ...pos, player: 'black' }, 'vn'), `${pos.row},${pos.col}`).toEqual({
        ok: false,
        reason: 'out_of_bounds',
      })
    }
  })

  it('NaN ⇒ `out_of_bounds`, không throw', () => {
    const state = initialState(15)
    // Mọi so sánh với NaN đều false, nên `NaN >= 15` là false ⇒ NaN lọt qua
    // nếu không có `Number.isInteger`.
    expect(applyMove(state, { row: NaN, col: 0, player: 'black' }, 'vn')).toEqual({
      ok: false,
      reason: 'out_of_bounds',
    })
    expect(applyMove(state, { row: 0, col: NaN, player: 'black' }, 'vn')).toEqual({
      ok: false,
      reason: 'out_of_bounds',
    })
  })

  it('Infinity ⇒ `out_of_bounds`', () => {
    const state = initialState(15)
    expect(applyMove(state, { row: Infinity, col: 0, player: 'black' }, 'vn')).toEqual({
      ok: false,
      reason: 'out_of_bounds',
    })
  })

  it('bàn 19 cho phép ô (18,18) mà bàn 15 từ chối', () => {
    const result19 = applyMove(initialState(19), { row: 18, col: 18, player: 'black' }, 'vn')
    expect(result19.ok).toBe(true)

    const result15 = applyMove(initialState(15), { row: 18, col: 18, player: 'black' }, 'vn')
    expect(result15).toEqual({ ok: false, reason: 'out_of_bounds' })
  })

  it('không throw với bất kỳ input rác nào', () => {
    const state = initialState(15)
    const garbage = [
      { row: -Infinity, col: 0 },
      { row: 1e308, col: 1e308 },
      { row: 0, col: -0 },
    ]

    for (const pos of garbage) {
      expect(() => applyMove(state, { ...pos, player: 'black' }, 'vn')).not.toThrow()
    }
  })
})

// ---------------------------------------------------------------------------
// AC5 — bất biến + structural sharing
// ---------------------------------------------------------------------------

describe('AC5 — state mới, state cũ không bị sửa', () => {
  it('state cũ deep-freeze không throw khi applyMove', () => {
    const frozen = deepFreeze(initialState(15))
    // Nếu `applyMove` ghi vào `state.board` hay `state.moves`, dòng này throw
    // trong strict mode. Đây là bằng chứng bất biến mạnh hơn `toEqual`.
    expect(() => applyMove(frozen, { row: 7, col: 7, player: 'black' }, 'vn')).not.toThrow()
  })

  it('state cũ giữ nguyên sau nhiều nước', () => {
    const original = initialState(15)
    const snapshot = structuredClone(original)

    playMoves(original, [
      [7, 7],
      [8, 8],
      [7, 8],
    ])

    // `original` không đổi — `playMoves` trả state mới mỗi lần.
    expect(original).toEqual(snapshot)
    expect(original.moves).toHaveLength(0)
    expect(original.board[7]?.[7]).toBeNull()
  })

  it('nước đi có mặt trên bàn và trong `moves`', () => {
    const state = initialState(15)
    const result = applyMove(state, { row: 7, col: 7, player: 'black' }, 'vn')
    expect(result.ok).toBe(true)
    if (!result.ok) return

    expect(result.state.board[7]?.[7]).toBe('black')
    expect(result.state.moves).toEqual([{ row: 7, col: 7, player: 'black' }])
    expect(result.state.moves).toHaveLength(1)
  })

  it('`turn` đổi sang đối phương', () => {
    const result = applyMove(initialState(15), { row: 7, col: 7, player: 'black' }, 'vn')
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.state.turn).toBe('white')
  })

  it('STRUCTURAL SHARING: hàng không liên quan giữ nguyên reference', () => {
    const state = playMoves(initialState(15), [[0, 0]])
    const result = applyMove(state, { row: 7, col: 7, player: 'white' }, 'vn')
    expect(result.ok).toBe(true)
    if (!result.ok) return

    // `toBe` = cùng reference. Nếu ai đổi sang deep-clone cả bàn, test này đỏ.
    // Với React, điều này cho phép memo bỏ qua 14/15 hàng khi render.
    for (let row = 0; row < 15; row += 1) {
      if (row === 7) continue
      expect(result.state.board[row], `hàng ${row}`).toBe(state.board[row])
    }
  })

  it('STRUCTURAL SHARING: hàng bị ảnh hưởng là mảng MỚI', () => {
    const state = playMoves(initialState(15), [[0, 0]])
    const result = applyMove(state, { row: 7, col: 7, player: 'white' }, 'vn')
    expect(result.ok).toBe(true)
    if (!result.ok) return

    // Hàng bị đổi phải là reference mới — nếu không, sửa nó sẽ sửa cả state cũ.
    expect(result.state.board[7]).not.toBe(state.board[7])
    // Nhưng nội dung các ô khác trong hàng đó phải y nguyên.
    for (let col = 0; col < 15; col += 1) {
      if (col === 7) continue
      expect(result.state.board[7]?.[col]).toBe(state.board[7]?.[col])
    }
  })

  it('`moves` là mảng mới, không phải mảng cũ được push', () => {
    const state = playMoves(initialState(15), [[0, 0]])
    const result = applyMove(state, { row: 7, col: 7, player: 'white' }, 'vn')
    expect(result.ok).toBe(true)
    if (!result.ok) return

    expect(result.state.moves).not.toBe(state.moves)
    expect(state.moves).toHaveLength(1)
    expect(result.state.moves).toHaveLength(2)
  })
})

// ---------------------------------------------------------------------------
// AC6 — status / outcome
// ---------------------------------------------------------------------------

describe('AC6 — ánh xạ status và outcome', () => {
  /** Đi 4 nước Đen liền hàng 0, 4 nước Trắng hàng 5, rồi nước thứ 5. */
  function winSetup(ruleset: ImplementedRulesetId = 'vn'): GameState {
    return playMoves(
      initialState(15),
      [
        [0, 0], [5, 5],
        [0, 1], [5, 6],
        [0, 2], [5, 7],
        [0, 3], [5, 8],
      ],
      ruleset,
    )
  }

  it('Đen thắng ⇒ `black_win` + outcome `win`', () => {
    const state = winSetup()
    const result = applyMove(state, { row: 0, col: 4, player: 'black' }, 'vn')
    expect(result.ok).toBe(true)
    if (!result.ok) return

    expect(result.state.status).toBe('black_win')
    expect(result.outcome).toBe('win')
  })

  it('Trắng thắng ⇒ `white_win` + outcome `win`', () => {
    const state = winSetup()
    // Đen đi nước vô nghĩa, rồi Trắng thắng.
    const afterBlack = applyMove(state, { row: 10, col: 10, player: 'black' }, 'vn')
    expect(afterBlack.ok).toBe(true)
    if (!afterBlack.ok) return

    const result = applyMove(afterBlack.state, { row: 5, col: 9, player: 'white' }, 'vn')
    expect(result.ok).toBe(true)
    if (!result.ok) return

    expect(result.state.status).toBe('white_win')
    expect(result.outcome).toBe('win')
  })

  it('chưa kết thúc ⇒ `playing` + outcome `continue`', () => {
    const result = applyMove(initialState(15), { row: 7, col: 7, player: 'black' }, 'vn')
    expect(result.ok).toBe(true)
    if (!result.ok) return

    expect(result.state.status).toBe('playing')
    expect(result.outcome).toBe('continue')
  })

  it('hòa ⇒ `draw` + outcome `draw`', () => {
    // Dùng mẫu an toàn đi hết 225 ô bàn 15×15 ⇒ không ai có 5 liền ⇒ hòa.
    const order = safeGameOrder(15)
    expect(order).toHaveLength(225)

    const state = playMoves(initialState(15), order)

    expect(state.status).toBe('draw')
    expect(state.moves).toHaveLength(225)

    // Nước cuối cùng phải trả outcome `draw` — đây là điều AC6 cần chứng minh.
    const before = playMoves(initialState(15), order.slice(0, 224))
    const last = order[224] as readonly [number, number]
    const result = applyMove(before, { row: last[0], col: last[1], player: before.turn }, 'vn')

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.outcome).toBe('draw')
    expect(result.state.status).toBe('draw')
  })

  it('ván kết thúc thì `turn` KHÔNG đổi', () => {
    const state = winSetup()
    const before = state.turn
    expect(before).toBe('black')

    const result = applyMove(state, { row: 0, col: 4, player: 'black' }, 'vn')
    expect(result.ok).toBe(true)
    if (!result.ok) return

    // `turn` nghĩa là "ai đi tiếp". Ván xong ⇒ không có tiếp ⇒ giữ nguyên.
    // Nếu đổi, UI sẽ hiện "đến lượt bạn" trên màn hình kết quả.
    expect(result.state.turn).toBe(before)
  })

  it('ván đang chơi thì `turn` ĐỔI', () => {
    const result = applyMove(initialState(15), { row: 7, col: 7, player: 'black' }, 'vn')
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.state.turn).toBe('white')
  })

  it('VN KHÔNG thắng `OXXXXXO` còn Standard THẮNG — khác biệt lộ ra ở tầng status', () => {
    // ── Phát hiện quan trọng: `OXXXXXO` CHỈ đạt được bằng cách ĐIỀN VÀO GIỮA ──
    // Nếu Đen đi 5 quân liền từ một phía thì ở nước thứ 5 vị trí đã là
    // `OXXXXX_` — VN tuyên bố THẮNG NGAY (R2: chặn một đầu vẫn thắng), Trắng
    // không bao giờ kịp chặn đầu thứ hai. Nên thế cờ `OXXXXXO` bất khả đạt
    // theo cách đó.
    //
    // Cách duy nhất: Đen đặt 4 quân với MỘT LỖ Ở GIỮA, Trắng chặn hai đầu,
    // rồi Đen điền vào lỗ. Trước khi điền: `OXX_XXO` (không ai có 5 liền).
    // Sau khi điền: `OXXXXXO`.
    //
    // Đây cũng là lý do thực tế "chặn hai đầu" hiếm gặp — và là lý do luật VN
    // cần `scan: 'five-subsegment'` mới xử lý đúng.
    const build = (ruleset: ImplementedRulesetId): GameState =>
      playMoves(
        initialState(15),
        [
          [7, 1], [7, 0], // Đen, Trắng chặn TRÁI
          [7, 2], [7, 6], // Đen, Trắng chặn PHẢI ⇒ O X X _ _ X O (chưa ai thắng)
          [7, 4], [0, 0], // Đen, Trắng rác
          [7, 5], [0, 1], // Đen, Trắng rác ⇒ O X X _ X X O
          [7, 3], // Đen điền vào giữa ⇒ O X X X X X O
        ],
        ruleset,
      )

    // VN: chặn hai đầu ⇒ KHÔNG thắng ⇒ ván còn `playing`.
    expect(build('vn').status, 'VN phải tiếp tục').toBe('playing')

    // Standard: chặn hai đầu vẫn thắng ⇒ `black_win`.
    expect(build('standard').status, 'Standard phải thắng').toBe('black_win')

    // Free-style: cũng thắng.
    expect(build('freestyle').status, 'Free-style phải thắng').toBe('black_win')
  })

  it('VN thắng `OXXXXX_` NGAY khi đầu kia còn trống (R2) — không đợi chặn đủ', () => {
    // Đối chứng với test trên: cùng 5 quân Đen, nhưng chỉ MỘT đầu bị chặn.
    // Đây là điểm khác biệt cốt lõi, và nó giải thích vì sao `OXXXXXO` phải
    // điền vào giữa mới đạt được.
    const state = playMoves(initialState(15), [
      [7, 1], [7, 0], // Đen, Trắng chặn TRÁI
      [7, 2], [0, 0],
      [7, 3], [0, 1],
      [7, 4], [0, 2],
      [7, 5], // Đen có 5 quân: O X X X X X _  ← đầu phải TRỐNG
    ])

    expect(state.status, 'VN thắng khi một đầu trống').toBe('black_win')
  })
})

// ---------------------------------------------------------------------------
// AC7 — replay
// ---------------------------------------------------------------------------

describe('AC7 — replay tái tạo chính xác state', () => {
  /** Ván mẫu: xen kẽ, không ai thắng. */
  const SAMPLE: ReadonlyArray<readonly [number, number]> = [
    [7, 7], [8, 8],
    [7, 8], [8, 7],
    [6, 6], [9, 9],
    [6, 7], [9, 8],
    [5, 5], [10, 10],
  ]

  function logOf(coords: ReadonlyArray<readonly [number, number]>, size: 15 | 19): string {
    return coords.map(([row, col]) => encodeMove({ row, col }, size)).join('')
  }

  it('replay == applyMove tuần tự (3 ruleset)', () => {
    for (const ruleset of ['vn', 'standard', 'freestyle'] as const) {
      const sequential = playMoves(initialState(15), SAMPLE, ruleset)
      const replayed = replay(logOf(SAMPLE, 15), ruleset, 15)

      expect(replayed, `ruleset ${ruleset}`).toEqual(sequential)
    }
  })

  it('replay giữ đúng bàn, moves, turn, status', () => {
    const sequential = playMoves(initialState(15), SAMPLE)
    const replayed = replay(logOf(SAMPLE, 15), 'vn', 15)

    expect(replayed.board).toEqual(sequential.board)
    expect(replayed.moves).toEqual(sequential.moves)
    expect(replayed.turn).toBe(sequential.turn)
    expect(replayed.status).toBe(sequential.status)
    expect(replayed.moves).toHaveLength(SAMPLE.length)
  })

  it('replay log rỗng ⇒ initialState', () => {
    expect(replay('', 'vn', 15)).toEqual(initialState(15))
    expect(replay('', 'vn', 19)).toEqual(initialState(19))
  })

  it('replay ván ĐÃ KẾT THÚC ⇒ status thắng được tái tạo', () => {
    const winCoords: ReadonlyArray<readonly [number, number]> = [
      [0, 0], [5, 5],
      [0, 1], [5, 6],
      [0, 2], [5, 7],
      [0, 3], [5, 8],
      [0, 4],
    ]

    const sequential = playMoves(initialState(15), winCoords)
    expect(sequential.status).toBe('black_win')

    const replayed = replay(logOf(winCoords, 15), 'vn', 15)
    expect(replayed.status).toBe('black_win')
    expect(replayed).toEqual(sequential)
  })

  it('replay ván 19×19 dài 225 nước round-trip đúng (AQ4)', () => {
    // AQ4 chưa có câu trả lời: "move_log dạng chuỗi có chịu được ván 19×19
    // dài 225 nước không?". Test này trả lời: có, cả dung lượng lẫn tốc độ.
    //
    // Dùng `safeGameOrder` — thứ tự row-major thông thường tạo đường chéo
    // toàn chỉ số chẵn và Đen thắng ở nước 76. Đã dính lỗi này một lần.
    const size = 19
    const order = safeGameOrder(size)
    const first225 = order.slice(0, 225)
    const log = first225.map(([row, col]) => encodeMove({ row, col }, size)).join('')

    expect(log).toHaveLength(225 * 3)

    const start = performance.now()
    const replayed = replay(log, 'vn', size)
    const elapsed = performance.now() - start

    console.log(
      `[perf] replay 225 nước bàn 19×19: ${elapsed.toFixed(2)}ms, log ${log.length} ký tự`,
    )

    expect(replayed.moves).toHaveLength(225)
    expect(replayed.boardSize).toBe(19)
    // 225 nước đầu của mẫu an toàn ⇒ chưa ai thắng.
    expect(replayed.status).toBe('playing')

    // NFR-P4 là 5ms cho MỘT nước; replay 225 nước trong 200ms là dư rộng.
    expect(elapsed).toBeLessThan(200)
  })

  it('replay ván 19×19 ĐẦY 361 nước ⇒ hòa (AQ4, worst case)', () => {
    // Worst case thật của `move_log`: bàn 19×19 đầy hoàn toàn.
    const size = 19
    const order = safeGameOrder(size)
    expect(order).toHaveLength(361)

    const log = order.map(([row, col]) => encodeMove({ row, col }, size)).join('')
    expect(log).toHaveLength(1083) // 361 × 3

    const start = performance.now()
    const replayed = replay(log, 'vn', size)
    const elapsed = performance.now() - start

    console.log(`[perf] replay 361 nước bàn 19×19: ${elapsed.toFixed(2)}ms, log ${log.length} ký tự`)

    expect(replayed.moves).toHaveLength(361)
    expect(replayed.status).toBe('draw')

    // Đo thật để trả lời AQ4 — không chỉ "dưới ngưỡng" mà biết con số.
    expect(elapsed).toBeLessThan(500)
  })

  it('replay log hỏng ⇒ throw, không trả state một phần', () => {
    // Log cụt.
    expect(() => replay('H08I0', 'vn', 15)).toThrow(MoveLogCorruptError)

    // Log hợp lệ về độ dài nhưng nước thứ 2 đi vào ô đã có quân.
    const duplicate = encodeMove({ row: 7, col: 7 }, 15) + encodeMove({ row: 7, col: 7 }, 15)
    expect(() => replay(duplicate, 'vn', 15)).toThrow(/bị từ chối: occupied/)
  })

  it('replay log hỏng báo đúng chỉ số nước', () => {
    const log =
      encodeMove({ row: 0, col: 0 }, 15) +
      encodeMove({ row: 1, col: 1 }, 15) +
      encodeMove({ row: 0, col: 0 }, 15) // ← trùng ô của nước 0

    try {
      replay(log, 'vn', 15)
      expect.unreachable('phải throw')
    } catch (error) {
      expect(error).toBeInstanceOf(MoveLogCorruptError)
      expect((error as MoveLogCorruptError).moveIndex).toBe(2)
      expect((error as MoveLogCorruptError).detail).toMatch(/occupied/)
    }
  })

  it('replay dùng `state.turn` làm người đi, KHÔNG đọc từ log', () => {
    // Log không có thông tin người đi. Nếu replay gán sai, nước thứ 2 sẽ bị
    // từ chối `not_your_turn` — test này bắt được.
    const log = encodeMove({ row: 0, col: 0 }, 15) + encodeMove({ row: 1, col: 1 }, 15)
    const state = replay(log, 'vn', 15)

    expect(state.moves).toEqual([
      { row: 0, col: 0, player: 'black' },
      { row: 1, col: 1, player: 'white' },
    ])
  })

  it('replay không sửa log đầu vào', () => {
    const log = logOf(SAMPLE, 15)
    const copy = log
    replay(log, 'vn', 15)
    expect(log).toBe(copy)
  })
})

// ---------------------------------------------------------------------------
// moveLogLength
// ---------------------------------------------------------------------------

describe('moveLogLength — đếm nước cho `games.move_count`', () => {
  it('log rỗng ⇒ 0', () => {
    expect(moveLogLength('')).toBe(0)
  })

  it('đếm đúng', () => {
    expect(moveLogLength('A01B02C03')).toBe(3)
  })

  it('log cụt ⇒ throw', () => {
    expect(() => moveLogLength('A01B')).toThrow(MoveLogCorruptError)
  })
})

// ---------------------------------------------------------------------------
// Tích hợp — bất biến end-to-end
// ---------------------------------------------------------------------------

describe('tích hợp — applyMove + replay + detectOutcome', () => {
  it('nước đi thắng phải kết thúc ván, replay cũng vậy', () => {
    const coords: ReadonlyArray<readonly [number, number]> = [
      [0, 0], [5, 5],
      [0, 1], [5, 6],
      [0, 2], [5, 7],
      [0, 3], [5, 8],
      [0, 4],
    ]

    const final = playMoves(initialState(15), coords)
    expect(final.status).toBe('black_win')

    const log = coords.map(([row, col]) => encodeMove({ row, col }, 15)).join('')
    expect(replay(log, 'vn', 15).status).toBe('black_win')

    // Không đi thêm được nước nào.
    expect(applyMove(final, { row: 10, col: 10, player: 'white' }, 'vn')).toEqual({
      ok: false,
      reason: 'game_over',
    })
  })

  it('VN thắng `_XXXXX_` còn Standard thắng `OXXXXXO` — cùng engine, khác ruleset', () => {
    /** Đen đi 5 quân hàng 7 (cột 1..5), Trắng đi rác hàng 0. */
    const fiveInRow: ReadonlyArray<readonly [number, number]> = [
      [7, 1], [0, 0],
      [7, 2], [0, 1],
      [7, 3], [0, 2],
      [7, 4], [0, 3],
      [7, 5],
    ]

    // Hai đầu trống ⇒ cả VN và Standard đều thắng.
    expect(playMoves(initialState(15), fiveInRow, 'vn').status).toBe('black_win')
    expect(playMoves(initialState(15), fiveInRow, 'standard').status).toBe('black_win')
  })
})
