/**
 * Story 3-5 AC1–AC3 — metadata shape + ảnh PNG thật trên filesystem.
 * Không cần browser/crawler: crawlers chỉ đọc HTML <meta>, kiểm bằng build SSR.
 */

import { describe, it, expect } from 'vitest'
import { readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import {
  OG_IMAGE,
  OG_IMAGE_HEIGHT,
  OG_IMAGE_WIDTH,
  OG_PAGES,
  ogMetadata,
  SITE_URL,
  type OgPageKey,
} from '../../src/shared/og-meta'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const PNG_PATH = path.join(repoRoot, 'public', 'og-cover.png')
const PNG_SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])

describe('AC1 — đủ title/description/image cho mọi trang', () => {
  const pages = Object.keys(OG_PAGES) as OgPageKey[]

  it.each(pages)('%s ⇒ openGraph + twitter đầy đủ', (key) => {
    const meta = ogMetadata(key)
    expect(meta.title).toBe(OG_PAGES[key].title)
    expect(meta.description).toBe(OG_PAGES[key].description)
    expect(meta.openGraph).toMatchObject({
      type: 'website',
      siteName: 'CaroDuo',
      title: meta.title,
      description: meta.description,
    })
    const images = meta.openGraph?.images
    if (!Array.isArray(images)) throw new Error('openGraph.images phải là mảng')
    expect(images).toHaveLength(1)
    expect(images[0]).toMatchObject({
      url: OG_IMAGE,
      width: OG_IMAGE_WIDTH,
      height: OG_IMAGE_HEIGHT,
      alt: expect.any(String),
    })
    expect(meta.twitter).toMatchObject({
      card: 'summary_large_image',
      title: meta.title,
      description: meta.description,
    })
  })

  it('metadataBase từ SITE_URL (fallback caroduo.com)', () => {
    const meta = ogMetadata('home')
    expect(String(meta.metadataBase)).toBe(`${SITE_URL}/`)
    expect(SITE_URL).toMatch(/^https:\/\//)
  })

  it('SITE_URL ưu tiên PUBLIC_ORIGIN, rồi NEXT_PUBLIC_SITE_URL, rồi caroduo.com', () => {
    // og:url/metadataBase sai host ⇒ crawler preview link mời thành localhost
    // (bug 2026-12-01). SITE_URL phải theo đúng thứ tự ưu tiên này.
    const expected =
      process.env.PUBLIC_ORIGIN ?? process.env.NEXT_PUBLIC_SITE_URL ?? 'https://caroduo.com'
    expect(SITE_URL).toBe(expected)
  })

  it('không lộ UUID / trạng thái ván trong metadata', () => {
    for (const key of pages) {
      const json = JSON.stringify(ogMetadata(key))
      expect(json).not.toMatch(/[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}/i)
    }
  })
})

describe('AC2 — ảnh 1200×630, < 300KB, PNG hợp lệ', () => {
  const buffer = readFileSync(PNG_PATH)

  it('signature PNG đúng', () => {
    expect(buffer.subarray(0, 8)).toEqual(PNG_SIGNATURE)
  })

  it('IHDR width=1200, height=630, bit depth 8, truecolor', () => {
    expect(buffer.subarray(12, 16).toString('ascii')).toBe('IHDR')
    expect(buffer.readUInt32BE(16)).toBe(OG_IMAGE_WIDTH)
    expect(buffer.readUInt32BE(20)).toBe(OG_IMAGE_HEIGHT)
    expect(buffer[24]).toBe(8)
    expect(buffer[25]).toBe(2)
  })

  it('có IDAT + IEND', () => {
    const ascii = buffer.toString('latin1')
    expect(ascii).toContain('IDAT')
    expect(ascii.includes('IEND')).toBe(true)
  })

  it('< 300KB (F-05 AC2)', () => {
    const size = statSync(PNG_PATH).size
    expect(size).toBeGreaterThan(0)
    expect(size).toBeLessThan(300 * 1024)
  })
})

describe('AC3 — mỗi trang có title/description RIÊNG', () => {
  it('không trang nào trùng title', () => {
    const titles = Object.values(OG_PAGES).map((page) => page.title)
    expect(new Set(titles).size).toBe(titles.length)
  })

  it('mọi trang đều có key OG riêng', () => {
    expect(Object.keys(OG_PAGES).sort()).toEqual([
      'board',
      'history',
      'home',
      'howToPlay',
      'join',
      'leaderboard',
      'newRoom',
      'privacy',
      'replay',
      'room',
      'rules',
    ])
  })

  it('description phòng nhấn mạnh "mở link là vào bàn"', () => {
    expect(OG_PAGES.room.description).toContain('Mở link là vào bàn')
  })
})
