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
 */
export const SITE_URL =
  process.env.PUBLIC_ORIGIN ??
  process.env.NEXT_PUBLIC_SITE_URL ??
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

/** Metadata đầy đủ cho một trang — test được mà không cần Next runtime. */
export function ogMetadata(page: OgPageKey): Metadata {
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
      url: '/',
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
