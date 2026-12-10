/**
 * Metadata của MỌI trang — lớp lỗi "og:url trỏ về trang chủ" (sửa 2026-12-02)
 * đã quay lại ở 5 trang khác, và đợt rà 2026-12-09 tìm ra.
 *
 * ── Vì sao lỗi này nguy hiểm ───────────────────────────────────────────────
 * `ogMetadata(page)` mặc định `openGraph.url = '/'`. Trang nào quên truyền
 * `path` thì thẻ preview (Zalo/Telegram/Facebook) vẫn hiện ĐÚNG tiêu đề, nên
 * không ai thấy sai bằng mắt — chỉ có share-count dồn hết về trang chủ và
 * Google gộp 5 trang thành một. Với `/r/<mã>` thì đây là mặt chia sẻ CHÍNH của
 * sản phẩm ("mở link là vào bàn"), nên hậu quả nặng nhất.
 *
 * ── Vì sao test đọc metadata THẬT, không quét source ───────────────────────
 * Bài học đợt 14: test tự viết regex quét source có thể xanh giả khi mẫu rơi
 * sai chỗ. Ở đây import thẳng object `metadata` / gọi `generateMetadata` —
 * đúng cái Next sẽ dùng.
 */

import { describe, it, expect } from 'vitest'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { metadata as boardReadonlyMeta } from '../../src/app/board/readonly/page'
import { metadata as boardMeta } from '../../src/app/board/page'
import { metadata as historyMeta } from '../../src/app/history/page'
import { metadata as howToPlayMeta } from '../../src/app/how-to-play/page'
import { metadata as joinMeta } from '../../src/app/join/page'
import { metadata as leaderboardMeta } from '../../src/app/leaderboard/page'
import { metadata as newRoomMeta } from '../../src/app/new-room/page'
import { metadata as privacyMeta } from '../../src/app/privacy/page'
import { metadata as rulesMeta } from '../../src/app/rules/page'
import { OG_PAGES } from '../../src/shared/og-meta'
import { generateMetadata as roomMetadata } from '../../src/app/r/[code]/page'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')

async function roomMeta(code: string) {
  return roomMetadata({ params: Promise.resolve({ code }), searchParams: Promise.resolve({}) })
}

/**
 * Mọi trang tĩnh — phải khai `og:url` đúng path của chính nó.
 *
 * ── Vì sao canonical chỉ có ở trang INDEXABLE ─────────────────────────────
 * `canonical` là tín hiệu "bản chính của nội dung này ở đâu". Trang bị `noindex`
 * (`/board` — trang debug; `/history` — nội dung khác nhau theo từng người dùng)
 * thì không có "bản chính", nên khai canonical là tự mâu thuẫn: Google thấy
 * vừa `noindex` vừa `canonical` trỏ về chính nó.
 *
 * `og:url` thì KHÁC: nó là địa chỉ để crawler dựng thẻ preview khi ai đó dán
 * link. Trang noindex vẫn cần `og:url` đúng (dán link vào Zalo vẫn phải hiện
 * đúng tiêu đề + đúng địa chỉ), nên mọi trang đều kiểm `og:url`.
 */
const STATIC_PAGES = [
  {
    name: 'join',
    meta: joinMeta,
    path: '/join',
    key: 'join',
    canonical: '/join',
    indexable: true,
  },
  {
    name: 'new-room',
    meta: newRoomMeta,
    path: '/new-room',
    key: 'newRoom',
    canonical: '/new-room',
    indexable: true,
  },
  {
    name: 'leaderboard',
    meta: leaderboardMeta,
    path: '/leaderboard',
    key: 'leaderboard',
    canonical: '/leaderboard',
    indexable: true,
  },
  {
    name: 'history',
    meta: historyMeta,
    path: '/history',
    key: 'history',
    canonical: null,
    indexable: false,
  },
  {
    name: 'board',
    meta: boardMeta,
    path: '/board',
    key: 'board',
    canonical: null,
    indexable: false,
  },
  {
    name: 'board/readonly',
    meta: boardReadonlyMeta,
    path: '/board/readonly',
    key: 'board',
    canonical: null,
    indexable: false,
  },
  {
    name: 'rules',
    meta: rulesMeta,
    path: '/rules',
    key: 'rules',
    canonical: '/rules',
    indexable: true,
  },
  {
    name: 'how-to-play',
    meta: howToPlayMeta,
    path: '/how-to-play',
    key: 'howToPlay',
    canonical: '/how-to-play',
    indexable: true,
  },
  {
    name: 'privacy',
    meta: privacyMeta,
    path: '/privacy',
    key: 'privacy',
    canonical: '/privacy',
    indexable: true,
  },
] as const

describe('mọi trang tĩnh: og:url là đường dẫn CỦA CHÍNH NÓ, không kế thừa "/"', () => {
  for (const { name, meta, path, key } of STATIC_PAGES) {
    it(`/${name} — og:url = ${path}`, () => {
      expect(meta.openGraph?.url).toBe(path)
    })

    it(`/${name} — title/description vẫn là của trang, không bị path ghi đè`, () => {
      expect(meta.title).toBe(OG_PAGES[key].title)
      expect(meta.description).toBe(OG_PAGES[key].description)
    })
  }
})

describe('canonical chỉ ở trang indexable', () => {
  for (const { name, meta, canonical, indexable } of STATIC_PAGES) {
    if (indexable) {
      it(`/${name} — canonical = ${String(canonical)}`, () => {
        expect(meta.alternates?.canonical).toBe(canonical)
      })
    } else {
      it(`/${name} — noindex nên KHÔNG khai canonical`, () => {
        expect(meta.alternates?.canonical).toBeUndefined()
      })
    }
  }
})

describe('/board/readonly — trang debug con KHÔNG được index (sửa 2026-12-10)', () => {
  it('noindex, nofollow', () => {
    expect(boardReadonlyMeta.robots).toMatchObject({ index: false, follow: false })
  })

  it('og:url trỏ về chính nó, không kế thừa trang chủ', () => {
    // Vì sao: không export `metadata` ⇒ Next lấy của `layout.tsx` ⇒ og:url='/'.
    // Dán link trang xem ván vào Zalo sẽ hiện thẻ preview của trang chủ.
    expect(boardReadonlyMeta.openGraph?.url).toBe('/board/readonly')
  })
})

/**
 * Guard: MỌI `page.tsx` phải tự khai metadata.
 *
 * ── Vì sao cần (sửa 2026-12-10) ────────────────────────────────────────────
 * `STATIC_PAGES` ở trên là danh sách VIẾT TAY. `/board/readonly` từng không có
 * trong đó và cũng không export `metadata` ⇒ phát ra `og:url='/'` + title trang
 * chủ và vẫn indexable. Test mang tên "mọi trang" mà chỉ kiểm 8 route cứng là
 * xanh giả đúng nghĩa. Quét thư mục là lớp chặn cho trang THÊM SAU.
 */
describe('guard — mọi page.tsx phải khai metadata riêng', () => {
  const appDir = path.join(repoRoot, 'src', 'app')

  function pageFiles(dir: string): string[] {
    const out: string[] = []
    for (const entry of readdirSync(dir)) {
      const full = path.join(dir, entry)
      if (statSync(full).isDirectory()) out.push(...pageFiles(full))
      else if (entry === 'page.tsx') out.push(full)
    }
    return out
  }

  const pages = pageFiles(appDir)

  it('tìm thấy page thật (test không xanh rỗng)', () => {
    expect(pages.length).toBeGreaterThanOrEqual(12)
    expect(pages.some((p) => p.includes('readonly'))).toBe(true)
  })

  it('không trang nào phụ thuộc metadata của layout', () => {
    const missing = pages
      .filter((file) => {
        const source = readFileSync(file, 'utf8')
        return !/export\s+const\s+metadata\s*=/.test(source)
          && !/export\s+async\s+function\s+generateMetadata/.test(source)
      })
      .map((file) => path.relative(repoRoot, file))
    expect(missing).toEqual([])
  })
})

describe('/history — trang cá nhân hoá KHÔNG được index', () => {
  it('noindex nhưng vẫn follow link ra ngoài', () => {
    // Nội dung phụ thuộc cookie người xem: crawler chỉ thấy empty state, còn
    // người thật thấy ván của mình. Index là đưa trang rỗng vào kết quả tìm và
    // để Google gộp nó với trang chủ. `follow: true` để link nội bộ còn giá trị.
    expect(historyMeta.robots).toMatchObject({ index: false, follow: true })
  })
})

describe('/r/[code] — mặt chia sẻ chính của sản phẩm', () => {
  it('og:url trỏ về chính phòng, không phải trang chủ', async () => {
    const meta = await roomMeta('123456')
    expect(meta.openGraph?.url).toBe('/r/123456')
  })

  it('noindex — mã phòng là link riêng tư, khớp robots.txt', async () => {
    const meta = await roomMeta('123456')
    expect(meta.robots).toMatchObject({ index: false, follow: false })
  })

  it('KHÔNG đặt canonical theo mã người dùng gõ', async () => {
    // `code` tới từ URL; `canonical: /r/<code>` chỉ nhắc lại chính nó, và với
    // mã sai thì thành canonical trỏ tới phòng không tồn tại. `noindex` đủ.
    const meta = await roomMeta('000000')
    expect(meta.alternates?.canonical).toBeUndefined()
  })

  it('giữ title/description riêng của trang phòng', async () => {
    const meta = await roomMeta('654321')
    expect(meta.title).toBe(OG_PAGES.room.title)
    expect(meta.openGraph?.title).toBe(OG_PAGES.room.title)
  })
})
