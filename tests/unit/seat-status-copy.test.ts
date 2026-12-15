/**
 * Câu trạng thái ghế — hồi quy 2026-12-14.
 *
 * ── Lỗi gốc ────────────────────────────────────────────────────────────────
 * `app/r/[code]/page.tsx` và `CorrespondenceRoom` mỗi bên tự viết câu
 * "Đánh theo lượt — bạn là Đen. Đi xong có thể đóng tab." Trong trình duyệt câu
 * đó hiện hai lần liền nhau, cả hai đều `role="status"` ⇒ trình đọc màn hình
 * đọc hai lần.
 *
 * Khoá cả hai chiều:
 *  1. `seatStatusLine` trả đúng câu cho từng nhánh (một nguồn).
 *  2. `CorrespondenceRoom` KHÔNG được tự vẽ lại câu đó — trang sở hữu.
 */

import { describe, it, expect } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

import { CorrespondenceRoom } from '../../src/client/room/CorrespondenceRoom'
import { seatStatusLine } from '../../src/shared/seat-status-copy'
import type { GameState } from '../../src/shared/types'

const STATE: GameState = {
  boardSize: 15,
  board: Array.from({ length: 15 }, () => Array.from({ length: 15 }, () => null)),
  moves: [],
  turn: 'black',
  status: 'playing',
}

describe('seatStatusLine', () => {
  it('chờ đối thủ ⇒ mời chia sẻ link', () => {
    expect(
      seatStatusLine({ isPlaying: false, isCorrespondence: false, playerColor: null, openSlot: false }),
    ).toBe('Đang chờ đối thủ… Chia sẻ mã hoặc link này để mời bạn bè.')
  })

  it('ván realtime, người chơi Đen ⇒ "Bạn là Đen trong ván này. Chạm để đi."', () => {
    expect(
      seatStatusLine({ isPlaying: true, isCorrespondence: false, playerColor: 'black', openSlot: false }),
    ).toBe('Bạn là Đen trong ván này. Chạm để đi.')
  })

  it('ván realtime, người chơi Trắng ⇒ đổi đúng màu', () => {
    expect(
      seatStatusLine({ isPlaying: true, isCorrespondence: false, playerColor: 'white', openSlot: false }),
    ).toBe('Bạn là Trắng trong ván này. Chạm để đi.')
  })

  it('đánh theo lượt, có màu ⇒ nhắc đóng tab được', () => {
    expect(
      seatStatusLine({ isPlaying: true, isCorrespondence: true, playerColor: 'white', openSlot: false }),
    ).toBe('Đánh theo lượt — bạn là Trắng. Đi xong có thể đóng tab.')
  })

  it('người chơi realtime + còn ghế trống ⇒ nhắc gửi link, KHÔNG "Chạm để đi"', () => {
    // Ván realtime được tạo ngay khi người tạo mở link ⇒ họ ở trạng thái
    // "playing" một mình. "Chạm để đi." ở đây là nói dối: đi được nhưng không
    // ai trả lời, và không gợi ý mời ai.
    expect(
      seatStatusLine({ isPlaying: true, isCorrespondence: false, playerColor: 'black', openSlot: true }),
    ).toBe('Bạn là Đen. Đang chờ đối thủ — gửi link phòng cho bạn bè để bắt đầu.')
  })

  it('đánh theo lượt + còn ghế trống ⇒ vẫn nhắc đóng tab được', () => {
    expect(
      seatStatusLine({ isPlaying: true, isCorrespondence: true, playerColor: 'white', openSlot: true }),
    ).toBe('Đánh theo lượt — bạn là Trắng. Đang chờ đối thủ; đi xong có thể đóng tab.')
  })

  it('khán giả + còn ghế trống ⇒ báo đang vào ván', () => {
    expect(
      seatStatusLine({ isPlaying: true, isCorrespondence: false, playerColor: null, openSlot: true }),
    ).toBe('Có một ghế trống — đang vào ván…')
  })

  it('khán giả + hết ghế ⇒ báo chỉ xem', () => {
    expect(
      seatStatusLine({ isPlaying: true, isCorrespondence: true, playerColor: null, openSlot: false }),
    ).toBe('Đang có ván — bạn xem với tư cách khán giả, không chen vào được.')
  })
})

describe('CorrespondenceRoom không lặp câu của trang', () => {
  function render(playerColor: 'black' | 'white' | null): string {
    return renderToStaticMarkup(
      createElement(CorrespondenceRoom, {
        code: '123456',
        initialState: STATE,
        playerColor,
        lastMoveAtMs: null,
      }),
    )
  }

  it('người chơi có màu ⇒ KHÔNG tự vẽ "Đi xong có thể đóng tab"', () => {
    const markup = render('black')
    expect(markup).not.toContain('Đi xong có thể đóng tab')
    // Bàn vẫn phải render — test này không được xanh vì component rỗng.
    expect(markup).toContain('Bàn phòng 123456')
  })

  it('khán giả ⇒ KHÔNG tự vẽ câu khán giả (trang đã có)', () => {
    expect(render(null)).not.toContain('chỉ 2 người trong ván mới đi được')
  })
})
