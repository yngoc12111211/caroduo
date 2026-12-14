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

  it('rowStyle có minWidth: 0 (flex item mặc định min-width: auto)', () => {
    const at = source.indexOf('const rowStyle: React.CSSProperties =')
    expect(at).toBeGreaterThanOrEqual(0)
    const block = blockAfter(source, at)
    // Tên hiển thị cho phép 24 ký tự + `nowrap` ⇒ min-content ≈ 370px. Thiếu
    // `minWidth: 0` thì grid/flex item không co, cả trang rộng 393px ở màn 320px.
    expect(block).toMatch(/minWidth:\s*0\b/)
  })

  it('span tên có ellipsis + minWidth: 0 + flex co được', () => {
    const at = source.indexOf('textOverflow: ')
    expect(at).toBeGreaterThanOrEqual(0)
    const spanStart = source.lastIndexOf('<span', at)
    const spanEnd = source.indexOf('</span>', spanStart)
    expect(spanStart).toBeGreaterThanOrEqual(0)
    expect(spanEnd).toBeGreaterThan(spanStart)
    const block = source.slice(spanStart, spanEnd)
    expect(block).toMatch(/textOverflow:\s*'ellipsis'/)
    expect(block).toMatch(/overflow:\s*'hidden'/)
    expect(block).toMatch(/whiteSpace:\s*'nowrap'/)
    expect(block).toMatch(/minWidth:\s*0\b/)
    expect(block).toMatch(/flex:\s*'1 1 auto'/)
    // Tên là biểu thức, không phải chuỗi cứng — bảo đảm block cắt đúng chỗ.
    expect(block).toContain('entry.displayName')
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
