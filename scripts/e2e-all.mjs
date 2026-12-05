#!/usr/bin/env node
/**
 * e2e-all.mjs — chạy TOÀN BỘ kiểm thử end-to-end và in bảng tổng kết.
 *
 *   node scripts/e2e-all.mjs https://localhost wss://localhost/ws
 *   node scripts/e2e-all.mjs https://caroduo.com wss://caroduo.com/ws --full
 *
 * ── Vì sao có script này ───────────────────────────────────────────────────
 * Bộ E2E chia thành chục file, mỗi file cần tham số khác nhau (có file cần WS,
 * có file không). Chạy tay dễ quên tham số ⇒ script chạy ra kết quả rỗng mà
 * tưởng là pass (đã xảy ra 2026-12-02 với `e2e-realtime`). Runner này truyền
 * đúng tham số cho từng file và coi "không có dòng pass/fail" là FAIL.
 *
 * ── Thứ tự có chủ đích ─────────────────────────────────────────────────────
 * `e2e-rate-limit` chạy CUỐI: nó cố tình bắn hết quota của một người chơi, nên
 * nếu chạy sớm có thể làm các test sau (dùng chung IP) chạm trần.
 */

import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import fs from 'node:fs'
import path from 'node:path'

import { SUITE as SUITE_ENTRIES, EXTRA as EXTRA_ENTRIES, resolveArgs } from './e2e-suite.mjs'

const BASE = (process.argv[2] ?? 'https://localhost').replace(/\/$/, '')
const WS = process.argv[3] ?? `${BASE.replace(/^http/, 'ws')}/ws`
const FULL = process.argv.includes('--full')

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)))

/**
 * Đọc `PUBLIC_ORIGIN` từ `.env` (nếu có) để truyền cho các script con.
 *
 * Vì sao cần: khi server cấu hình `PUBLIC_ORIGIN` (production hoặc tunnel), app
 * CỐ Ý trả origin đó thay vì Host header. `e2e-share-link` phải biết kỳ vọng
 * này, nếu không nó sẽ báo "sai host" một cách sai lệch — đúng cái đã xảy ra
 * 2026-12-02 khiến 3 assert đỏ oan.
 */
function readEnvOrigin() {
  if (process.env.PUBLIC_ORIGIN !== undefined && process.env.PUBLIC_ORIGIN !== '') {
    return process.env.PUBLIC_ORIGIN.trim().replace(/\/$/, '')
  }
  try {
    const text = fs.readFileSync(path.join(ROOT, '.env'), 'utf8')
    for (const raw of text.split(/\r?\n/)) {
      const line = raw.trim()
      if (line.startsWith('#') || !line.includes('=')) continue
      const eq = line.indexOf('=')
      const key = line.slice(0, eq).trim()
      if (key !== 'PUBLIC_ORIGIN') continue
      const value = line.slice(eq + 1).trim().replace(/^["']|["']$/g, '')
      if (value !== '') return value.replace(/\/$/, '')
    }
  } catch {
    // Không có .env — bình thường ở CI; các script tự dùng Host header.
  }
  return ''
}

const ENV_ORIGIN = readEnvOrigin()

/**
 * Mỗi mục: script + có cần WS không.
 * Danh mục nằm ở `scripts/e2e-suite.mjs` để test so được với thư mục thật —
 * xem `tests/unit/e2e-runner-coverage.test.ts`. Trước đây danh mục nằm inline
 * ở đây và `e2e-room-lifecycle.mjs` bị bỏ sót khỏi mọi lần chạy.
 */
const SUITE = SUITE_ENTRIES

/** Chạy thêm khi có `--full` — tốn thời gian nên không mặc định. */
const EXTRA = EXTRA_ENTRIES

function run(entry) {
  return new Promise((resolve) => {
    const argv = resolveArgs(entry, BASE, WS)

    const started = Date.now()
    const child = spawn(process.execPath, [path.join(ROOT, 'scripts', entry.script), ...argv], {
      cwd: ROOT,
      env: {
        ...process.env,
        NODE_TLS_REJECT_UNAUTHORIZED: process.env.NODE_TLS_REJECT_UNAUTHORIZED ?? '0',
        // Script con cần biết origin server sẽ trả để kiểm đúng kỳ vọng.
        ...(ENV_ORIGIN !== '' ? { PUBLIC_ORIGIN: ENV_ORIGIN } : {}),
      },
      stdio: ['ignore', 'pipe', 'pipe'],
    })

    let out = ''
    child.stdout.on('data', (d) => {
      out += d.toString()
    })
    child.stderr.on('data', (d) => {
      out += d.toString()
    })

    const timer = setTimeout(() => child.kill('SIGKILL'), 10 * 60 * 1000)

    child.on('close', () => {
      clearTimeout(timer)
      // Tổng kết của mỗi script là dòng cuối có dạng "N pass / M fail"
      // hoặc "PASS — ..." / "FAIL — ...".
      const passFail = [...out.matchAll(/(\d+)\s*pass\s*\/\s*(\d+)\s*fail/gi)].pop()
      const verdict = [...out.matchAll(/^(PASS|FAIL)\b/gm)].pop()

      let passed = null
      let failed = null
      if (passFail !== undefined) {
        passed = Number(passFail[1])
        failed = Number(passFail[2])
      } else if (verdict !== undefined) {
        passed = verdict[1] === 'PASS' ? -1 : 0
        failed = verdict[1] === 'PASS' ? 0 : -1
      }

      // SKIP hợp lệ: script tự báo phần tính năng chưa cấu hình (vd ADS_PROVIDER
      // =none) và đã kiểm phần còn kiểm được. Không phải lỗi, cũng không phải
      // "đã kiểm xong" — phải hiện riêng để người đọc biết còn nợ.
      const skipped = /^SKIP\b/m.test(out)

      resolve({
        name: entry.name,
        what: entry.what,
        ms: Date.now() - started,
        passed,
        failed,
        skipped,
        measureOnly: entry.measureOnly === true,
        out,
        // Không đọc được kết quả = FAIL. Đây chính là lỗi đã gặp: script chạy
        // thiếu tham số nên không in gì và bị tưởng là thành công.
        noVerdict: passed === null && !skipped && entry.measureOnly !== true,
      })
    })
  })
}

function fmtMs(ms) {
  return ms < 1000 ? `${ms}ms` : `${(ms / 1000).toFixed(1)}s`
}

async function main() {
  console.log(`Chạy toàn bộ E2E\n  HTTP: ${BASE}\n  WS  : ${WS}`)
  if (ENV_ORIGIN !== '') console.log(`  PUBLIC_ORIGIN: ${ENV_ORIGIN} (từ .env)`)
  console.log('')

  const entries = FULL ? [...SUITE, ...EXTRA] : SUITE
  const results = []

  for (const entry of entries) {
    process.stdout.write(`▸ ${entry.name.padEnd(13)} ${entry.what} … `)
    const r = await run(entry)
    results.push(r)

    if (r.noVerdict) console.log(`✗ KHÔNG ĐỌC ĐƯỢC KẾT QUẢ (${fmtMs(r.ms)})`)
    else if (r.measureOnly) console.log(`• đo xong (${fmtMs(r.ms)})`)
    else if (r.failed !== null && r.failed !== 0) console.log(`✗ ${r.failed} fail`)
    else if (r.skipped) console.log(`⊘ SKIP (${r.passed ?? 0} assert vẫn kiểm) (${fmtMs(r.ms)})`)
    else console.log(`✓ ${r.passed === -1 ? 'pass' : `${r.passed} pass`} (${fmtMs(r.ms)})`)
  }

  // `failed` có thể null (script chỉ in SKIP) ⇒ không được coi là hỏng.
  const bad = results.filter((r) => r.noVerdict || (r.failed !== null && r.failed !== 0))
  const skipped = results.filter((r) => r.skipped && !bad.includes(r))
  const measured = results.filter((r) => r.measureOnly)

  console.log('\n' + '='.repeat(64))
  console.log('TỔNG KẾT')
  console.log('='.repeat(64))
  const totalPass = results.reduce((s, r) => s + Math.max(0, r.passed ?? 0), 0)
  const totalFail = results.reduce((s, r) => s + Math.max(0, r.failed ?? 0), 0)
  const totalMs = results.reduce((s, r) => s + r.ms, 0)
  const judged = results.length - measured.length
  console.log(`Suite    : ${judged - bad.length - skipped.length}/${judged} đạt`)
  if (skipped.length > 0) console.log(`Bỏ qua   : ${skipped.map((r) => r.name).join(', ')} (chưa cấu hình — xem chi tiết bên dưới)`)
  if (measured.length > 0) console.log(`Chỉ đo    : ${measured.map((r) => r.name).join(', ')} (công cụ đo, không chấm đạt/không)`)
  console.log(`Assert   : ${totalPass} pass / ${totalFail} fail`)
  console.log(`Thời gian: ${fmtMs(totalMs)}`)

  if (measured.length > 0) {
    console.log('\nSố đo (tự đối chiếu ngưỡng):')
    for (const r of measured) {
      const lines = r.out
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter((l) => /^(HTTP|WS)\b/.test(l))
      for (const line of lines) console.log(`  ${line}`)
    }
  }

  if (skipped.length > 0) {
    console.log('\nVì sao bỏ qua:')
    for (const r of skipped) {
      const line = r.out.split(/\r?\n/).find((l) => l.startsWith('SKIP'))
      console.log(`  ${r.name}: ${line ?? '(không rõ)'}`)
    }
  }

  if (bad.length > 0) {
    console.log('\nCần xem:')
    for (const r of bad) {
      console.log(`\n── ${r.name} (${r.script ?? r.what}) ──`)
      const lines = r.out.split(/\r?\n/).filter((l) => l.trim() !== '')
      // In phần đuôi: đủ để thấy assert hỏng, không đổ cả log.
      console.log(lines.slice(-18).join('\n'))
    }
    console.log(`\nFAIL — ${bad.length} suite hỏng`)
    process.exit(1)
  }

  console.log('\nPASS — toàn bộ E2E xanh')
}

main().catch((e) => {
  console.error('RUNNER CRASH:', e.message)
  process.exit(1)
})
