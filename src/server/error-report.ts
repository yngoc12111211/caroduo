/**
 * NFR-O2 — error tracking tối giản, KHÔNG dependency (Sentry/Pino đều tăng image
 * trên VPS $5/tháng). Output đi qua `logJson` (NFR-O1) ⇒ cùng pipeline JSON.
 *
 * ── Nguyên tắc bảo mật ─────────────────────────────────────────────────────
 * `playerId` LUÔN lấy từ header `x-caroduo-player` do middleware verify
 * (3-1/A4) — KHÔNG đọc từ body. Client gửi body giả cũng không gắn được ID
 * của người khác.
 *
 * Stack/message được LỌC trước khi log: cookie, secret, token, query string
 * nhạy cảm bị thay bằng `[redacted]`. NFR-S1/S5: không bao giờ log secret.
 *
 * ── Ring buffer ────────────────────────────────────────────────────────────
 * Giới hạn số report / anonymous ID / cửa sổ để attacker không spam RAM/log.
 * Dùng Map bounded — cùng tư duy với `metrics.ts`.
 */

export const MAX_MESSAGE_CHARS = 1_000
export const MAX_STACK_CHARS = 4_000
export const MAX_URL_CHARS = 300
export const MAX_REPORTS_PER_WINDOW = 20
export const ERROR_WINDOW_MS = 60_000
const MAX_TRACKED_PLAYERS = 5_000

/** Thay các giá trị nhạy cảm bằng `[redacted]` — regex, không parse cookie. */
const SENSITIVE_PATTERNS: readonly RegExp[] = [
  // Bearer TRƯỚC — nếu key-pattern chạy trước, "Authorization: Bearer xyz" bị
  // cắt ở "Bearer", để lại token sau dấu cách.
  /(Bearer)\s+[A-Za-z0-9._-]+/gi,
  // Kèm dấu nháy quanh key VÀ value — stack/JSON thường có `"secret":"abc"`.
  /(["']?)(caroduo_pid|session|cookie|authorization|secret|token|password|api[_-]?key)\1\s*[:=]\s*["']?[^\s;,}"']+/gi,
]

export function sanitizeText(raw: string, maxChars: number): string {
  let text = raw.slice(0, maxChars)
  for (const pattern of SENSITIVE_PATTERNS) text = text.replace(pattern, '$1$2$1=[redacted]')
  return text
}

/** Input JSON từ client — mọi field đều tuỳ ý, phải validate. */
export interface RawErrorReport {
  readonly message?: unknown
  readonly stack?: unknown
  readonly url?: unknown
  readonly source?: unknown
  readonly atMs?: unknown
}

export interface NormalizedErrorReport {
  readonly message: string
  readonly stack: string | undefined
  readonly url: string | undefined
  readonly source: 'client' | 'server' | 'unknown'
  readonly atMs: number
}

function optionalString(value: unknown, maxChars: number): string | undefined {
  if (typeof value !== 'string') return undefined
  const trimmed = value.trim()
  if (trimmed === '') return undefined
  return sanitizeText(trimmed, maxChars)
}

export function normalizeErrorReport(
  raw: RawErrorReport,
  nowMs: number = Date.now(),
): NormalizedErrorReport | null {
  const message = optionalString(raw.message, MAX_MESSAGE_CHARS)
  if (message === undefined) return null
  const source = raw.source === 'client' || raw.source === 'server' ? raw.source : 'unknown'
  const atMs = typeof raw.atMs === 'number' && Number.isFinite(raw.atMs)
    ? Math.min(Math.max(raw.atMs, 0), nowMs)
    : nowMs
  return {
    message,
    stack: optionalString(raw.stack, MAX_STACK_CHARS),
    url: optionalString(raw.url, MAX_URL_CHARS),
    source,
    atMs,
  }
}

/**
 * Bounded limiter — mỗi playerId tối đa MAX_REPORTS_PER_WINDOW / ERROR_WINDOW_MS.
 * Trả true khi được phép. Map đầy ⇒ bỏ report cũ nhất để không tăng RAM vô hạn.
 */
export class ErrorReportLimiter {
  private readonly hits = new Map<string, number[]>()

  constructor(
    private readonly windowMs: number = ERROR_WINDOW_MS,
    private readonly max: number = MAX_REPORTS_PER_WINDOW,
  ) {}

  check(playerId: string, nowMs: number = Date.now()): boolean {
    const cutoff = nowMs - this.windowMs
    const recent = (this.hits.get(playerId) ?? []).filter((at) => at > cutoff)
    if (recent.length >= this.max) {
      this.hits.set(playerId, recent)
      return false
    }
    recent.push(nowMs)
    if (!this.hits.has(playerId) && this.hits.size >= MAX_TRACKED_PLAYERS) {
      const oldest = this.hits.keys().next().value
      if (oldest !== undefined) this.hits.delete(oldest)
    }
    this.hits.set(playerId, recent)
    return true
  }

  /** Dùng trong test — xoá state giữa các case. */
  reset(): void {
    this.hits.clear()
  }
}

/**
 * Cài global process handlers cho server (ws). KHÔNG nuốt lỗi: sau khi log,
 * `uncaughtException` vẫn gọi `exitOnFatal` để supervisor restart — chạy tiếp
 * với state hỏng là tệ hơn downtime ngắn.
 *
 * Trả hàm huỷ để test không làm ô nhiễm process Vitest.
 */
export function installServerErrorTracking(
  log: (event: string, fields: Record<string, string | number | boolean>) => void,
  options: { readonly exitOnFatal?: () => void } = {},
): () => void {
  const onUncaught = (err: Error): void => {
    log('error.server_uncaught', {
      message: sanitizeText(err.message, MAX_MESSAGE_CHARS),
      ...(err.stack === undefined ? {} : { stack: sanitizeText(err.stack, MAX_STACK_CHARS) }),
    })
    options.exitOnFatal?.()
  }
  const onRejection = (reason: unknown): void => {
    const err = reason instanceof Error ? reason : new Error(String(reason))
    log('error.server_unhandled_rejection', {
      message: sanitizeText(err.message, MAX_MESSAGE_CHARS),
      ...(err.stack === undefined ? {} : { stack: sanitizeText(err.stack, MAX_STACK_CHARS) }),
    })
  }
  process.on('uncaughtException', onUncaught)
  process.on('unhandledRejection', onRejection)
  return () => {
    process.off('uncaughtException', onUncaught)
    process.off('unhandledRejection', onRejection)
  }
}
