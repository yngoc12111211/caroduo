/**
 * Copy tiếng Việt cho đấu loạt Bo3/Bo5 — thuần văn bản, không biết DB.
 *
 * Mọi con số trong `SeriesInfo` tính theo màu ở ván NEO (ván mới nhất). Người
 * xem ngồi màu nào ở ván đó thì `viewer` là màu đó — cùng quy ước với
 * `describeResult`. Khán giả (`viewer = null`) đọc theo Đen/Trắng.
 */

import { bestOfLabel } from './room-options'
import type { SeriesInfo } from './series'
import type { Player } from './types'

export interface SeriesOutcomeCopy {
  readonly tone: 'win' | 'loss' | 'draw' | 'neutral'
  readonly title: string
}

/** Điểm số theo góc nhìn người xem: `Bạn 1 – 0 Đối thủ` hay `Đen 1 – 0 Trắng`. */
export function seriesScoreLine(series: SeriesInfo, viewer: Player | null): string {
  if (viewer === 'black') return `Bạn ${series.blackWins} – ${series.whiteWins} Đối thủ`
  if (viewer === 'white') return `Bạn ${series.whiteWins} – ${series.blackWins} Đối thủ`
  return `Đen ${series.blackWins} – ${series.whiteWins} Trắng`
}

/** Dòng tiến độ loạt hiện dưới tiêu đề phòng / cạnh bàn đang chơi. */
export function seriesProgressLine(series: SeriesInfo, viewer: Player | null): string {
  const label = bestOfLabel(series.bestOf)
  const score = seriesScoreLine(series, viewer)
  if (series.complete) return `${label} kết thúc · ${score}`
  return `${label} · Ván ${series.gameNumber}/${series.bestOf} · ${score}`
}

/**
 * Kết quả chung cuộc của loạt — `null` khi loạt chưa xong. Tone dùng cho tầng
 * UI chọn màu/icon, giống `ResultCopy`.
 */
export function describeSeriesOutcome(
  series: SeriesInfo,
  viewer: Player | null,
): SeriesOutcomeCopy | null {
  if (!series.complete || series.winner === null) return null
  const label = bestOfLabel(series.bestOf)
  const black = series.blackWins
  const white = series.whiteWins

  if (series.winner === 'draw') {
    return { tone: 'draw', title: `Hòa loạt ${label} ${black}–${white}` }
  }

  if (viewer === null) {
    const side = series.winner === 'black' ? 'Đen' : 'Trắng'
    return { tone: 'neutral', title: `${side} thắng loạt ${label} ${black}–${white}` }
  }

  const won = series.winner === viewer
  const mine = viewer === 'black' ? black : white
  const theirs = viewer === 'black' ? white : black
  return won
    ? { tone: 'win', title: `Bạn thắng loạt ${label} ${mine}–${theirs}` }
    : { tone: 'loss', title: `Bạn thua loạt ${label} ${mine}–${theirs}` }
}

/**
 * Câu thông báo cho màn hình kết quả giữa loạt (chưa xong):
 * "Loạt Bo3 · Ván 1/3 đã xong — tỉ số: Bạn 1 – 0 Đối thủ. Còn tiếp!"
 */
export function seriesContinueLine(series: SeriesInfo, viewer: Player | null): string {
  const label = bestOfLabel(series.bestOf)
  return `Loạt ${label} · Ván ${series.gameNumber}/${series.bestOf} đã xong — tỉ số: ${seriesScoreLine(series, viewer)}. Còn tiếp!`
}
