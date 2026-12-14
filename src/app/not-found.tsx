import Link from 'next/link'

/**
 * 404 toàn cục — tiếng Việt, có đường về (sửa 2026-12-15).
 *
 * ── Vì sao trước đây chỉ có `r/[code]/not-found.tsx` ───────────────────────
 * Trang phòng có 404 tiếng Việt từ F-04 AC3, nhưng `/replay/<mã>` (và mọi URL
 * không khớp route) rơi về trang mặc định của Next: "404 · This page could not
 * be found." — không có tiếng Việt, không có link nào để bấm. Người dùng mở lại
 * link xem ván cũ đã bị xoá là gặp đúng trang đó, không biết đi đâu tiếp.
 *
 * Root `not-found.tsx` phục vụ MỌI nhánh còn lại (Next 13.3+), trong khi
 * `r/[code]/not-found.tsx` vẫn thắng cho mã phòng sai vì gần segment hơn.
 *
 * Next tự chèn `<meta name="robots" content="noindex">` cho trang 404 ⇒ không
 * cần khai `robots` ở đây.
 */

export const metadata = {
  title: 'Không tìm thấy trang — CaroDuo',
  description: 'Link có thể đã hết hạn, bị xoá, hoặc gõ sai.',
}

const linkStyle: React.CSSProperties = {
  color: '#1f7a3d',
  font: '600 16px/1.4 system-ui, sans-serif',
  // Vùng chạm ≥ 44px cho ngón tay, không chỉ vùng chữ.
  display: 'inline-flex',
  alignItems: 'center',
  minHeight: 44,
}

export default function NotFound() {
  return (
    <main
      style={{
        minHeight: '100svh',
        display: 'grid',
        placeItems: 'center',
        padding: 20,
        boxSizing: 'border-box',
        background: '#f5f3ec',
      }}
    >
      <div style={{ display: 'grid', gap: 14, maxWidth: 420, textAlign: 'center' }}>
        <h1 style={{ margin: 0, font: '700 22px/1.3 system-ui, sans-serif', color: '#1b2a22' }}>
          Không tìm thấy trang
        </h1>
        <p style={{ margin: 0, color: '#5c6b61', font: '400 15px/1.5 system-ui, sans-serif' }}>
          Link có thể đã hết hạn, bị xoá, hoặc gõ sai. Bạn vẫn chơi được ngay — chọn một
          đường dưới đây.
        </p>
        <Link href="/" style={{ ...linkStyle, justifyContent: 'center' }}>
          Về trang chủ →
        </Link>
        <div
          style={{
            display: 'grid',
            gap: 4,
            // Các link khác nhau về bề rộng (chữ khác nhau) nên canh giữa từng
            // cái thay vì để chúng so le theo `textAlign` của khối cha.
            justifyItems: 'center',
          }}
        >
          <Link href="/join" style={linkStyle}>
            Nhập mã phòng →
          </Link>
          <Link href="/new-room" style={linkStyle}>
            Tạo phòng mới →
          </Link>
          <Link href="/how-to-play" style={linkStyle}>
            Cách chơi →
          </Link>
        </div>
      </div>
    </main>
  )
}
