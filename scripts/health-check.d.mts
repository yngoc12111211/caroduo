/** Kiểu của scripts/health-check.mjs — dùng trong test (7-6 AC4). */

export interface CheckResult {
  name: string
  ok: boolean
  detail: string
}

export interface CheckOptions {
  fetchImpl?: (url: string) => Promise<{ status: number; text: () => Promise<string> }>
  timeoutMs?: number
  expect?: string
}

export declare function checkEndpoint(url: string, options?: CheckOptions): Promise<CheckResult>
export declare function parseErrorsTotal(body: string): number | null
export declare function runHealthCheck(
  baseUrl: string,
  options?: CheckOptions,
): Promise<CheckResult[]>
