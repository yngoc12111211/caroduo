/**
 * 404 toàn cục — tiếng Việt, có đường về, không lộ UUID.
 *
 * ── Vì sao test ở đây chứ không chỉ E2E ────────────────────────────────────
 * `scripts/e2e-pages.mjs` chỉ gọi `/r/000000` (có `r/[code]/not-found.tsx` riêng).
 * Lỗi 2026-12-15 nằm ở nhánh KHÁC: `/replay/<mã sai>` rơi về trang mặc định
 * của Next ("This page could not be found."). Test này khoá markup thật của
 * `app/not-found.tsx` — file mà mọi nhánh không khớp route dùng tới.
 */

import { describe, it, expect } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

import NotFound, { metadata } from '../../src/app/not-found'

const html = renderToStaticMarkup(createElement(NotFound))

describe('app/not-found — 404 tiếng Việt', () => {
  it('có tiêu đề tiếng Việt, không phải câu mặc định của Next', () => {
    expect(html).toContain('Không tìm thấy trang')
    expect(html.toLowerCase()).not.toContain('could not be found')
  })

  it('có đường về: trang chủ, nhập mã, tạo phòng, cách chơi', () => {
    expect(html).toMatch(/href="\/"/)
    expect(html).toMatch(/href="\/join"/)
    expect(html).toMatch(/href="\/new-room"/)
    expect(html).toMatch(/href="\/how-to-play"/)
    // Chữ của link phải nói rõ đích, không phải "bấm vào đây".
    expect(html).toContain('Về trang chủ')
    expect(html).toContain('Nhập mã phòng')
    expect(html).toContain('Tạo phòng mới')
    expect(html).toContain('Cách chơi')
  })

  it('không render UUID (bất biến: chỉ mã phòng được ra HTML)', () => {
    expect(html).not.toMatch(
      /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i,
    )
  })

  it('metadata có tiêu đề 404 (Next tự chèn robots noindex cho status 404)', () => {
    expect(metadata.title).toBe('Không tìm thấy trang — CaroDuo')
    expect(metadata.description).toContain('hết hạn')
  })
})
