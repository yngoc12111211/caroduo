import type { Viewport } from 'next'

import { ErrorReporter } from '../client/errors/ErrorReporter'
import { MusicToggle } from '../client/music/MusicToggle'
import { ogMetadata } from '../shared/og-meta'

// Mỗi trang export metadata riêng — đây là fallback cho route chưa khai báo.
export const metadata = ogMetadata('home')

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#f5f3ec',
}

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="vi">
      <body>
        <ErrorReporter />
        {children}
        <MusicToggle />
      </body>
    </html>
  )
}
