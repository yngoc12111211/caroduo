/**
 * Bàn ở màn hình KẾT QUẢ không được đọc "Đến lượt X".
 *
 * ── Lỗi đo được (2026-12-15) ──────────────────────────────────────────────
 * Mở `/r/<mã>` của một ván `abandoned` bằng tài khoản KHÔNG ngồi ghế nào:
 * banner nói "Ván kết thúc — Một bên đã rời ván" nhưng vùng `aria-live` của
 * bàn lại đọc "Đến lượt Trắng". Nguyên nhân: `replay()` dựng bàn cuối ở trạng
 * thái `playing` (chỉ DB biết kết quả), và `Board` tự suy `announcementOf`.
 *
 * Test này khoá cả hai đầu: `Board` tôn trọng `announcement` được truyền, và
 * trang `/r/[code]` THẬT SỰ truyền nó ở nhánh kết quả.
 */

import { describe, it, expect } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { Board } from '../../src/client/board/Board'
import type { GameState } from '../../src/shared/types'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')

/** Bàn cuối của ván thắng do đối thủ rời: 1 nước, `status` vẫn `playing`. */
const FINAL_STATE: GameState = {
  boardSize: 15,
  board: Array.from({ length: 15 }, (_, row) =>
    Array.from({ length: 15 }, (_, col) => (row === 7 && col === 7 ? 'black' : null)),
  ),
  moves: [{ row: 7, col: 7, player: 'black' }],
  turn: 'white',
  status: 'playing',
}

function renderBoard(props: { announcement?: string }): string {
  return renderToStaticMarkup(
    createElement(Board, {
      state: FINAL_STATE,
      interactive: false,
      label: 'Bàn cuối phòng 123456',
      ...props,
    }),
  )
}

describe('Board — thông báo cho screen reader', () => {
  it('có announcement ⇒ dùng nó, KHÔNG tự suy "Đến lượt"', () => {
    const html = renderBoard({ announcement: 'Bạn thắng — Đối thủ đã rời ván.' })
    expect(html).toContain('Bạn thắng — Đối thủ đã rời ván.')
    expect(html).not.toContain('Đến lượt')
  })

  it('không có announcement ⇒ vẫn suy lượt (bàn đang xem trực tiếp)', () => {
    const html = renderBoard({})
    expect(html).toContain('Đến lượt Trắng')
  })
})

describe('/r/[code] — nhánh kết quả truyền announcement', () => {
  const source = readFileSync(path.join(repoRoot, 'src/app/r/[code]/page.tsx'), 'utf8')

  it('Board của bàn cuối nhận resultAnnouncement(resultCopy)', () => {
    // Khớp đúng khối: `state={finalState}` … `label={`Bàn cuối phòng …`}`.
    const start = source.indexOf('state={finalState}')
    expect(start).toBeGreaterThanOrEqual(0)
    const end = source.indexOf('label={`Bàn cuối phòng', start)
    expect(end).toBeGreaterThan(start)
    const block = source.slice(start, end)
    expect(block).toContain('interactive={false}')
    expect(block).toContain('announcement={resultAnnouncement(resultCopy)}')
    // Import phải có, nếu không TS đỏ — nhưng assert cho rõ ý đồ.
    expect(source).toMatch(
      /import \{[^}]*resultAnnouncement[^}]*\} from '\.\.\/\.\.\/\.\.\/shared\/result-copy'/,
    )
  })
})
