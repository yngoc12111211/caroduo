/**
 * NFR-O4 — hợp đồng của job WCM hàng giờ.
 *
 * Integration test (`tests/integration/wcm-backfill.test.ts`) đã kiểm SQL trên
 * PGlite thật. File này kiểm phần còn thiếu: script CLI không tự copy SQL,
 * được đóng gói trong image và có dòng cron trong runbook — nếu quên một trong
 * ba thì job "có code nhưng không bao giờ chạy" trên production.
 */

import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import {
  DEFAULT_LOOKBACK_DAYS,
  recomputeWcm,
} from '../../src/server/repo/wcm-backfill'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const read = (name: string) => fs.readFileSync(path.join(root, name), 'utf8')

describe('NFR-O4 — recomputeWcm export', () => {
  it('mặc định nhìn lại 14 ngày (đủ so sánh 7 ngày gần + 7 ngày trước)', () => {
    expect(DEFAULT_LOOKBACK_DAYS).toBe(14)
    expect(typeof recomputeWcm).toBe('function')
  })
})

describe('NFR-O4 — script + packaging + runbook', () => {
  const script = read('scripts/wcm-job.mjs')
  const compose = read('docker-compose.yml')
  const dockerfile = read('Dockerfile')
  const pkg = JSON.parse(read('package.json')) as { scripts: Record<string, string> }
  const runbook = read('docs/deploy.md')

  it('script có shebang và import LOGIC đã compile, không copy SQL', () => {
    expect(script.split(/\r?\n/)[0]).toBe('#!/usr/bin/env node')
    expect(script).toContain("from '../dist/server/repo/wcm-backfill.js'")
    expect(script).toContain('recomputeWcm(')
    // I3: SQL chỉ ở repo/. Script CLI không được tự viết câu lệnh.
    expect(script).not.toMatch(/\b(SELECT|DELETE FROM|INSERT INTO)\b/i)
  })

  it('script phân biệt exit 0 / 1 / 2 và đóng pool trong mọi trường hợp', () => {
    expect(script).toContain('process.exit(2)') // sai --lookback
    expect(script).toContain('process.exitCode = 1') // DB lỗi
    expect(script).toContain('finally')
    expect(script).toContain('pool.end()')
  })

  it('có script pnpm + service compose profile tools + copy vào image', () => {
    expect(pkg.scripts['wcm:job']).toContain('scripts/wcm-job.mjs')
    expect(compose).toMatch(/^\s{2}jobs:/m)
    expect(compose).toContain("profiles: ['tools']")
    expect(compose).toContain("command: ['node', 'scripts/wcm-job.mjs']")
    expect(dockerfile).toContain('COPY --from=builder /app/scripts/wcm-job.mjs')
  })

  it('runbook có dòng cron mỗi giờ, cùng chương trình với script', () => {
    expect(runbook).toMatch(/0 \* \* \* \*[\s\S]{0,180}?wcm-job\.mjs/)
    expect(runbook).toContain('NFR-O4')
    expect(runbook).toContain('idempotent')
  })
})
