/**
 * Cổng E2E phải phủ HẾT script E2E đang có trong `scripts/`.
 *
 * ── Vì sao có test này ──────────────────────────────────────────────────────
 * `scripts/e2e-room-lifecycle.mjs` khoá đúng lỗi nguy hiểm nhất của dự án: phòng
 * không bao giờ đóng ⇒ mã phòng không được nhả ⇒ phòng khác chiếm mã ⇒ người
 * chơi bị trỏ sang bàn người lạ. Nó tồn tại, nó chạy xanh khi gọi tay… nhưng nó
 * KHÔNG nằm trong danh sách của `e2e-all.mjs`.
 *
 * Hệ quả: `pnpm e2e:all` — cổng mà mọi lần "E2E xanh" đều dựa vào — không hề
 * chạy bài kiểm quan trọng nhất. Đây đúng kiểu "xanh giả": không script nào báo
 * đỏ, chỉ đơn giản là không ai gọi.
 *
 * Test này so danh mục với thư mục thật, nên thêm một script E2E mới mà quên
 * đăng ký (hoặc lỡ tay gỡ một mục) là đỏ ngay.
 */

import { describe, it, expect } from 'vitest'
import { readdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { SUITE, EXTRA, EXCLUDED, resolveArgs } from '../../scripts/e2e-suite.mjs'
import type { SuiteEntry } from '../../scripts/e2e-suite.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const scriptsDir = path.join(root, 'scripts')

function allScriptsOnDisk(): string[] {
  return readdirSync(scriptsDir)
    .filter((name) => /^e2e-.*\.mjs$/.test(name))
    .sort()
}

/** Mọi file script trên đĩa — dùng cho phép kiểm "danh mục trỏ tới file có thật". */
function allFilesOnDisk(): string[] {
  return readdirSync(scriptsDir)
}

describe('danh mục E2E phủ đủ script trên đĩa', () => {
  it('mỗi script e2e-*.mjs phải được chạy HOẶC bị loại trừ có ghi lý do', () => {
    const registered = [
      ...SUITE.map((e: { script: string }) => e.script),
      ...EXTRA.map((e: { script: string }) => e.script),
      ...EXCLUDED.map((e: { script: string }) => e.script),
    ]
    const onDisk = allScriptsOnDisk()
    const missing = onDisk.filter((name) => !registered.includes(name))
    expect(missing, `script E2E chưa được đăng ký trong scripts/e2e-suite.mjs: ${missing.join(', ')}`)
      .toEqual([])
  })

  it('không đăng ký script không tồn tại (đổi tên mà quên sửa danh mục)', () => {
    const onDisk = allFilesOnDisk()
    const registered = [
      ...SUITE.map((e: { script: string }) => e.script),
      ...EXTRA.map((e: { script: string }) => e.script),
      ...EXCLUDED.map((e: { script: string }) => e.script),
    ]
    const ghost = registered.filter((name) => !onDisk.includes(name))
    expect(ghost, `danh mục trỏ tới file không có: ${ghost.join(', ')}`).toEqual([])
  })

  it('không có mục trùng lặp', () => {
    const registered = [
      ...SUITE.map((e: { script: string }) => e.script),
      ...EXTRA.map((e: { script: string }) => e.script),
      ...EXCLUDED.map((e: { script: string }) => e.script),
    ]
    expect(new Set(registered).size).toBe(registered.length)
  })

  /**
   * `e2e-room-lifecycle` là bài duy nhất đi qua ĐÚNG đường production cho vòng
   * đời phòng (tạo → nhận ghế → chơi tới thắng → phòng đóng → mã tái dùng →
   * đấu lại). Unit test INSERT thẳng status vào DB nên không bắt được lớp lỗi
   * này. Nó phải nằm trong SUITE mặc định, không được chỉ nằm ở "chạy tay".
   */
  it('e2e-room-lifecycle nằm trong bộ chạy mặc định', () => {
    const suiteScripts = SUITE.map((e: { script: string }) => e.script)
    expect(suiteScripts).toContain('e2e-room-lifecycle.mjs')
  })

  it('mỗi mục loại trừ phải ghi rõ lý do', () => {
    for (const entry of EXCLUDED as Array<{ script: string; why?: string }>) {
      expect((entry.why ?? '').length, `${entry.script} thiếu "why"`).toBeGreaterThan(10)
    }
  })

  it('mỗi mục trong SUITE phải có nhãn "what" để bảng tổng kết đọc được', () => {
    for (const entry of SUITE as Array<{ script: string; what?: string }>) {
      expect((entry.what ?? '').length, `${entry.script} thiếu "what"`).toBeGreaterThan(3)
    }
  })
})

describe('resolveArgs — tham số phải khớp ĐÚNG thứ tự từng script', () => {
  const BASE = 'https://ex'
  const WS = 'wss://ex/ws'

  /**
   * Lấy mục EXTRA theo tên script, NÉM nếu không thấy.
   *
   * Bản cũ viết `(EXTRA as Array<{script:string}>).find(...)` rồi truyền thẳng
   * `entry` (có thể `undefined`) vào `resolveArgs`. Hai hệ quả, cả hai đều xấu:
   *
   *  1. Typecheck ĐỎ (`noUncheckedIndexedAccess` ⇒ `| undefined` không gán được
   *     cho `Pick<SuiteEntry, 'args' | 'needWs'>`) — đo 2026-12-05: 4 lỗi
   *     TS2345 tại đúng 4 chỗ dưới đây.
   *  2. Ép kiểu về `{ script: string }` làm TypeScript QUÊN mất `args`, nên
   *     không còn gì bảo đảm mục đó thật sự có mẫu tham số. Test vẫn xanh khi
   *     ai đó xoá `args` khỏi một mục EXTRA, vì `resolveArgs` rơi vào nhánh
   *     mặc định và trả `[base]` — trùng hợp đúng bằng kỳ vọng ở vài ca.
   */
  function extraEntry(script: string): SuiteEntry {
    const entry = (EXTRA as SuiteEntry[]).find((e) => e.script === script)
    if (entry === undefined) {
      throw new Error(`scripts/e2e-suite.mjs: EXTRA không có mục "${script}"`)
    }
    return entry
  }

  it('script HTTP thuần nhận đúng 1 tham số', () => {
    expect(resolveArgs({ needWs: false }, BASE, WS)).toEqual([BASE])
  })

  it('script cần WS nhận [base, ws]', () => {
    expect(resolveArgs({ needWs: true }, BASE, WS)).toEqual([BASE, WS])
  })

  it('mỗi mục EXTRA đều khai báo args (nếu không, thứ tự tham số do ngẫu nhiên quyết định)', () => {
    for (const entry of EXTRA as SuiteEntry[]) {
      expect(entry.args, `${entry.script} thiếu "args"`).toBeDefined()
    }
  })

  it('load-200 nhận [base, ws, "200"] — KHÔNG phải [ws, ...]', () => {
    expect(resolveArgs(extraEntry('load-200.mjs'), BASE, WS)).toEqual([BASE, WS, '200'])
  })

  it('capacity-probe nhận [ws, "200", "20", base] — WS đứng ĐẦU', () => {
    expect(resolveArgs(extraEntry('capacity-probe.mjs'), BASE, WS)).toEqual([WS, '200', '20', BASE])
  })

  it('rtt-probe nhận [base, ws, "10"]', () => {
    expect(resolveArgs(extraEntry('rtt-probe.mjs'), BASE, WS)).toEqual([BASE, WS, '10'])
  })

  it('e2e-sse-ttl nhận [base, "240"]', () => {
    expect(resolveArgs(extraEntry('e2e-sse-ttl.mjs'), BASE, WS)).toEqual([BASE, '240'])
  })
})
