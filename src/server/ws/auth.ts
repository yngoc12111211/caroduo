/**
 * Auth cho WS handshake — story 4-1 D1.
 *
 * Middleware Next KHÔNG chạy cho WS server độc lập (`ws`), nên phải tự parse
 * cookie `caroduo_pid` và verify HMAC bằng CHUNG `verifyPlayerId` (3-1).
 * Không tin query `?playerId=`, không tin header do client gửi.
 */

import type { IncomingMessage } from 'node:http'

import {
  COOKIE_NAME,
  verifyPlayerId,
  type SessionConfig,
} from '../session'

export interface AuthResult {
  readonly ok: boolean
  readonly playerId: string | null
  readonly status: number
}

/** Tách cookie đơn giản — CHỈ đọc `caroduo_pid`, không cần dependency `cookie`. */
export function readCookie(header: string | undefined, name: string): string | undefined {
  if (header === undefined || header === '') return undefined
  for (const part of header.split(';')) {
    const eq = part.indexOf('=')
    if (eq <= 0) continue
    if (part.slice(0, eq).trim() === name) return part.slice(eq + 1).trim()
  }
  return undefined
}

export function authenticateUpgrade(
  request: IncomingMessage,
  config: SessionConfig,
): AuthResult {
  const cookie = readCookie(request.headers.cookie, COOKIE_NAME)
  const verified = verifyPlayerId(cookie, config)
  if (!verified.ok || verified.playerId === null) {
    return { ok: false, playerId: null, status: 401 }
  }
  return { ok: true, playerId: verified.playerId, status: 101 }
}

/** Ghi response 401 rồi đóng socket — từ chối TRƯỚC khi upgrade (D1). */
export function rejectUpgrade(socket: import('node:stream').Duplex, status = 401): void {
  const reason = status === 401 ? 'Unauthorized' : 'Bad Request'
  socket.write(
    `HTTP/1.1 ${status} ${reason}\r\n` +
      'Connection: close\r\n' +
      'Content-Type: text/plain; charset=utf-8\r\n' +
      `Content-Length: ${Buffer.byteLength(reason)}\r\n\r\n${reason}`,
  )
  socket.destroy()
}
