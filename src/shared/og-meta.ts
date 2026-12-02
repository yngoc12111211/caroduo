/**
 * OG metadata tĩnh — story 3-5. Dùng chung cho mọi trang, KHÔNG query DB.
 *
 * Ảnh `public/og-cover.png` là một ảnh brand cho mọi phòng (D1). Không sinh
 * ảnh theo mã — B2 domain chưa mua, crawler tốn tài nguyên, và không lộ
 * trạng thái ván qua preview.
 */

import type { Metadata } from 'next'

/**
 * Origin tuyệt đối dùng cho canonical/OG/sitemap.
 *
 * `PUBLIC_ORIGIN` thắng `NEXT_PUBLIC_SITE_URL`: khi chạy sau proxy ghi đè Host
 * (tunnel/PaaS) người vận hành chỉ cần khai MỘT biến, và link chia sẻ lẫn thẻ
 * preview đều trỏ đúng host — tránh cảnh `og:url = https://localhost` khiến
 * crawler preview link mời thành localhost (bug gặp 2026-12-01).
 *
 * ── Vì sao phải lọc chuỗi RỖNG (sửa 2026-12-02) ────────────────────────────
 * `docker compose` truyền build arg dạng `PUBLIC_ORIGIN: ${PUBLIC_ORIGIN:-}` —
 * biến chưa đặt thì nó thành **chuỗi rỗng**, không phải "không tồn tại". Mà
 * `'' ?? x` trả về `''` (toán tử `??` chỉ nhảy qua null/undefined). Kết quả là
 * `SITE_URL = ''` ⇒ `new URL('')` ném lỗi giữa lúc `next build` ⇒ build đỏ với
 * thông báo không liên quan gì tới nguyên nhân thật.
 *
 * Đây đúng kiểu lỗi chỉ xuất hiện khi có người cấu hình nửa vời — tức là đúng
 * lúc đang gấp rưỡi để đổi domain. Lọc rỗng ở đây thì mọi nguồn đều an toàn.
 */
function firstNonEmpty(...values: Array<string | undefined>): string | undefined {
  for (const value of values) {
    const trimmed = value?.trim()
    if (trimmed !== undefined && trimmed !== '') return trimmed.replace(/\/+$/, '')
  }
  return undefined
}

export const SITE_URL =
  firstNonEmpty(process.env.PUBLIC_ORIGIN, process.env.NEXT_PUBLIC_SITE_URL) ??
  'https://caroduo.com'
export const OG_IMAGE = '/og-cover.png'
export const OG_IMAGE_WIDTH = 1200
export const OG_IMAGE_HEIGHT = 630

export interface OgPage {
  readonly title: string
  readonly description: string
}

export const OG_PAGES = {
  home: {
    title: 'CaroDuo — cờ caro online bằng link',
    description: 'Chơi caro đúng luật Việt Nam — mở link là chơi, không cần tải app.',
  },
  room: {
    title: 'Vào phòng CaroDuo',
    description: 'Bạn bè vừa mời bạn chơi caro. Mở link là vào bàn — không cần đăng ký.',
  },
  join: {
    title: 'Nhập mã phòng — CaroDuo',
    description: 'Có mã 6 số? Vào thẳng bàn caro của bạn bè.',
  },
  newRoom: {
    title: 'Tạo phòng — CaroDuo',
    description: 'Tạo phòng caro riêng, lấy mã 6 số và link mời bạn bè.',
  },
  board: {
    title: 'Xem thử bàn cờ — CaroDuo',
    description: 'Bàn caro 15×15, xem thử trước khi chơi.',
  },
  history: {
    title: 'Lịch sử ván — CaroDuo',
    description: 'Xem lại các ván caro đã chơi, kể cả ván với AI.',
  },
  leaderboard: {
    title: 'Xếp hạng tuần — CaroDuo',
    description: 'Top 50 người chơi caro theo số ván thắng mỗi tuần.',
  },
  howToPlay: {
    title: 'Cách chơi caro — hướng dẫn từng bước | CaroDuo',
    description:
      'Cách vào bàn trong 10 giây, cách đi một nước trên điện thoại (chạm 2 lần) và máy tính, khi nào thắng theo luật caro Việt Nam, và chuyện gì xảy ra khi mất mạng.',
  },
  rules: {
    title: 'Luật chơi caro Việt Nam — CaroDuo',
    description:
      'Luật caro Việt Nam đầy đủ R1–R8: chặn hai đầu không thắng, 6 quân xét theo đoạn 5, kèm so sánh với Standard, Free-style và Renju.',
  },
  replay: {
    title: 'Xem lại ván caro — CaroDuo',
    description: 'Phát lại từng nước của ván đã kết thúc, tua tới nước bất kỳ, xem nước thắng được đánh dấu.',
  },
  privacy: {
    title: 'Quyền riêng tư — CaroDuo',
    description: 'CaroDuo chỉ dùng cookie ẩn danh để giữ ván của bạn. Không đăng ký, không bán dữ liệu, xoá trong một chạm.',
  },
} as const satisfies Record<string, OgPage>

export type OgPageKey = keyof typeof OG_PAGES

/**
 * Metadata đầy đủ cho một trang — test được mà không cần Next runtime.
 *
 * ── Vì sao có tham số `path` ───────────────────────────────────────────────
 * Trước 2026-12-02 hàm này luôn đặt `openGraph.url = '/'` cho MỌI trang. Hệ quả
 * đo được trên bản build thật: `/rules`, `/how-to-play`, `/privacy` đều phát ra
 * `<meta property="og:url" content="https://caroduo.com">` — tức là dán link
 * hướng dẫn vào Zalo/Telegram/Facebook thì crawler coi link đó LÀ TRANG CHỦ.
 * Preview vẫn có tiêu đề đúng (og:title riêng) nên lỗi không nhìn thấy bằng mắt,
 * nhưng thẻ preview trỏ sai địa chỉ và share-count dồn hết về `/`.
 *
 * `path` là đường dẫn TƯƠNG ĐỐI, Next ghép với `metadataBase` để ra URL tuyệt
 * đối. Truyền tương đối (không phải `${SITE_URL}/rules`) để một chỗ duy nhất
 * quyết định origin — đổi domain không phải sửa từng trang.
 */
export function ogMetadata(page: OgPageKey, path = '/'): Metadata {
  const info = OG_PAGES[page]
  return {
    title: info.title,
    description: info.description,
    metadataBase: new URL(SITE_URL),
    openGraph: {
      type: 'website',
      siteName: 'CaroDuo',
      title: info.title,
      description: info.description,
      url: path,
      images: [
        {
          url: OG_IMAGE,
          width: OG_IMAGE_WIDTH,
          height: OG_IMAGE_HEIGHT,
          alt: 'CaroDuo — bàn cờ caro online',
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: info.title,
      description: info.description,
      images: [OG_IMAGE],
    },
  }
}
