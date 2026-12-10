/**
 * Banner "Đang chơi với AI" — hồi quy 2026-12-09.
 *
 * ── Lỗi gốc ────────────────────────────────────────────────────────────────
 * `LiveRoom` giữ cờ `isAi` nhưng chỉ MỘT handler phụ set được nó: `playAi`
 * (nút trong modal `match_timeout`). Đường chính — `quick-play` → `matched` →
 * `/r/[code]` → `join` — không bao giờ đi qua đó, và `snapshot` trước bản sửa
 * cũng không mang `isAi` (server không đọc `games.is_ai`). Kết quả: banner
 * không hiện và mọi `ai_thinking` bị bỏ đi vô ích (story 4-5 D3).
 *
 * ── Cách kiểm ──────────────────────────────────────────────────────────────
 * Render SSR thật bằng `renderToStaticMarkup` (effect không chạy ⇒ chỉ đo
 * trạng thái BAN ĐẦU, đúng thứ SSR gửi xuống). `initialIsAi` là prop mới nối
 * `RoomView.playing.isAi` từ `/r/[code]` vào — không có nó thì banner chỉ hiện
 * sau khi socket mở xong và khung `snapshot` đầu tiên tới.
 */

import { describe, it, expect } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

import { LiveRoom } from '../../src/client/room/LiveRoom'
import type { GameState } from '../../src/shared/types'

const STATE: GameState = {
  boardSize: 15,
  board: Array.from({ length: 15 }, () => Array.from({ length: 15 }, () => null)),
  moves: [],
  turn: 'black',
  status: 'playing',
}

function render(props: { initialIsAi?: boolean }): string {
  return renderToStaticMarkup(
    createElement(LiveRoom, {
      code: '123456',
      initialState: STATE,
      playerColor: 'black',
      ...props,
    }),
  )
}

describe('banner AI trong LiveRoom', () => {
  it('initialIsAi=true ⇒ markup có "Đang chơi với AI" ngay từ SSR', () => {
    expect(render({ initialIsAi: true })).toContain('Đang chơi với AI')
  })

  it('initialIsAi=false ⇒ KHÔNG có banner AI (ván PvP)', () => {
    expect(render({ initialIsAi: false })).not.toContain('Đang chơi với AI')
  })

  it('thiếu prop ⇒ mặc định KHÔNG phải ván AI (không đoán bừa)', () => {
    expect(render({})).not.toContain('Đang chơi với AI')
  })

  it('SSR KHÔNG rò UUID ra markup (NFR-S2)', () => {
    expect(render({ initialIsAi: true })).not.toMatch(
      /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i,
    )
  })
})
