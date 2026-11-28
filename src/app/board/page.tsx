import { InteractivePreview } from './interactive-preview'
import { ogMetadata } from '../../shared/og-meta'

export const metadata = ogMetadata('board')

/**
 * Trang xem thử bàn cờ — công cụ kiểm bằng mắt + kiểm tương tác cho story 2-1/2-2.
 *
 * Không phải màn hình sản phẩm: story 3-x sẽ thay bằng route phòng chơi thật.
 */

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
        {' · '}
        <a href="/board/readonly" style={{ color: '#1f7a3d' }}>Xem chế độ chỉ đọc</a>
      </header>

      <InteractivePreview />
    </main>
  )
}
