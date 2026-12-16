/**
 * Trang xem thử bàn cờ — công cụ kiểm bằng mắt + kiểm tương tác cho story 2-1/2-2.
 *
 * Không phải màn hình sản phẩm: story 3-x sẽ thay bằng route phòng chơi thật.
 *
 * ── Vì sao `noindex` (sửa 2026-12-09) ───────────────────────────────────────
 * Trang này KHÔNG có trong `sitemap`, nhưng `/rules` có link "Xem thử bàn cờ"
 * trỏ tới ⇒ Google vẫn bò vào được qua link nội bộ rồi index một trang debug
 * (có nút "Giả lập bỏ ván"). Người tìm "luật caro" gặp trang này thay vì trang
 * luật. Chặn ở tầng metadata là đúng: `robots.txt` không chặn `/board` vì đó
 * là route thật, và `/board/readonly` vẫn cần cho kiểm bằng mắt.
 */

import { InteractivePreview } from './interactive-preview'
import { tapLink } from '../../client/ui/tap'
import { ogMetadata } from '../../shared/og-meta'

export const metadata = {
  ...ogMetadata('board', '/board'),
  robots: { index: false, follow: false },
}

export default function BoardPreviewPage() {
  return (
    <main
      style={{
        minHeight: '100svh',
        margin: 0,
        padding: '12px',
        boxSizing: 'border-box',
        background: '#f3efe6',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
      }}
    >
      <header style={{ font: '600 15px/1.4 system-ui, sans-serif', color: '#3d352a' }}>
        Xem thử bàn cờ — 15×15, nước cuối được khoanh đỏ, có thể đặt quân
      </header>
      {/* Link riêng dòng: link nằm giữa câu cao 20px, khó chạm trên điện thoại. */}
      <a href="/board/readonly" style={{ ...tapLink, color: '#1f7a3d' }}>
        Xem chế độ chỉ đọc →
      </a>

      <InteractivePreview />
    </main>
  )
}
