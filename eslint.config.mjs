import { FlatCompat } from '@eslint/eslintrc'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import tseslint from 'typescript-eslint'
import { boundariesPlugin } from './eslint-rules/boundaries.mjs'

/**
 * ESLint flat config — CaroDuo.
 *
 * Hai nhóm luật, hai mục đích khác nhau:
 *
 *   1. `next/core-web-vitals` — luật React/Next (hooks, `next/image`, `next/link`,
 *      accessibility). Bật ở story 2-1, khi có React component thật để lint.
 *      Bật sớm hơn chỉ tạo cảnh báo nhiễu trên code chưa tồn tại.
 *
 *   2. `inv/boundaries` — luật tự viết, cưỡng chế invariant I1/I2 của kiến trúc.
 *      Đặt SAU `next/core-web-vitals` để không bị config kia ghi đè.
 *
 * ── Vì sao dùng FlatCompat ────────────────────────────────────────────────
 * `eslint-config-next@15` vẫn ở định dạng eslintrc (`extends`, `plugins` dạng
 * mảng chuỗi). ESLint 9 chỉ đọc flat config. `FlatCompat` là cầu nối chính
 * thức của ESLint cho tình huống này.
 *
 * ── Vì sao KHÔNG bật `next/typescript` ────────────────────────────────────
 * Preset đó kéo theo `typescript-eslint` recommended-type-checked, bật
 * `no-explicit-any`, `no-unsafe-*`… Trên codebase này nó tạo hàng trăm cảnh báo
 * về kiểu của `pg` và `PGlite` (thư viện bên ngoài) mà không bắt được lỗi thật.
 * `tsc --noEmit` đã là cổng kiểu mạnh hơn. Bật khi nào có lý do cụ thể.
 */

const compat = new FlatCompat({
  baseDirectory: dirname(fileURLToPath(import.meta.url)),
})

export default tseslint.config(
  {
    ignores: [
      'dist/**',
      'node_modules/**',
      '.next/**',
      'coverage/**',
      // Fixture cố tình vi phạm — lint riêng bằng config test, không lint ở đây.
      'tests/fixtures/**',
    ],
  },
  ...compat.extends('next/core-web-vitals'),
  {
    files: ['**/*.ts', '**/*.tsx'],
    languageOptions: {
      parser: tseslint.parser,
      parserOptions: {
        ecmaVersion: 2022,
        sourceType: 'module',
        ecmaFeatures: { jsx: true },
      },
      globals: {
        console: 'readonly',
        process: 'readonly',
        require: 'readonly',
        module: 'readonly',
        __dirname: 'readonly',
      },
    },
    plugins: {
      inv: boundariesPlugin,
    },
    rules: {
      'inv/boundaries': 'error',
    },
  },
)
