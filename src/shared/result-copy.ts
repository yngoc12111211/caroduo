/**
 * Copy thông báo kết quả — thuần văn bản, không biết luật, không biết DB.
 *
 * ── Vì sao KHÔNG nhận `RulesetId` ──────────────────────────────────────────
 * `RulesetId` sống ở `core/rules/types.ts`. File này nằm ở `shared/`, mà I1 cấm
 * `shared/` import `core/`. Thay vào đó nhận một câu hỏi duy nhất về copy:
 * `blocksBothEnds` — luật này có chặn hai đầu không? Chỉ VN là `true`.
 * Caller tự map, story này không cần biết ruleset là ai.
 *
 * ── Vì sao không thêm `reason` vào `DetectedOutcome` ───────────────────────
 * `DetectedOutcome` là sự thật LUẬT. "5 quân liên tiếp — hai đầu không bị
 * chặn" là cách NÓI với người chơi. Trộn hai thứ lại thì đổi copy cũng phải
 * sửa engine + chạy lại coverage 100% của rules. Tách ra thì trang luật SEO
 * (story 7-3) dùng lại được cùng một nguồn.
 */

import { otherPlayer, type GameStatus, type Player } from './types'

export interface ResultCopy {
  /** Tông giọng để tầng UI chọn màu/icon — KHÔNG phải dữ liệu luật. */
  readonly tone: 'win' | 'loss' | 'draw' | 'neutral'
  readonly title: string
  readonly reason: string
}

/**
 * Chuyển kết quả sang lời cho một người xem cụ thể.
 *
 * `viewer = null` ⇒ spectator: không dùng chữ "Bạn", chỉ nói ai thắng.
 * `status = 'playing'` ⇒ `null`: chưa xong thì không có dialog.
 *
 * `stoneCount` chỉ dùng để nhận diện bàn đầy; v1 có một lý do hòa duy nhất
 * (R5), nhưng truyền vào để sau này tách "hòa thỏa thuận" mà không đổi chữ ký.
 *
 * `endReason` (tuỳ chọn) là `games.end_reason` đọc từ DB: `'five'` | `'draw'` |
 * `'disconnect'` | `'resign'` | `'timeout'` | `null`. Thắng do đối thủ RỜI VÁN
 * mà vẫn nói "5 quân liên tiếp" là sai sự thật — F-18 AC1 yêu cầu lý do đúng
 * ("đối thủ bỏ", "đối thủ xin thua", "đối thủ hết giờ"). Các caller cũ (dialog
 * trong ván dựng từ replay) không có cột này nên bỏ trống được.
 */
export function describeResult(
  status: GameStatus,
  viewer: Player | null,
  blocksBothEnds: boolean,
  stoneCount: number,
  endReason?: string | null,
): ResultCopy | null {
  switch (status) {
    case 'playing':
      return null

    case 'black_win':
    case 'white_win': {
      const winner: Player = status === 'black_win' ? 'black' : 'white'
      const name = winner === 'black' ? 'Đen' : 'Trắng'

      const tone: ResultCopy['tone'] =
        viewer === null ? 'neutral' : viewer === winner ? 'win' : 'loss'
      const title =
        viewer === null
          ? `${name} thắng`
          : viewer === winner
            ? 'Bạn thắng'
            : 'Bạn thua'

      const forfeitLine =
        viewer === null
          ? 'Một bên đã rời ván'
          : viewer === winner
            ? 'Đối thủ đã rời ván'
            : 'Bạn đã rời ván'
      const resignLine =
        viewer === null
          ? 'Một bên đã xin thua'
          : viewer === winner
            ? 'Đối thủ đã xin thua'
            : 'Bạn đã xin thua'
      const timeoutLine =
        viewer === null
          ? 'Một bên đã hết giờ'
          : viewer === winner
            ? 'Đối thủ đã hết giờ'
            : 'Bạn đã hết giờ'
      const line = endReason === 'timeout'
        ? timeoutLine
        : endReason === 'disconnect'
          ? forfeitLine
          : endReason === 'resign'
            ? resignLine
            : blocksBothEnds
              ? '5 quân liên tiếp — hai đầu không bị chặn'
              : '5 quân liên tiếp'
      const boardNote =
        Number.isInteger(stoneCount) && stoneCount > 0
          ? ` · ${stoneCount} nước đã đi`
          : ''

      return { tone, title, reason: `${line}${boardNote}` }
    }

    case 'draw': {
      const full = Number.isFinite(stoneCount) && stoneCount > 0
      return {
        tone: 'draw',
        title: 'Hòa',
        reason: full
          ? `Bàn đầy (${stoneCount} nước), không có bên nào thắng`
          : 'Không có bên nào thắng',
      }
    }

    case 'abandoned':
      // Không tự gán thắng cho viewer: PRD journey 4 để server quyết sau khi
      // người chơi chọn "nhận thắng" hay "tiếp tục chờ". Copy trung tính.
      //
      // Khán giả KHÔNG có đối thủ (sửa 2026-12-15): "Đối thủ đã rời ván" đọc
      // như thể khán giả đang chơi. Dùng câu trung tính như nhánh
      // `disconnectLine` ở trên.
      return {
        tone: viewer === null ? 'neutral' : 'loss',
        title: viewer === null ? 'Ván kết thúc' : 'Ván đã kết thúc',
        reason: viewer === null ? 'Một bên đã rời ván' : 'Đối thủ đã rời ván',
      }
  }
}

/** Bên đi trước ở ván mới — luôn đổi bên (F-18 AC2). */
export function nextFirstPlayer(current: Player): Player {
  return otherPlayer(current)
}

/**
 * Câu cho vùng `aria-live` của bàn ở màn hình KẾT QUẢ.
 *
 * ── Vì sao cần (sửa 2026-12-15) ─────────────────────────────────────────────
 * Trang kết quả truyền `state` (bàn cuối) xuống `Board`. Khi ván kết thúc do
 * đối thủ rời ván, `replay()` dựng bàn vẫn ở trạng thái `playing` (đúng: chỉ
 * DB biết kết quả) ⇒ `Board` tự suy thông báo "Đến lượt Trắng" và đọc câu đó
 * cho trình đọc màn hình NGAY DƯỚI banner "Bạn thắng". Người dùng screen reader
 * nghe hai câu mâu thuẫn nhau. Caller phải tự nói kết quả, đừng để bàn suy.
 */
export function resultAnnouncement(copy: ResultCopy | null): string {
  return copy === null ? 'Ván này đã kết thúc.' : `${copy.title} — ${copy.reason}.`
}

/**
 * Lời nhắn kèm link khi người chơi bấm "Chia sẻ kết quả".
 *
 * Chỉ dùng ngôi thứ nhất khi người xem THẮNG (`tone === 'win'`): với người
 * thua/khán giả, câu "Mình vừa thắng" là nói dối người nhận link.
 */
export function resultShareText(copy: ResultCopy | null): string {
  return copy?.tone === 'win'
    ? 'Mình vừa thắng một ván caro trên CaroDuo — xem lại nhé:'
    : 'Xem lại ván caro trên CaroDuo:'
}
