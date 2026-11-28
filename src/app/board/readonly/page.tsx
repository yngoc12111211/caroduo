import { ReadonlyPreview } from '../readonly-preview'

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
