/** Kiểu của scripts/health-check.mjs — dùng trong test (7-6 AC4). */

export interface CheckResult {
  name: string
  ok: boolean
  detail: string
  /** Chỉ có khi thành công — `checkMetrics` đọc tiếp từ đây. */
  body?: string
}

export interface MetricsResult extends CheckResult {
  /** `null` khi không đọc được / thiếu counter. */
  errorsTotal: number | null
}

export interface CheckOptions {
  fetchImpl?: (url: string) => Promise<{ status: number; text: () => Promise<string> }>
  timeoutMs?: number
  expect?: string
}

export declare function checkEndpoint(url: string, options?: CheckOptions): Promise<CheckResult>

export declare function parseErrorsTotal(body: string): number | null

/**
 * Kiểm `/metrics`: phải có `caroduo_wcm_week` VÀ `caroduo_request_errors_total`.
 * Thiếu counter lỗi ⇒ hỏng, vì "không đo được" khác "đo ra 0".
 */
export declare function checkMetrics(url: string, options?: CheckOptions): Promise<MetricsResult>

export declare function runHealthCheck(
  baseUrl: string,
  options?: CheckOptions,
): Promise<CheckResult[]>
