import { ReadonlyPreview } from '../readonly-preview'
import { ogMetadata } from '../../../shared/og-meta'

/**
 * ── Vì sao trang này cũng cần metadata riêng (sửa 2026-12-10) ───────────────
 * Không export `metadata` ⇒ Next kế thừa `layout.tsx`, tức là trang debug này
 * phát ra `og:url = '/'` + title trang chủ ("CaroDuo — cờ caro online bằng
 * link"), VÀ không có `robots` nào ⇒ mặc định INDEXABLE. Đúng lớp lỗi đợt 17
 * (`og:url` trỏ về trang chủ + trang debug lọt vào kết quả tìm) nhưng `/board`
 * đã sửa còn trang con thì bị bỏ sót — vì `/board/readonly` không nằm trong
 * danh sách "mọi trang" của `page-metadata.test.ts`.
 *
 * `robots.txt` không chặn `/board/...` (đó là route thật, và `/board` được
 * link từ `/rules`), nên chặn ở metadata là lớp duy nhất đúng.
 */
export const metadata = {
  ...ogMetadata('board', '/board/readonly'),
  robots: { index: false, follow: false },
}

/** Trang xem ván — chế độ readonly nhận GameState từ server (story 2-5). */
export default function ReadonlyBoardPage() {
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
        Xem ván — bàn chỉ đọc, state do server gửi xuống
      </header>

      <ReadonlyPreview />
    </main>
  )
}
