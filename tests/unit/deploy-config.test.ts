/**
 * Story 7-6 AC1 — Caddyfile.prod + compose overlay phải đúng trước khi lên VPS.
 *
 * Đây là class lỗi tốn tiền nhất: `tls internal` lọt vào prod ⇒ cert tự ký ⇒
 * người chơi thấy cảnh báo bảo mật ngay trang đầu. Test khoá bằng text, không
 * cần Docker (ENV1 chưa cài Docker).
 */

import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import YAML from 'yaml'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const read = (name: string) => fs.readFileSync(path.join(root, name), 'utf8')
/** Bỏ comment (# ...) — comment giải thích có nhắc `tls internal`/domain mẫu. */
const directives = (text: string) =>
  text
    .split(/\r?\n/)
    .filter((line) => !line.trimStart().startsWith('#'))
    .join('\n')
/** Directive đầu tiên (bỏ comment, bỏ dòng trống). */
const firstDirective = (text: string) =>
  directives(text).split(/\r?\n/).find((line) => line.trim() !== '') ?? ''

const devCaddy = directives(read('Caddyfile'))
const prodCaddy = directives(read('Caddyfile.prod'))
const base = YAML.parse(read('docker-compose.yml')) as {
  services: Record<string, { image?: string; volumes?: string[]; healthcheck?: unknown }>
  volumes: Record<string, unknown>
}
const prod = YAML.parse(read('docker-compose.prod.yml')) as {
  services: Record<string, { healthcheck?: { test?: unknown }; volumes?: string[]; environment?: Record<string, string>; depends_on?: unknown }>
  volumes: Record<string, unknown>
}

describe('AC1 — Caddyfile.prod', () => {
  it('dùng {$DOMAIN}, KHÔNG hard-code domain', () => {
    expect(prodCaddy).toContain('{$DOMAIN}')
    expect(prodCaddy).not.toContain('caroduo.com')
    expect(firstDirective(prodCaddy)).toContain('{$DOMAIN}')
  })

  it('KHÔNG có `tls internal` — prod dùng Let\'s Encrypt thật', () => {
    expect(prodCaddy).not.toMatch(/tls\s+internal/)
    // Chỉ file DEV mới được phép có.
    expect(devCaddy).toContain('tls internal')
  })

  it('có HSTS + 3 security header cơ bản', () => {
    expect(prodCaddy).toContain('Strict-Transport-Security "max-age=31536000')
    expect(prodCaddy).toContain('X-Content-Type-Options "nosniff"')
    expect(prodCaddy).toContain('X-Frame-Options "DENY"')
    expect(prodCaddy).toContain('Referrer-Policy')
  })

  it('⚠️ KHÔNG bật preload khi chưa chắc HTTPS vĩnh viễn', () => {
    expect(prodCaddy).not.toContain('preload')
  })

  it('chặn file ẩn / backup', () => {
    expect(prodCaddy).toMatch(/hidden path/)
    expect(prodCaddy).toContain('*.dump')
    expect(prodCaddy).toContain('*.sql')
  })

  it('WS route ĐỨNG TRƯỚC handle mặc định', () => {
    const ws = prodCaddy.indexOf('handle /ws*')
    const fallback = prodCaddy.indexOf('\thandle {')
    expect(ws).toBeGreaterThan(-1)
    expect(fallback).toBeGreaterThan(ws)
  })

  it('có encode zstd gzip', () => {
    expect(prodCaddy).toContain('encode zstd gzip')
  })
})

describe('AC1 — compose overlay', () => {
  it('base compose có đủ service, prod mount Caddyfile.prod', () => {
    // Có thêm service `migrate` (profile tools, chạy một lần) ngoài 4 service thường trực.
    for (const name of ['app', 'caddy', 'db', 'ws', 'migrate']) {
      expect(base.services).toHaveProperty(name)
    }
    const volumes = (prod.services.caddy?.volumes ?? []) as string[]
    expect(volumes.some((v) => v.includes('Caddyfile.prod'))).toBe(true)
    expect(volumes.some((v) => v.includes('caddy_data'))).toBe(true)
    // Mount cuối cùng vào /etc/caddy/Caddyfile PHẢI là file prod, không phải dev.
    const mounted = volumes.filter((v) => v.includes('/etc/caddy/Caddyfile'))
    expect(mounted).toHaveLength(1)
    expect(mounted[0]).toContain('Caddyfile.prod')
  })

  it('prod đặt DOMAIN bắt buộc (fail sớm nếu quên)', () => {
    expect(prod.services.caddy?.environment?.DOMAIN).toContain('DOMAIN bắt buộc')
  })

  it('Caddy đợi app + ws healthy (không proxy vào container chưa sẵn)', () => {
    expect(JSON.stringify(prod.services.caddy?.depends_on)).toContain('service_healthy')
  })

  it('app có healthcheck gọi /health', () => {
    const test = JSON.stringify(prod.services.app?.healthcheck?.test)
    expect(test).toContain('/health')
    expect(test).toContain('status===200')
  })

  it('volumes caddy_data + caddy_config tồn tại (cert không mất khi restart)', () => {
    expect(prod.volumes).toHaveProperty('caddy_data')
    expect(prod.volumes).toHaveProperty('caddy_config')
  })
})

describe('AC1 — env production example', () => {
  const env = read('.env.production.example')

  it('có đủ biến cần thiết cho prod', () => {
    for (const key of [
      'DOMAIN=',
      'POSTGRES_PASSWORD=',
      'DATABASE_URL=',
      'COOKIE_HMAC_SECRET=',
      'NEXT_PUBLIC_SITE_URL=',
    ]) {
      expect(env).toContain(key)
    }
  })

  it('URL site dùng https://', () => {
    expect(env).toContain('NEXT_PUBLIC_SITE_URL=https://')
  })

  /**
   * KHÔNG khai `NEXT_PUBLIC_WS_URL`.
   *
   * Bản cũ khoá sự tồn tại của biến này — tức test KHOÁ MỘT BIẾN CHẾT. Client
   * luôn tự suy `wss://<window.location.host>/ws` (`LiveRoom.tsx` → `wsUrl()`,
   * `quick-play.ts` → `wsUrl()`), Caddy route `/ws*` cùng domain, và KHÔNG file
   * TS/MJS nào đọc biến này (kiểm bằng grep toàn repo 2026-12-05).
   *
   * Biến chết trong file mẫu không vô hại: runbook bảo người deploy điền nó, nên
   * khi WS có sự cố họ đi sửa biến đó thay vì nhìn đúng chỗ. Test này chặn nó
   * quay lại cho tới khi CÓ code thật đọc nó.
   */
  it('không khai biến WS URL chết (code tự suy từ window.location)', () => {
    expect(env).not.toContain('NEXT_PUBLIC_WS_URL')
  })

  it('KHÔNG chứa secret thật (chỉ placeholder)', () => {
    expect(env).toMatch(/THAY_BANG/)
    expect(env).not.toContain('doi_mat_khau_nay')
  })
})
