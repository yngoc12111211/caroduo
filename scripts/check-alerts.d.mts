/** Kiểu của scripts/check-alerts.mjs — dùng trong test NFR-O5. */

export interface Alert {
  code: string
  severity: 'critical' | 'warning'
  message: string
  value: number
  threshold: number
}

export interface FetchOptions {
  fetchImpl?: (url: string, init?: { signal?: AbortSignal }) => Promise<{
    status: number
    text: () => Promise<string>
  }>
  timeoutMs?: number
}

export interface FetchResult {
  ok: boolean
  body: string
  detail: string
}

export interface AlertCheckResult {
  ok: boolean
  alerts: Alert[]
  detail: string
}

export interface AlertState {
  codes: string
  at: number
}

export declare const ERROR_RATE_THRESHOLD: number
export declare const WCM_DROP_THRESHOLD: number
export declare const DEFAULT_COOLDOWN_MS: number

export declare function parseMetrics(body: string): Record<string, number>
export declare function evaluateAlerts(metrics: Record<string, number | undefined>): Alert[]
export declare function shouldSendAlert(
  codes: string[],
  state: AlertState | null,
  nowMs?: number,
  cooldownMs?: number,
): boolean
export declare function fetchMetrics(baseUrl: string, options?: FetchOptions): Promise<FetchResult>
export declare function runAlertCheck(baseUrl: string, options?: FetchOptions): Promise<AlertCheckResult>

/** Tách tham số CLI: cờ `--state` không được ăn mất URL. */
export declare function parseArgs(args: string[]): {
  baseUrl: string | undefined
  stateFile: string | undefined
  error: string | null
}

/** Đọc state đã lưu. File không có/hỏng ⇒ null. */
export declare function readState(file: string): AlertState | null

/** Ghi state nguyên tử, tự tạo thư mục cha. `false` khi không ghi được. */
export declare function writeState(file: string, codes: string[], nowMs: number): boolean
