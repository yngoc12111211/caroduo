/**
 * Unit test — detect-outcome (AC1–AC6, AC8 của story 1-5).
 *
 * ── Nguyên tắc ────────────────────────────────────────────────────────────
 * Mỗi thế cờ được vẽ bằng ký tự (xem `tests/helpers/board.ts`) để test **đọc
 * như hình**:
 *
 *   `X` quân Đen   `O` quân Trắng   `.` ô trống
 *   `x` / `o` = quân của NƯỚC ĐI VỪA RỒI (chữ thường, đúng một cái)
 *
 * Kỳ vọng được suy từ PRD §8.0 R1–R8, KHÔNG đọc từ `RULESETS` — nếu đọc từ
 * code thì test chỉ chứng minh "code bằng chính nó".
 */
import { describe, it, expect } from 'vitest'
import { detectOutcome, detectOutcomeForSpec } from '../../src/core/rules/detect-outcome'
import { RULESETS } from '../../src/core/rules/rulesets'
import type { RulesetSpec } from '../../src/core/rules/types'
import { parseBoard, emptyBoard, place, placeRun } from '../helpers/board'
import type { ImplementedRulesetId } from '../../src/core/rules/rulesets'

/** Ba ruleset đã ship ở v1. */
const SHIPPED: ReadonlyArray<ImplementedRulesetId> = ['vn', 'standard', 'freestyle']

/** Chạy cùng một thế cờ với nhiều ruleset — trả map id → outcome. */
function outcomesFor(
  rows: ReadonlyArray<string>,
  rulesets: ReadonlyArray<ImplementedRulesetId> = SHIPPED,
): Record<string, string> {
  const { board, move, player } = parseBoard(rows)
  const out: Record<string, string> = {}

  for (const id of rulesets) {
    const r = detectOutcome(board, move, player, id)
    out[id] = r.kind === 'win' ? `win:${r.winner}` : r.kind
  }

  return out
}

// ---------------------------------------------------------------------------
// AC1 — R1: hai đầu trống thì thắng
// ---------------------------------------------------------------------------

describe('AC1 — R1: 5 quân, hai đầu trống ⇒ thắng (cả 3 ruleset)', () => {
  it('hàng ngang', () => {
    expect(
      outcomesFor([
        '.........',
        '.XXXXx...',
        '.........',
      ]),
    ).toEqual({ vn: 'win:black', standard: 'win:black', freestyle: 'win:black' })
  })

  it('cột dọc', () => {
    const board = emptyBoard(9)
    placeRun(board, { row: 1, col: 3 }, 1, 0, 4, 'black')
    const move = place(board, 5, 3, 'black')

    for (const id of SHIPPED) {
      expect(detectOutcome(board, move, 'black', id)).toEqual({ kind: 'win', winner: 'black' })
    }
  })

  it('chéo xuống-phải', () => {
    const board = emptyBoard(9)
    placeRun(board, { row: 1, col: 1 }, 1, 1, 4, 'black')
    const move = place(board, 5, 5, 'black')

    for (const id of SHIPPED) {
      expect(detectOutcome(board, move, 'black', id)).toEqual({ kind: 'win', winner: 'black' })
    }
  })

  it('chéo xuống-trái', () => {
    const board = emptyBoard(9)
    placeRun(board, { row: 1, col: 5 }, 1, -1, 4, 'black')
    const move = place(board, 5, 1, 'black')

    for (const id of SHIPPED) {
      expect(detectOutcome(board, move, 'black', id)).toEqual({ kind: 'win', winner: 'black' })
    }
  })

  it('quân Trắng thắng cũng được báo đúng', () => {
    expect(
      outcomesFor([
        '.........',
        '.OOOOo...',
        '.........',
      ]),
    ).toEqual({ vn: 'win:white', standard: 'win:white', freestyle: 'win:white' })
  })
})

// ---------------------------------------------------------------------------
// AC2 — R2: một đầu bị chặn vẫn thắng
// ---------------------------------------------------------------------------

describe('AC2 — R2: 5 quân, một đầu bị chặn ⇒ vẫn thắng (cả 3 ruleset)', () => {
  it('đầu trái bị chặn bởi quân địch', () => {
    expect(
      outcomesFor([
        '.........',
        'OXXXXx...',
        '.........',
      ]),
    ).toEqual({ vn: 'win:black', standard: 'win:black', freestyle: 'win:black' })
  })

  it('đầu phải bị chặn bởi quân địch', () => {
    expect(
      outcomesFor([
        '.........',
        '.XXXXxO..',
        '.........',
      ]),
    ).toEqual({ vn: 'win:black', standard: 'win:black', freestyle: 'win:black' })
  })

  it('đây là khác biệt cốt lõi so với cách hiểu sai phổ biến', () => {
    // Nếu engine hiểu sai R2 (cho rằng phải hai đầu trống mới thắng) thì test
    // này đỏ — và đó chính là bug làm sản phẩm mất định vị.
    expect(outcomesFor(['.........', 'OXXXXx...', '.........']).vn).toBe('win:black')
  })
})

// ---------------------------------------------------------------------------
// AC3 — R3: chặn hai đầu — VN khác Standard/Free-style
// ---------------------------------------------------------------------------

describe('AC3 — R3: chặn hai đầu ⇒ VN không thắng, Standard/Free-style thắng', () => {
  it('OXXXXXO — differentiator của sản phẩm', () => {
    expect(
      outcomesFor([
        '.........',
        'OXXXXxO..',
        '.........',
      ]),
    ).toEqual({
      vn: 'continue', // ← luật chặn hai đầu
      standard: 'win:black',
      freestyle: 'win:black',
    })
  })

  it('bị chặn hai đầu bởi quân mình cũng tính là chặn', () => {
    // `OXXXXXXXO`: chuỗi 7 quân, hai đầu là quân Trắng.
    // Mọi đoạn con 5 đều có ít nhất một đầu là quân Đen (phần còn lại của chuỗi)
    // ⇒ nếu "quân mình không chặn" thì sẽ có đoạn thành chặn-1-đầu ⇒ VN thắng.
    // Thực tế: cả 3 đoạn đều chặn 2 đầu ⇒ VN không thắng.
    expect(
      outcomesFor([
        '.........',
        'OXXXXXxXO',
        '.........',
      ]).vn,
    ).toBe('continue')
  })
})

// ---------------------------------------------------------------------------
// AC4 — R4: overline — ba kết quả khác nhau
// ---------------------------------------------------------------------------

describe('AC4 — R4: overline 6 quân ⇒ ba ruleset ba kết quả', () => {
  describe('_XXXXXX_ (6 quân, hai đầu trống)', () => {
    const rows = ['.........', '.XXXXXx..', '.........']

    it('VN thắng — chứa đoạn 5 chỉ bị chặn một đầu (R2)', () => {
      expect(outcomesFor(rows).vn).toBe('win:black')
    })

    it('Standard KHÔNG thắng — chuỗi dài nhất = 6 ⇒ overline', () => {
      expect(outcomesFor(rows).standard).toBe('continue')
    })

    it('Free-style thắng — overline được tính thắng', () => {
      expect(outcomesFor(rows).freestyle).toBe('win:black')
    })
  })

  describe('OXXXXXXO (6 quân, hai đầu bị chặn)', () => {
    const rows = ['.........', 'OXXXXXxO.', '.........']

    it('VN KHÔNG thắng — mọi đoạn con 5 đều bị chặn hai đầu', () => {
      expect(outcomesFor(rows).vn).toBe('continue')
    })

    it('Standard KHÔNG thắng', () => {
      expect(outcomesFor(rows).standard).toBe('continue')
    })

    it('Free-style thắng', () => {
      expect(outcomesFor(rows).freestyle).toBe('win:black')
    })
  })

  describe('OXXXXXX_ (6 quân, chặn một đầu)', () => {
    const rows = ['.........', 'OXXXXxX..', '.........']

    it('VN thắng — đoạn con có đầu phải trống', () => {
      expect(outcomesFor(rows).vn).toBe('win:black')
    })

    it('Standard KHÔNG thắng — overline', () => {
      expect(outcomesFor(rows).standard).toBe('continue')
    })
  })

  describe('_XXXXXXO (6 quân, chặn đầu phải)', () => {
    const rows = ['.........', '.XXXXxXO.', '.........']

    it('VN thắng — đoạn con có đầu trái trống', () => {
      expect(outcomesFor(rows).vn).toBe('win:black')
    })

    it('Standard KHÔNG thắng', () => {
      expect(outcomesFor(rows).standard).toBe('continue')
    })
  })

  describe('7 quân _XXXXXXX_', () => {
    const rows = ['.........', '.XXXXXxX.', '.........']

    it('VN thắng (chứa nhiều đoạn 5 chặn-1-đầu)', () => {
      expect(outcomesFor(rows).vn).toBe('win:black')
    })

    it('Standard không thắng', () => {
      expect(outcomesFor(rows).standard).toBe('continue')
    })
  })
})

// ---------------------------------------------------------------------------
// AC5 — R5: bàn đầy thì hòa
// ---------------------------------------------------------------------------

describe('AC5 — R5: bàn đầy', () => {
  /**
   * Dựng bàn đầy KHÔNG có 5 quân liền — pattern so le dịch 2 ô mỗi hàng.
   *
   * Cách này không tạo 5 liền ngang (chu kỳ 4), không tạo 5 liền dọc (mỗi cột
   * đổi màu mỗi hàng), và không tạo 5 liền chéo. Nếu pattern sai, test sẽ nhận
   * `win` và ta biết ngay.
   */
  function fullBoardNoFive(size: number): {
    board: ReturnType<typeof emptyBoard>
    move: { row: number; col: number }
  } {
    const board = emptyBoard(size)

    for (let row = 0; row < size; row += 1) {
      for (let col = 0; col < size; col += 1) {
        const shifted = (col + row * 2) % 4
        board[row]![col] = shifted < 2 ? 'black' : 'white'
      }
    }

    return { board, move: { row: size - 1, col: size - 1 } }
  }

  it('bàn 15×15 đầy, không ai có 5 ⇒ hòa', () => {
    const { board, move } = fullBoardNoFive(15)
    const player = board[move.row]![move.col]!

    for (const id of SHIPPED) {
      expect(detectOutcome(board, move, player, id)).toEqual({ kind: 'draw' })
    }
  })

  it('bàn đầy + nước cuối tạo ĐÚNG 5 chặn 2 đầu: Standard/Free-style THẮNG, VN HÒA', () => {
    // ── Hệ quả toán học của luật VN, không phải bug ─────────────────────────
    // Trên bàn ĐẦY, mọi ô đều có quân ⇒ hai đầu của bất kỳ đoạn 5 nào cũng bị
    // chặn ⇒ R3 luôn đúng ⇒ VN không bao giờ thắng ở nước cuối cùng.
    //
    // Đây là hệ quả trực tiếp của "chặn hai đầu" — không phải lỗi implement.
    // Standard/Free-style cho chặn-2-đầu vẫn thắng, nên chúng thắng bình thường.
    //
    // Thực tế gần như không xảy ra (bàn 15×15 = 225 nước, hiếm ván nào đầy),
    // nhưng phải khẳng định bằng test để không ai "sửa" nó thành bug sau này.
    const size = 15
    const { board } = fullBoardNoFive(size)
    const row = size - 1

    // Hàng cuối: 5 quân Đen (cột 0..4), phần còn lại Trắng ⇒ chuỗi Đen dài
    // ĐÚNG 5, hai đầu bị chặn (biên trái + Trắng ở cột 5).
    for (let col = 0; col < 5; col += 1) board[row]![col] = 'black'
    for (let col = 5; col < size; col += 1) board[row]![col] = 'white'
    const move = { row, col: 4 }

    // VN: hai đầu đều bị chặn ⇒ không thắng ⇒ bàn đầy ⇒ hòa.
    expect(detectOutcome(board, move, 'black', 'vn')).toEqual({ kind: 'draw' })

    // Standard/Free-style: chặn 2 vẫn thắng.
    for (const id of ['standard', 'freestyle'] as const) {
      expect(detectOutcome(board, move, 'black', id)).toEqual({ kind: 'win', winner: 'black' })
    }
  })

  it('bàn đầy ⇒ VN luôn hòa, kể cả khi có chuỗi 5', () => {
    // Khẳng định tổng quát: không tồn tại thế cờ VN thắng trên bàn đầy.
    const size = 11
    const { board } = fullBoardNoFive(size)

    // Khoét một hàng thành 9 quân Đen liền (rất nhiều đoạn 5).
    const row = 5
    for (let col = 0; col < size; col += 1) board[row]![col] = 'black'
    const move = { row, col: 4 }

    expect(detectOutcome(board, move, 'black', 'vn')).toEqual({ kind: 'draw' })
  })

  it('bàn chưa đầy và không ai thắng ⇒ continue', () => {
    expect(
      outcomesFor([
        '.........',
        '.XXXx....',
        '.........',
      ]),
    ).toEqual({ vn: 'continue', standard: 'continue', freestyle: 'continue' })
  })
})

// ---------------------------------------------------------------------------
// AC6 — R6 + hình học
// ---------------------------------------------------------------------------

describe('AC6 — R6 double threat + hình học', () => {
  it('double threat: nước đi tạo 5 hàng ngang VÀ 5 cột dọc cùng lúc', () => {
    //         col 4
    //  row 1    X
    //  row 2    X
    //  row 3    X
    //  row 4    X
    //  row 5  XXXXX  ← nước đi tại (5,4)
    const board = emptyBoard(11)
    placeRun(board, { row: 1, col: 4 }, 1, 0, 4, 'black') // cột dọc
    placeRun(board, { row: 5, col: 0 }, 0, 1, 4, 'black') // hàng ngang
    const move = place(board, 5, 4, 'black')

    for (const id of SHIPPED) {
      expect(detectOutcome(board, move, 'black', id)).toEqual({ kind: 'win', winner: 'black' })
    }
  })

  it('double threat: hai đường chéo', () => {
    const board = emptyBoard(11)
    placeRun(board, { row: 1, col: 1 }, 1, 1, 4, 'black') // chéo ↘
    placeRun(board, { row: 1, col: 7 }, 1, -1, 4, 'black') // chéo ↙
    const move = place(board, 5, 5, 'black')

    for (const id of SHIPPED) {
      expect(detectOutcome(board, move, 'black', id)).toEqual({ kind: 'win', winner: 'black' })
    }
  })

  it('chuỗi 4 quân ⇒ continue (chưa đủ)', () => {
    expect(
      outcomesFor([
        '.........',
        '.XXXx....',
        '.........',
      ]).vn,
    ).toBe('continue')
  })

  it('nước đi ở GIỮA chuỗi vẫn phát hiện đúng', () => {
    // Đặt 2 quân, rồi 2 quân, rồi đi vào giữa ⇒ thành 5 liền.
    const board = emptyBoard(11)
    placeRun(board, { row: 5, col: 2 }, 0, 1, 2, 'black') // cột 2,3
    placeRun(board, { row: 5, col: 5 }, 0, 1, 2, 'black') // cột 5,6
    const move = place(board, 5, 4, 'black') // chèn vào giữa ⇒ thành 5

    for (const id of SHIPPED) {
      expect(detectOutcome(board, move, 'black', id)).toEqual({ kind: 'win', winner: 'black' })
    }
  })

  describe('sát biên — biên bàn tính là bị chặn', () => {
    it('5 quân sát biên trái (một đầu ngoài bàn) ⇒ thắng', () => {
      const board = emptyBoard(9)
      placeRun(board, { row: 4, col: 0 }, 0, 1, 4, 'black')
      const move = place(board, 4, 4, 'black')

      for (const id of SHIPPED) {
        expect(detectOutcome(board, move, 'black', id)).toEqual({ kind: 'win', winner: 'black' })
      }
    })

    it('5 quân sát biên phải ⇒ thắng', () => {
      const board = emptyBoard(9)
      placeRun(board, { row: 4, col: 4 }, 0, 1, 4, 'black')
      const move = place(board, 4, 8, 'black')

      for (const id of SHIPPED) {
        expect(detectOutcome(board, move, 'black', id)).toEqual({ kind: 'win', winner: 'black' })
      }
    })

    it('5 quân ở góc trên-trái theo chéo ⇒ thắng', () => {
      const board = emptyBoard(9)
      placeRun(board, { row: 0, col: 0 }, 1, 1, 4, 'black')
      const move = place(board, 4, 4, 'black')

      for (const id of SHIPPED) {
        expect(detectOutcome(board, move, 'black', id)).toEqual({ kind: 'win', winner: 'black' })
      }
    })

    it('5 quân chạm CẢ HAI biên ⇒ VN không thắng, Standard thắng', () => {
      // Bàn 5×5, hàng 2 đặt kín cột 0..4 ⇒ hai đầu đều ra ngoài bàn = chặn 2.
      // Đây là case phân biệt "biên = chặn" với "biên = trống":
      //   biên = chặn  ⇒ VN thấy chặn-2-đầu ⇒ KHÔNG thắng ✓
      //   biên = trống ⇒ VN thấy 2 đầu trống ⇒ THẮNG ✗ (sai)
      const board = emptyBoard(5)
      placeRun(board, { row: 2, col: 0 }, 0, 1, 4, 'black')
      const move = place(board, 2, 4, 'black')

      expect(detectOutcome(board, move, 'black', 'vn')).toEqual({ kind: 'continue' })
      expect(detectOutcome(board, move, 'black', 'standard')).toEqual({
        kind: 'win',
        winner: 'black',
      })
    })
  })

  it('quân địch không bị đếm vào chuỗi của mình', () => {
    // X X O X X  ← không phải 5 liền
    expect(
      outcomesFor([
        '.........',
        'XXOXx....',
        '.........',
      ]).vn,
    ).toBe('continue')
  })
})

// ---------------------------------------------------------------------------
// AC8 — guard + tầng thấp
// ---------------------------------------------------------------------------

describe('AC8 — tầng thấp xử lý spec bất kỳ (nhánh `loss` test được)', () => {
  /** Spec giả có `overline: 'loss'` — mô phỏng Renju-Đen. */
  const lossSpec: RulesetSpec = {
    id: 'renju',
    label: 'Renju (test double)',
    black: {
      length: 5,
      overline: 'loss',
      scan: 'whole-run',
      ends: { open: true, oneBlocked: true, bothBlocked: true },
    },
    white: {
      length: 5,
      overline: 'wins',
      scan: 'whole-run',
      ends: { open: true, oneBlocked: true, bothBlocked: true },
    },
    forbidden: {
      black: { doubleThree: true, doubleFour: true },
      white: { doubleThree: false, doubleFour: false },
    },
    implemented: false,
  }

  it('Đen đi 6 quân ⇒ Đen THUA, Trắng thắng', () => {
    const board = emptyBoard(9)
    placeRun(board, { row: 1, col: 1 }, 0, 1, 5, 'black')
    const move = place(board, 1, 6, 'black') // quân thứ 6

    expect(detectOutcomeForSpec(board, move, 'black', lossSpec)).toEqual({
      kind: 'win',
      winner: 'white',
    })
  })

  it('Trắng đi 6 quân ⇒ Trắng thắng (bất đối xứng)', () => {
    const board = emptyBoard(9)
    placeRun(board, { row: 1, col: 1 }, 0, 1, 5, 'white')
    const move = place(board, 1, 6, 'white')

    expect(detectOutcomeForSpec(board, move, 'white', lossSpec)).toEqual({
      kind: 'win',
      winner: 'white',
    })
  })

  it('Đen đi đúng 5 ⇒ thắng (loss chỉ áp cho overline)', () => {
    const { board, move } = parseBoard(['.........', '.XXXXx...', '.........'])
    expect(detectOutcomeForSpec(board, move, 'black', lossSpec)).toEqual({
      kind: 'win',
      winner: 'black',
    })
  })

  it('loss thắng win khi cùng nước đi tạo cả hai', () => {
    // Cột dọc 6 quân (Đen ⇒ loss) + hàng ngang 5 quân (thắng).
    // Nếu engine dừng ở hướng đầu tiên, kết quả phụ thuộc thứ tự DIRECTIONS
    // ⇒ flaky. Đúng phải luôn là loss.
    const board = emptyBoard(11)
    placeRun(board, { row: 1, col: 5 }, 1, 0, 5, 'black') // cột: 6 quân khi thêm (6,5)
    placeRun(board, { row: 6, col: 1 }, 0, 1, 4, 'black') // hàng: 5 quân khi thêm (6,5)
    const move = place(board, 6, 5, 'black')

    expect(detectOutcomeForSpec(board, move, 'black', lossSpec)).toEqual({
      kind: 'win',
      winner: 'white',
    })
  })

  it('detectOutcome (tầng cao) cho cùng kết quả với detectOutcomeForSpec', () => {
    const { board, move } = parseBoard(['.........', '.XXXXx...', '.........'])
    for (const id of SHIPPED) {
      expect(detectOutcome(board, move, 'black', id)).toEqual(
        detectOutcomeForSpec(board, move, 'black', RULESETS[id]),
      )
    }
  })
})
