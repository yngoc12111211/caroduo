import tseslint from 'typescript-eslint'
import { boundariesPlugin } from '../../../eslint-rules/boundaries.mjs'

/**
 * Config riêng cho sandbox — cố tình KHÔNG ignores gì để lint được fixture sai.
 * Import rule THẬT từ repo, không copy — nếu copy thì test sẽ pass kể cả khi
 * rule thật bị sửa sai.
 */
export default tseslint.config({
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
      require: 'readonly',
    },
  },
  plugins: { inv: boundariesPlugin },
  rules: { 'inv/boundaries': 'error' },
})
