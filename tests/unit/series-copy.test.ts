/**
 * Copy tiếng Việt cho đấu loạt — nói theo GÓC NHÌN người xem.
 *
 * Cùng quy ước `result-copy`: người thắng mới được nghe "Bạn thắng"; người thua
 * phải biết mình thua; khán giả (`null`) nghe theo Đen/Trắng.
 */

import { describe, it, expect } from 'vitest'

import type { SeriesInfo } from '../../src/shared/series'
import {
  describeSeriesOutcome,
  seriesContinueLine,
  seriesProgressLine,
  seriesScoreLine,
} from '../../src/shared/series-copy'

function series(overrides: Partial<SeriesInfo> = {}): SeriesInfo {
  return {
    bestOf: 3,
    winsNeeded: 2,
    seriesNo: 1,
    gameNumber: 1,
    gamesPlayed: 1,
    blackWins: 1,
    whiteWins: 0,
    complete: false,
    winner: null,
    ...overrides,
  }
}

describe('seriesScoreLine', () => {
  it('người xem Đen: "Bạn 1 – 0 Đối thủ"', () => {
    expect(seriesScoreLine(series({ blackWins: 1, whiteWins: 0 }), 'black'))
      .toBe('Bạn 1 – 0 Đối thủ')
  })

  it('người xem Trắng: số của mình đứng trước', () => {
    expect(seriesScoreLine(series({ blackWins: 1, whiteWins: 0 }), 'white'))
      .toBe('Bạn 0 – 1 Đối thủ')
  })

  it('khán giả: "Đen 1 – 0 Trắng"', () => {
    expect(seriesScoreLine(series({ blackWins: 1, whiteWins: 0 }), null))
      .toBe('Đen 1 – 0 Trắng')
  })
})

describe('seriesProgressLine', () => {
  it('giữa loạt: Bo3 · Ván 2/3 · tỉ số', () => {
    const s = series({ gameNumber: 2, gamesPlayed: 1, blackWins: 1, whiteWins: 0 })
    expect(seriesProgressLine(s, 'black')).toBe('Bo3 · Ván 2/3 · Bạn 1 – 0 Đối thủ')
  })

  it('đã xong: "Bo3 kết thúc · …"', () => {
    const s = series({
      gameNumber: 2, gamesPlayed: 2, blackWins: 0, whiteWins: 2, complete: true, winner: 'white',
    })
    expect(seriesProgressLine(s, 'white')).toBe('Bo3 kết thúc · Bạn 2 – 0 Đối thủ')
  })

  it('Bo5 hiện đúng nhãn', () => {
    const s = series({ bestOf: 5, winsNeeded: 3, gameNumber: 3, gamesPlayed: 2 })
    expect(seriesProgressLine(s, null)).toContain('Bo5 · Ván 3/5')
  })
})

describe('describeSeriesOutcome', () => {
  it('chưa xong ⇒ null', () => {
    expect(describeSeriesOutcome(series({ complete: false, winner: null }), 'black')).toBeNull()
  })

  it('người xem thắng ⇒ tone win + "Bạn thắng loạt Bo3 2–1"', () => {
    const s = series({
      gameNumber: 3, gamesPlayed: 3, blackWins: 2, whiteWins: 1, complete: true, winner: 'black',
    })
    expect(describeSeriesOutcome(s, 'black')).toEqual({
      tone: 'win', title: 'Bạn thắng loạt Bo3 2–1',
    })
  })

  it('người xem thua ⇒ tone loss, số của mình đứng trước', () => {
    const s = series({
      gameNumber: 3, gamesPlayed: 3, blackWins: 2, whiteWins: 1, complete: true, winner: 'black',
    })
    expect(describeSeriesOutcome(s, 'white')).toEqual({
      tone: 'loss', title: 'Bạn thua loạt Bo3 1–2',
    })
  })

  it('khán giả ⇒ tone neutral, "Đen thắng loạt Bo5 3–2"', () => {
    const s = series({
      bestOf: 5, winsNeeded: 3, gameNumber: 5, gamesPlayed: 5,
      blackWins: 3, whiteWins: 2, complete: true, winner: 'black',
    })
    expect(describeSeriesOutcome(s, null)).toEqual({
      tone: 'neutral', title: 'Đen thắng loạt Bo5 3–2',
    })
  })

  it('hòa loạt ⇒ tone draw cho mọi người xem', () => {
    const s = series({
      bestOf: 5, winsNeeded: 3, gameNumber: 5, gamesPlayed: 5,
      blackWins: 1, whiteWins: 1, complete: true, winner: 'draw',
    })
    for (const viewer of ['black', 'white', null] as const) {
      expect(describeSeriesOutcome(s, viewer)).toEqual({
        tone: 'draw', title: 'Hòa loạt Bo5 1–1',
      })
    }
  })
})

describe('seriesContinueLine', () => {
  it('giữa loạt nói rõ ván vừa xong + tỉ số + còn tiếp', () => {
    const s = series({ gameNumber: 1, gamesPlayed: 1, blackWins: 1, whiteWins: 0 })
    expect(seriesContinueLine(s, 'black'))
      .toBe('Loạt Bo3 · Ván 1/3 đã xong — tỉ số: Bạn 1 – 0 Đối thủ. Còn tiếp!')
  })

  it('khán giả theo Đen/Trắng', () => {
    const s = series({ gameNumber: 2, gamesPlayed: 2, blackWins: 1, whiteWins: 1 })
    expect(seriesContinueLine(s, null))
      .toBe('Loạt Bo3 · Ván 2/3 đã xong — tỉ số: Đen 1 – 1 Trắng. Còn tiếp!')
  })
})
