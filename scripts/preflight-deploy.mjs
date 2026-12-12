#!/usr/bin/env node
/**
 * preflight-deploy.mjs — kiểm `.env` production TRƯỚC khi build/up trên VPS.
 *
 *   node scripts/preflight-deploy.mjs                 # đọc .env + kiểm DNS
 *   node scripts/preflight-deploy.mjs --env .env.prod
 *   node scripts/preflight-deploy.mjs --expect-ip 203.0.113.7
 *   node scripts/preflight-deploy.mjs --skip-dns --skip-ports   # kiểm offline
 *
 * Exit 0 = không có lỗi chặn deploy (cảnh báo vẫn có thể còn).
 * Exit 1 = có ít nhất một lỗi chặn. Exit 2 = sai cách dùng.
 *
 * ── Vì sao cần script này ──────────────────────────────────────────────────
 * Ba lỗi deploy đắt nhất của dự án đều KHÔNG phải lỗi code, và đều nằm trong
 * `.env`:
 *
 *   1. `PUBLIC_ORIGIN` còn trỏ tunnel đã chết ⇒ mọi link mời bạn bè trỏ vào
 *      host không tồn tại (đúng bug này đang nằm trong `.env` dev).
 *   2. `NEXT_PUBLIC_SITE_URL` khác `DOMAIN` ⇒ canonical/og:url/sitemap trỏ một
 *      domain khác domain đang phục vụ. Trang vẫn 200, test vẫn xanh, Google
 *      index nhầm. Origin được NƯỚNG lúc build nên sửa `.env` mà không build
 *      lại thì không có tác dụng.
 *   3. Đổi `POSTGRES_PASSWORD` mà quên password trong `DATABASE_URL` ⇒ app chết
 *      ngay khi start với `password authentication failed`, trong khi container
 *      `db` vẫn `healthy`. Nhìn logs db thì không thấy gì.
 *
 * Kiểm bằng mắt 15 dòng `.env` là việc con người làm sai; script thì không.
 *
 * ── Vì sao tách khỏi các file E2E ──────────────────────────────────────────
 * Chạy TRƯỚC khi có server để gọi vào (chưa build, chưa up). Đây là kiểm cấu
 * hình + DNS, không phải kiểm hành vi HTTP.
 */

import fs from 'node:fs'
import path from 'node:path'
import net from 'node:net'
import dns from 'node:dns/promises'

/** Secret cookie tối thiểu 32 byte — khớp `COOKIE_HMAC_SECRET` trong `src/server/session.ts`. */
export const MIN_SECRET_BYTES = 32
/** SSV secret tối thiểu — khớp `MIN_SSV_SECRET_BYTES` trong `src/shared/ads-config.ts` (có test parity). */
export const MIN_SSV_SECRET_BYTES = 32
/** Secret dev trong README/verify — copy lên production là lỗ hổng. */
export const DEV_COOKIE_SECRET = 'dev-secret-at-least-32-bytes-long-caroduo-2026'
/** Dưới ngưỡng này Postgres 16 vẫn chạy nhưng một mật khẩu 16 ký tự là mức tối thiểu. */
export const MIN_DB_PASSWORD_CHARS = 16
/** Đĩa còn dưới mức này thì build Next.js + Docker có thể hết chỗ giữa chừng. */
export const MIN_FREE_DISK_BYTES = 5 * 1024 * 1024 * 1024

const PLACEHOLDER_MARKERS = ['THAY_BANG', 'CHANGE_ME', 'changeme', '<', 'xxx']
const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '0.0.0.0', '[::1]', '::1'])

/**
 * Parse `.env` kiểu docker compose: `KEY=VALUE`, bỏ comment/blank, bỏ nháy bao
 * ngoài, giá trị ĐẦU tiên giữ nguyên vị trí nhưng giá trị CUỐI thắng (compose
 * cũng vậy — chốt lại để script và compose không đọc ra hai cấu hình khác nhau).
 */
export function parseEnv(text) {
  const values = new Map()
  const duplicates = []
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim()
    if (line === '' || line.startsWith('#')) continue
    const eq = line.indexOf('=')
    if (eq <= 0) continue
    const key = line.slice(0, eq).trim()
    let value = line.slice(eq + 1).trim()
    if (
      (value.startsWith('"') && value.endsWith('"') && value.length > 1) ||
      (value.startsWith("'") && value.endsWith("'") && value.length > 1)
    ) {
      value = value.slice(1, -1)
    }
    // Comment cuối dòng (`# ...`) chỉ cắt khi có khoảng trắng trước nó — mật
    // khẩu có thể chứa `#` ở giữa.
    const hash = value.indexOf(' #')
    if (hash > 0) value = value.slice(0, hash).trim()
    if (values.has(key)) duplicates.push(key)
    values.set(key, value)
  }
  return { values, duplicates }
}

const isPlaceholder = (value) =>
  PLACEHOLDER_MARKERS.some((marker) => value.toLowerCase().includes(marker.toLowerCase()))

const byteLength = (value) => Buffer.byteLength(value, 'utf8')

/** Tên miền thật (không loopback, không IP, không scheme). */
export function isPublicHostname(host) {
  if (LOOPBACK_HOSTS.has(host)) return false
  if (host.startsWith('.') || host.endsWith('.')) return false
  if (host.endsWith('.local') || host.endsWith('.internal')) return false
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) return false
  if (!/^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/.test(host)) return false
  return true
}

/**
 * Áp toàn bộ luật lên nội dung `.env`. Hàm THUẦN (không DNS, không fs) để test
 * được và để `--skip-dns` vẫn kiểm đủ phần cấu hình.
 *
 * @param {string} text nội dung file .env
 * @param {{ expectIp?: string }} [options]
 * @returns {{ problems: Array<{level:'fail'|'warn', key:string, message:string}>, env: { domain: string, origin: string } }}
 */
export function evaluateEnv(text, options = {}) {
  const { values, duplicates } = parseEnv(text)
  const problems = []
  const fail = (key, message) => problems.push({ level: 'fail', key, message })
  const warn = (key, message) => problems.push({ level: 'warn', key, message })
  const get = (key) => values.get(key)?.trim() ?? ''

  for (const key of duplicates) {
    warn(key, `khai ${duplicates.filter((d) => d === key).length} lần — compose dùng giá trị CUỐI, dễ sửa nhầm dòng ở trên`)
  }

  // ---------- NODE_ENV ----------
  const nodeEnv = get('NODE_ENV')
  if (nodeEnv === 'development') {
    fail('NODE_ENV', 'file production không được để `development` (bật hot-reload/stack trace chi tiết)')
  } else if (nodeEnv !== '' && nodeEnv !== 'production') {
    warn('NODE_ENV', `"${nodeEnv}" không phải "production"`)
  }

  // ---------- DOMAIN ----------
  const domainRaw = get('DOMAIN')
  const domainNames = domainRaw.split(/\s+/).filter((n) => n !== '')
  const apex = domainNames[0] ?? ''

  if (domainRaw === '') {
    fail('DOMAIN', 'bắt buộc — Caddyfile.prod dùng {$DOMAIN} làm site address để xin cert')
  } else if (domainRaw.includes('://') || domainRaw.includes('/') || domainRaw.includes(':')) {
    fail('DOMAIN', 'chỉ ghi tên miền trần (vd `caroduo.com`), KHÔNG kèm `https://`, `/` hay `:port`')
  } else if (domainNames.length > 1) {
    warn('DOMAIN', `khai ${domainNames.length} tên miền — mọi tên đều phải có bản ghi A trỏ VPS, nếu không Let's Encrypt sẽ fail và Caddy retry liên tục: ${domainNames.join(', ')}`)
  }

  for (const name of domainNames) {
    if (name !== name.toLowerCase()) {
      fail('DOMAIN', `"${name}" có chữ HOA — DNS không phân biệt hoa/thường nhưng cert và canonical thì có, luôn ghi chữ thường`)
    }
    if (!isPublicHostname(name)) {
      fail('DOMAIN', `"${name}" không phải tên miền công khai (loopback/IP/.local bị từ chối — trình duyệt và Let's Encrypt đều không cấp cert cho nó)`)
    }
  }

  const origin = apex === '' ? '' : `https://${apex}`

  // ---------- NEXT_PUBLIC_SITE_URL ----------
  const siteUrl = get('NEXT_PUBLIC_SITE_URL')
  if (siteUrl === '') {
    fail('NEXT_PUBLIC_SITE_URL', 'bắt buộc — dùng cho metadata/JSON-LD')
  } else if (origin !== '' && siteUrl !== origin) {
    fail(
      'NEXT_PUBLIC_SITE_URL',
      `"${siteUrl}" khác "https://${apex}" — canonical/og:url/sitemap sẽ trỏ domain khác domain đang phục vụ (trang vẫn 200, Google index nhầm)`,
    )
  }
  if (siteUrl.endsWith('/')) {
    fail('NEXT_PUBLIC_SITE_URL', 'bỏ dấu `/` cuối — `https://a.com/` + `/r/123` sẽ thành `//r/123`')
  }
  if (siteUrl !== '' && siteUrl.startsWith('http://')) {
    fail('NEXT_PUBLIC_SITE_URL', 'phải là `https://` — link chia sẻ qua Zalo/Facebook cần HTTPS')
  }

  // ---------- PUBLIC_ORIGIN (nếu đặt) ----------
  const publicOrigin = get('PUBLIC_ORIGIN')
  if (publicOrigin !== '') {
    if (origin !== '' && publicOrigin !== origin) {
      fail(
        'PUBLIC_ORIGIN',
        `"${publicOrigin}" khác "https://${apex}" — MỌI link mời bạn bè (POST /api/rooms → url, ô "Link phòng") sẽ trỏ host này. ` +
          'Chỉ đặt PUBLIC_ORIGIN khi có proxy GHI ĐÈ Host; trên VPS + Caddy thì nên XOÁ để app tự suy từ Host.',
      )
    }
    if (/trycloudflare\.com|ngrok|localhost|127\.0\.0\.1/.test(publicOrigin)) {
      fail('PUBLIC_ORIGIN', `"${publicOrigin}" là host tạm/dev — đây đúng là bug 2026-12-02 (link mời trỏ tunnel đã chết)`)
    }
  }

  // ---------- COOKIE_HMAC_SECRET ----------
  const cookieSecret = get('COOKIE_HMAC_SECRET')
  if (cookieSecret === '') {
    fail('COOKIE_HMAC_SECRET', 'bắt buộc — thiếu thì app không khởi động được (fail-closed, đúng thiết kế)')
  } else if (isPlaceholder(cookieSecret)) {
    fail('COOKIE_HMAC_SECRET', `còn placeholder (${cookieSecret.slice(0, 24)}…) — sinh bằng: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`)
  } else if (cookieSecret === DEV_COOKIE_SECRET) {
    fail('COOKIE_HMAC_SECRET', 'đang dùng secret DEV công khai trong repo — ai đọc repo cũng giả được cookie người chơi')
  } else if (byteLength(cookieSecret) < MIN_SECRET_BYTES) {
    fail('COOKIE_HMAC_SECRET', `${byteLength(cookieSecret)} byte < ${MIN_SECRET_BYTES} byte tối thiểu`)
  }

  // ---------- Postgres ----------
  const dbUser = get('POSTGRES_USER') || 'caroduo'
  const dbPassword = get('POSTGRES_PASSWORD')
  if (dbPassword === '') {
    fail('POSTGRES_PASSWORD', 'bắt buộc')
  } else if (isPlaceholder(dbPassword)) {
    fail('POSTGRES_PASSWORD', 'còn placeholder trong `.env.production.example`')
  } else if (dbPassword.length < MIN_DB_PASSWORD_CHARS) {
    fail('POSTGRES_PASSWORD', `${dbPassword.length} ký tự < ${MIN_DB_PASSWORD_CHARS} tối thiểu`)
  } else if (['postgres', 'caroduo', 'password', '12345678'].includes(dbPassword)) {
    fail('POSTGRES_PASSWORD', 'mật khẩu quá phổ biến — đây là DB mở cổng 5432 nếu ai đó lỡ publish port')
  }

  const databaseUrl = get('DATABASE_URL')
  if (databaseUrl === '') {
    fail('DATABASE_URL', 'bắt buộc — app đọc chuỗi này để kết nối')
  } else {
    let parsed = null
    try {
      parsed = new URL(databaseUrl)
    } catch {
      fail('DATABASE_URL', 'không parse được — dạng đúng: postgresql://user:pass@db:5432/caroduo')
    }
    if (parsed !== null) {
      if (!databaseUrl.startsWith('postgresql://')) {
        fail('DATABASE_URL', 'phải bắt đầu bằng `postgresql://`')
      }
      if (parsed.hostname !== 'db') {
        fail(
          'DATABASE_URL',
          `host là "${parsed.hostname}" — trong Docker network phải là tên service "db" (localhost trỏ vào chính container app nên không có Postgres ở đó)`,
        )
      }
      if (parsed.port !== '' && parsed.port !== '5432') {
        warn('DATABASE_URL', `port ${parsed.port} — compose map Postgres ở 5432`)
      }
      if (parsed.username !== dbUser) {
        warn('DATABASE_URL', `user "${parsed.username}" khác POSTGRES_USER "${dbUser}"`)
      }
      if (dbPassword !== '' && decodeURIComponent(parsed.password) !== dbPassword) {
        fail(
          'DATABASE_URL',
          'password trong URL KHÁC POSTGRES_PASSWORD — đổi một chỗ quên chỗ kia thì app chết với `password authentication failed` dù container db vẫn healthy',
        )
      }
    }
  }

  // ---------- Proxy / rate limit ----------
  const hops = get('TRUSTED_PROXY_HOPS')
  if (hops !== '') {
    if (!/^\d+$/.test(hops)) {
      fail('TRUSTED_PROXY_HOPS', `"${hops}" không phải số nguyên — code kẹp về 0..8, đặt bừa thì rate limit chia bucket sai`)
    } else if (Number(hops) > 8) {
      fail('TRUSTED_PROXY_HOPS', `${hops} > 8 — code kẹp lại, đừng trông vào nó`)
    }
  }

  // ---------- Ads ----------
  const provider = get('ADS_PROVIDER') === '' ? 'none' : get('ADS_PROVIDER')
  if (!['none', 'gam', 'demo'].includes(provider)) {
    fail('ADS_PROVIDER', `"${provider}" không hợp lệ (none | gam | demo)`)
  }
  if (provider === 'demo' && get('ADS_ALLOW_DEMO_IN_PROD') !== 'true') {
    fail(
      'ADS_PROVIDER',
      'provider "demo" trên production phát reward token KHÔNG có SSV xác nhận ⇒ ai gọi API cũng lấy được hint miễn phí. Code chỉ cho qua khi ADS_ALLOW_DEMO_IN_PROD=true',
    )
  }
  if (provider === 'gam') {
    const ssvSecret = get('AD_SSV_SECRET')
    const adUnit = get('AD_SSV_AD_UNIT')
    const network = get('AD_GAM_NETWORK_CODE')
    if (ssvSecret === '') {
      fail('AD_SSV_SECRET', 'bắt buộc khi ADS_PROVIDER=gam — thiếu thì mọi SSV callback bị từ chối (không có reward nào được cấp)')
    } else if (byteLength(ssvSecret) < MIN_SSV_SECRET_BYTES) {
      fail('AD_SSV_SECRET', `${byteLength(ssvSecret)} byte < ${MIN_SSV_SECRET_BYTES} byte`)
    }
    if (adUnit === '') {
      fail('AD_SSV_AD_UNIT', 'bắt buộc khi ADS_PROVIDER=gam — dùng để đối chiếu ad unit trong callback')
    } else if (!adUnit.startsWith('/')) {
      fail('AD_SSV_AD_UNIT', `"${adUnit}" phải bắt đầu bằng "/" (dạng /<network>/<unit>)`)
    }
    if (get('AD_SSV_FORMAT') === '') {
      warn('AD_SSV_FORMAT', 'chưa đặt — chỉ dùng cho staging; production nên chốt format thật sau AQ3')
    }
    if (network !== '' && !/^\d+$/.test(network)) {
      fail('AD_GAM_NETWORK_CODE', `"${network}" phải là số (network code của GAM)`)
    }
  }
  if (get('AD_SSV_SECRET') !== '' && byteLength(get('AD_SSV_SECRET')) < MIN_SSV_SECRET_BYTES) {
    fail('AD_SSV_SECRET', `${byteLength(get('AD_SSV_SECRET'))} byte < ${MIN_SSV_SECRET_BYTES} byte dù provider là "${provider}"`)
  }

  // ---------- Cảnh báo vận hành ----------
  const webhook = get('ALERT_WEBHOOK_URL')
  if (webhook === '') {
    warn('ALERT_WEBHOOK_URL', 'chưa đặt — cron NFR-O5 vẫn exit 1 khi vượt ngưỡng nhưng không ai nhận được tin (mù giám sát)')
  } else if (!webhook.startsWith('https://')) {
    fail('ALERT_WEBHOOK_URL', 'phải là https:// (Telegram/Slack) — webhook chứa token, không gửi qua HTTP thường')
  }

  const expectIp = options.expectIp?.trim() ?? ''
  if (expectIp !== '' && !/^\d{1,3}(\.\d{1,3}){3}$/.test(expectIp)) {
    warn('--expect-ip', `"${expectIp}" không phải IPv4 hợp lệ — bỏ qua so khớp`)
  }

  return { problems, env: { domain: apex, origin } }
}

/** Tách kết quả theo mức — dùng cho CLI và test. */
export function summarize(problems) {
  return {
    fails: problems.filter((p) => p.level === 'fail'),
    warns: problems.filter((p) => p.level === 'warn'),
  }
}

const PRIVATE_RANGES = [
  [['10.'], '10.0.0.0/8'],
  [['192.168.'], '192.168.0.0/16'],
  [['127.'], '127.0.0.0/8'],
  [['169.254.'], '169.254.0.0/16'],
]

/** IPv4 có thuộc dải riêng/loopback (không dùng được làm bản ghi A công khai)? */
export function isPrivateIpv4(ip) {
  for (const [prefixes, label] of PRIVATE_RANGES) {
    for (const prefix of prefixes) {
      if (ip.startsWith(prefix)) return label
    }
  }
  const match = /^172\.(\d{1,3})\./.exec(ip)
  if (match !== null) {
    const second = Number(match[1])
    if (second >= 16 && second <= 31) return '172.16.0.0/12'
  }
  return null
}

/** Kiểm DNS: tên miền phải trỏ IP công khai (và đúng IP mong đợi nếu có). */
export async function checkDns(domain, { resolve4 = dns.resolve4, expectIp = '' } = {}) {
  const problems = []
  if (domain === '') {
    return [{ level: 'fail', key: 'DOMAIN', message: 'không có DOMAIN để kiểm DNS' }]
  }
  let addresses = []
  try {
    addresses = await resolve4(domain)
  } catch (err) {
    const code = err instanceof Error && 'code' in err ? String(err.code) : 'ERR'
    problems.push({
      level: 'fail',
      key: 'DOMAIN',
      message: `không resolve được A record của "${domain}" (${code}) — tạo bản ghi A trỏ IP VPS TRƯỚC khi compose up, nếu không Let's Encrypt fail challenge`,
    })
    return problems
  }

  if (addresses.length === 0) {
    problems.push({ level: 'fail', key: 'DOMAIN', message: `"${domain}" không có bản ghi A` })
    return problems
  }

  for (const ip of addresses) {
    const range = isPrivateIpv4(ip)
    if (range !== null) {
      problems.push({
        level: 'fail',
        key: 'DOMAIN',
        message: `"${domain}" trỏ ${ip} (${range}) — Let's Encrypt không cấp cert cho IP riêng`,
      })
    }
  }

  if (expectIp !== '' && !addresses.includes(expectIp)) {
    problems.push({
      level: 'fail',
      key: 'DOMAIN',
      message: `"${domain}" trỏ ${addresses.join(', ')} nhưng --expect-ip là ${expectIp} (DNS còn cache hoặc đang trỏ máy khác)`,
    })
  }

  return problems
}

/**
 * `www.<domain>` có bản ghi nhưng Caddyfile.prod chỉ phục vụ site address trong
 * `DOMAIN` ⇒ người gõ `www.` thấy lỗi TLS. Không chặn deploy (apex vẫn chạy)
 * nhưng phải cảnh báo vì đó là đường vào rất phổ biến.
 */
export async function checkWww(domain, { resolve4 = dns.resolve4 } = {}) {
  if (domain === '') return []
  try {
    const addresses = await resolve4(`www.${domain}`)
    if (addresses.length === 0) return []
  } catch {
    return []
  }
  return [
    {
      level: 'warn',
      key: 'DOMAIN',
      message: `"www.${domain}" CÓ bản ghi A nhưng Caddyfile.prod chỉ phục vụ "${domain}" ⇒ gõ www sẽ lỗi TLS/cert. Thêm "www.${domain}" vào DOMAIN hoặc xoá bản ghi www`,
    },
  ]
}

/** Cổng đang bị chiếm ⇒ `compose up` sẽ báo "address already in use". */
export function checkPort(port, { timeoutMs = 700, connect = net.connect } = {}) {
  return new Promise((resolve) => {
    const socket = connect({ host: '127.0.0.1', port })
    let settled = false
    const finish = (inUse) => {
      if (settled) return
      settled = true
      socket.destroy()
      resolve(inUse)
    }
    socket.setTimeout(timeoutMs, () => finish(false))
    socket.once('connect', () => finish(true))
    socket.once('error', () => finish(false))
  })
}

async function main() {
  const argv = process.argv.slice(2)
  const flag = (name) => argv.includes(name)
  const option = (name, fallback = '') => {
    const index = argv.indexOf(name)
    return index === -1 ? fallback : (argv[index + 1] ?? fallback)
  }

  if (flag('--help') || flag('-h')) {
    console.log(
      [
        'Dùng: node scripts/preflight-deploy.mjs [--env <file>] [--expect-ip <ipv4>] [--skip-dns] [--skip-ports]',
        '',
        '  --env         file cần kiểm (mặc định .env)',
        '  --expect-ip   IP công khai của VPS; DNS phải trỏ đúng IP này',
        '  --skip-dns    bỏ kiểm DNS (máy chưa có mạng / chưa mua domain)',
        '  --skip-ports  bỏ kiểm cổng 80/443 trên 127.0.0.1',
      ].join('\n'),
    )
    return 0
  }

  const envPath = path.resolve(option('--env', '.env'))
  if (!fs.existsSync(envPath)) {
    console.error(`✗ không thấy ${envPath} — cp .env.production.example .env rồi điền`)
    return 2
  }

  const text = fs.readFileSync(envPath, 'utf8')
  const { problems, env } = evaluateEnv(text, { expectIp: option('--expect-ip') })

  console.log(`Preflight cho ${envPath}`)
  console.log(`  DOMAIN : ${env.domain || '(chưa đặt)'}`)
  console.log(`  ORIGIN : ${env.origin || '(chưa đặt)'}`)
  if (env.domain === 'localhost' || env.domain.startsWith('127.')) {
    console.log(
      '  (đây là .env dev — preflight dành cho file production; chạy: node scripts/preflight-deploy.mjs --env .env.production)',
    )
  }

  if (!flag('--skip-dns')) {
    problems.push(...(await checkDns(env.domain, { expectIp: option('--expect-ip') })))
    problems.push(...(await checkWww(env.domain)))
  }

  if (!flag('--skip-ports')) {
    for (const port of [80, 443]) {
      if (await checkPort(port)) {
        problems.push({
          level: 'warn',
          key: `port ${port}`,
          message: `đang có tiến trình khác giữ cổng ${port} trên máy này — nếu là stack cũ thì \`docker compose down\` trước`,
        })
      }
    }
  }

  if (typeof fs.statfs === 'function') {
    try {
      const stats = await fs.statfs(path.dirname(envPath))
      const free = stats.bavail * stats.bsize
      if (free < MIN_FREE_DISK_BYTES) {
        problems.push({
          level: 'warn',
          key: 'disk',
          message: `chỉ còn ${(free / 1024 ** 3).toFixed(1)} GB trống — Next.js build + image Docker cần thêm vài GB`,
        })
      }
    } catch {
      // Windows/FS không hỗ trợ statfs: không phải lỗi cấu hình.
    }
  }

  const { fails, warns } = summarize(problems)
  for (const p of warns) console.log(`  ! ${p.key}: ${p.message}`)
  for (const p of fails) console.error(`  ✗ ${p.key}: ${p.message}`)

  if (fails.length > 0) {
    console.error(`\n${fails.length} lỗi chặn deploy / ${warns.length} cảnh báo — sửa hết lỗi rồi chạy lại`)
    return 1
  }
  console.log(`\nOK — 0 lỗi chặn, ${warns.length} cảnh báo`)
  if (warns.length === 0) {
    console.log('Bước tiếp: docker compose -f docker-compose.yml -f docker-compose.prod.yml build')
  }
  return 0
}

import { pathToFileURL } from 'node:url'
if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = await main()
}
