/**
 * Hồi quy 2026-12-08 — trang phải có icon, nếu không trình duyệt gọi
 * `/favicon.ico` và nhận 404 HTML ~8 KB mỗi lần tải trang.
 *
 * ── Vì sao test đọc file, không chạy Next ─────────────────────────────────
 * `src/app/icon.svg` là *file convention*: Next tự phục vụ ở `/icon.svg` và tự
 * chèn `<link rel="icon" href="/icon.svg">` vào head của mọi route. Không có
 * hàm nào của dự án gọi nó, nên test hành vi phải là "file có tồn tại và hợp lệ"
 * — xoá nhầm file là hỏng im lặng (chỉ thấy 404 trong log Caddy).
 *
 * ── Vì sao kiểm cả middleware ─────────────────────────────────────────────
 * `src/middleware.ts` loại trừ `.*\\.(?:svg|png|…)$` khỏi rate limit. Nếu ai
 * siết matcher còn `_next` thôi thì mỗi lần tải icon lại tốn 1 suất rate limit
 * của người chơi (`PLAYER_RATE_LIMIT=100`/phút) — 100 lần F5 là chặn oan.
 */

import { describe, it, expect } from 'vitest'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const read = (rel: string): string => readFileSync(path.join(root, rel), 'utf8')

describe('icon trang web', () => {
  it('có src/app/icon.svg để Next phục vụ /icon.svg', () => {
    expect(existsSync(path.join(root, 'src/app/icon.svg'))).toBe(true)
  })

  it('icon.svg là SVG hợp lệ, có viewBox và không tham chiếu ngoài', () => {
    const svg = read('src/app/icon.svg')
    expect(svg.startsWith('<svg')).toBe(true)
    expect(svg).toContain('xmlns="http://www.w3.org/2000/svg"')
    expect(svg).toContain('viewBox="0 0 64 64"')
    // Icon phải vẽ được offline — không <image href>, không font ngoài.
    expect(svg).not.toContain('<image')
    expect(svg).not.toContain('@font-face')
  })

  it('KHÔNG render UUID hay mã phòng trong icon (NFR-S2)', () => {
    const svg = read('src/app/icon.svg')
    expect(svg).not.toMatch(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}/i)
    expect(svg).not.toMatch(/href=/)
  })

  it('middleware không đếm rate limit cho file .svg/.png', () => {
    const middleware = read('src/middleware.ts')
    expect(middleware).toMatch(/svg/)
    expect(middleware).toMatch(/favicon\.ico/)
  })

  it('ảnh OG vẫn tồn tại — metadata trỏ tới nó', () => {
    expect(existsSync(path.join(root, 'public/og-cover.png'))).toBe(true)
  })
})
