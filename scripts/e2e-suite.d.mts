/**
 * Kiểu của scripts/e2e-suite.mjs — dùng trong test phủ danh mục E2E.
 */

export interface SuiteEntry {
  name: string
  script: string
  needWs?: boolean
  what: string
  measureOnly?: boolean
  /** Chỉ có ở EXTRA: mẫu tham số, `{BASE}` / `{WS}` được runner thay. */
  args?: string[]
}

export interface ExcludedEntry {
  script: string
  why: string
}

export declare const SUITE: SuiteEntry[]
export declare const EXTRA: SuiteEntry[]
export declare const EXCLUDED: ExcludedEntry[]

/**
 * Tính argv cho một mục danh mục. `{BASE}` / `{WS}` được thay bằng tham số thật.
 * `entry.args` không có ⇒ script HTTP nhận `[base]`, script WS nhận `[base, ws]`.
 */
export declare function resolveArgs(
  entry: Pick<SuiteEntry, 'args' | 'needWs'>,
  base: string,
  ws: string,
): string[]
