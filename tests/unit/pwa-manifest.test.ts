/**
 * PWA tối thiểu — cài lên màn hình chính (không cần service worker).
 *
 * Chrome/Android cần: `<link rel="manifest">` + manifest hợp lệ + icon 192 &
 * 512 PNG thật (đúng kích thước trong header IHDR). iOS cần apple-touch-icon
 * 180×180 + `appleWebApp`. Thiếu một mảnh thì trình duyệt âm thầm không cho
 * cài — không có lỗi nào để thấy. Test đọc file + header PNG + dây nối.
 *
 * Middleware phải bỏ qua `/manifest.webmanifest` giống icon: nếu không, mỗi
 * lần trình duyệt tải manifest tốn một suất `PLAYER_RATE_LIMIT=100`/phút.
 */

import { describe, it, expect } from 'vitest'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const read = (rel: string): string => readFileSync(path.join(root, rel), 'utf8')

interface ManifestIcon {
  readonly src: string
  readonly sizes: string
  readonly type: string
  readonly purpose?: string
}

interface Manifest {
  readonly name: string
  readonly short_name: string
  readonly start_url: string
  readonly display: string
  readonly background_color: string
  readonly theme_color: string
  readonly icons: readonly ManifestIcon[]
}

function pngSize(file: string): { width: number; height: number } {
  const buf = readFileSync(path.join(root, file))
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
  expect(buf.subarray(0, 8).equals(signature)).toBe(true)
  expect(buf.subarray(12, 16).toString('ascii')).toBe('IHDR')
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) }
}

const manifest = JSON.parse(read('public/manifest.webmanifest')) as Manifest

describe('manifest.webmanifest', () => {
  it('JSON hợp lệ với trường bắt buộc để cài đặt', () => {
    expect(manifest.name).toContain('CaroDuo')
    expect(manifest.short_name).toBe('CaroDuo')
    expect(manifest.start_url).toBe('/')
    expect(manifest.display).toBe('standalone')
    expect(manifest.background_color).toMatch(/^#[0-9a-f]{6}$/i)
    expect(manifest.theme_color).toMatch(/^#[0-9a-f]{6}$/i)
  })

  it('có icon 192×192 và 512×512 PNG, cùng ít nhất một purpose maskable', () => {
    const sizes = manifest.icons.map((i) => i.sizes)
    expect(sizes).toContain('192x192')
    expect(sizes).toContain('512x512')
    for (const icon of manifest.icons) {
      expect(icon.type).toBe('image/png')
      expect(icon.src.startsWith('/icons/')).toBe(true)
    }
    expect(manifest.icons.some((i) => i.purpose?.includes('maskable'))).toBe(true)
  })

  it('mọi icon trỏ tới file PNG thật, đúng kích thước khai báo', () => {
    for (const icon of manifest.icons) {
      const file = `public${icon.src}`
      expect(existsSync(path.join(root, file))).toBe(true)
      const [w, h] = icon.sizes.split('x').map(Number) as [number, number]
      expect(pngSize(file)).toEqual({ width: w, height: h })
    }
  })

  it('không chứa UUID hay mã phòng (NFR-S2)', () => {
    const raw = read('public/manifest.webmanifest')
    expect(raw).not.toMatch(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}/i)
  })
})

describe('apple-touch-icon', () => {
  it('public/icons/apple-touch-icon.png là PNG 180×180', () => {
    expect(existsSync(path.join(root, 'public/icons/apple-touch-icon.png'))).toBe(true)
    expect(pngSize('public/icons/apple-touch-icon.png')).toEqual({ width: 180, height: 180 })
  })
})

describe('dây nối ở layout + middleware', () => {
  it('layout khai manifest, icon PNG, appleWebApp', () => {
    const source = read('src/app/layout.tsx')
    expect(source).toContain("manifest: '/manifest.webmanifest'")
    expect(source).toContain('/icons/icon-192.png')
    expect(source).toContain('/icons/icon-512.png')
    expect(source).toContain('/icons/apple-touch-icon.png')
    expect(source).toContain('appleWebApp')
    expect(source).toContain("title: 'CaroDuo'")
  })

  it('middleware bỏ qua manifest.webmanifest (không tốn rate limit)', () => {
    const middleware = read('src/middleware.ts')
    expect(middleware).toContain(String.raw`manifest\\.webmanifest`)
  })

  it('script sinh icon tồn tại để tái tạo asset', () => {
    expect(existsSync(path.join(root, 'scripts/generate-icons.mjs'))).toBe(true)
  })
})
