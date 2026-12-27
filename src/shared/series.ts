/**
 * Đấu loạt Bo3/Bo5 — logic thuần dùng chung server/client.
 *
 * ── Vì sao suy ra từ `games` thay vì lưu cột tỉ số ─────────────────────────
 * Kết quả từng ván đã nằm trong `games.status` + 2 ghế. Thêm cột `wins` vào
 * `rooms` là nguồn sự thật thứ hai có thể lệch khi một đường kết thúc ván mới
 * quên cập nhật. Ở đây chỉ cần biết loạt hiện tại (`games.series_no` lớn nhất)
 * gồm những ván nào rồi đếm — một nguồn duy nhất, idempotent tự nhiên.
 *
 * ── Màu neo (anchor) ────────────────────────────────────────────────────────
 * Hai bên ĐỔI BÊN mỗi ván ("Đấu lại" đổi màu). Vì vậy "Đen thắng 2–1" là vô
 * nghĩa nếu không nói Đen ở VÁN NÀO. Mọi con số ở đây tính theo màu của ván
 * NEO = ván mới nhất trong loạt (đang chơi hoặc vừa xong). Ván đó chính là ván
 * người chơi đang nhìn thấy, nên `blackWins`/`whiteWins` khớp trực tiếp với
 * màu của người xem.
 *
 * ── Luật hoàn tất ───────────────────────────────────────────────────────────
 * Loạt kết thúc khi: một bên đủ `ceil(bestOf / 2)` ván thắng, HOẶC đã đá đủ
 * `bestOf` ván (hòa/bỏ không tính thắng cho ai). Hòa cả loạt ⇒ `winner='draw'`.
 * Ván bị bỏ (`abandoned`) tính là đã đá nhưng không cho ai điểm.
 */

import type { Player } from './types'

export interface SeriesGameRecord {
  readonly id: string
  /** `games.series_no` — cùng số ⇒ cùng một loạt. */
  readonly seriesNo: number
  readonly status: string
  readonly blackPlayer: string | null
  readonly whitePlayer: string | null
  readonly startedAtMs: number
}

export interface SeriesInfo {
  readonly bestOf: number
  readonly winsNeeded: number
  readonly seriesNo: number
  /** Số thứ tự ván trong loạt (1-based) — ván đang chơi hoặc ván vừa xong. */
  readonly gameNumber: number
  /** Số ván ĐÃ kết thúc trong loạt (gồm hòa / bỏ). */
  readonly gamesPlayed: number
  /** Số ván thắng của người cầm Đen ở ván NEO (ván mới nhất). */
  readonly blackWins: number
  /** Số ván thắng của người cầm Trắng ở ván NEO (ván mới nhất). */
  readonly whiteWins: number
  readonly complete: boolean
  /** `null` khi loạt chưa xong; màu theo ván neo; `'draw'` khi hòa loạt. */
  readonly winner: Player | 'draw' | null
}

export function winsNeededFor(bestOf: number): number {
  return Math.max(1, Math.ceil(bestOf / 2))
}

/** `true` khi ván đã kết thúc (không còn `playing`). */
function isFinishedStatus(status: string): boolean {
  return status === 'black_win' || status === 'white_win' || status === 'draw' || status === 'abandoned'
}

function winnerPlayerId(game: SeriesGameRecord): string | null {
  if (game.status === 'black_win') return game.blackPlayer
  if (game.status === 'white_win') return game.whitePlayer
  return null
}

/**
 * Suy ra trạng thái loạt từ danh sách ván của phòng (bất kỳ thứ tự).
 *
 * Trả `null` khi không áp dụng: `bestOf <= 1`, chưa có ván, hoặc ván neo không
 * đủ 2 người thật (ván AI / phòng chờ) — nơi gọi chỉ cần bỏ dòng loạt đi.
 */
export function deriveSeries(
  bestOf: number,
  games: readonly SeriesGameRecord[],
): SeriesInfo | null {
  if (!Number.isFinite(bestOf) || bestOf <= 1) return null
  if (games.length === 0) return null

  // Ván mới nhất: series_no lớn nhất, rồi started_at mới nhất, rồi id để
  // deterministic khi hai ván trùng mốc (test / đồng hồ thô).
  const sorted = [...games].sort((a, b) => {
    if (a.seriesNo !== b.seriesNo) return b.seriesNo - a.seriesNo
    if (a.startedAtMs !== b.startedAtMs) return b.startedAtMs - a.startedAtMs
    return a.id < b.id ? 1 : a.id > b.id ? -1 : 0
  })
  const anchor = sorted[0]
  if (anchor === undefined) return null
  const anchorBlack = anchor.blackPlayer
  const anchorWhite = anchor.whitePlayer
  if (anchorBlack === null || anchorWhite === null || anchorBlack === anchorWhite) return null

  const seriesGames = sorted.filter((game) => game.seriesNo === anchor.seriesNo)
  let gamesPlayed = 0
  let blackWins = 0
  let whiteWins = 0
  for (const game of seriesGames) {
    if (!isFinishedStatus(game.status)) continue
    gamesPlayed += 1
    const winner = winnerPlayerId(game)
    if (winner === anchorBlack) blackWins += 1
    else if (winner === anchorWhite) whiteWins += 1
  }

  const winsNeeded = winsNeededFor(bestOf)
  const anchorPlaying = anchor.status === 'playing'
  const gameNumber = Math.max(1, gamesPlayed + (anchorPlaying ? 1 : 0))
  const complete =
    blackWins >= winsNeeded || whiteWins >= winsNeeded || gamesPlayed >= bestOf
  const winner: SeriesInfo['winner'] = !complete
    ? null
    : blackWins > whiteWins
      ? 'black'
      : whiteWins > blackWins
        ? 'white'
        : 'draw'

  return {
    bestOf,
    winsNeeded,
    seriesNo: anchor.seriesNo,
    gameNumber,
    gamesPlayed,
    blackWins,
    whiteWins,
    complete,
    winner,
  }
}
