/**
 * Nhãn luật hiển thị cho người chơi — sửa 2026-12-10.
 *
 * ── Lỗi đã bắt trong đợt rà 19 ────────────────────────────────────────────
 * Trang chủ (ván đang dở) và lịch sử ván render THẲNG id nội bộ của luật:
 * `vn` / `freestyle` / `standard`. Cùng lúc đó phòng `/r/<code>` ghi
 * "Caro Việt Nam · Bình thường" qua `roomLabel()`. Người chơi thấy hai tên cho
 * cùng một thứ, và tên ở trang chủ là mã nguồn không ai đọc được.
 *
 * ── Vì sao test cũ không bắt được ─────────────────────────────────────────
 * `history-replay-link.test.ts` chỉ khẳng định `href`, nội dung kết quả và
 * "không lồng <a>". Không test nào từng đọc phần chữ mô tả luật. Đây đúng
 * loại lỗi copy lọt qua mọi test SSR khi test chỉ so `id`.
 *
 * Test này khoá BA thứ:
 *   1. `rulesetLabel` trả đúng nhãn cho mọi id thật + fallback cho id lạ.
 *   2. Markup THẬT của thẻ lịch sử không còn chứa id thô.
 *   3. Không file `.tsx` nào render một biểu thức `{x.ruleSet}` làm chữ cho
 *      người đọc — chặn tái phát ở trang khác (trang chủ, …).
 */

import { describe, it, expect } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { historyCard } from '../../src/app/history/history-card'
import { ROOM_RULESETS, rulesetLabel, roomLabel } from '../../src/shared/room-options'
import type { FinishedGameView } from '../../src/server/repo/stats'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')

function game(overrides: Partial<FinishedGameView> = {}): FinishedGameView {
  return {
    id: 'g1',
    code: '123456',
    href: '/r/123456',
    replayHref: '/replay/123456',
    result: 'win',
    yourColor: 'black',
    ruleSet: 'vn',
    boardSize: 15,
    isAi: false,
    finishedAtMs: 1_764_000_000_000,
    ...overrides,
  } as FinishedGameView
}

function renderCard(overrides: Partial<FinishedGameView> = {}): string {
  return renderToStaticMarkup(createElement('div', null, historyCard(game(overrides))))
}

describe('rulesetLabel — nhãn tiếng Việt cho mọi id thật', () => {
  const expected: ReadonlyArray<[string, string]> = [
    ['vn', 'Caro Việt Nam'],
    ['freestyle', 'Free-style'],
    ['standard', 'Standard (Gomoku)'],
    ['renju', 'Renju'],
  ]

  for (const [id, label] of expected) {
    it(`${id} ⇒ "${label}"`, () => {
      expect(rulesetLabel(id)).toBe(label)
    })
  }

  it('mọi id trong ROOM_RULESETS đều dịch được (không trả lại id)', () => {
    for (const option of ROOM_RULESETS) {
      expect(rulesetLabel(option.id)).toBe(option.label)
      expect(rulesetLabel(option.id)).not.toBe(option.id)
    }
  })

  it('id lạ ⇒ trả nguyên id, không phải "undefined"', () => {
    expect(rulesetLabel('weird')).toBe('weird')
    expect(rulesetLabel('')).toBe('')
  })

  it('id MÃ HOÁ (vn/freestyle/standard) phải dịch thành chữ đọc được', () => {
    // `renju` là tên riêng nên nhãn trùng id là ĐÚNG — chỉ các id viết tắt /
    // tiếng Anh thô mới bắt buộc phải có nhãn khác.
    for (const id of ['vn', 'freestyle', 'standard'] as const) {
      expect(rulesetLabel(id).toLowerCase()).not.toBe(id)
    }
  })

  it('roomLabel dựng từ cùng một nguồn — ghép 2 trục không lệch', () => {
    expect(roomLabel({ ruleSet: 'vn', opening: 'none' })).toBe('Caro Việt Nam · Bình thường')
    expect(roomLabel({ ruleSet: 'standard', opening: 'swap2' })).toBe('Standard (Gomoku) · Swap2')
  })
})

describe('historyCard — hiển thị NHÃN luật, không phải id thô', () => {
  it('ván VN ghi "Caro Việt Nam · Bàn 15 × 15"', () => {
    const html = renderCard({ ruleSet: 'vn', boardSize: 15 })
    expect(html).toContain('Caro Việt Nam · Bàn 15 × 15')
    expect(html).not.toContain('>vn ·')
  })

  it('ván Free-style ghi "Free-style · Bàn 19 × 19"', () => {
    const html = renderCard({ ruleSet: 'freestyle', boardSize: 19 })
    expect(html).toContain('Free-style · Bàn 19 × 19')
    expect(html).not.toContain('>freestyle ·')
  })

  it('ván Standard ghi "Standard (Gomoku)"', () => {
    const html = renderCard({ ruleSet: 'standard' })
    expect(html).toContain('Standard (Gomoku) · Bàn 15 × 15')
    expect(html).not.toContain('>standard ·')
  })

  it('id nội bộ không xuất hiện như chữ cho người đọc', () => {
    for (const option of ROOM_RULESETS) {
      const html = renderCard({ ruleSet: option.id })
      expect(html).toContain(option.label)
      expect(html).not.toContain(`>${option.id} ·`)
    }
  })
})

/**
 * Guard cấu trúc: không `.tsx` nào render `{x.ruleSet}` làm nội dung chữ.
 *
 * Vì sao cần: trang chủ render thẻ ván đang dở inline trong `page.tsx` (async
 * server component, không SSR-test được vì `headers()`). Nếu chỉ sửa lịch sử
 * thì lần sau ai thêm chỗ mới lại lặp lỗi y hệt. Quét source là lớp chặn,
 * KHÔNG thay thế test hành vi ở trên.
 */
function tsxFiles(dir: string): string[] {
  const out: string[] = []
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry)
    if (statSync(full).isDirectory()) {
      out.push(...tsxFiles(full))
      continue
    }
    if (entry.endsWith('.tsx')) out.push(full)
  }
  return out
}

describe('guard — không render id luật thô trong JSX', () => {
  const files = [...tsxFiles(path.join(repoRoot, 'src/app')), ...tsxFiles(path.join(repoRoot, 'src/client'))]

  it('quét được file thật (test không xanh rỗng)', () => {
    expect(files.length).toBeGreaterThan(15)
    expect(files.some((f) => f.includes('history-card.tsx'))).toBe(true)
  })

  it('không file nào chứa `{<biến>.ruleSet}` làm chữ hiển thị', () => {
    const offenders: string[] = []
    for (const file of files) {
      const source = readFileSync(file, 'utf8')
      // Chỉ bắt biểu thức đứng RIÊNG trong JSX (không phải prop như
      // `ruleSet={x}` hay object literal `{ ruleSet: y }`).
      if (/\{\s*[A-Za-z_$][\w$]*(?:\.[\w$]+)*\.ruleSet\s*\}/.test(source)) {
        offenders.push(path.relative(repoRoot, file))
      }
    }
    expect(offenders).toEqual([])
  })
})
