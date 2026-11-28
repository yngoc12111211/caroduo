import { describe, it, expect, beforeAll } from 'vitest'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'
import path from 'node:path'

const exec = promisify(execFile)
const require = createRequire(import.meta.url)

/**
 * Integration test — chạy ESLint CLI THẬT trên sandbox.
 *
 * VÌ SAO cần test này ngoài unit test RuleTester:
 * RuleTester kiểm hành vi rule. Nhưng nó KHÔNG đi qua `eslint.config.mjs` thật,
 * không đi qua cơ chế resolve file, không đi qua `context.filename` do ESLint
 * cấp. Nếu config sai (ví dụ ignores quá rộng, hoặc files pattern sai), rule
 * đúng đến mấy cũng không chạy. Đây là test chứng minh AC5.
 *
 * ⚠️ GOTCHA: KHÔNG spawn `npx.cmd` trên Windows — `execFile` trả `spawn EINVAL`
 * vì .cmd cần shell. Gọi thẳng `node <eslint bin>` là cross-platform và nhanh hơn.
 */
const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const sandbox = path.join(repoRoot, 'tests/fixtures/eslint-sandbox')

// `require.resolve('eslint/bin/eslint.js')` bị chặn bởi field `exports` của package.
// Resolve package root rồi tự nối path — hoạt động với mọi bundler/linker.
const eslintBin = path.join(
  path.dirname(require.resolve('eslint/package.json')),
  'bin',
  'eslint.js',
)

/** Chạy eslint trên sandbox, trả về danh sách kết quả đã parse. */
async function lint(target) {
  try {
    const { stdout } = await exec(
      process.execPath,
      [eslintBin, target, '--config', 'eslint.config.mjs', '--format', 'json'],
      { cwd: sandbox, maxBuffer: 10 * 1024 * 1024 },
    )
    return JSON.parse(stdout)
  } catch (err) {
    // eslint thoát code 1 khi có lỗi — stdout vẫn chứa JSON hợp lệ
    if (err.stdout) return JSON.parse(err.stdout)
    throw err
  }
}

/** Đếm tổng số message severity=error. */
function countErrors(results) {
  return results.reduce((sum, r) => sum + r.messages.filter((m) => m.severity === 2).length, 0)
}

/** Lấy message lỗi của một file cụ thể. */
function messagesOf(results, relativePath) {
  const norm = relativePath.replace(/\//g, path.sep)
  const file = results.find((r) => r.filePath.endsWith(norm))
  return file ? file.messages.filter((m) => m.severity === 2) : []
}

describe('ESLint CLI trên sandbox (AC1–AC5)', () => {
  let results

  beforeAll(async () => {
    results = await lint('.')
  }, 60_000)

  it('AC1 — chặn client/ import core/ qua alias', () => {
    const msgs = messagesOf(results, 'src/client/bad-alias.ts')
    expect(msgs).toHaveLength(1)
    expect(msgs[0].message).toContain('I1:')
    expect(msgs[0].message).toContain('@/core/rules/detect-outcome')
  })

  it('AC2 — chặn import tương đối, không chỉ alias', () => {
    const msgs = messagesOf(results, 'src/client/bad-relative.ts')
    expect(msgs).toHaveLength(1)
    expect(msgs[0].message).toContain('I1:')
  })

  it('AC3 — chặn core/ import react', () => {
    const msgs = messagesOf(results, 'src/core/bad-react.ts')
    expect(msgs).toHaveLength(1)
    expect(msgs[0].message).toContain('I2:')
  })

  it('AC4 — đúng 6 lỗi cho 6 đường vòng', () => {
    const msgs = messagesOf(results, 'src/core/bypass-all.ts')
    expect(msgs).toHaveLength(6)
    expect(msgs.every((m) => m.message.includes('I2:'))).toBe(true)
  })

  it('AC5 — 0 false-positive trên file hợp lệ', () => {
    const okFiles = [
      'src/client/good.ts',
      'src/client/core-helpers.ts',
      'src/client/core/inner.ts',
      'src/core/good.ts',
      'src/core/helper.ts',
      'src/core/rules/detect-outcome.ts',
      'src/app/page.ts',
      'src/server/handler.ts',
      'src/shared/types.ts',
    ]
    for (const f of okFiles) {
      expect(messagesOf(results, f), `false-positive ở ${f}`).toHaveLength(0)
    }
  })

  it('AC5 — tổng số lỗi đúng bằng 9 (2 I1 + 1 I2 + 6 bypass)', () => {
    expect(countErrors(results)).toBe(9)
  })
})
