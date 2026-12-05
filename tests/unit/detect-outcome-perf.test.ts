/**
 * Test hiệu năng — NFR-P4: `detectOutcome` < 5ms trên bàn 19×19 (AC7).
 *
 * ── Vì sao đo theo LÔ, không đo từng lần gọi ───────────────────────────────
 * `performance.now()` có overhead ~50–100ns. Đo từng lần gọi cho hàm chạy 1–2μs
 * thì overhead chiếm 5–10%, và kết quả bị làm tròn (`toFixed(3)` ra `0.000ms`)
 * — test "xanh" nhưng con số vô nghĩa.
 *
 * Đo theo lô: chạy `BATCH` lần trong một lần bấm giờ, chia ra. Overhead bị chia
 * cho `BATCH` nên còn không đáng kể, và con số thu được là chi phí thật.
 *
 * ── Vì sao đo p95 chứ không phải trung bình ────────────────────────────────
 * Trung bình che giấu outlier. Một lần chậm 50ms trong 1.000 lần vẫn cho trung
 * bình đẹp, nhưng người chơi đó thấy khựng. "< 5ms" nghĩa là *gần như mọi* lần
 * phải nhanh ⇒ p95 là thước đo đúng.
 */
import { describe, it, expect } from 'vitest'
import { detectOutcome } from '../../src/core/rules/detect-outcome'
import { emptyBoard } from '../helpers/board'
import type { Board, Cell, Player, Position } from '../../src/shared/types'
import type { ImplementedRulesetId } from '../../src/core/rules/rulesets'

const SHIPPED: ReadonlyArray<ImplementedRulesetId> = ['vn', 'standard', 'freestyle']

/** Số lần gọi mỗi lô — đủ lớn để overhead `performance.now()` thành không đáng kể. */
const BATCH = 200

/**
 * RNG có seed — test hiệu năng phải tất định. `Math.random()` làm test flaky:
 * một lần chạy chậm bất thường sẽ đỏ ngẫu nhiên và không tái hiện được.
 *
 * mulberry32: 5 dòng, phân bố đủ tốt cho việc rải quân.
 */
function makeRng(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Bàn `size × size` với `count` quân rải ngẫu nhiên (tất định theo `seed`). */
function randomBoard(
  size: number,
  count: number,
  seed: number,
): { board: Cell[][]; cells: Position[] } {
  const rng = makeRng(seed)
  const board = emptyBoard(size)
  const cells: Position[] = []

  while (cells.length < count) {
    const row = Math.floor(rng() * size)
    const col = Math.floor(rng() * size)
    if (board[row]![col] !== null) continue

    board[row]![col] = cells.length % 2 === 0 ? 'black' : 'white'
    cells.push({ row, col })
  }

  return { board, cells }
}

/** Phân vị thứ `p` (nearest-rank) của mảng đã sort. */
function percentile(sorted: ReadonlyArray<number>, p: number): number {
  if (sorted.length === 0) return 0
  const index = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1))
  return sorted[index] as number
}

/**
 * Đo thời gian mỗi lần gọi (ms) bằng cách chạy theo lô.
 *
 * Trả về mảng `samples` — mỗi phần tử là chi phí trung bình của một lô `BATCH`
 * lần gọi, chia cho `BATCH`.
 */
function measure(
  board: Board,
  move: Position,
  player: Player,
  ruleset: ImplementedRulesetId,
  batches: number,
): number[] {
  const samples: number[] = []

  for (let b = 0; b < batches; b += 1) {
    const start = performance.now()
    for (let i = 0; i < BATCH; i += 1) {
      detectOutcome(board, move, player, ruleset)
    }
    samples.push((performance.now() - start) / BATCH)
  }

  samples.sort((a, b) => a - b)
  return samples
}

/** In phân bố để CI log có số thật, không chỉ "pass". */
function report(label: string, samples: ReadonlyArray<number>): void {
  const p50 = percentile(samples, 50)
  const p95 = percentile(samples, 95)
  const p99 = percentile(samples, 99)
  const max = samples[samples.length - 1] as number
  console.log(
    `[perf] ${label.padEnd(28)} p50=${p50.toFixed(4)} p95=${p95.toFixed(4)} p99=${p99.toFixed(4)} max=${max.toFixed(4)} ms`,
  )
}

describe('AC7 — NFR-P4: detectOutcome < 5ms trên bàn 19×19', () => {
  it('p95 < 5ms cho cả 3 ruleset (200 quân ngẫu nhiên)', () => {
    const { board, cells } = randomBoard(19, 200, 20261128)

    for (const ruleset of SHIPPED) {
      // Đo trên nhiều nước đi khác nhau — nếu chỉ đo một ô, con số không đại diện.
      const all: number[] = []
      for (let i = 0; i < 20; i += 1) {
        const cell = cells[i]!
        const player = board[cell.row]![cell.col] as Player
        all.push(...measure(board as Board, cell, player, ruleset, 10))
      }
      all.sort((a, b) => a - b)

      report(ruleset, all)
      expect(percentile(all, 95)).toBeLessThan(5)
    }
  })

  it('trường hợp XẤU NHẤT: chuỗi dài qua nước đi trên bàn gần đầy', () => {
    // Bàn 19×19 đầy xen kẽ, rồi khoét một hàng thành 19 quân Đen liền.
    // Nước đi ở giữa hàng đó ⇒ chuỗi dài 19 ⇒ `scanSubsegments` phải duyệt
    // 15 đoạn con (19 - 5 + 1). Đây là case nặng nhất của VN.
    const size = 19
    const board = emptyBoard(size)
    for (let row = 0; row < size; row += 1) {
      for (let col = 0; col < size; col += 1) {
        board[row]![col] = (row + col) % 2 === 0 ? 'black' : 'white'
      }
    }
    for (let col = 0; col < size; col += 1) board[9]![col] = 'black'

    const move = { row: 9, col: 9 }

    for (const ruleset of SHIPPED) {
      const samples = measure(board as Board, move, 'black', ruleset, 20)
      report(`${ruleset} (chuỗi 19)`, samples)
      expect(percentile(samples, 95)).toBeLessThan(5)
    }
  })

  /**
   * ── Vì sao KHÔNG dùng thời gian cho test này (sửa 2026-12-05) ─────────────
   * Bản cũ so `p95(bàn 35) < max(p95(bàn 15) × 3, 0.05ms)`. Hai lỗi:
   *
   *  1. Đo được `p95(15) ≈ 0.0007ms`, `p95(35) ≈ 0.0140ms` — tỉ lệ **20×**,
   *     vượt xa ngưỡng 3×. Test chỉ "pass" nhờ sàn tuyệt đối 0.05ms, tức là
   *     KHÔNG hề chứng minh được điều nó tuyên bố. Ai đó viết O(n²) thật cũng
   *     lọt qua miễn là còn dưới 50μs.
   *  2. Khi chạy CẢ suite (132 file song song), máy bị tranh CPU: cùng test đo
   *     ra 0.374ms ⇒ đỏ ngẫu nhiên trong CI dù code không đổi.
   *
   * Thay bằng thước đo KHÔNG phụ thuộc thời gian: đếm số lần ĐỌC Ô trên board
   * (proxy bắt `get` theo chỉ số). Với thiết kế "chỉ xét 4 đường qua nước đi",
   * số ô đọc phải GIỐNG NHAU ở mọi kích thước bàn; nếu ai đó đổi sang quét
   * toàn bàn, con số này bùng nổ và test đỏ ngay — tất định, không flaky.
   */
  it('chi phí KHÔNG phụ thuộc kích thước bàn: số ô ĐỌC là hằng số', () => {
    /** Proxy đếm mọi lần đọc `board[row]` và `board[row][col]`. */
    function countingBoard(size: number): { board: Board; reads: () => number } {
      let count = 0

      // Hàng giữa: 5 quân Đen liền nhau qua tâm, hai đầu trống. Phần còn lại
      // TRỐNG để `isBoardFull` thoát ngay ở ô đầu tiên (không phụ thuộc size).
      const raw = emptyBoard(size)
      const mid = Math.floor(size / 2)
      for (let i = 0; i < 5; i += 1) raw[mid]![mid - 2 + i] = 'black'

      const isIndex = (prop: string | symbol): boolean =>
        typeof prop === 'string' && /^\d+$/.test(prop)

      const rows = raw.map((line) =>
        new Proxy(line, {
          get(target, prop, receiver) {
            if (isIndex(prop)) count += 1
            return Reflect.get(target, prop, receiver)
          },
        }),
      )
      const board = new Proxy(rows, {
        get(target, prop, receiver) {
          if (isIndex(prop)) count += 1
          return Reflect.get(target, prop, receiver)
        },
      })

      return { board: board as unknown as Board, reads: () => count }
    }

    const readsFor = (size: number): number => {
      const { board, reads } = countingBoard(size)
      const mid = Math.floor(size / 2)
      // Nước đi giữa chuỗi 5 ⇒ quét đủ 4 hướng trên chuỗi dài nhất có thể.
      for (let i = 0; i < 20; i += 1) {
        detectOutcome(board, { row: mid, col: mid }, 'black', 'vn')
      }
      return reads() / 20
    }

    const reads15 = readsFor(15)
    const reads35 = readsFor(35)

    // Proxy PHẢI thật sự bắt được lượt đọc, nếu không `toBe` bên dưới chỉ là
    // `0 === 0` và test xanh rỗng. Đo thật: 28 lượt đọc/nước (5 quân + 2 đầu
    // trống × 4 hướng + vài lượt kiểm bàn đầy).
    expect(reads35).toBeGreaterThan(10)
    // Hằng số theo kích thước bàn — không phải "nhỏ hơn X lần".
    expect(reads35).toBe(reads15)
    // Chặn hồi quy thô: quét toàn bàn 35×35 sẽ đọc >1000 ô mỗi nước.
    expect(reads35).toBeLessThan(100)
  })

  it('bàn đầy hoàn toàn: `isBoardFull` quét 361 ô vẫn dưới 5ms', () => {
    // Case xấu nhất của nhánh hòa: bàn đầy ⇒ `isBoardFull` không thoát sớm.
    const size = 19
    const board = emptyBoard(size)
    for (let row = 0; row < size; row += 1) {
      for (let col = 0; col < size; col += 1) {
        board[row]![col] = (row + col) % 2 === 0 ? 'black' : 'white'
      }
    }

    const samples = measure(board as Board, { row: 18, col: 18 }, 'black', 'vn', 20)
    report('bàn 19×19 đầy', samples)
    expect(percentile(samples, 95)).toBeLessThan(5)
  })
})
