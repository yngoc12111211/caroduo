import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // Bắt buộc cho Docker: sinh ra .next/standalone/server.js chạy độc lập
  // mà không cần toàn bộ node_modules.
  output: 'standalone',

  // Không lộ header "X-Powered-By: Next.js" ra production.
  poweredByHeader: false,

  // Bật strict mode của React để phát hiện side-effect sai trong dev.
  reactStrictMode: true,
}

export default nextConfig
