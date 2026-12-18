/**
 * Không tràn ngang ở 320px — hai chỗ đã đo được là tràn thật (2026-12-15).
 *
 * ── Vì sao test đọc source thay vì render ─────────────────────────────────
 * Cả hai chỗ là style inline trong một Server Component async (đọc DB) và một
 * Client Component có state. Render trong jsdom không có layout ⇒
 * `scrollWidth`/`getBoundingClientRect()` đều bằng 0 và test sẽ xanh giả.
 * Cách duy nhất kiểm được trong unit test là khoá đúng thuộc tính CSS đã sửa,
 * còn phép đo thật nằm ở vòng kiểm trình duyệt (iframe 320/360/390).
 *
 * Vì vậy mỗi assert ở đây đều phải mutation-check: gỡ thuộc tính khỏi source
 * ⇒ test đỏ (đã làm, xem changelog).
 */

import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')

const read = (...segments: string[]): string =>
  readFileSync(path.join(repoRoot, ...segments), 'utf8')

/** Cắt một khối `{ ... }` bắt đầu ngay sau `startIndex` (đếm ngoặc). */
function blockAfter(source: string, startIndex: number): string {
  const open = source.indexOf('{', startIndex)
  expect(open).toBeGreaterThanOrEqual(0)
  let depth = 0
  for (let i = open; i < source.length; i += 1) {
    if (source[i] === '{') depth += 1
    else if (source[i] === '}') {
      depth -= 1
      if (depth === 0) return source.slice(open, i + 1)
    }
  }
  throw new Error('khối không đóng')
}

describe('/leaderboard — tên dài không đẩy trang rộng', () => {
  const source = read('src/app/leaderboard/page.tsx')
  const css = read('src/app/leaderboard/leaderboard.module.css')

  function cssBlock(selector: string): string {
    const at = css.indexOf(`${selector} {`)
    expect(at, selector).toBeGreaterThanOrEqual(0)
    return blockAfter(css, at)
  }

  it('row có min-width: 0 (flex item mặc định min-width: auto)', () => {
    const block = cssBlock('.row')
    // Tên hiển thị cho phép 24 ký tự + `nowrap` ⇒ min-content ≈ 370px. Thiếu
    // `min-width: 0` thì grid/flex item không co, cả trang rộng 393px ở màn 320px.
    expect(block).toMatch(/min-width:\s*0\b/)
  })

  it('class tên có ellipsis + min-width: 0 + flex co được', () => {
    const block = cssBlock('.name')
    expect(block).toMatch(/text-overflow:\s*ellipsis/)
    expect(block).toMatch(/overflow:\s*hidden/)
    expect(block).toMatch(/white-space:\s*nowrap/)
    expect(block).toMatch(/min-width:\s*0\b/)
    expect(block).toMatch(/flex:\s*1 1 auto/)
  })

  it('dòng xếp hạng nối vào CSS module (không lặp style inline 50 lần)', () => {
    expect(source).toContain('styles.row')
    expect(source).toContain('styles.rowYou')
    expect(source).toContain('styles.name')
    expect(source).toContain('entry.displayName')
    expect(source).not.toContain('textOverflow')
  })
})

describe('/replay — hàng nút điều khiển xuống dòng', () => {
  it('container 5 nút có flexWrap: wrap (không bóp nút dưới 48px)', () => {
    const source = read('src/client/replay/ReplayViewer.tsx')
    // Khớp đúng hàng nút: flex + gap 8 + alignItems center + flexWrap wrap.
    expect(source).toMatch(
      /display:\s*'flex',\s*gap:\s*8,\s*alignItems:\s*'center',\s*flexWrap:\s*'wrap'/,
    )
    // Vùng chạm vẫn phải ≥ 48px — nếu ai "sửa" tràn bằng cách bóp nút thì đây đỏ.
    expect(source).toMatch(/minWidth:\s*48\b/)
  })
})
