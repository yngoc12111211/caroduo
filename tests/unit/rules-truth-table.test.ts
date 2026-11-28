/**
 * Bảng chân lý luật CaroDuo — R1…R8 của PRD §8.0.
 *
 * ── Đây là gì ─────────────────────────────────────────────────────────────
 * Mỗi dòng của bảng là **một điều luật trong PRD**, kèm một thế cờ vẽ bằng ký
 * tự và kết quả kỳ vọng cho cả ba ruleset đã ship.
 *
 *   `.`  ô trống        `X`  quân Đen        `O`  quân Trắng
 *
 * Đọc file này và đọc PRD §8.0 phải thấy **cùng một thứ**. Nếu lệch, một trong
 * hai sai — và test này chỉ ra chỗ lệch.
 *
 * ── Vì sao không chỉ test `detectOutcome` ─────────────────────────────────
 * Mỗi dòng được kiểm **hai lần trên hai đường khác nhau**:
 *
 *   1. `applyMove` tuần tự trên bàn 15×15 — đường người chơi thật đi.
 *   2. `detectOutcome` trên bàn nhỏ vẽ từ `pattern` — đường engine thuần.
 *
 * Nếu hai đường lệch nhau, test đỏ. Đó là điều AC6 cần: `detectOutcome` xanh mà
 * `applyMove` sai vẫn là sản phẩm sai.
 *
 * ── Vì sao mỗi dòng có `moves` chứ không chỉ `pattern` ────────────────────
 * Thế cờ phải **đạt được bằng nước đi hợp lệ**. Ví dụ `OXXXXXO` không thể dựng
 * bằng cách Đen đi 5 quân liền từ một phía — nước thứ 5 đã là `OXXXXX_` và VN
 * tuyên bố thắng ngay. Muốn có `OXXXXXO` phải điền vào giữa (xem dòng R3).
 * Ghi `moves` tường minh khiến điều đó hiện ra trong test thay vì bị che.
 *
 * `pattern` là **ảnh chụp vùng liên quan** (view), không phải cả bàn 15×15 —
 * nhờ vậy bảng đọc được như hình vẽ. Test khẳng định ảnh chụp khớp bàn thật,
 * nên `moves` và `pattern` không thể lệch nhau mà không ai biết.
 */

import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'

import { applyMove, initialState } from '../../src/core/rules/engine'
import { detectOutcome } from '../../src/core/rules/detect-outcome'
import { IMPLEMENTED_RULESET_IDS } from '../../src/core/rules/rulesets'
import type { ImplementedRulesetId } from '../../src/core/rules/rulesets'
import { safeGameOrder } from '../helpers/board'
import { BOARD_SIZES } from '../../src/shared/types'
import type { Board, Cell, GameState, Player, Position } from '../../src/shared/types'

// ---------------------------------------------------------------------------
// Kiểu
// ---------------------------------------------------------------------------

/** Kết quả ở góc nhìn "ván còn tiếp hay không" — đúng ba giá trị của `Outcome`. */
type Expected = 'win' | 'continue' | 'draw'

type Coord = readonly [number, number]

/** Mọi điều luật trong PRD §8.0. Thêm R9 vào PRD thì thêm vào đây — test sẽ đỏ. */
const PRD_RULES = ['R1', 'R2', 'R3', 'R4', 'R5', 'R6', 'R7', 'R8'] as const

type RuleId = (typeof PRD_RULES)[number]

interface TruthRow {
  readonly rule: RuleId
  readonly name: string
  /** Thứ tự nước đi hợp lệ trên bàn 15×15. Đen đi trước (R7). */
  readonly moves: ReadonlyArray<Coord>
  /** Góc trên-trái của vùng cần vẽ. */
  readonly view: { readonly row: number; readonly col: number }
  /** Ảnh chụp vùng `view`, kích thước suy ra từ chính mảng này. */
  readonly pattern: ReadonlyArray<string>
  readonly expect: Readonly<Record<ImplementedRulesetId, Expected>>
  /** Chỉ có nghĩa khi kỳ vọng là `win`. */
  readonly winner?: Player
}

// ---------------------------------------------------------------------------
// Helper
// ---------------------------------------------------------------------------

/** Xen kẽ Đen-Trắng theo đúng luật R7. Đen phải đi trước và đi nhiều hơn đúng 1. */
function interleave(
  black: ReadonlyArray<Coord>,
  white: ReadonlyArray<Coord>,
): ReadonlyArray<Coord> {
  if (black.length !== white.length && black.length !== white.length + 1) {
    throw new Error(
      `Số quân không hợp lệ: ${black.length} Đen / ${white.length} Trắng — ` +
        'Đen phải bằng hoặc hơn Trắng đúng 1 (R7)',
    )
  }

  const order: Coord[] = []
  for (let i = 0; i < white.length; i += 1) {
    order.push(black[i] as Coord)
    order.push(white[i] as Coord)
  }
  if (black.length > white.length) order.push(black[black.length - 1] as Coord)

  return order
}

/** Đi toàn bộ `moves` qua `applyMove`. Throw nếu có nước bị từ chối. */
function playThrough(
  moves: ReadonlyArray<Coord>,
  ruleset: ImplementedRulesetId,
): GameState {
  let state = initialState(15)

  for (const [index, [row, col]] of moves.entries()) {
    const result = applyMove(state, { row, col, player: state.turn }, ruleset)
    if (!result.ok) {
      throw new Error(
        `[${ruleset}] nước ${index} (${row},${col}) bị từ chối: ${result.reason}`,
      )
    }
    state = result.state
  }

  return state
}

/** `GameStatus` → kết quả 3 giá trị, để so với kỳ vọng của bảng. */
function kindOf(state: GameState): Expected {
  if (state.status === 'black_win' || state.status === 'white_win') return 'win'
  if (state.status === 'draw') return 'draw'
  return 'continue'
}

/** Vẽ vùng `view` của bàn thành các hàng ký tự. */
function renderView(
  board: Board,
  view: { readonly row: number; readonly col: number },
  width: number,
  height: number,
): string {
  const lines: string[] = []

  for (let r = 0; r < height; r += 1) {
    let line = ''
    for (let c = 0; c < width; c += 1) {
      const cell = board[view.row + r]?.[view.col + c]
      line += cell === 'black' ? 'X' : cell === 'white' ? 'O' : '.'
    }
    lines.push(line)
  }

  return lines.join('\n')
}

/** Dựng `Board` từ ảnh chụp — bàn nhỏ, không cần đúng 15×15. */
function boardFromPattern(pattern: ReadonlyArray<string>): Board {
  return pattern.map((line) =>
    Array.from(line, (ch): Cell => {
      if (ch === 'X') return 'black'
      if (ch === 'O') return 'white'
      if (ch === '.') return null
      throw new Error(`Ký tự lạ trong pattern: "${ch}"`)
    }),
  )
}

/** Kỳ vọng giống nhau cho cả ba ruleset. */
function same(expectation: Expected): Record<ImplementedRulesetId, Expected> {
  return { vn: expectation, standard: expectation, freestyle: expectation }
}

// ---------------------------------------------------------------------------
// Bảng chân lý
// ---------------------------------------------------------------------------

/**
 * Bố cục dùng lại ở nhiều dòng: quân "rác" của Trắng đặt thành khối 4×2 ở góc
 * dưới-trái. Bốn quân một hàng — chưa đủ 5 nên không ai thắng oan.
 *
 * Không đặt rác gần chuỗi đang xét: nếu đặt cùng hàng, nó thành "đầu bị chặn"
 * và làm sai kết quả của dòng đó.
 */
const WHITE_DUMP_4: ReadonlyArray<Coord> = [
  [11, 0],
  [11, 1],
  [11, 2],
  [11, 3],
]
const WHITE_DUMP_5: ReadonlyArray<Coord> = [...WHITE_DUMP_4, [13, 0]]
const WHITE_DUMP_8: ReadonlyArray<Coord> = [
  [9, 0],
  [9, 1],
  [9, 2],
  [9, 3],
  [10, 0],
  [10, 1],
  [10, 2],
  [10, 3],
]

const TABLE: ReadonlyArray<TruthRow> = [
  // ── R1: 5 quân liền, HAI ĐẦU TRỐNG ⇒ thắng ───────────────────────────────
  {
    rule: 'R1',
    name: '5 quân ngang, hai đầu trống',
    moves: interleave(
      [
        [7, 4],
        [7, 5],
        [7, 6],
        [7, 7],
        [7, 8],
      ],
      WHITE_DUMP_4,
    ),
    view: { row: 6, col: 3 },
    pattern: ['.......', '.XXXXX.', '.......'],
    expect: same('win'),
    winner: 'black',
  },
  {
    rule: 'R1',
    name: '5 quân dọc, hai đầu trống',
    moves: interleave(
      [
        [4, 7],
        [5, 7],
        [6, 7],
        [7, 7],
        [8, 7],
      ],
      WHITE_DUMP_4,
    ),
    view: { row: 3, col: 6 },
    pattern: ['...', '.X.', '.X.', '.X.', '.X.', '.X.', '...'],
    expect: same('win'),
    winner: 'black',
  },
  {
    rule: 'R1',
    name: '5 quân chéo ↘, hai đầu trống',
    moves: interleave(
      [
        [4, 4],
        [5, 5],
        [6, 6],
        [7, 7],
        [8, 8],
      ],
      WHITE_DUMP_4,
    ),
    view: { row: 3, col: 3 },
    pattern: [
      '.......',
      '.X.....',
      '..X....',
      '...X...',
      '....X..',
      '.....X.',
      '.......',
    ],
    expect: same('win'),
    winner: 'black',
  },
  {
    rule: 'R1',
    name: '5 quân chéo ↙, hai đầu trống',
    moves: interleave(
      [
        [4, 8],
        [5, 7],
        [6, 6],
        [7, 5],
        [8, 4],
      ],
      WHITE_DUMP_4,
    ),
    view: { row: 3, col: 3 },
    pattern: [
      '.......',
      '.....X.',
      '....X..',
      '...X...',
      '..X....',
      '.X.....',
      '.......',
    ],
    expect: same('win'),
    winner: 'black',
  },

  // ── R2: 5 quân liền, MỘT ĐẦU BỊ CHẶN ⇒ thắng (điểm khác biệt cốt lõi) ────
  {
    rule: 'R2',
    name: '5 quân ngang, chặn đầu TRÁI — VN vẫn thắng',
    moves: interleave(
      [
        [7, 4],
        [7, 5],
        [7, 6],
        [7, 7],
        [7, 8],
      ],
      [[7, 3], [11, 0], [11, 1], [11, 2]],
    ),
    view: { row: 6, col: 2 },
    pattern: ['........', '.OXXXXX.', '........'],
    expect: same('win'),
    winner: 'black',
  },
  {
    rule: 'R2',
    name: '5 quân ngang, chặn đầu PHẢI — VN vẫn thắng',
    moves: interleave(
      [
        [7, 4],
        [7, 5],
        [7, 6],
        [7, 7],
        [7, 8],
      ],
      [[7, 9], [11, 0], [11, 1], [11, 2]],
    ),
    view: { row: 6, col: 3 },
    pattern: ['........', '.XXXXXO.', '........'],
    expect: same('win'),
    winner: 'black',
  },
  {
    rule: 'R2',
    name: 'Trắng thắng 5 quân bị chặn một đầu — luật áp đối xứng',
    moves: interleave(
      [
        [7, 3], // ← chặn một đầu của chuỗi Trắng
        [0, 0],
        [1, 2],
        [1, 4],
        [2, 1],
      ],
      [
        [7, 4],
        [7, 5],
        [7, 6],
        [7, 7],
        [7, 8],
      ],
    ),
    view: { row: 6, col: 2 },
    pattern: ['........', '.XOOOOO.', '........'],
    expect: same('win'),
    winner: 'white',
  },

  // ── R3: 5 quân liền, HAI ĐẦU BỊ CHẶN ⇒ KHÔNG thắng (differentiator) ──────
  {
    rule: 'R3',
    name: '5 quân bị chặn hai đầu — chỉ VN coi là chưa thắng',
    moves: interleave(
      [
        [7, 4],
        [7, 5],
        [7, 7],
        [7, 8],
        [7, 6], // ← điền vào GIỮA, không phải đi từ một phía
      ],
      [[7, 3], [7, 9], [11, 0], [11, 1]],
    ),
    view: { row: 6, col: 2 },
    pattern: ['.........', '.OXXXXXO.', '.........'],
    expect: { vn: 'continue', standard: 'win', freestyle: 'win' },
    winner: 'black',
  },

  // ── R4: overline — 6 quân. Ba cách hiểu khác nhau, ba kết quả khác nhau ──
  {
    rule: 'R4',
    name: '6 quân, hai đầu TRỐNG: VN quét đoạn con nên THẮNG, Standard thì không',
    moves: interleave(
      [
        [7, 4],
        [7, 5],
        [7, 7],
        [7, 8],
        [7, 9],
        [7, 6],
      ],
      WHITE_DUMP_5,
    ),
    view: { row: 6, col: 3 },
    pattern: ['........', '.XXXXXX.', '........'],
    expect: { vn: 'win', standard: 'continue', freestyle: 'win' },
    winner: 'black',
  },
  {
    rule: 'R4',
    name: '6 quân, hai đầu CHẶN: VN và Standard đều không thắng, Free-style thì thắng',
    moves: interleave(
      [
        [7, 4],
        [7, 5],
        [7, 7],
        [7, 8],
        [7, 9],
        [7, 6],
      ],
      [[7, 3], [7, 10], [11, 0], [11, 1], [11, 2]],
    ),
    view: { row: 6, col: 2 },
    pattern: ['..........', '.OXXXXXXO.', '..........'],
    expect: { vn: 'continue', standard: 'continue', freestyle: 'win' },
    winner: 'black',
  },
  {
    rule: 'R4',
    name: '6 quân, chặn TRÁI: VN thắng nhờ đoạn con 5 bị chặn một đầu',
    moves: interleave(
      [
        [7, 4],
        [7, 5],
        [7, 7],
        [7, 8],
        [7, 9],
        [7, 6],
      ],
      [[7, 3], [11, 0], [11, 1], [11, 2], [11, 3]],
    ),
    view: { row: 6, col: 2 },
    pattern: ['.........', '.OXXXXXX.', '.........'],
    expect: { vn: 'win', standard: 'continue', freestyle: 'win' },
    winner: 'black',
  },
  {
    rule: 'R4',
    name: '6 quân, chặn PHẢI: đối xứng với dòng trên',
    moves: interleave(
      [
        [7, 4],
        [7, 5],
        [7, 7],
        [7, 8],
        [7, 9],
        [7, 6],
      ],
      [[7, 10], [11, 0], [11, 1], [11, 2], [11, 3]],
    ),
    view: { row: 6, col: 3 },
    pattern: ['.........', '.XXXXXXO.', '.........'],
    expect: { vn: 'win', standard: 'continue', freestyle: 'win' },
    winner: 'black',
  },

  // ── R6: một nước tạo HAI chuỗi 5 cùng lúc ⇒ thắng ────────────────────────
  {
    rule: 'R6',
    name: 'double threat: một nước hoàn tất cả hàng ngang và cột dọc',
    moves: interleave(
      [
        [7, 4],
        [7, 5],
        [7, 6],
        [7, 7],
        [4, 8],
        [5, 8],
        [6, 8],
        [8, 8],
        [7, 8], // ← hoàn tất cả hai
      ],
      WHITE_DUMP_8,
    ),
    view: { row: 3, col: 0 },
    pattern: [
      '..........',
      '........X.',
      '........X.',
      '........X.',
      '....XXXXX.',
      '........X.',
      'OOOO......',
      'OOOO......',
      '..........',
    ],
    expect: same('win'),
    winner: 'black',
  },
  {
    rule: 'R6',
    name: 'double threat: một nước hoàn tất cả hai đường chéo',
    moves: interleave(
      [
        [3, 3],
        [4, 4],
        [5, 5],
        [6, 6],
        [3, 11],
        [4, 10],
        [5, 9],
        [6, 8],
        [7, 7], // ← hoàn tất cả hai
      ],
      WHITE_DUMP_8,
    ),
    view: { row: 2, col: 0 },
    pattern: [
      '.............',
      '...X.......X.',
      '....X.....X..',
      '.....X...X...',
      '......X.X....',
      '.......X.....',
      '.............',
      'OOOO.........',
      'OOOO.........',
      '.............',
    ],
    expect: same('win'),
    winner: 'black',
  },
]

/**
 * R5/R7/R8 không phải **thế cờ** nên không nằm trong bảng:
 *   R5 = bàn đầy (cần 225 nước, không vẽ được thành một dòng)
 *   R7 = ai đi trước (thuộc tính của `initialState`)
 *   R8 = cùng luật trên bàn khác (chạy cả bảng trên 15/19/25)
 * Mỗi luật trong số này có `describe` riêng bên dưới.
 */
const SEPARATE_RULES: ReadonlyArray<RuleId> = ['R5', 'R7', 'R8']

// ---------------------------------------------------------------------------
// AC1 — bảng phủ đủ luật
// ---------------------------------------------------------------------------

describe('AC1 — bảng chân lý phủ đủ R1…R8', () => {
  it('mỗi luật trong PRD có ít nhất một dòng test', () => {
    const covered = new Set<RuleId>([...TABLE.map((row) => row.rule), ...SEPARATE_RULES])
    const missing = PRD_RULES.filter((rule) => !covered.has(rule))

    expect(missing, `Luật chưa có test: ${missing.join(', ') || '(không)'}`).toEqual([])
  })

  it('bảng không khai luật lạ ngoài PRD', () => {
    for (const row of TABLE) {
      expect(PRD_RULES as ReadonlyArray<string>).toContain(row.rule)
    }
  })

  it('mỗi dòng có ít nhất 1 nước đi và pattern không rỗng', () => {
    for (const row of TABLE) {
      expect(row.moves.length, `${row.rule} ${row.name}`).toBeGreaterThan(0)
      expect(row.pattern.length, `${row.rule} ${row.name}`).toBeGreaterThan(0)
    }
  })
})

// ---------------------------------------------------------------------------
// AC1 + AC6 — từng dòng, trên cả hai đường
// ---------------------------------------------------------------------------

describe('AC1/AC6 — mỗi dòng đúng trên cả `applyMove` và `detectOutcome`', () => {
  for (const row of TABLE) {
    it(`${row.rule} — ${row.name}`, () => {
      const width = row.pattern[0]?.length ?? 0
      const height = row.pattern.length

      for (const ruleset of IMPLEMENTED_RULESET_IDS) {
        // ── Đường 1: `applyMove` tuần tự trên bàn 15×15 ──────────────────
        const state = playThrough(row.moves, ruleset)

        expect(kindOf(state), `[${ruleset}] applyMove`).toBe(row.expect[ruleset])

        if (row.expect[ruleset] === 'win') {
          const expectedWinner = row.winner ?? 'black'
          expect(
            state.status,
            `[${ruleset}] bên thắng`,
          ).toBe(expectedWinner === 'black' ? 'black_win' : 'white_win')
        }

        // ── Bàn thật khớp hình vẽ ────────────────────────────────────────
        // Nếu `moves` và `pattern` lệch nhau, đây là chỗ phát hiện.
        expect(
          renderView(state.board, row.view, width, height),
          `[${ruleset}] hình vẽ không khớp bàn thật`,
        ).toBe(row.pattern.join('\n'))

        // ── Đường 2: `detectOutcome` trên bàn nhỏ vẽ từ pattern ──────────
        const picture = boardFromPattern(row.pattern)
        const last = row.moves[row.moves.length - 1] as Coord
        const lastMove: Position = { row: last[0] - row.view.row, col: last[1] - row.view.col }
        const lastPlayer = state.moves[state.moves.length - 1]?.player as Player

        // Nước cuối phải nằm trong vùng vẽ và đúng màu — nếu không thì
        // `detectOutcome` đang được hỏi về một thế cờ khác.
        expect(picture[lastMove.row]?.[lastMove.col], 'nước cuối phải nằm trong view').toBe(
          lastPlayer,
        )

        const detected = detectOutcome(picture, lastMove, lastPlayer, ruleset)
        expect(detected.kind, `[${ruleset}] detectOutcome`).toBe(row.expect[ruleset])

        if (detected.kind === 'win') {
          expect(detected.winner, `[${ruleset}] detectOutcome bên thắng`).toBe(
            row.winner ?? 'black',
          )
        }
      }
    })
  }
})

// ---------------------------------------------------------------------------
// AC7 — bảng chạy nhanh
// ---------------------------------------------------------------------------

describe('AC7 — bảng chân lý không làm chậm CI', () => {
  it('toàn bộ bảng chạy dưới 200ms', () => {
    const start = performance.now()

    for (const row of TABLE) {
      for (const ruleset of IMPLEMENTED_RULESET_IDS) {
        playThrough(row.moves, ruleset)
      }
    }

    const elapsed = performance.now() - start
    console.log(`[perf] bảng chân lý: ${TABLE.length} dòng × 3 ruleset = ${elapsed.toFixed(2)}ms`)

    expect(elapsed).toBeLessThan(200)
  })
})

// ---------------------------------------------------------------------------
// R5 — bàn đầy, không ai thắng ⇒ hòa
// ---------------------------------------------------------------------------

describe('R5 — bàn đầy mà không ai thắng ⇒ hòa', () => {
  for (const ruleset of IMPLEMENTED_RULESET_IDS) {
    it(`[${ruleset}] 225 nước lấp đầy bàn 15×15 ⇒ draw`, () => {
      const order = safeGameOrder(15)
      expect(order).toHaveLength(225)

      const state = playThrough(order, ruleset)

      expect(state.moves).toHaveLength(225)
      expect(state.status).toBe('draw')
      expect(kindOf(state)).toBe('draw')
    })
  }

  it('bàn 19×19 đầy 361 nước ⇒ draw', () => {
    const order = safeGameOrder(19)
    expect(order).toHaveLength(361)

    let state = initialState(19)
    for (const [row, col] of order) {
      const result = applyMove(state, { row, col, player: state.turn }, 'vn')
      if (!result.ok) throw new Error(`nước (${row},${col}) bị từ chối: ${result.reason}`)
      state = result.state
    }

    expect(state.moves).toHaveLength(361)
    expect(state.status).toBe('draw')
  })
})

// ---------------------------------------------------------------------------
// R7 — Đen luôn đi trước
// ---------------------------------------------------------------------------

describe('R7 — Đen đi trước', () => {
  for (const size of BOARD_SIZES) {
    it(`[bàn ${size}] initialState: Đen đi trước, bàn trống, chưa kết thúc`, () => {
      const state = initialState(size)

      expect(state.turn).toBe('black')
      expect(state.moves).toEqual([])
      expect(state.status).toBe('playing')
      expect(state.boardSize).toBe(size)
      expect(state.board).toHaveLength(size)

      for (const [rowIndex, line] of state.board.entries()) {
        expect(line, `hàng ${rowIndex}`).toHaveLength(size)
        expect(line.every((cell) => cell === null), `hàng ${rowIndex} phải trống`).toBe(true)
      }
    })

    it(`[bàn ${size}] nước đầu tiên của Trắng bị từ chối`, () => {
      const state = initialState(size)
      const result = applyMove(state, { row: 7, col: 7, player: 'white' }, 'vn')

      expect(result).toEqual({ ok: false, reason: 'not_your_turn' })
    })

    it(`[bàn ${size}] nước đầu tiên của Đen được nhận`, () => {
      const state = initialState(size)
      const result = applyMove(state, { row: 7, col: 7, player: 'black' }, 'vn')

      expect(result.ok).toBe(true)
      if (!result.ok) return
      expect(result.state.moves).toHaveLength(1)
      expect(result.state.moves[0]).toEqual({ row: 7, col: 7, player: 'black' })
      expect(result.state.turn).toBe('white')
    })
  }
})

// ---------------------------------------------------------------------------
// R8 — cùng luật R1–R6 trên mọi kích thước bàn
// ---------------------------------------------------------------------------

describe('R8 — bàn 19 (và bàn lạ 25) áp cùng luật R1–R6', () => {
  /**
   * Dựng một chuỗi quân ở GIỮA bàn, hai đầu trống hoặc bị chặn.
   *
   * Đặt ở giữa để biên bàn không tham gia: nếu đặt sát biên thì "biên = bị
   * chặn" sẽ làm kết quả phụ thuộc kích thước bàn — đúng thứ R8 nói là không
   * được xảy ra.
   */
  function centredRun(
    size: number,
    runLength: number,
    left: 'open' | 'blocked',
    right: 'open' | 'blocked',
  ): { board: Board; move: Position } {
    const row = Math.floor(size / 2)
    const start = Math.floor((size - runLength) / 2)

    const board: Cell[][] = Array.from({ length: size }, () =>
      Array.from({ length: size }, (): Cell => null),
    )

    for (let i = 0; i < runLength; i += 1) {
      ;(board[row] as Cell[])[start + i] = 'black'
    }
    if (left === 'blocked') (board[row] as Cell[])[start - 1] = 'white'
    if (right === 'blocked') (board[row] as Cell[])[start + runLength] = 'white'

    return { board, move: { row, col: start + runLength - 1 } }
  }

  /** Bàn 25 không có trong `BOARD_SIZES` — cố ý, để bắt hard-code kích thước. */
  const SIZES = [15, 19, 25] as const

  const SHAPES: ReadonlyArray<{
    readonly name: string
    readonly runLength: number
    readonly left: 'open' | 'blocked'
    readonly right: 'open' | 'blocked'
    readonly expect: Readonly<Record<ImplementedRulesetId, Expected>>
  }> = [
    {
      name: '5 quân, hai đầu trống',
      runLength: 5,
      left: 'open',
      right: 'open',
      expect: same('win'),
    },
    {
      name: '5 quân, chặn trái',
      runLength: 5,
      left: 'blocked',
      right: 'open',
      expect: same('win'),
    },
    {
      name: '5 quân, chặn hai đầu',
      runLength: 5,
      left: 'blocked',
      right: 'blocked',
      expect: { vn: 'continue', standard: 'win', freestyle: 'win' },
    },
    {
      name: '6 quân, hai đầu trống',
      runLength: 6,
      left: 'open',
      right: 'open',
      expect: { vn: 'win', standard: 'continue', freestyle: 'win' },
    },
    {
      name: '6 quân, chặn hai đầu',
      runLength: 6,
      left: 'blocked',
      right: 'blocked',
      expect: { vn: 'continue', standard: 'continue', freestyle: 'win' },
    },
  ]

  for (const shape of SHAPES) {
    it(`${shape.name} — cùng kết quả trên bàn ${SIZES.join('/')}`, () => {
      for (const ruleset of IMPLEMENTED_RULESET_IDS) {
        const outcomes = SIZES.map((size) => {
          const { board, move } = centredRun(size, shape.runLength, shape.left, shape.right)
          return detectOutcome(board, move, 'black', ruleset).kind
        })

        for (const [index, kind] of outcomes.entries()) {
          expect(
            kind,
            `[${ruleset}] bàn ${SIZES[index]} — kết quả phải giống bàn 15`,
          ).toBe(shape.expect[ruleset])
        }
      }
    })
  }

  it('double threat (R6) — cùng kết quả trên bàn 15/19/25', () => {
    // R6 là "một nước tạo hai chuỗi 5". Dựng hình chữ thập ở giữa bàn: 4 quân
    // ngang + 4 quân dọc, nước cuối ở tâm hoàn tất cả hai. Nếu engine có nhánh
    // nào phụ thuộc kích thước bàn thì hình chữ thập sẽ cho kết quả khác nhau.
    for (const ruleset of IMPLEMENTED_RULESET_IDS) {
      for (const size of SIZES) {
        const mid = Math.floor(size / 2)
        const board: Cell[][] = Array.from({ length: size }, () =>
          Array.from({ length: size }, (): Cell => null),
        )

        for (let offset = 1; offset <= 4; offset += 1) {
          ;(board[mid] as Cell[])[mid - offset] = 'black'
          ;(board[mid - offset] as Cell[])[mid] = 'black'
        }

        const move: Position = { row: mid, col: mid }
        const detected = detectOutcome(board, move, 'black', ruleset)

        expect(detected, `[${ruleset}] bàn ${size}`).toEqual({ kind: 'win', winner: 'black' })
      }
    }
  })

  it('`detect-outcome.ts` không tham chiếu kích thước bàn', () => {
    // R8 không chỉ là "chạy đúng trên 19" — nó là "KHÔNG có nhánh nào biết
    // kích thước bàn". Kiểm ở mức nguồn: nếu ai thêm `boardSize` hay `=== 15`,
    // test này đỏ trước khi bug kịp tới production.
    const source = readFileSync(
      new URL('../../src/core/rules/detect-outcome.ts', import.meta.url),
      'utf8',
    )

    expect(source).not.toMatch(/\bboardSize\b/)
    expect(source).not.toContain('BOARD_SIZES')
    expect(source).not.toMatch(/===\s*(?:15|19)\b/)
  })
})
