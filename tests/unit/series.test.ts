/**
 * Đấu loạt Bo3/Bo5 — logic thuần `deriveSeries`.
 *
 * ── Điều dễ sai nhất: màu NEO ───────────────────────────────────────────────
 * Hai bên đổi bên mỗi ván. Tỉ số phải tính theo màu của ván MỚI NHẤT trong
 * loạt (ván người chơi đang nhìn), không phải theo màu ván đầu. Các test dưới
 * đây cố tình đổi bên giữa ván 1 và ván 2 để bắt lỗi "cộng theo ghế cố định".
 */

import { describe, it, expect } from 'vitest'

import {
  deriveSeries,
  winsNeededFor,
  type SeriesGameRecord,
} from '../../src/shared/series'

const A = '11111111-2222-4333-8444-555555555555'
const B = '22222222-3333-4444-8555-666666666666'

let seq = 0

function game(overrides: Partial<SeriesGameRecord> = {}): SeriesGameRecord {
  seq += 1
  return {
    id: `00000000-0000-4000-8000-${String(seq).padStart(12, '0')}`,
    seriesNo: 1,
    status: 'black_win',
    blackPlayer: A,
    whitePlayer: B,
    startedAtMs: 1_000_000 + seq * 1000,
    ...overrides,
  }
}

describe('winsNeededFor', () => {
  it('Bo3 cần 2, Bo5 cần 3, tối thiểu 1', () => {
    expect(winsNeededFor(3)).toBe(2)
    expect(winsNeededFor(5)).toBe(3)
    expect(winsNeededFor(1)).toBe(1)
    expect(winsNeededFor(0)).toBe(1)
  })
})

describe('deriveSeries — không áp dụng', () => {
  it('bestOf <= 1 ⇒ null', () => {
    expect(deriveSeries(1, [game()])).toBeNull()
    expect(deriveSeries(0, [game()])).toBeNull()
  })

  it('chưa có ván ⇒ null', () => {
    expect(deriveSeries(3, [])).toBeNull()
  })

  it('ván AI / thiếu người / trùng người ⇒ null (không hiện dòng loạt)', () => {
    expect(deriveSeries(3, [game({ whitePlayer: null })])).toBeNull()
    expect(deriveSeries(3, [game({ blackPlayer: null })])).toBeNull()
    expect(deriveSeries(3, [game({ blackPlayer: A, whitePlayer: A })])).toBeNull()
  })
})

describe('deriveSeries — Bo3', () => {
  it('ván 1 xong (Đen A thắng): tỉ số theo ván neo, chưa xong', () => {
    const series = deriveSeries(3, [game({ status: 'black_win' })])
    expect(series).toMatchObject({
      bestOf: 3,
      winsNeeded: 2,
      seriesNo: 1,
      gameNumber: 1,
      gamesPlayed: 1,
      blackWins: 1,
      whiteWins: 0,
      complete: false,
      winner: null,
    })
  })

  it('đổi bên giữa ván: A thắng cả 2 (ván 1 Đen, ván 2 Trắng) ⇒ 2–0 theo màu ván 2', () => {
    const g1 = game({ status: 'black_win', blackPlayer: A, whitePlayer: B, startedAtMs: 1000 })
    // Ván 2 đổi bên: B đi Đen, A đi Trắng; A thắng ⇒ white_win.
    const g2 = game({ status: 'white_win', blackPlayer: B, whitePlayer: A, startedAtMs: 2000 })
    const series = deriveSeries(3, [g1, g2])
    // Neo = ván 2: Đen = B, Trắng = A. Cả 2 ván A thắng ⇒ whiteWins = 2.
    expect(series).toMatchObject({
      blackWins: 0,
      whiteWins: 2,
      gamesPlayed: 2,
      complete: true,
      winner: 'white',
      gameNumber: 2,
    })
  })

  it('hòa tỉ số 1–1 sau 2 ván ⇒ chưa xong; ván 3 đang chơi ⇒ gameNumber 3', () => {
    const g1 = game({ status: 'black_win', blackPlayer: A, whitePlayer: B, startedAtMs: 1000 })
    const g2 = game({ status: 'black_win', blackPlayer: B, whitePlayer: A, startedAtMs: 2000 })
    const g3 = game({ status: 'playing', blackPlayer: A, whitePlayer: B, startedAtMs: 3000 })
    const series = deriveSeries(3, [g1, g2, g3])
    // Neo = ván 3 (A Đen, B Trắng): g1 A thắng (black+1), g2 B thắng (black+1) ⇒ 2–0? Không:
    // g2 Đen là B ⇒ B thắng ⇒ neo black = A nên B thắng không cộng cho blackWins.
    expect(series).toMatchObject({
      gameNumber: 3,
      gamesPlayed: 2,
      blackWins: 1,
      whiteWins: 1,
      complete: false,
      winner: null,
    })
  })

  it('đủ 2 ván thắng ⇒ xong dù mới đá 2/3', () => {
    const g1 = game({ status: 'black_win', blackPlayer: A, whitePlayer: B, startedAtMs: 1000 })
    const g2 = game({ status: 'black_win', blackPlayer: A, whitePlayer: B, startedAtMs: 2000 })
    expect(deriveSeries(3, [g1, g2])?.complete).toBe(true)
  })

  it('hòa/bỏ tính đã đá nhưng không cộng thắng; đủ 3 ván hòa ⇒ hòa loạt', () => {
    const g1 = game({ status: 'draw', startedAtMs: 1000 })
    const g2 = game({ status: 'abandoned', startedAtMs: 2000 })
    expect(deriveSeries(3, [g1, g2])).toMatchObject({
      gamesPlayed: 2, blackWins: 0, whiteWins: 0, complete: false, winner: null,
    })
    const g3 = game({ status: 'draw', startedAtMs: 3000 })
    expect(deriveSeries(3, [g1, g2, g3])).toMatchObject({
      gamesPlayed: 3, complete: true, winner: 'draw',
    })
  })
})

describe('deriveSeries — Bo5', () => {
  it('cần 3 ván thắng; 2–0 chưa xong, 3–0 xong', () => {
    const g1 = game({ status: 'black_win', startedAtMs: 1000 })
    const g2 = game({ status: 'black_win', startedAtMs: 2000 })
    expect(deriveSeries(5, [g1, g2])).toMatchObject({
      winsNeeded: 3, complete: false, blackWins: 2,
    })
    const g3 = game({ status: 'black_win', startedAtMs: 3000 })
    expect(deriveSeries(5, [g1, g2, g3])).toMatchObject({ complete: true, winner: 'black' })
  })

  it('2–2 ⇒ chưa xong; ván 5 đang chơi vẫn chưa xong', () => {
    const games = [
      game({ status: 'black_win', blackPlayer: A, whitePlayer: B, startedAtMs: 1000 }),
      game({ status: 'white_win', blackPlayer: A, whitePlayer: B, startedAtMs: 2000 }),
      game({ status: 'black_win', blackPlayer: A, whitePlayer: B, startedAtMs: 3000 }),
      game({ status: 'white_win', blackPlayer: A, whitePlayer: B, startedAtMs: 4000 }),
    ]
    expect(deriveSeries(5, games)).toMatchObject({
      gamesPlayed: 4, blackWins: 2, whiteWins: 2, complete: false, gameNumber: 4,
    })
    const g5 = game({ status: 'playing', blackPlayer: A, whitePlayer: B, startedAtMs: 5000 })
    expect(deriveSeries(5, [...games, g5])).toMatchObject({
      gamesPlayed: 4, complete: false, gameNumber: 5,
    })
  })

  it('đủ 5 ván mà không ai đủ 3 thắng (3 hòa + 1–1) ⇒ hòa loạt', () => {
    const games = [
      game({ status: 'draw', startedAtMs: 1000 }),
      game({ status: 'draw', startedAtMs: 2000 }),
      game({ status: 'draw', startedAtMs: 3000 }),
      game({ status: 'black_win', startedAtMs: 4000 }),
      game({ status: 'white_win', startedAtMs: 5000 }),
    ]
    expect(deriveSeries(5, games)).toMatchObject({
      gamesPlayed: 5, blackWins: 1, whiteWins: 1, complete: true, winner: 'draw',
    })
  })
})

describe('deriveSeries — tách loạt & chọn ván neo', () => {
  it('chỉ đếm ván cùng series_no với ván neo', () => {
    const games = [
      game({ seriesNo: 1, status: 'black_win', startedAtMs: 1000 }),
      game({ seriesNo: 1, status: 'black_win', startedAtMs: 2000 }),
      game({ seriesNo: 2, status: 'white_win', startedAtMs: 3000 }),
    ]
    const series = deriveSeries(3, games)
    expect(series).toMatchObject({
      seriesNo: 2, gamesPlayed: 1, blackWins: 0, whiteWins: 1, complete: false,
    })
  })

  it('cùng seriesNo chọn startedAt mới nhất; trùng mốc chọn id deterministically', () => {
    const older = game({ id: '00000000-0000-4000-8000-000000000001', status: 'black_win', startedAtMs: 1000 })
    const newer = game({ id: '00000000-0000-4000-8000-000000000002', status: 'white_win', startedAtMs: 2000 })
    expect(deriveSeries(3, [newer, older])?.whiteWins).toBe(1)

    const tieLow = game({ id: '00000000-0000-4000-8000-00000000000a', status: 'black_win', startedAtMs: 1000 })
    const tieHigh = game({ id: '00000000-0000-4000-8000-00000000000b', status: 'white_win', startedAtMs: 1000 })
    // id lớn hơn là neo ⇒ whiteWins 1.
    expect(deriveSeries(3, [tieHigh, tieLow])?.whiteWins).toBe(1)
  })
})
