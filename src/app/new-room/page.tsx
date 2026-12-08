import { ogMetadata } from '../../shared/og-meta'

import { NewRoomForm } from './new-room-form'

export const metadata = {
  ...ogMetadata('newRoom', '/new-room'),
  alternates: { canonical: '/new-room' },
}

export default function NewRoomPage() {
  return (
    <main
      style={{
        minHeight: '100svh',
        margin: 0,
        padding: '20px 16px 40px',
        boxSizing: 'border-box',
        background: '#f5f3ec',
      }}
    >
      <div style={{ maxWidth: 520, margin: '0 auto', display: 'grid', gap: 20 }}>
        <header style={{ display: 'grid', gap: 6 }}>
          <h1 style={{ margin: 0, font: '700 24px/1.2 system-ui, sans-serif', color: '#1b2a22' }}>
            Tạo phòng
          </h1>
          <p style={{ margin: 0, color: '#5c6b61', font: '400 15px/1.5 system-ui, sans-serif' }}>
            Chọn luật, bấm tạo, gửi link cho bạn bè. Không cần đăng ký.
          </p>
        </header>
        <NewRoomForm />
      </div>
    </main>
  )
}
