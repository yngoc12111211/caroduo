/**
 * ESLint rule cưỡng chế ranh giới module (invariant I1 và I2).
 *
 * Tách thành file riêng (không nằm trong eslint.config.mjs) vì:
 *   1. Có thể unit-test chính cái rule bằng RuleTester.
 *   2. eslint.config.mjs giữ được vai trò "khai báo cấu hình", không lẫn logic.
 *
 * ── Vì sao KHÔNG dùng rule có sẵn ──────────────────────────────────────────
 * `no-restricted-imports` là deny-list → không diễn đạt được I2 (allow-list:
 *   core/ chỉ được import shared/, cấm mọi thứ khác).
 * `import/no-restricted-paths` giải quyết theo file thật nhưng BỎ QUA bare
 *   specifier → `import { useState } from 'react'` trong core/ không bị bắt.
 *   Đã kiểm chứng bằng thực nghiệm.
 * ⇒ Phải tự viết. Rule này ~100 dòng và không phụ thuộc package nào.
 *
 * ── Vì sao KHÔNG dùng path.resolve ─────────────────────────────────────────
 * Trên Windows `path.resolve` thêm drive letter (C:), trên Linux thì không.
 * So sánh chuỗi với path POSIX sẽ luôn thất bại trên Windows ⇒ rule không
 * chặn gì cả, im lặng. Đã gặp thật qua unit test.
 */

/**
 * Ranh giới module — nguồn sự thật là `architecture-decision.md`.
 *
 * `target`      : thư mục được bảo vệ (tính từ `src/`)
 * `allowPaths`  : thư mục con của `src/` được phép import
 * `allowPackages`: bare specifier được phép (npm package)
 */
export const ZONES = [
  {
    target: 'client',
    allowPaths: ['shared'],
    allowPackages: ['react', 'react-dom', 'next'],
    message:
      'I1: client/ chỉ được import shared/ và React. KHÔNG được import core/ hay server/.',
  },
  {
    target: 'core',
    allowPaths: ['shared'],
    allowPackages: [],
    message:
      'I2: core/ chỉ được import shared/. Hàm thuần, không React, không DB, không HTTP.',
  },
]

/**
 * Chuẩn hoá đường dẫn THUẦN CHUỖI — xử lý `.` và `..`, không chạm filesystem.
 *
 * Tất định trên mọi OS: chỉ thay `\` bằng `/`, rồi xử lý từng segment.
 *
 * @param {string} input đường dẫn (có thể tuyệt đối hoặc tương đối)
 * @returns {string} đường dẫn đã chuẩn hoá, dùng `/` làm dấu phân cách
 */
export function normalizeSegments(input) {
  const isAbsolute = input.startsWith('/')
  const parts = input.replace(/\\/g, '/').split('/')
  const out = []

  for (const part of parts) {
    if (part === '' || part === '.') continue

    if (part === '..') {
      // Không vượt quá gốc: nếu không còn gì để pop thì bỏ qua (path tuyệt đối)
      // hoặc giữ nguyên `..` (path tương đối).
      if (out.length > 0 && out[out.length - 1] !== '..') out.pop()
      else if (!isAbsolute) out.push('..')
      continue
    }

    out.push(part)
  }

  return (isAbsolute ? '/' : '') + out.join('/')
}

/**
 * Ghép thư mục chứa file với specifier tương đối, rồi chuẩn hoá.
 *
 * @param {string} filePath đường dẫn file đang lint
 * @param {string} specifier chuỗi import (bắt đầu bằng `.`)
 * @returns {string} đường dẫn tuyệt đối đã chuẩn hoá
 */
export function resolveRelative(filePath, specifier) {
  const normalizedFile = filePath.replace(/\\/g, '/')
  const dir = normalizedFile.slice(0, normalizedFile.lastIndexOf('/'))
  return normalizeSegments(`${dir}/${specifier}`)
}

/**
 * Kiểm tra một specifier có vi phạm zone hay không.
 * Tách riêng để unit-test được mà không cần dựng AST.
 *
 * @returns {boolean} true nếu vi phạm
 */
export function violatesZone(zone, filename, source) {
  const normalizedFile = filename.replace(/\\/g, '/')
  const srcRoot = normalizedFile.indexOf('/src/')
  if (srcRoot === -1) return false

  const base = normalizedFile.slice(0, srcRoot + '/src/'.length)
  const targetDir = base + zone.target + '/'

  // 1. Alias `@/...` → đường dẫn tuyệt đối
  if (source.startsWith('@/')) {
    const resolved = normalizeSegments(base + source.slice(2))
    if (resolved === targetDir.slice(0, -1) || resolved.startsWith(targetDir)) return false
    return !zone.allowPaths.some((p) => resolved.startsWith(base + p + '/'))
  }

  // 2. Đường dẫn tương đối
  if (source.startsWith('.')) {
    const resolved = resolveRelative(normalizedFile, source)
    if (resolved === targetDir.slice(0, -1) || resolved.startsWith(targetDir)) return false
    return !zone.allowPaths.some((p) => resolved.startsWith(base + p + '/'))
  }

  // 3. Bare specifier (react, node:fs, zod, …)
  return !zone.allowPackages.some((p) => source === p || source.startsWith(p + '/'))
}

/**
 * Tạo rule. Tham số `zones` có thể truyền vào để test với zone tuỳ biến.
 */
export function makeBoundaryRule(zones = ZONES) {
  return {
    meta: {
      type: 'problem',
      docs: {
        description: 'Cưỡng chế ranh giới module (invariant I1, I2)',
      },
      schema: [],
      messages: {
        forbidden: '{{message}} ({{source}})',
      },
    },

    create(context) {
      const filename = (context.filename ?? context.physicalFilename ?? '').replace(/\\/g, '/')
      const srcRoot = filename.indexOf('/src/')
      if (srcRoot === -1) return {}

      const base = filename.slice(0, srcRoot + '/src/'.length)
      const zone = zones.find((z) => filename.startsWith(base + z.target + '/'))
      if (!zone) return {}

      /** Báo lỗi nếu specifier vi phạm zone của file hiện tại. */
      function check(node, source) {
        if (typeof source !== 'string') return
        if (!violatesZone(zone, filename, source)) return

        context.report({
          node,
          messageId: 'forbidden',
          data: { message: zone.message, source },
        })
      }

      return {
        // 1. import tĩnh + `import type` (cùng một node)
        ImportDeclaration: (node) => check(node, node.source.value),

        // 2. re-export có tên: export { x } from 'react'
        ExportNamedDeclaration: (node) => {
          if (node.source) check(node, node.source.value)
        },

        // 3. re-export toàn bộ: export * from 'react-dom'
        //    ⚠️ Đây là đường vòng dễ bị bỏ sót nhất nếu chỉ xử lý ImportDeclaration.
        ExportAllDeclaration: (node) => check(node, node.source.value),

        // 4. import động: const p = import('node:fs')
        ImportExpression: (node) => {
          if (node.source.type === 'Literal') check(node, node.source.value)
        },

        // 5. require(): const r = require('node:os')
        CallExpression: (node) => {
          if (
            node.callee.type === 'Identifier' &&
            node.callee.name === 'require' &&
            node.arguments.length === 1 &&
            node.arguments[0].type === 'Literal'
          ) {
            check(node, node.arguments[0].value)
          }
        },
      }
    },
  }
}

/** Plugin object để dùng trong flat config: `plugins: { inv: boundariesPlugin }` */
export const boundariesPlugin = {
  rules: {
    boundaries: makeBoundaryRule(),
  },
}

export default boundariesPlugin
