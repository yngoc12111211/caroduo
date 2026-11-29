'use client'

/**
 * NFR-O2 — error tracking phía client.
 *
 * Cài `window.onerror` + `unhandledrejection` một lần, gửi về POST /api/errors.
 * Server lấy playerId từ cookie đã verify (middleware), KHÔNG tin body — client
 * không tự gửi UUID (tránh giả danh, NFR-S1/A4).
 *
 * Reporter KHÔNG BAO GIỜ làm hỏng trang: mọi lỗi bên trong đều bị nuốt. Fetch dùng
 * `keepalive` để vẫn gửi được khi người đang rời trang. Không dùng dependency.
 */

import { useEffect } from 'react'

/** Testable core — inject `post` + `now` để unit test không cần DOM. */
export function makeErrorReporter(
  post: (payload: string) => void,
  now: () => number = Date.now,
): {
  onError(message: string, stack?: string, url?: string): void
  onRejection(reason: unknown): void
} {
  const send = (source: 'client' | 'unknown', message: string, stack?: string, url?: string): void => {
    try {
      post(JSON.stringify({
        source,
        message: String(message),
        ...(stack === undefined ? {} : { stack: String(stack) }),
        ...(url === undefined ? {} : { url: String(url) }),
        atMs: now(),
      }))
    } catch {
      // Measurement KHÔNG ĐƯỢC throw ngược vào trang đang lỗi.
    }
  }

  return {
    onError(message, stack, url) {
      send('client', message, stack, url)
    },
    onRejection(reason) {
      const message = reason instanceof Error ? reason.message : String(reason)
      const stack = reason instanceof Error ? reason.stack : undefined
      send('unknown', message, stack)
    },
  }
}

/** Gửi 1 lần qua fetch; không chờ response, không retry (tránh spam log). */
function postError(payload: string): void {
  try {
    void fetch('/api/errors', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: payload,
      keepalive: true,
    }).catch(() => undefined)
  } catch {
    // Không có mạng / fetch bị chặn ⇒ bỏ qua, không ảnh hưởng người chơi.
  }
}

export function ErrorReporter(): null {
  useEffect(() => {
    const reporter = makeErrorReporter(postError)
    const onError = (event: ErrorEvent): void => {
      reporter.onError(event.message, event.error?.stack, event.filename)
    }
    const onRejection = (event: PromiseRejectionEvent): void => {
      reporter.onRejection(event.reason)
    }
    window.addEventListener('error', onError)
    window.addEventListener('unhandledrejection', onRejection)
    return () => {
      window.removeEventListener('error', onError)
      window.removeEventListener('unhandledrejection', onRejection)
    }
  }, [])
  return null
}
