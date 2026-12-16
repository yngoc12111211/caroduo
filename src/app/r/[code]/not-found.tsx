import Link from 'next/link'

import { tapLink } from '../../../client/ui/tap'

/** F-04 AC3 — 404 tiếng Việt, không để Next trả trang mặc định. */
export default function RoomNotFound() {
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
          Không tìm thấy phòng
        </h1>
        <p style={{ margin: 0, color: '#5c6b61', font: '400 15px/1.5 system-ui, sans-serif' }}>
          Mã phòng không đúng hoặc phòng đã bị xóa. Kiểm tra lại link, hoặc nhập mã khác.
        </p>
        <Link
          href="/join"
          style={{ ...tapLink, color: '#1f7a3d', font: '600 16px/1.4 system-ui, sans-serif' }}
        >
          Nhập mã phòng →
        </Link>
        <Link
          href="/new-room"
          style={{ ...tapLink, color: '#1f7a3d', font: '600 16px/1.4 system-ui, sans-serif' }}
        >
          Tạo phòng mới →
        </Link>
      </div>
    </main>
  )
}
