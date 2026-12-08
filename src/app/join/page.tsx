import { ogMetadata } from '../../shared/og-meta'

import { JoinForm } from './join-form'

export const metadata = {
  ...ogMetadata('join', '/join'),
  alternates: { canonical: '/join' },
}

export default function JoinPage() {
  return (
    <main
      style={{
        minHeight: '100svh',
        margin: 0,
        padding: '24px 16px 40px',
        boxSizing: 'border-box',
        background: '#f5f3ec',
      }}
    >
      <div style={{ maxWidth: 420, margin: '0 auto', display: 'grid', gap: 20 }}>
        <header style={{ display: 'grid', gap: 6 }}>
          <h1 style={{ margin: 0, font: '700 24px/1.2 system-ui, sans-serif', color: '#1b2a22' }}>
            Vào phòng
          </h1>
          <p style={{ margin: 0, color: '#5c6b61', font: '400 15px/1.5 system-ui, sans-serif' }}>
            Nhập mã 6 số bạn bè vừa gửi. Không cần đăng ký.
          </p>
        </header>
        <JoinForm />
      </div>
    </main>
  )
}
