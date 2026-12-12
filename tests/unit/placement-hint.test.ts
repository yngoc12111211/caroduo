/**
 * Câu nhắc cách đặt quân — một nguồn, hiển thị ở mọi chỗ có bàn chơi được.
 *
 * ── Vì sao có test này ─────────────────────────────────────────────────────
 * Kiểm bằng trình duyệt thật (2026-12-12): trên điện thoại, MỘT lần chạm vào ô
 * chỉ hiện quân mờ (`placementReducer` đòi chạm lần hai trong 1,5 giây mới
 * đặt), nhưng card "Bài caro hôm nay" ở trang chủ lại ghi "Chạm vào ô bạn muốn
 * đi". Người chơi chạm một lần → không có gì gửi đi → tưởng bàn treo, đúng lúc
 * họ đang giữ chuỗi ngày.
 *
 * Trang phòng đã có câu nhắc đúng, viết tay tại chỗ. Đó là bản sao thứ hai của
 * cùng một luật, nên đổi `DOUBLE_TAP_MS` là một bên nói số cũ. Nay cả hai đọc
 * `PLACEMENT_HINT`, và số giây lấy từ `GUIDE_LABELS.doubleTap` (đã có test
 * parity với `DOUBLE_TAP_MS` trong `how-to-play.test.ts`).
 */

import { describe, it, expect } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { DailyPuzzleCard } from '../../src/client/daily/DailyPuzzleCard'
import { GUIDE_LABELS } from '../../src/shared/guide-numbers'
import { PLACEMENT_HINT } from '../../src/shared/placement-hint'
import type { Board } from '../../src/shared/types'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')

function emptyBoard(): Board {
  return Array.from({ length: 15 }, () => Array.from({ length: 15 }, () => null))
}

function cardHtml(): string {
  return renderToStaticMarkup(
    createElement(DailyPuzzleCard, {
      puzzle: {
        id: 'p-1',
        title: 'Chéo xuống phải',
        prompt: 'Đường chéo đã có bốn quân. Nước thứ năm ở đâu?',
        board: emptyBoard(),
        boardSize: 15,
      },
      solved: false,
      streak: { currentStreak: 0, bestStreak: 0, totalSolves: 0, lastSolvedDay: null },
    }),
  )
}

describe('PLACEMENT_HINT — nội dung phải nói đúng luật chạm hai lần', () => {
  it('nhắc "2 lần" và bước "xem trước"', () => {
    expect(PLACEMENT_HINT).toContain('2 lần')
    expect(PLACEMENT_HINT).toContain('xem trước')
  })

  it('số giây lấy từ GUIDE_LABELS (không tự viết "1,5 giây")', () => {
    expect(PLACEMENT_HINT).toContain(GUIDE_LABELS.doubleTap)
  })

  it('nói rõ "trên điện thoại" — máy tính chỉ cần một lần', () => {
    expect(PLACEMENT_HINT).toContain('điện thoại')
  })
})

describe('DailyPuzzleCard — câu dưới bàn phải khớp cách chạm thật', () => {
  const html = cardHtml()

  it('hiện PLACEMENT_HINT', () => {
    expect(html).toContain('chạm 2 lần vào một ô')
    expect(html).toContain(GUIDE_LABELS.doubleTap)
  })

  it('KHÔNG còn câu cũ "Chạm vào ô bạn muốn đi" (chỉ đúng với chuột)', () => {
    expect(html).not.toContain('Chạm vào ô bạn muốn đi')
  })

  it('vẫn giữ lời hứa giữ chuỗi ngày', () => {
    expect(html).toContain('giữ chuỗi ngày')
  })
})

describe('trang phòng — dùng chung hằng, không viết tay bản sao', () => {
  const source = readFileSync(path.join(repoRoot, 'src/app/r/[code]/page.tsx'), 'utf8')

  it('render `{PLACEMENT_HINT}`', () => {
    expect(source).toContain('PLACEMENT_HINT')
  })

  it('không còn câu viết tay cũ', () => {
    expect(source).not.toContain('chạm 2 lần vào một ô (lần đầu xem trước')
  })
})

describe('trang xem thử bàn (/board) — cũng không được đóng cứng "1,5s"', () => {
  const source = readFileSync(path.join(repoRoot, 'src/app/board/interactive-preview.tsx'), 'utf8')

  it('số giây lấy từ GUIDE_LABELS.doubleTap', () => {
    expect(source).toMatch(/GUIDE_LABELS\.doubleTap/)
  })

  it('không viết tay "1,5s" — bản sao thứ ba của cùng một luật', () => {
    expect(source).not.toMatch(/1,5s/)
  })
})
