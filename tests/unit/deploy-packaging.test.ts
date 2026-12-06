/**
 * Hợp đồng ĐÓNG GÓI + RUNBOOK — khoá 4 lỗi thật tìm được 2026-12-05.
 *
 * ── Vì sao cần file này ────────────────────────────────────────────────────
 * Ba lớp hỏng dưới đây đều KHÔNG làm test cũ đỏ, vì test cũ chỉ đọc code chứ
 * không đọc *cách code được đóng gói và được gọi*:
 *
 *  1. `purge-ad-sessions.mjs` không nằm trong image nào, nhưng runbook gọi nó
 *     trong container `app` (image runner KHÔNG có `scripts/`, KHÔNG có `pnpm`).
 *     Cron có `>/dev/null 2>&1` ⇒ hỏng im lặng, bảng session phình vô hạn.
 *  2. `docker compose build` trơn KHÔNG build service thuộc profile `tools`
 *     (`migrate`, `jobs`). Đo thật: image `caroduo-migrate:local` build
 *     2026-12-03 thiếu `015_room_created_via.sql` trong khi DB đã apply 015,
 *     và `run --rm migrate` vẫn in "Database đã up-to-date".
 *  3. Comment trong `Dockerfile` nói sitemap/robots `force-dynamic` nên "chỉ cần
 *     restart" khi đổi domain — ngược hoàn toàn với `src/app/sitemap.ts`.
 *  4. `.env.production.example` bị double-encode (cp1252 ↔ utf8) ⇒ người vận
 *     hành đọc hướng dẫn bảo mật trong file đó bằng mojibake.
 *
 * Nguyên tắc: test phải so RUNBOOK với THƯ MỤC THẬT và với COPY trong
 * Dockerfile, không so chuỗi tự do. Thêm script mới mà quên đóng gói ⇒ đỏ.
 */

import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import YAML from 'yaml'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const read = (name: string) => fs.readFileSync(path.join(root, name), 'utf8')

const runbook = read('docs/deploy.md')
const dockerfile = read('Dockerfile')
const compose = YAML.parse(read('docker-compose.yml')) as {
  services: Record<string, { build?: { target?: string }; image?: string }>
}

const scriptsOnDisk = new Set(
  fs.readdirSync(path.join(root, 'scripts')).filter((f) => /\.mjs$/.test(f)),
)

/** Script được COPY vào image của stage nào (theo dòng COPY --from=builder). */
function copiedScripts(): Set<string> {
  const found = new Set<string>()
  for (const line of dockerfile.split(/\r?\n/)) {
    const m = /^COPY --from=builder \/app\/scripts\/([\w.-]+\.mjs)\b/.exec(line.trim())
    if (m?.[1] !== undefined) found.add(m[1])
  }
  return found
}

/**
 * Mọi lệnh chạy script Node trong container, bóc ra (service, script).
 * Bắt cả 2 dạng runbook đang dùng:
 *   docker compose [--profile tools] run --rm <service> node scripts/<x>.mjs
 *   docker compose exec -T <service> node <path>/scripts/<x>.mjs
 */
function containerScriptCalls(): Array<{ service: string; script: string; line: string }> {
  const calls: Array<{ service: string; script: string; line: string }> = []
  for (const line of runbook.split(/\r?\n/)) {
    const run = /docker compose(?: --profile tools)? run --rm ([\w-]+) node (\S*scripts\/[\w.-]+\.mjs)/.exec(
      line,
    )
    if (run?.[1] !== undefined && run[2] !== undefined) {
      calls.push({ service: run[1], script: path.basename(run[2]), line: line.trim() })
      continue
    }
    const exec = /docker compose exec -T ([\w-]+) node (\S*scripts\/[\w.-]+\.mjs)/.exec(line)
    if (exec?.[1] !== undefined && exec[2] !== undefined) {
      calls.push({ service: exec[1], script: path.basename(exec[2]), line: line.trim() })
    }
  }
  return calls
}

describe('lỗi 1 — script chạy trong container phải có trong image', () => {
  const calls = containerScriptCalls()

  it('runbook có gọi script trong container (không thì test này vô nghĩa)', () => {
    expect(calls.length).toBeGreaterThan(0)
  })

  it('mọi script được gọi đều tồn tại trên đĩa', () => {
    for (const call of calls) {
      expect(scriptsOnDisk.has(call.script), `thiếu file scripts/${call.script}`).toBe(true)
    }
  })

  it('mọi script được gọi trong container đều được COPY vào image', () => {
    const copied = copiedScripts()
    for (const call of calls) {
      expect(
        copied.has(call.script),
        `${call.script} được runbook gọi trong service "${call.service}" nhưng Dockerfile không COPY nó`,
      ).toBe(true)
    }
  })

  it('KHÔNG chạy script trong container `app` — image runner không có scripts/ và pnpm', () => {
    // Đo thật 2026-12-05: `docker compose exec -T app ls /app` → dist,
    // node_modules, package.json, public, server.js. Không có `scripts`.
    // Và `run --rm app pnpm ads:purge` → Cannot find module '/app/pnpm'.
    for (const call of calls) {
      expect(
        call.service,
        `"${call.line}" — image runner chỉ có server.js/.next/dist, không có scripts/`,
      ).not.toBe('app')
    }
  })

  it('container `jobs`/`migrate` thật sự có stage chứa pg + dist', () => {
    for (const name of ['jobs', 'migrate']) {
      expect(compose.services[name]?.build?.target).toBe('migrator')
    }
    expect(dockerfile).toContain('AS migrator')
    expect(dockerfile).toContain('COPY --from=builder /app/dist ./dist')
  })

  it('purge-ad-sessions được đóng gói và runbook gọi trong jobs', () => {
    expect(copiedScripts().has('purge-ad-sessions.mjs')).toBe(true)
    expect(runbook).toMatch(/run --rm jobs node scripts\/purge-ad-sessions\.mjs/)
    // Đường cũ (hỏng) phải biến mất khỏi runbook, kể cả trong khối giải thích.
    expect(runbook).not.toContain('exec -T app node dist/../../scripts/purge-ad-sessions.mjs')
    expect(runbook).not.toContain('run --rm app pnpm ads:purge')
  })
})

describe('lỗi 2 — build phải bao gồm service profile `tools`', () => {
  it('compose đặt migrate + jobs trong profile tools', () => {
    const raw = read('docker-compose.yml')
    for (const name of ['migrate', 'jobs']) {
      expect(raw).toMatch(new RegExp(`^\\s{2}${name}:[\\s\\S]{0,400}?profiles: \\['tools'\\]`, 'm'))
    }
  })

  it('mục "Build + migrate" build CẢ profile tools', () => {
    const section = runbook.split('## 3. Build + migrate')[1]?.split('\n## ')[0] ?? ''
    expect(section).toContain('docker compose --profile tools build')
    expect(section).toContain('docker compose --profile tools run --rm migrate')
    // `docker compose build` trơn bỏ qua profile tools ⇒ image jobs/migrate cũ.
    expect(section).not.toMatch(/^docker compose build$/m)
  })

  it('runbook giải thích hệ quả của việc build thiếu profile (không để người đọc tự đoán)', () => {
    expect(runbook).toContain('--profile tools build')
    expect(runbook).toContain('015_room_created_via')
  })

  it('rollback cũng build lại cả profile tools', () => {
    const section = runbook.split('## 8. Rollback')[1] ?? ''
    expect(section).toContain('docker compose --profile tools build')
    expect(section).not.toMatch(/^docker compose build &&/m)
  })

  it('runbook có lệnh kiểm chứng số migration trong image khớp repo', () => {
    expect(runbook).toMatch(/ls \/app\/db\/migrations \| wc -l/)
  })
})

describe('lỗi 3 — comment đóng gói không được nói ngược với code', () => {
  it('Dockerfile KHÔNG còn khẳng định sitemap/robots force-dynamic', () => {
    // Dockerfile cũ: "route sitemap/robots đã `force-dynamic` để đọc env
    // runtime, nên đổi domain chỉ cần restart." Sitemap CỐ Ý không dynamic.
    expect(dockerfile).not.toMatch(/route sitemap\/robots đã\s*\n?\s*`?force-dynamic`?/)
    expect(dockerfile).toContain('ĐỔI DOMAIN = PHẢI BUILD LẠI')
  })

  it('sitemap.ts thật sự không export dynamic', () => {
    const sitemap = read('src/app/sitemap.ts')
    expect(sitemap).not.toMatch(/export const dynamic/)
    expect(sitemap).toContain('KHÔNG dùng `force-dynamic`')
  })
})

describe('lỗi 4 — file cấu hình mẫu phải đọc được, không double-encode', () => {
  it('.env.production.example không còn mojibake cp1252', () => {
    const env = read('.env.production.example')
    // Chuỗi đặc trưng của utf8 bị đọc như cp1252 rồi encode lại: "biáº¿n",
    // "Má»", "Ãªn", "â€”". Nếu tái xuất hiện thì người vận hành đọc hướng dẫn
    // bảo mật bằng ký tự rác.
    for (const bad of ['â€', 'Ãª', 'Ã´', 'áº¿', 'á»', 'Æ°']) {
      expect(env, `mojibake "${bad}" trong .env.production.example`).not.toContain(bad)
    }
  })

  it('.env.production.example vẫn giữ đủ placeholder bắt buộc đổi', () => {
    const env = read('.env.production.example')
    for (const key of ['DOMAIN=', 'POSTGRES_PASSWORD=', 'DATABASE_URL=', 'COOKIE_HMAC_SECRET=']) {
      expect(env).toContain(key)
    }
    expect(env).toContain('THAY_BANG')
  })

  /**
   * HỢP ĐỒNG BIẾN MÔI TRƯỜNG — mọi biến khai trong file mẫu phải có NGƯỜI ĐỌC.
   *
   * ── Vì sao test này tồn tại ────────────────────────────────────────────────
   * `.env.production.example` từng khai `NEXT_PUBLIC_WS_URL=wss://caroduo.com/ws`,
   * runbook bảo người deploy "điền biến này", và `deploy-config.test.ts` còn khoá
   * sự tồn tại của nó. Nhưng KHÔNG dòng code nào đọc biến đó: cả
   * `LiveRoom.tsx` lẫn `quick-play.ts` đều tự suy `wss://<window.location.host>/ws`,
   * và Caddy route `/ws*` trên cùng domain.
   *
   * Hệ quả: biến chết nhưng vô hại — cho tới khi ai đó đổi domain rồi quên biến
   * này. Người đó thấy `.env` có `NEXT_PUBLIC_WS_URL` trỏ domain CŨ, tưởng WS
   * hỏng vì nó, đi sửa lung tung. Tệ hơn: nếu sau này có người "sửa cho đúng"
   * bằng cách cho client đọc biến đó, họ vừa tạo một bug thật (domain trong `.env`
   * khác domain đang chạy ⇒ WS chết) mà test cũ vẫn xanh.
   *
   * Test so file mẫu với CODE THẬT nên biến chết mới là đỏ.
   */
  it('mọi biến trong .env.production.example đều có người đọc', () => {
    /** Biến được tiêu thụ NGOÀI code TS: compose nội suy, Caddy đọc, Postgres dùng. */
    const consumedOutsideTs = new Set([
      'DOMAIN', // Caddyfile.prod: {$DOMAIN}
      'POSTGRES_USER', // docker-compose.yml (service db)
      'POSTGRES_PASSWORD', // docker-compose.yml (service db)
      'POSTGRES_DB', // docker-compose.yml (service db)
      'NODE_ENV', // compose ghi đè + Next.js tự đọc
    ])

    const envText = read('.env.production.example')
    const declared = [...envText.matchAll(/^#?\s*([A-Z][A-Z0-9_]*)=/gm)]
      .map((m) => m[1])
      .filter((k): k is string => k !== undefined)

    // Gom tên biến mà code thật đọc: `process.env.X` và `process.env['X']`.
    const tsFiles: string[] = []
    const walk = (dir: string): void => {
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const p = path.join(dir, e.name)
        if (e.isDirectory()) walk(p)
        else if (/\.(ts|tsx|mjs)$/.test(e.name)) tsFiles.push(p)
      }
    }
    walk(path.join(root, 'src'))
    walk(path.join(root, 'scripts'))

    const readByCode = new Set<string>()
    for (const file of tsFiles) {
      const src = fs.readFileSync(file, 'utf8')
      for (const m of src.matchAll(/process\.env\.([A-Z][A-Z0-9_]*)/g)) {
        if (m[1] !== undefined) readByCode.add(m[1])
      }
      for (const m of src.matchAll(/process\.env\[['"]([A-Z][A-Z0-9_]*)['"]\]/g)) {
        if (m[1] !== undefined) readByCode.add(m[1])
      }
      // Kiểu truy cập qua tham số tiêm: `createSessionConfig(env: ProcessEnv)` rồi
      // `env.COOKIE_HMAC_SECRET`. Bỏ sót kiểu này làm test báo biến CHẾT oan —
      // đúng lỗi gặp khi viết test 2026-12-05 (báo oan 4 biến có thật).
      for (const m of src.matchAll(/\benv\.([A-Z][A-Z0-9_]{2,})\b/g)) {
        if (m[1] !== undefined) readByCode.add(m[1])
      }
    }

    // Test không được rỗng: nếu regex hỏng thì phải đỏ, không được "xanh vì 0 biến".
    expect(readByCode.size, 'không đọc được biến nào từ code — regex hỏng?').toBeGreaterThan(5)
    expect(declared.length, '.env.production.example không khai biến nào?').toBeGreaterThan(5)

    const dead = declared.filter((k) => !readByCode.has(k) && !consumedOutsideTs.has(k))
    expect(
      dead,
      `biến khai trong .env.production.example nhưng KHÔNG ai đọc: ${dead.join(', ')}`,
    ).toEqual([])
  })

  it('mọi biến code BẮT BUỘC đọc đều được khai trong .env.production.example', () => {
    const env = read('.env.production.example')
    const declared = new Set([...env.matchAll(/^#?\s*([A-Z][A-Z0-9_]*)=/gm)].map((m) => m[1]))
    // Chỉ những biến mà thiếu là production hỏng ngay khi khởi động.
    for (const key of [
      'DATABASE_URL',
      'COOKIE_HMAC_SECRET',
      'NEXT_PUBLIC_SITE_URL',
      'ADS_PROVIDER',
    ]) {
      expect(declared.has(key), `.env.production.example thiếu ${key}`).toBe(true)
    }
  })

  /**
   * Mọi biến mà CODE ĐỌC phải được GHI Ở ĐÂU ĐÓ trong file mẫu (kể cả dạng
   * comment `# KEY=`), trừ biến do nền tảng tự đặt.
   *
   * ── Lỗi thật đã xảy ra ─────────────────────────────────────────────────────
   * `TRUSTED_PROXY_HOPS` được `src/server/ip-rate-limit.ts` đọc để quyết định
   * cách lấy IP từ `X-Forwarded-For`, tức quyết định rate limit NFR-S3 có hiệu
   * lực hay không. Nó chỉ được nhắc trong `docs/deploy.md` mục 7 (rất dễ bỏ qua
   * khi dựng máy) và KHÔNG có trong `.env.production.example`.
   *
   * Người deploy theo đúng runbook mục 2 ("điền các biến trong file mẫu") không
   * bao giờ thấy biến này ⇒ chạy sau Cloudflare với mặc định 0 ⇒ mọi người chung
   * một bucket IP của Cloudflare ⇒ 429 oan cho toàn bộ người chơi, hoặc ngược
   * lại nếu họ tự đoán đặt số lớn thì rate limit vô hiệu.
   */
  it('mọi biến code đọc đều được ghi trong file env mẫu', () => {
    /** Do nền tảng/Docker đặt, người vận hành không cần khai. */
    const setByPlatform = new Set([
      'PORT', // docker-compose.yml ghi đè (3000 / 3001)
      'HOST', // gateway mặc định 0.0.0.0
      'NODE_ENV', // compose ghi đè 'production'
    ])

    /**
     * Biến CHỈ script E2E/probe đọc — người vận hành production không khai.
     * Khai chúng trong `.env.production.example` sẽ là tiền lệ xấu: file mẫu phải
     * chỉ chứa thứ production thật cần.
     */
    const e2eOnly = new Set([
      'ADS_SSV_SECRET', // tên CŨ của AD_SSV_SECRET, e2e-ads-ssv chỉ đọc làm fallback
      'AD_SSV_ENCODING', // e2e-ads-ssv chọn hex/base64url cho chữ ký nó tự tạo
      'NODE_TLS_REJECT_UNAUTHORIZED', // capacity-probe tự bỏ kiểm cert khi đo
    ])

    const files = ['src', 'scripts']
    const readByCode = new Set<string>()
    const walk = (dir: string): void => {
      for (const e of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
        const rel = path.join(dir, e.name)
        if (e.isDirectory()) walk(rel)
        else if (/\.(ts|tsx|mjs)$/.test(e.name)) {
          const src = fs.readFileSync(path.join(root, rel), 'utf8')
          for (const m of src.matchAll(/process\.env\.([A-Z][A-Z0-9_]*)/g)) {
            if (m[1] !== undefined) readByCode.add(m[1])
          }
          for (const m of src.matchAll(/process\.env\[['"]([A-Z][A-Z0-9_]*)['"]\]/g)) {
            if (m[1] !== undefined) readByCode.add(m[1])
          }
          for (const m of src.matchAll(/\benv\.([A-Z][A-Z0-9_]{2,})\b/g)) {
            if (m[1] !== undefined) readByCode.add(m[1])
          }
        }
      }
    }
    for (const f of files) walk(f)

    expect(readByCode.size).toBeGreaterThan(5)

    const declared = new Set(
      [...read('.env.example').matchAll(/^#?\s*([A-Z][A-Z0-9_]*)=/gm)]
        .concat([...read('.env.production.example').matchAll(/^#?\s*([A-Z][A-Z0-9_]*)=/gm)])
        .map((m) => m[1]),
    )

    const undocumented = [...readByCode]
      .filter((k) => !declared.has(k) && !setByPlatform.has(k) && !e2eOnly.has(k))
      .sort()
    expect(
      undocumented,
      `biến code đọc nhưng KHÔNG ghi trong file env mẫu: ${undocumented.join(', ')}`,
    ).toEqual([])
  })
})

/**
 * Lỗi 6 — `.dockerignore` thiếu `backups/`.
 *
 * ── Vì sao đây là lỗi THẬT, không phải chuyện gọn gàng ─────────────────────
 * `backups/` nằm trong `.gitignore` (dòng 42) nhưng `.dockerignore` là danh
 * sách HOÀN TOÀN RIÊNG — git không chặn được gì ở đây. Stage `builder` có
 * `COPY . .`, nên toàn bộ `backups/*.dump` đi vào build context.
 *
 * `scripts/backup.sh` đổ dump bằng `pg_dump --format=custom`, và dump đó chứa
 * `players` (UUID ẩn danh), `games`, `move_log` — tức toàn bộ lịch sử chơi của
 * người thật. Dump KHÔNG vào image `runner` (stage đó chỉ COPY đường dẫn cụ
 * thể), nhưng:
 *   - layer cache của builder vẫn giữ nguyên nội dung file;
 *   - `docker buildx` với builder từ xa nhận **nguyên context** qua mạng.
 * Tức dữ liệu người chơi rời khỏi máy mà không có bước nào trong runbook cảnh
 * báo. Một file `.dump` trong layer cache còn sống lâu hơn nhiều so với việc
 * "xoá file rồi commit lại".
 *
 * Đo 2026-12-05: `backups/` có 2 file `.dump` (17 KB + 35 KB) và `.dockerignore`
 * KHÔNG có dòng nào khớp. Test này so `.dockerignore` với chính quy tắc mà
 * Docker dùng, để thêm một thư mục nhạy cảm mới là bị nhắc ngay.
 */
describe('lỗi 6 — dữ liệu người chơi không được vào build context', () => {
  const dockerignore = read('.dockerignore')
  const rules = dockerignore
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l !== '' && !l.startsWith('#'))

  /** Bắt chước cách Docker khớp mẫu (đủ dùng cho các mẫu đang có trong repo). */
  function ignored(file: string): boolean {
    return rules.some((rule) => {
      if (rule.endsWith('/')) return file.startsWith(rule)
      if (rule.startsWith('*.')) return file.endsWith(rule.slice(1))
      if (rule.includes('*')) {
        const re = new RegExp(`^${rule.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]*')}$`)
        return re.test(file)
      }
      return file === rule
    })
  }

  it('.dockerignore loại `backups/` và mọi file `*.dump`', () => {
    expect(ignored('backups/fresh-verify.dump'), 'backups/*.dump vẫn vào build context').toBe(true)
    expect(ignored('backups/caroduo-20261129-0651.dump')).toBe(true)
    expect(ignored('backups/')).toBe(true)
  })

  it('mọi thư mục dump trên đĩa đều bị loại', () => {
    // Không hard-code tên: nếu ai thêm `dumps/` hay `exports/` thì test nhắc.
    const dumpDirs = fs
      .readdirSync(root, { withFileTypes: true })
      .filter((e) => e.isDirectory())
      .map((e) => e.name)
      .filter((name) => {
        if (['node_modules', '.git', '.next', 'dist', 'coverage'].includes(name)) return false
        try {
          return fs.readdirSync(path.join(root, name)).some((f) => f.endsWith('.dump'))
        } catch {
          return false
        }
      })
    expect(dumpDirs, 'không tìm thấy thư mục dump nào — test không kiểm gì').toContain('backups')
    for (const dir of dumpDirs) {
      expect(ignored(`${dir}/x.dump`), `${dir}/ chứa .dump nhưng vẫn vào build context`).toBe(true)
    }
  })

  it('.dockerignore vẫn giữ .env ngoài context (secret không vào layer)', () => {
    expect(ignored('.env')).toBe(true)
    expect(ignored('.env.local')).toBe(true)
  })

  it('src/package.json VẪN trong context (chặn quá tay làm hỏng build)', () => {
    expect(ignored('src/app/page.tsx')).toBe(false)
    expect(ignored('package.json')).toBe(false)
    expect(ignored('db/migrations/001_init.sql')).toBe(false)
    expect(ignored('scripts/migrate.mjs')).toBe(false)
  })
})

/**
 * Lỗi 5 — runbook kiểm `\dt` đòi thấy `move_log`, nhưng `move_log` là CỘT của
 * `games` chứ không phải bảng (xem `db/migrations/001_init.sql`).
 *
 * Người vận hành làm đúng từng bước sẽ thấy danh sách KHÔNG có `move_log` và
 * kết luận "migration hỏng" — trong khi DB hoàn toàn đúng. Tệ hơn: nếu họ tin
 * runbook và đi "sửa" bằng cách tạo bảng `move_log`, mọi thứ vẫn 200 nhưng
 * trigger append-only I6 không còn bảo vệ dữ liệu thật.
 */
describe('lỗi 5 — bước kiểm chứng migrate phải khớp schema THẬT', () => {
  /** Tên bảng thật, đọc từ migration (nguồn sự thật), không hard-code. */
  function tablesFromMigrations(): Set<string> {
    const dir = path.join(root, 'db/migrations')
    const found = new Set<string>()
    for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.sql')).sort()) {
      const sql = fs.readFileSync(path.join(dir, file), 'utf8')
      for (const m of sql.matchAll(/CREATE TABLE (?:IF NOT EXISTS )?(\w+)/g)) {
        if (m[1] !== undefined) found.add(m[1])
      }
    }
    return found
  }

  /** Tên cột thật của một bảng, đọc từ CREATE TABLE + ALTER TABLE ADD COLUMN. */
  function columnsOf(table: string): Set<string> {
    const dir = path.join(root, 'db/migrations')
    const cols = new Set<string>()
    for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.sql')).sort()) {
      const sql = fs.readFileSync(path.join(dir, file), 'utf8')
      // CREATE TABLE <table> ( ... )  — lấy thân tới dấu ')' ở cột 1.
      const create = new RegExp(`CREATE TABLE (?:IF NOT EXISTS )?${table} \\(([\\s\\S]*?)\\n\\)`, 'm').exec(sql)
      if (create?.[1] !== undefined) {
        for (const m of create[1].matchAll(/^\s{2}(\w+)\s+\w/gm)) {
          if (m[1] !== undefined && m[1] !== 'CONSTRAINT') cols.add(m[1])
        }
      }
      // ALTER TABLE <table> ADD COLUMN <col>
      const alter = new RegExp(`ALTER TABLE ${table}\\s+ADD COLUMN (?:IF NOT EXISTS )?(\\w+)`, 'g')
      for (const m of sql.matchAll(alter)) {
        if (m[1] !== undefined) cols.add(m[1])
      }
    }
    return cols
  }

  const tables = tablesFromMigrations()

  it('parse được danh sách bảng từ migration (test không được rỗng)', () => {
    expect(tables.size).toBeGreaterThanOrEqual(11)
    expect(tables.has('games')).toBe(true)
    expect(tables.has('schema_migrations')).toBe(false) // tạo bằng code, không bằng file
  })

  it('`move_log` là CỘT của games, KHÔNG phải bảng', () => {
    expect(tables.has('move_log')).toBe(false)
    expect(columnsOf('games').has('move_log')).toBe(true)
  })

  it('runbook KHÔNG yêu cầu thấy `move_log` trong output của \\dt', () => {
    const section = runbook.split('## 3. Build + migrate')[1]?.split('\n## ')[0] ?? ''
    expect(section).toContain('\\dt')
    // Chuỗi liệt kê bảng cũ: "`players`, `rooms`, `games`, `move_log`, ..."
    expect(section).not.toMatch(/`games`,\s*`move_log`/)
    expect(section).not.toMatch(/`move_log`,/)
    // Phải nói RÕ nó là cột, nếu không người đọc lại hiểu nhầm lần nữa.
    expect(section).toContain('CỘT')
    expect(section).toContain("column_name='move_log'")
  })

  it('runbook liệt kê ĐÚNG 11 bảng nghiệp vụ có thật', () => {
    const section = runbook.split('## 3. Build + migrate')[1]?.split('\n## ')[0] ?? ''
    const business = [...tables].filter((t) => t !== 'schema_migrations').sort()
    expect(business).toHaveLength(11)
    for (const table of business) {
      expect(section, `runbook thiếu bảng ${table}`).toContain(table)
    }
  })

  it('runbook kiểm trigger append-only I6 tồn tại (bất biến không được chỉ nằm trong code)', () => {
    expect(runbook).toContain('games_move_log_append_only_trg')
    expect(read('db/migrations/003_append_only.sql')).toContain('games_move_log_append_only_trg')
  })
})
