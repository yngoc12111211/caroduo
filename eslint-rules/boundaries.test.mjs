import { describe, it, expect } from 'vitest'
import { RuleTester } from 'eslint'
import tseslint from 'typescript-eslint'
import { makeBoundaryRule, normalizeSegments, violatesZone, ZONES } from './boundaries.mjs'

/**
 * Unit test cho rule `inv/boundaries`.
 *
 * VÌ SAO test rule bằng RuleTester thay vì chỉ chạy eslint trên file mẫu:
 * nếu chỉ lint file mẫu, ai đó sửa rule sai thì test vẫn xanh miễn file mẫu
 * không đổi. RuleTester kiểm ĐÚNG hành vi rule với từng cú pháp import —
 * kể cả cú pháp chưa xuất hiện trong codebase hôm nay.
 *
 * ⚠️ GOTCHA: RuleTester mặc định dùng espree, KHÔNG parse được `import type`.
 * Không set parser → chết với "Parsing error: Unexpected token {". Đã gặp thật.
 */
const tester = new RuleTester({
  languageOptions: {
    ecmaVersion: 2022,
    sourceType: 'module',
    parser: tseslint.parser,
    parserOptions: { ecmaFeatures: { jsx: true } },
  },
})

const CORE_FILE = '/repo/src/core/rules/detect-outcome.ts'
const CLIENT_FILE = '/repo/src/client/Board.tsx'

// ────────────────────────────────────────────────────────────
// Phần 1: unit test hàm thuần (không cần AST)
// ────────────────────────────────────────────────────────────

describe('normalizeSegments', () => {
  it('xử lý . và ..', () => {
    expect(normalizeSegments('/a/b/../c')).toBe('/a/c')
    expect(normalizeSegments('/a/./b')).toBe('/a/b')
    expect(normalizeSegments('/a/b/../../c')).toBe('/c')
  })

  it('đổi backslash thành forward slash', () => {
    expect(normalizeSegments('C:\\a\\b\\..\\c')).toBe('C:/a/c')
  })

  it('không vượt quá gốc của path tuyệt đối', () => {
    expect(normalizeSegments('/a/../../../b')).toBe('/b')
  })

  it('giữ .. cho path tương đối', () => {
    expect(normalizeSegments('../a')).toBe('../a')
  })

  it('bỏ dấu / thừa', () => {
    expect(normalizeSegments('/a//b///c')).toBe('/a/b/c')
  })
})

describe('violatesZone — I1 (client/)', () => {
  const clientZone = ZONES[0]

  it('chặn alias @/core/*', () => {
    expect(violatesZone(clientZone, CLIENT_FILE, '@/core/rules/detect-outcome')).toBe(true)
  })

  it('chặn tương đối ../core/*', () => {
    expect(violatesZone(clientZone, CLIENT_FILE, '../core/rules/detect-outcome')).toBe(true)
  })

  it('chặn @/server/*', () => {
    expect(violatesZone(clientZone, CLIENT_FILE, '@/server/repo/games')).toBe(true)
  })

  it('cho phép @/shared/*', () => {
    expect(violatesZone(clientZone, CLIENT_FILE, '@/shared/types')).toBe(false)
  })

  it('cho phép react', () => {
    expect(violatesZone(clientZone, CLIENT_FILE, 'react')).toBe(false)
    expect(violatesZone(clientZone, CLIENT_FILE, 'react-dom/client')).toBe(false)
  })

  it('cho phép file cùng thư mục', () => {
    expect(violatesZone(clientZone, CLIENT_FILE, './Board')).toBe(false)
    expect(violatesZone(clientZone, CLIENT_FILE, './core/inner')).toBe(false)
  })
})

describe('violatesZone — I2 (core/)', () => {
  const coreZone = ZONES[1]

  it('chặn react và node builtin', () => {
    expect(violatesZone(coreZone, CORE_FILE, 'react')).toBe(true)
    expect(violatesZone(coreZone, CORE_FILE, 'node:fs')).toBe(true)
    expect(violatesZone(coreZone, CORE_FILE, 'zod')).toBe(true)
  })

  it('cho phép shared (alias + tương đối)', () => {
    expect(violatesZone(coreZone, CORE_FILE, '@/shared/types')).toBe(false)
    // CORE_FILE = src/core/rules/detect-outcome.ts → ../../shared = src/shared ✓
    expect(violatesZone(coreZone, CORE_FILE, '../../shared/types')).toBe(false)
  })

  it('chặn đường dẫn thoát ra ngoài src/ (không chỉ chặn tên thư mục)', () => {
    // Từ src/core/engine.ts, `../../shared` trỏ ra repo/shared — NGOÀI src/.
    // Rule phải chặn theo ĐÍCH ĐẾN, không theo chuỗi "shared" xuất hiện trong path.
    const shallowCore = '/repo/src/core/engine.ts'
    expect(violatesZone(coreZone, shallowCore, '../shared/types')).toBe(false)
    expect(violatesZone(coreZone, shallowCore, '../../shared/types')).toBe(true)
  })

  it('cho phép sibling trong core/', () => {
    expect(violatesZone(coreZone, CORE_FILE, './helper')).toBe(false)
  })
})

// ────────────────────────────────────────────────────────────
// Phần 2: RuleTester — kiểm hành vi trên AST thật
// ────────────────────────────────────────────────────────────

describe('inv/boundaries — I1 (client/)', () => {
  it('chặn import alias vào core/', () => {
    tester.run('boundaries', makeBoundaryRule(), {
      valid: [],
      invalid: [
        {
          filename: CLIENT_FILE,
          code: "import { detectOutcome } from '@/core/rules/detect-outcome'",
          errors: [{ messageId: 'forbidden' }],
        },
      ],
    })
  })

  it('chặn import tương đối vào core/ — không chỉ alias', () => {
    tester.run('boundaries', makeBoundaryRule(), {
      valid: [],
      invalid: [
        {
          filename: CLIENT_FILE,
          code: "import { detectOutcome } from '../core/rules/detect-outcome'",
          errors: [{ messageId: 'forbidden' }],
        },
      ],
    })
  })

  it('cho phép shared/, react, sibling', () => {
    tester.run('boundaries', makeBoundaryRule(), {
      valid: [
        { filename: CLIENT_FILE, code: "import type { GameState } from '@/shared/types'" },
        { filename: CLIENT_FILE, code: "import { useState } from 'react'" },
        { filename: CLIENT_FILE, code: "import { Board } from './Board'" },
        { filename: CLIENT_FILE, code: "import { x } from './core/inner'" },
      ],
      invalid: [],
    })
  })
})

describe('inv/boundaries — I2 (core/)', () => {
  it('chặn react trong core/', () => {
    tester.run('boundaries', makeBoundaryRule(), {
      valid: [],
      invalid: [
        {
          filename: CORE_FILE,
          code: "import { useState } from 'react'",
          errors: [{ messageId: 'forbidden' }],
        },
      ],
    })
  })

  it('chặn ĐỦ 6 đường vòng (AC4)', () => {
    tester.run('boundaries', makeBoundaryRule(), {
      valid: [],
      invalid: [
        {
          filename: CORE_FILE,
          code: `
            import 'node:fs'
            import type { FC } from 'react'
            export { render } from 'react-dom'
            export * from 'react-dom/server'
            const p = import('node:path')
            const r = require('node:os')
          `,
          // Đúng 6 lỗi — không 5, không 7
          errors: Array.from({ length: 6 }, () => ({ messageId: 'forbidden' })),
        },
      ],
    })
  })

  it('cho phép shared/ và sibling trong core/', () => {
    tester.run('boundaries', makeBoundaryRule(), {
      valid: [
        { filename: CORE_FILE, code: "import type { GameState } from '@/shared/types'" },
        { filename: CORE_FILE, code: "import type { GameState } from '../../shared/types'" },
        { filename: CORE_FILE, code: "import { helper } from './helper'" },
      ],
      invalid: [],
    })
  })
})

describe('inv/boundaries — không can thiệp ngoài zone (AC5)', () => {
  it('bỏ qua app/, server/, shared/', () => {
    tester.run('boundaries', makeBoundaryRule(), {
      valid: [
        { filename: '/repo/src/app/page.tsx', code: "import { x } from '@/core/rules/detect-outcome'" },
        { filename: '/repo/src/server/ws/gateway.ts', code: "import { x } from '@/core/rules/detect-outcome'" },
        { filename: '/repo/src/shared/types.ts', code: "import { z } from 'zod'" },
      ],
      invalid: [],
    })
  })

  it('bỏ qua file ngoài src/', () => {
    tester.run('boundaries', makeBoundaryRule(), {
      valid: [{ filename: '/repo/eslint-rules/boundaries.mjs', code: "import x from 'node:path'" }],
      invalid: [],
    })
  })
})
