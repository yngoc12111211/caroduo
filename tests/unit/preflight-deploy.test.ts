/**
 * Preflight `.env` production — luật phải khớp với code thật, không phải với
 * trí nhớ của người viết runbook.
 *
 * ── Vì sao test lớp này ────────────────────────────────────────────────────
 * Ba lỗi deploy đắt nhất của dự án đều nằm trong `.env`, không nằm trong code:
 * `PUBLIC_ORIGIN` còn trỏ tunnel chết, `NEXT_PUBLIC_SITE_URL` khác `DOMAIN`
 * (canonical/og:url trỏ domain khác), và password trong `DATABASE_URL` khác
 * `POSTGRES_PASSWORD` (app chết dù container db vẫn `healthy`). Script kiểm ba
 * lỗi đó phải được test bằng chính ba lỗi đó, nếu không nó chỉ là một file
 * in chữ xanh.
 */

import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import net from 'node:net'
import { fileURLToPath } from 'node:url'

import {
  checkDns,
  checkPort,
  checkWww,
  evaluateEnv,
  isPrivateIpv4,
  isPublicHostname,
  parseEnv,
  summarize,
} from '../../scripts/preflight-deploy.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const read = (name: string) => fs.readFileSync(path.join(root, name), 'utf8')

const DB_PASSWORD = 'aB3xK9mQ2pR7tY5wZ8nC4vL6sD1fG0hJ'
const COOKIE_SECRET = 'c1f4a9d2b7e3806514fa2c9d8b7e6f5a4c3b2a1908f7e6d5c4b3a29180f7e6d5c'

/** `.env` production hợp lệ tối thiểu — mọi test khác là biến thể của nó. */
const VALID_ENV = [
  'NODE_ENV=production',
  'DOMAIN=caroduo.com',
  'POSTGRES_USER=caroduo',
  `POSTGRES_PASSWORD=${DB_PASSWORD}`,
  'POSTGRES_DB=caroduo',
  `DATABASE_URL=postgresql://caroduo:${DB_PASSWORD}@db:5432/caroduo`,
  `COOKIE_HMAC_SECRET=${COOKIE_SECRET}`,
  'NEXT_PUBLIC_SITE_URL=https://caroduo.com',
  'TRUSTED_PROXY_HOPS=0',
  'ADS_PROVIDER=none',
  'ALERT_WEBHOOK_URL=https://api.telegram.org/bot123/sendMessage?chat_id=456',
].join('\n')

const failsOf = (text: string) => summarize(evaluateEnv(text).problems).fails
const warnsOf = (text: string) => summarize(evaluateEnv(text).problems).warns
const withLine = (line: string, replacement: string) =>
  VALID_ENV.replace(line, replacement)

describe('parseEnv — đọc đúng như docker compose', () => {
  it('bỏ comment, bỏ nháy, cắt comment cuối dòng', () => {
    const { values } = parseEnv(
      ['# comment', 'A=1', 'B="hai tu"', "C='ba'", 'D=giá trị # ghi chú', ''].join('\n'),
    )
    expect(values.get('A')).toBe('1')
    expect(values.get('B')).toBe('hai tu')
    expect(values.get('C')).toBe('ba')
    expect(values.get('D')).toBe('giá trị')
  })

  it('`#` GIỮA giá trị không bị cắt (mật khẩu có thể chứa #)', () => {
    const { values } = parseEnv('PASS=a#b#c')
    expect(values.get('PASS')).toBe('a#b#c')
  })

  it('khoá trùng: ghi nhận cảnh báo, giá trị CUỐI thắng (giống compose)', () => {
    const { values, duplicates } = parseEnv('DOMAIN=a.com\nDOMAIN=b.com')
    expect(values.get('DOMAIN')).toBe('b.com')
    expect(duplicates).toEqual(['DOMAIN'])
    const warns = warnsOf('DOMAIN=a.com\nDOMAIN=b.com')
    expect(warns.some((w: { key: string; message: string }) => w.key === 'DOMAIN' && w.message.includes('CUỐI'))).toBe(true)
  })
})

describe('evaluateEnv — cấu hình hợp lệ', () => {
  it('mọi luật qua hết, 0 lỗi 0 cảnh báo', () => {
    const { problems } = evaluateEnv(VALID_ENV)
    expect(problems).toEqual([])
  })

  /**
   * Test này khoá sự ĐỒNG BỘ giữa `.env.production.example` và luật preflight:
   * điền đúng placeholder trong file mẫu là phải qua. Thêm biến mới bắt buộc
   * vào script mà quên file mẫu (hoặc ngược lại) là đỏ.
   */
  it('.env.production.example + điền placeholder ⇒ 0 lỗi', () => {
    const filled = read('.env.production.example')
      .replaceAll('THAY_BANG_MAT_KHAU_MANH_32_KY_TU', DB_PASSWORD)
      .replaceAll('THAY_BANG_64_KY_TU_HEX', COOKIE_SECRET)
    expect(failsOf(filled)).toEqual([])
  })
})

describe('evaluateEnv — ba lỗi deploy đã gặp thật', () => {
  it('PUBLIC_ORIGIN còn trỏ tunnel chết ⇒ CHẶN (bug 2026-12-02)', () => {
    const fails = failsOf(
      `${VALID_ENV}\nPUBLIC_ORIGIN=https://adaptive-improvements-flag-launched.trycloudflare.com`,
    )
    const keys = fails.map((f: { key: string }) => f.key)
    expect(keys).toContain('PUBLIC_ORIGIN')
    expect(fails.some((f: { message: string }) => f.message.includes('tunnel'))).toBe(true)
  })

  it('PUBLIC_ORIGIN trùng domain thật ⇒ không lỗi', () => {
    expect(failsOf(`${VALID_ENV}\nPUBLIC_ORIGIN=https://caroduo.com`)).toEqual([])
  })

  it('NEXT_PUBLIC_SITE_URL khác DOMAIN ⇒ CHẶN (canonical trỏ sai domain)', () => {
    const fails = failsOf(withLine('NEXT_PUBLIC_SITE_URL=https://caroduo.com', 'NEXT_PUBLIC_SITE_URL=https://cu-tunnel.trycloudflare.com'))
    expect(fails.map((f: { key: string }) => f.key)).toContain('NEXT_PUBLIC_SITE_URL')
    expect(fails.some((f: { message: string }) => f.message.includes('canonical'))).toBe(true)
  })

  it('password trong DATABASE_URL khác POSTGRES_PASSWORD ⇒ CHẶN', () => {
    const fails = failsOf(
      withLine(
        `DATABASE_URL=postgresql://caroduo:${DB_PASSWORD}@db:5432/caroduo`,
        'DATABASE_URL=postgresql://caroduo:mat-khau-cu@db:5432/caroduo',
      ),
    )
    expect(fails.map((f: { key: string }) => f.key)).toContain('DATABASE_URL')
    expect(fails.some((f: { message: string }) => f.message.includes('password authentication failed'))).toBe(true)
  })

  it('DATABASE_URL trỏ localhost ⇒ CHẶN (trong container app không có Postgres)', () => {
    const fails = failsOf(
      withLine(
        `DATABASE_URL=postgresql://caroduo:${DB_PASSWORD}@db:5432/caroduo`,
        `DATABASE_URL=postgresql://caroduo:${DB_PASSWORD}@localhost:5432/caroduo`,
      ),
    )
    expect(fails.map((f: { key: string }) => f.key)).toContain('DATABASE_URL')
  })
})

describe('evaluateEnv — secret yếu/placeholder', () => {
  it('COOKIE_HMAC_SECRET còn placeholder ⇒ CHẶN', () => {
    const fails = failsOf(withLine(`COOKIE_HMAC_SECRET=${COOKIE_SECRET}`, 'COOKIE_HMAC_SECRET=THAY_BANG_64_KY_TU_HEX'))
    expect(fails.map((f: { key: string }) => f.key)).toContain('COOKIE_HMAC_SECRET')
  })

  it('COOKIE_HMAC_SECRET đúng secret DEV công khai trong repo ⇒ CHẶN', () => {
    const fails = failsOf(
      withLine(
        `COOKIE_HMAC_SECRET=${COOKIE_SECRET}`,
        'COOKIE_HMAC_SECRET=dev-secret-at-least-32-bytes-long-caroduo-2026',
      ),
    )
    expect(fails.some((f: { message: string }) => f.message.includes('giả được cookie'))).toBe(true)
  })

  it('COOKIE_HMAC_SECRET ngắn hơn 32 byte ⇒ CHẶN', () => {
    const fails = failsOf(withLine(`COOKIE_HMAC_SECRET=${COOKIE_SECRET}`, 'COOKIE_HMAC_SECRET=abc123'))
    expect(fails.map((f: { key: string }) => f.key)).toContain('COOKIE_HMAC_SECRET')
  })

  it('POSTGRES_PASSWORD quá ngắn ⇒ CHẶN', () => {
    const short = 'abc123'
    const fails = failsOf(
      VALID_ENV.replaceAll(DB_PASSWORD, short),
    )
    expect(fails.map((f: { key: string }) => f.key)).toContain('POSTGRES_PASSWORD')
  })
})

describe('evaluateEnv — DOMAIN', () => {
  it.each([
    ['có scheme', 'DOMAIN=https://caroduo.com'],
    ['có path', 'DOMAIN=caroduo.com/app'],
    ['localhost', 'DOMAIN=localhost'],
    ['IP', 'DOMAIN=203.0.113.7'],
    ['chữ HOA', 'DOMAIN=CaroDuo.com'],
    ['đuôi .local', 'DOMAIN=caroduo.local'],
  ])('DOMAIN %s ⇒ CHẶN', (_label, line) => {
    expect(failsOf(withLine('DOMAIN=caroduo.com', line)).map((f: { key: string }) => f.key)).toContain('DOMAIN')
  })

  it('thiếu DOMAIN ⇒ CHẶN với lời giải thích về cert', () => {
    const fails = failsOf(VALID_ENV.replace('DOMAIN=caroduo.com\n', ''))
    const domainFail = fails.find((f: { key: string }) => f.key === 'DOMAIN')
    expect(domainFail?.message).toContain('cert')
  })

  it('subdomain miễn phí (is-a.dev) hợp lệ', () => {
    const text = VALID_ENV.replaceAll('caroduo.com', 'caroduo.is-a.dev')
    expect(failsOf(text)).toEqual([])
  })
})

describe('evaluateEnv — rate limit + ads', () => {
  it('TRUSTED_PROXY_HOPS không phải số ⇒ CHẶN', () => {
    expect(failsOf(withLine('TRUSTED_PROXY_HOPS=0', 'TRUSTED_PROXY_HOPS=hai'))).toHaveLength(1)
  })

  it('TRUSTED_PROXY_HOPS > 8 ⇒ CHẶN (code kẹp nhưng đừng trông vào)', () => {
    expect(failsOf(withLine('TRUSTED_PROXY_HOPS=0', 'TRUSTED_PROXY_HOPS=12'))).toHaveLength(1)
  })

  it('ADS_PROVIDER=demo trên production ⇒ CHẶN (reward không có SSV)', () => {
    const fails = failsOf(withLine('ADS_PROVIDER=none', 'ADS_PROVIDER=demo'))
    expect(fails.some((f: { message: string }) => f.message.includes('SSV'))).toBe(true)
  })

  it('ADS_PROVIDER=demo + ADS_ALLOW_DEMO_IN_PROD=true ⇒ cho qua (đúng code)', () => {
    expect(failsOf(withLine('ADS_PROVIDER=none', 'ADS_PROVIDER=demo\nADS_ALLOW_DEMO_IN_PROD=true'))).toEqual([])
  })

  it('ADS_PROVIDER=gam thiếu 3 biến ⇒ CHẶN cả 3', () => {
    const keys = failsOf(withLine('ADS_PROVIDER=none', 'ADS_PROVIDER=gam')).map((f: { key: string }) => f.key)
    expect(keys).toEqual(expect.arrayContaining(['AD_SSV_SECRET', 'AD_SSV_AD_UNIT']))
  })

  it('AD_SSV_SECRET ngắn hơn 32 byte ⇒ CHẶN', () => {
    const text = withLine(
      'ADS_PROVIDER=none',
      ['ADS_PROVIDER=gam', 'AD_SSV_SECRET=ngan', 'AD_SSV_AD_UNIT=/123/caroduo', 'AD_GAM_NETWORK_CODE=123'].join('\n'),
    )
    expect(failsOf(text).map((f: { key: string }) => f.key)).toContain('AD_SSV_SECRET')
  })
})

describe('ngưỡng trong script phải khớp hằng số trong code', () => {
  it('MIN_SECRET_BYTES = 32 như src/server/session.ts', () => {
    expect(read('src/server/session.ts')).toContain('const MIN_SECRET_BYTES = 32')
  })

  it('MIN_SSV_SECRET_BYTES = 32 như src/server/ads/config.ts', () => {
    expect(read('src/server/ads/config.ts')).toContain('const MIN_SSV_SECRET_BYTES = 32')
  })
})

describe('isPublicHostname', () => {
  it.each([
    ['caroduo.com', true],
    ['caroduo.is-a.dev', true],
    ['localhost', false],
    ['127.0.0.1', false],
    ['203.0.113.7', false],
    ['caroduo.local', false],
    ['no-dot', false],
    ['-dau-gach.com', false],
    ['duoi-gach-.com', false],
  ])('%s ⇒ %s', (host, expected) => {
    expect(isPublicHostname(host)).toBe(expected)
  })
})

describe('isPrivateIpv4', () => {
  it.each([
    ['10.1.2.3', '10.0.0.0/8'],
    ['172.16.0.1', '172.16.0.0/12'],
    ['172.31.255.255', '172.16.0.0/12'],
    ['192.168.1.1', '192.168.0.0/16'],
    ['127.0.0.1', '127.0.0.0/8'],
    ['169.254.1.1', '169.254.0.0/16'],
  ])('%s thuộc %s', (ip, range) => {
    expect(isPrivateIpv4(ip)).toBe(range)
  })

  it.each(['172.15.0.1', '172.32.0.1', '8.8.8.8', '203.0.113.7'])('%s là IP công khai', (ip) => {
    expect(isPrivateIpv4(ip)).toBeNull()
  })
})

describe('checkDns — bản ghi A phải trỏ IP công khai', () => {
  it('resolve ra IP công khai ⇒ không lỗi', async () => {
    const problems = await checkDns('caroduo.com', { resolve4: async () => ['203.0.113.7'] })
    expect(problems).toEqual([])
  })

  it('resolve lỗi ⇒ CHẶN kèm mã lỗi và lời nhắc thứ tự DNS-trước-compose', async () => {
    const boom = Object.assign(new Error('nope'), { code: 'ENOTFOUND' })
    const problems = await checkDns('caroduo.com', {
      resolve4: async () => {
        throw boom
      },
    })
    expect(problems).toHaveLength(1)
    expect(problems[0]?.message).toContain('ENOTFOUND')
    expect(problems[0]?.message).toContain('Let')
  })

  it('trỏ IP riêng ⇒ CHẶN (Let\'s Encrypt không cấp cert)', async () => {
    const problems = await checkDns('caroduo.com', { resolve4: async () => ['192.168.1.5'] })
    expect(problems[0]?.message).toContain('192.168.0.0/16')
  })

  it('--expect-ip không khớp ⇒ CHẶN', async () => {
    const problems = await checkDns('caroduo.com', {
      resolve4: async () => ['203.0.113.7'],
      expectIp: '198.51.100.9',
    })
    expect(problems).toHaveLength(1)
    expect(problems[0]?.message).toContain('198.51.100.9')
  })

  it('--expect-ip khớp ⇒ không lỗi', async () => {
    const problems = await checkDns('caroduo.com', {
      resolve4: async () => ['198.51.100.9'],
      expectIp: '198.51.100.9',
    })
    expect(problems).toEqual([])
  })
})

describe('checkWww — www có DNS nhưng Caddy không phục vụ', () => {
  it('www resolve được ⇒ CẢNH BÁO (không chặn)', async () => {
    const problems = await checkWww('caroduo.com', { resolve4: async () => ['203.0.113.7'] })
    expect(problems).toHaveLength(1)
    expect(problems[0]?.level).toBe('warn')
    expect(problems[0]?.message).toContain('www.caroduo.com')
  })

  it('www không có bản ghi ⇒ không cảnh báo', async () => {
    const problems = await checkWww('caroduo.com', {
      resolve4: async () => {
        throw Object.assign(new Error('ENOTFOUND'), { code: 'ENOTFOUND' })
      },
    })
    expect(problems).toEqual([])
  })
})

describe('checkPort — cổng đang bị chiếm', () => {
  it('phát hiện cổng có người nghe, và im khi đã đóng', async () => {
    const server = net.createServer()
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
    const address = server.address()
    if (address === null || typeof address === 'string') throw new Error('không lấy được port')
    const port = address.port

    expect(await checkPort(port)).toBe(true)
    await new Promise<void>((resolve) => server.close(() => resolve()))
    expect(await checkPort(port)).toBe(false)
  })
})

describe('file mẫu chưa điền — phải bị chặn đúng hai chỗ', () => {
  it('placeholder duy nhất còn lại là COOKIE_HMAC_SECRET + POSTGRES_PASSWORD', () => {
    const keys = failsOf(read('.env.production.example')).map((f: { key: string }) => f.key)
    expect(keys.sort()).toEqual(['COOKIE_HMAC_SECRET', 'POSTGRES_PASSWORD'])
  })
})

/**
 * "Export không có consumer là tính năng chưa nối dây" — script preflight chỉ có
 * giá trị nếu người deploy THẬT SỰ gọi nó. Test khoá đường gọi trong
 * `package.json` + runbook, để không ai xoá một trong hai mà không biết.
 */
describe('preflight có đường gọi thật', () => {
  it('package.json có script `preflight` trỏ đúng file', () => {
    const pkg = JSON.parse(read('package.json')) as { scripts: Record<string, string> }
    expect(pkg.scripts.preflight).toBe('node scripts/preflight-deploy.mjs')
  })

  it('runbook deploy.md gọi preflight TRƯỚC mục build', () => {
    const doc = read('docs/deploy.md')
    const preflightAt = doc.indexOf('scripts/preflight-deploy.mjs')
    expect(preflightAt).toBeGreaterThan(-1)
    const buildSectionAt = doc.indexOf('## 3. Build + migrate')
    expect(buildSectionAt).toBeGreaterThan(-1)
    expect(preflightAt).toBeLessThan(buildSectionAt)
  })
})
