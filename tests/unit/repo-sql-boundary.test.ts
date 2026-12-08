/**
 * I3 — "SQL chỉ nằm ở `server/repo/`". Test này QUÉT toàn bộ route handler để
 * bắt tận gốc, thay vì tin rằng lần review sau sẽ nhớ.
 *
 * ── Lỗi đã xảy ra (sửa 2026-12-08) ─────────────────────────────────────────
 * `POST /api/ads/reward` tự viết `SELECT count(*) … FROM ad_rewards` và
 * `POST /api/ads/session` tự viết `SELECT is_minor FROM consents`. Cả hai đều
 * là bản sao thứ tư của câu SQL đã có trong `repo/ad-rewards.ts` và
 * `repo/ad-sessions.ts`. Hệ quả không phải là crash mà là TRÔI: đổi cách tính
 * `day` (múi giờ) ở repo thì route vẫn dùng công thức cũ, và quy ước "SQL chỉ ở
 * repo" âm thầm hết đúng — đúng lúc không ai còn nhìn.
 *
 * ── Vì sao quét source thay vì chạy thật ───────────────────────────────────
 * Đây là bất biến về CẤU TRÚC, không phải về hành vi. Chạy route thật với
 * PGlite chỉ chứng minh "hôm nay nó trả đúng số", không cấm được câu SQL thứ
 * năm được thêm vào tuần sau.
 */

import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')

/** Mọi file `route.ts` dưới `src/app`. */
function routeFiles(dir: string): string[] {
  const found: string[] = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) found.push(...routeFiles(full))
    else if (entry.name === 'route.ts') found.push(full)
  }
  return found
}

/** Bỏ comment + string literal trong template/`'...'` không cần: SQL luôn viết trong template. */
function stripComments(text: string): string {
  return text
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split(/\r?\n/)
    .filter((line) => !line.trimStart().startsWith('//'))
    .join('\n')
}

/**
 * Nhận diện câu SQL. `\b` đặt SAU nhóm là bẫy: `SELECT\s+[\w*]` khớp tới "c"
 * của "count" rồi `\b` đòi biên từ ngay giữa "count" ⇒ KHÔNG khớp gì cả (đã
 * đo: regex cũ trả `false` cho câu SELECT thật). Vì vậy đòi khoảng trắng ngay
 * sau từ khoá thay vì dựa vào biên từ.
 */
const SQL_PATTERN = /\b(SELECT\s|INSERT\s+INTO\s|UPDATE\s+\w+\s+SET\s|DELETE\s+FROM\s)/i

describe('I3 — không có SQL trong route handler', () => {
  const files = routeFiles(path.join(root, 'src/app'))
  const offenders: string[] = []

  for (const file of files) {
    const code = stripComments(fs.readFileSync(file, 'utf8'))
    if (SQL_PATTERN.test(code)) offenders.push(path.relative(root, file))
  }

  it('quét được route (test tự nó không rỗng)', () => {
    // Nếu glob hỏng, `offenders` luôn rỗng và test xanh giả.
    expect(files.length).toBeGreaterThan(10)
  })

  it('mọi route đi qua `server/repo/*`', () => {
    expect(offenders).toEqual([])
  })
})
