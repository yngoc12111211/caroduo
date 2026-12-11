/**
 * F-14 AC5 — người chơi PHẢI có đường đặt tên hiển thị.
 *
 * ── Lỗi bắt được 2026-12-11 ────────────────────────────────────────────────
 * Story 7-1 ghi "AC5 — PASS" vì có `PATCH /api/player/name`, `repo/names.ts`,
 * và 13 test tích hợp. Nhưng KHÔNG file `.tsx` nào gọi route đó:
 * `/leaderboard` chỉ in dòng "Tên hiển thị: Người chơi Ẩn danh" như chữ chết.
 *
 * Test tích hợp xanh vì nó gọi thẳng route. Đường NGƯỜI DÙNG thì không tồn
 * tại — đúng bài học "export không có consumer là tính năng chưa nối dây",
 * và lần này lỗi nằm ở tầng UI nên không test nào chạm tới.
 */

import { describe, it, expect, vi } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * `useRouter` chỉ hoạt động khi có App Router đang mount. Trong test thuần
 * không có, nên mock — nhưng vẫn giữ `router.refresh()` ở component vì nó là
 * hành vi đúng ở production (lấy lại RSC, không reload cả trang).
 */
vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh: () => {}, push: () => {}, replace: () => {} }),
}))

import { DisplayNameForm } from '../../src/client/player/DisplayNameForm'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')

function tsxFiles(dir: string): string[] {
  const out: string[] = []
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry)
    if (statSync(full).isDirectory()) out.push(...tsxFiles(full))
    else if (entry.endsWith('.tsx')) out.push(full)
  }
  return out
}

const uiFiles = [
  ...tsxFiles(path.join(repoRoot, 'src/app')),
  ...tsxFiles(path.join(repoRoot, 'src/client')),
]

describe('F-14 AC5 — route đặt tên phải có UI gọi', () => {
  it('route vẫn tồn tại (nếu ai xoá, test này nhắc cả hai phía)', () => {
    const route = readFileSync(
      path.join(repoRoot, 'src/app/api/player/name/route.ts'),
      'utf8',
    )
    expect(route).toContain('PATCH')
  })

  it('có ít nhất một .tsx gọi `/api/player/name`', () => {
    const callers = uiFiles.filter((file) =>
      readFileSync(file, 'utf8').includes('/api/player/name'),
    )
    expect(callers.length).toBeGreaterThan(0)
  })

  it('phương thức là PATCH (route chỉ export PATCH — GET sẽ 405)', () => {
    const form = readFileSync(
      path.join(repoRoot, 'src/client/player/DisplayNameForm.tsx'),
      'utf8',
    )
    expect(form).toMatch(/method: 'PATCH'/)
  })

  it('/leaderboard render form, không chỉ in tên ra chữ', () => {
    const page = readFileSync(
      path.join(repoRoot, 'src/app/leaderboard/page.tsx'),
      'utf8',
    )
    expect(page).toContain('DisplayNameForm')
    // Bản cũ chỉ có dòng chữ này, không có ô nhập.
    expect(page).not.toContain("' · '}Tên hiển thị:")
  })

  it('form nhận tên THÔ, không nhận chuỗi đã thay thế "Người chơi Ẩn danh"', () => {
    const page = readFileSync(
      path.join(repoRoot, 'src/app/leaderboard/page.tsx'),
      'utf8',
    )
    // Truyền tên đã qua `displayNameOf` vào ô nhập ⇒ bấm lưu là tên thật biến
    // thành đúng chuỗi đó, mất khả năng quay lại ẩn danh.
    expect(page).toContain('initialName={myRawName}')
    expect(page).not.toMatch(/initialName=\{[^}]*displayNameOf/)
  })

  it('maxLength trong form khớp MAX_DISPLAY_NAME của server', () => {
    const server = readFileSync(path.join(repoRoot, 'src/server/repo/names.ts'), 'utf8')
    const form = readFileSync(
      path.join(repoRoot, 'src/client/player/DisplayNameForm.tsx'),
      'utf8',
    )
    const serverMax = /export const MAX_DISPLAY_NAME = (\d+)/.exec(server)?.[1]
    const formMax = /MAX_DISPLAY_NAME_UI = (\d+)/.exec(form)?.[1]
    expect(serverMax).toBeDefined()
    expect(formMax).toBe(serverMax)
  })

  it('form dùng apiErrorMessage, không render mã lỗi thô', () => {
    const form = readFileSync(
      path.join(repoRoot, 'src/client/player/DisplayNameForm.tsx'),
      'utf8',
    )
    expect(form).toContain('apiErrorMessage')
  })

  it('SSR thật: form render ô nhập + nút lưu, và tên thô điền sẵn', () => {
    // `renderToStaticMarkup` chứng minh markup THẬT chứa input + button. Test
    // đọc source chỉ nói "có chữ DisplayNameForm"; đây mới là bằng chứng người
    // dùng thấy được ô gõ.
    const html = renderToStaticMarkup(
      createElement(DisplayNameForm, { initialName: 'An' }),
    )
    expect(html).toContain('<input')
    expect(html).toContain('id="display-name"')
    expect(html).toContain('value="An"')
    expect(html).toContain('<button')
    expect(html).toContain('Lưu tên')
    expect(html).toContain('maxLength="24"')
  })

  it('SSR thật: initialName = null ⇒ ô TRỐNG, không phải "Người chơi Ẩn danh"', () => {
    const html = renderToStaticMarkup(
      createElement(DisplayNameForm, { initialName: null }),
    )
    expect(html).toContain('value=""')
    expect(html).not.toContain('value="Người chơi Ẩn danh"')
  })
})
