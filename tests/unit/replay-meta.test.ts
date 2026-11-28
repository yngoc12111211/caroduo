/**
 * Story 7-4 AC2/AC4 — metadata của `/replay/[code]`.
 *
 * ── Vì sao test riêng ─────────────────────────────────────────────────────
 * `generateMetadata` là hàm thuần nhận `params` — test được không cần Next
 * runtime. Hai lỗi thật đã từng có ở đây và chỉ test mới bắt được:
 *   1. `og:url` kế thừa `'/'` từ `ogMetadata` ⇒ share link replay mà preview
 *      trỏ về trang chủ.
 *   2. `robots.index = true` trong khi `robots.txt` chặn `/replay/` ⇒ hai lớp
 *      nói ngược nhau.
 */

import { describe, it, expect } from 'vitest'

import { generateMetadata } from '../../src/app/replay/[code]/page'

async function metaFor(code: string) {
  return generateMetadata({ params: Promise.resolve({ code }), searchParams: Promise.resolve({}) })
}

describe('metadata /replay/[code]', () => {
  it('canonical trỏ về /replay/<code> (bỏ ?move=N)', async () => {
    const meta = await metaFor('123456')
    expect(meta.alternates?.canonical).toBe('/replay/123456')
  })

  it('og:url trỏ về chính trang replay, không phải trang chủ', async () => {
    const meta = await metaFor('123456')
    expect(meta.openGraph?.url).toBe('/replay/123456')
  })

  it('noindex — mã phòng là link riêng tư, khớp robots.txt', async () => {
    const meta = await metaFor('123456')
    expect(meta.robots).toMatchObject({ index: false, follow: false })
  })

  it('giữ title/description riêng của trang replay', async () => {
    const meta = await metaFor('654321')
    expect(meta.title).toBe('Xem lại ván caro — CaroDuo')
    expect(meta.description).toContain('tua tới nước bất kỳ')
  })

  it('mã phòng trong canonical đổi theo tham số', async () => {
    expect((await metaFor('111111')).alternates?.canonical).toBe('/replay/111111')
    expect((await metaFor('999999')).alternates?.canonical).toBe('/replay/999999')
  })
})
