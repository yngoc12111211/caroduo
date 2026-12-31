import type { Metadata, Viewport } from 'next'

import './globals.css'
import { ErrorReporter } from '../client/errors/ErrorReporter'
import { MusicToggle } from '../client/music/MusicToggle'
import { ogMetadata } from '../shared/og-meta'

// Mỗi trang export metadata riêng — đây là fallback cho route chưa khai báo.
// PWA: manifest + icon PNG gắn ở gốc để mọi trang đều cài được lên màn hình
// chính (không cần service worker; `public/manifest.webmanifest` là file tĩnh).
export const metadata: Metadata = {
  ...ogMetadata('home'),
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    title: 'CaroDuo',
    statusBarStyle: 'default',
  },
  icons: {
    icon: [
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [
      { url: '/icons/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
    ],
  },
}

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
