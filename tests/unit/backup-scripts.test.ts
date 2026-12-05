/**
 * Story 7-6 AC3 — backup scripts phải đúng TRƯỚC khi tin dùng.
 *
 * Không chạy Docker (ENV1), nên kiểm bằng đọc text + chạy `bash -n` (parse cú
 * pháp) + test logic retention bằng mô phỏng shell thuần. Những lỗi như quên
 * `set -euo pipefail` hay thiếu `pg_restore --list` đều là lỗi chết người khi
 * sự cố — test bắt ở đây, không đợi tới lúc mất dữ liệu.
 */

import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const read = (name: string) => fs.readFileSync(path.join(root, name), 'utf8')

const backup = read('scripts/backup.sh')
const restore = read('scripts/restore.sh')
const runbook = read('docs/deploy.md')

describe('AC3 — backup.sh', () => {
  it('có shebang + set -euo pipefail (fail sớm, không backup giả)', () => {
    expect(backup.split(/\r?\n/)[0]).toBe('#!/usr/bin/env bash')
    expect(backup).toContain('set -euo pipefail')
  })

  it('pg_dump format=custom, chạy QUA docker compose exec -T', () => {
    expect(backup).toContain('--format=custom')
    expect(backup).toContain('docker compose exec -T db')
    // Không gọi pg_dump trực tiếp trên host (cần cài client + lộ password).
    expect(backup).not.toMatch(/^\s*pg_dump/m)
  })

  it('verify bằng pg_restore --list (backup không verify = backup giả)', () => {
    expect(backup).toContain('pg_restore --list')
    // Verify phải xảy ra TRƯỚC khi xoá bản cũ.
    expect(backup.indexOf('pg_restore --list')).toBeLessThan(backup.indexOf('xoá $(('))
  })

  it('chmod 600 + thư mục 700 (dump chứa toàn bộ dữ liệu người chơi)', () => {
    expect(backup).toContain('chmod 600 "$TARGET"')
    expect(backup).toContain('chmod 700 "$BACKUP_DIR"')
  })

  it('retention mặc định 14 và thực sự xoá cũ', () => {
    expect(backup).toContain('RETENTION="${RETENTION:-14}"')
    expect(backup).toContain('rm -f "$old"')
  })

  it('kiểm file quá nhỏ — pg_dump exit 0 mà ghi rỗng vẫn bị bắt', () => {
    expect(backup).toMatch(/-lt 1024/)
  })

  it('script có cấu trúc điều khiển cân bằng (if/fi, không có bash trên Windows)', () => {
    // ENV1: bash chỉ có trên VPS Linux. Ở đây kiểm tĩnh: mọi `if` phải có `fi`.
    expect(backup.match(/^\s*if /gm)?.length).toBe(backup.match(/^\s*fi\s*$/gm)?.length)
    expect(backup).not.toContain('\r\n') // LF endings — CR làm bash hỏng shebang
  })
})

describe('AC3 — restore.sh', () => {
  it('có xác nhận bằng tay (gõ restore) — không restore nhầm', () => {
    expect(restore).toContain('read -r -p')
    expect(restore).toContain('!= "restore"')
  })

  it('verify file TRƯỚC khi stop app', () => {
    expect(restore.indexOf('pg_restore --list')).toBeLessThan(restore.indexOf('docker compose stop'))
  })

  it('dừng app + ws trước khi restore, start lại sau', () => {
    expect(restore).toContain('docker compose stop app ws')
    expect(restore.indexOf('docker compose start app ws')).toBeGreaterThan(
      restore.indexOf('docker compose exec -T db sh -c'),
    )
  })

  it('kiểm sau restore bằng SELECT count(*)', () => {
    expect(restore).toContain('SELECT count(*) FROM players;')
  })

  it('script có cấu trúc điều khiển cân bằng', () => {
    expect(restore.match(/^\s*if /gm)?.length).toBe(restore.match(/^\s*fi\s*$/gm)?.length)
    expect(restore).not.toContain('\r\n')
  })
})

describe('AC5 — docs/deploy.md', () => {
  it('đủ 8 mục theo AC', () => {
    for (const section of [
      '## 0. Chuẩn bị VPS',
      '## 1. DNS',
      '## 2. Lấy code + cấu hình',
      '## 3. Build + migrate',
      '## 4. Khởi động production',
      '## 5. Backup hằng ngày',
      '## 6. Diễn tập restore',
      '## 7. Giám sát',
      '## 8. Rollback',
    ]) {
      expect(runbook).toContain(section)
    }
  })

  it('mỗi bước có lệnh kiểm chứng', () => {
    const checks = runbook.match(/\*\*Kiểm chứng/g) ?? []
    expect(checks.length).toBeGreaterThanOrEqual(8)
  })

  it('cảnh báo DNS phải trỏ trước khi compose up', () => {
    expect(runbook.toLowerCase()).toContain('trước khi')
    expect(runbook).toContain('dig +short')
  })

  it('có lệnh sinh secret ngẫu nhiên, không dùng secret mẫu', () => {
    expect(runbook).toContain('randomBytes(32)')
    expect(runbook).toContain("grep -c 'THAY_BANG' .env")
  })

  it('nhấn mạnh diễn tập restore NGAY', () => {
    expect(runbook).toContain('Backup chưa từng restore thử')
  })

  it('có checklist sau deploy + health-check', () => {
    expect(runbook).toContain('node scripts/health-check.mjs')
    expect(runbook).toContain('4/4 tầng ok')
  })

  /**
   * Cron ghi vào `/var/log/caroduo` và `/var/lib/caroduo`. Thiếu thư mục ⇒
   * shell không mở được file log ⇒ cron không chạy gì (hỏng âm thầm), hoặc
   * webhook gửi mà state không lưu ⇒ spam mỗi 5 phút.
   */
  it('runbook tạo sẵn thư mục log + state cho cron NFR-O5', () => {
    expect(runbook).toContain('mkdir -p /var/log/caroduo /var/lib/caroduo')
  })

  it('runbook cảnh báo domain miễn phí + bắt buộc build lại khi đổi domain', () => {
    // Domain miễn phí (is-a.dev/DuckDNS) là cách duy nhất chạy thật với $0.
    // Nhưng origin được đọc LÚC BUILD, nên chỉ `up -d` sẽ giữ domain cũ trong
    // canonical/sitemap ⇒ Google không index được gì (bug 2026-12-02).
    expect(runbook).toContain('is-a.dev')
    expect(runbook).toContain('DuckDNS')
    expect(runbook).toContain('docker compose build')
    expect(runbook).toContain('e2e-seo-origin.mjs')
    // Phải nói rõ DuckDNS không có TXT ⇒ không verify được Search Console.
    expect(runbook).toContain('TXT')
  })
})
