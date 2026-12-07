/**
 * Anonymous persistent ID — F-13, NFR-S2, NFR-S6.
 *
 * ── Cookie là nguồn sự thật duy nhất ───────────────────────────────────────
 * `localStorage` KHÔNG phải credential: client tự sửa được ⇒ nếu tin nó,
 * attacker sinh 1.000 ID và chiếm top leaderboard trong 10 phút (architecture
 * A4/AR4). Vì vậy cookie `httpOnly` + HMAC-SHA256 là nguồn quyết định.
 *
 * ── Vì sao KHÔNG dùng localStorage ─────────────────────────────────────────
 * F-13 AC1/AC2 nói "lưu localStorage + cookie fallback", nhưng bản triển khai
 * chốt ngược lại: chỉ cookie. Cookie `httpOnly` đã sống 1 năm và tự khôi phục
 * sau khi xoá localStorage (AC2) — thêm một bản sao trong localStorage chỉ tạo
 * thêm bề mặt tấn công mà không đổi hành vi người dùng. `privacy/page.tsx`
 * công bố đúng điều này; đừng thêm lại nếu không sửa cả trang đó.
 *
 * ── Không có dependency ngoài ─────────────────────────────────────────────
 * `randomUUID`, `createHmac`, `timingSafeEqual` đều có sẵn trong Node ≥ 19.
 * Không cài `cookie`/`jose`/`uuid`/`iron-session`.
 */

import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto'

export const COOKIE_NAME = 'caroduo_pid'
export const COOKIE_MAX_AGE_SECONDS = 365 * 24 * 60 * 60 // 1 năm
export const PLAYER_HEADER = 'x-caroduo-player'

/** UUID v4 canonical — chặn garbage trước khi đụng HMAC. */
const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const MIN_SECRET_BYTES = 32

export interface SessionConfig {
  readonly secret: string
  readonly production: boolean
  readonly insecureDev: boolean
}

export interface CookieOptions {
  readonly httpOnly: true
  readonly sameSite: 'lax'
  readonly secure: boolean
  readonly path: '/'
  readonly maxAge: number
}

export interface SessionParseResult {
  readonly ok: boolean
  readonly playerId: string | null
}

/**
 * Đọc cấu hình session. Fail fast ở production nếu secret yếu/thiếu.
 *
 * Ở dev, nếu thiếu env thì sinh secret NGẪU NHIÊN mỗi lần boot — cookie hết hạn
 * khi restart dev server. Đây là hành vi có chủ đích, không phải secret dùng
 * được production.
 */
export function createSessionConfig(env: NodeJS.ProcessEnv = process.env): SessionConfig {
  const production = env.NODE_ENV === 'production'
  const raw = env.COOKIE_HMAC_SECRET

  if (raw === undefined || Buffer.byteLength(raw, 'utf8') < MIN_SECRET_BYTES) {
    if (production) {
      throw new Error(
        'COOKIE_HMAC_SECRET bắt buộc và phải ≥ 32 bytes trong production (architecture trục 4, AR4).',
      )
    }
    return {
      secret: randomUUID() + randomUUID(),
      production: false,
      insecureDev: true,
    }
  }

  return { secret: raw, production, insecureDev: false }
}

/** Tuỳ chọn cookie — `secure` chỉ bật ở production (HTTPS bắt buộc NFR-S4). */
export function cookieOptions(config: SessionConfig): CookieOptions {
  return {
    httpOnly: true,
    sameSite: 'lax', // Không Strict — link Zalo/Facebook mở browser ngoài (F-04).
    secure: config.production,
    path: '/',
    maxAge: COOKIE_MAX_AGE_SECONDS,
  }
}

/**
 * Secret dùng cho mục đích derive server-side (vd token reward). Đọc qua
 * `createSessionConfig` để dùng CHUNG một nguồn với cookie — không có secret
 * thứ hai phải quản lý, và production vẫn fail-fast nếu thiếu.
 */
export function cookieSecret(env: NodeJS.ProcessEnv = process.env): string {
  return createSessionConfig(env).secret
}

/** Sinh UUID v4 + chữ ký HMAC-SHA256, định dạng `<uuid>.<base64url>`. */
export function signPlayerId(config: SessionConfig, playerId: string = randomUUID()): string {
  if (!UUID_V4.test(playerId)) throw new Error('signPlayerId: playerId không phải UUID v4')
  const signature = createHmac('sha256', config.secret).update(playerId).digest('base64url')
  return `${playerId}.${signature}`
}

/**
 * Verify cookie. Trả `{ ok: false }` cho MỌI dạng hỏng — không ném lỗi ra
 * middleware (request vẫn đi qua, chỉ cấp ID mới).
 *
 * Dùng `timingSafeEqual` để không lộ chữ ký qua thời gian so sánh.
 */
export function verifyPlayerId(cookie: string | undefined, config: SessionConfig): SessionParseResult {
  if (cookie === undefined || cookie === '') return { ok: false, playerId: null }

  const dot = cookie.indexOf('.')
  if (dot <= 0 || dot !== cookie.lastIndexOf('.')) return { ok: false, playerId: null }

  const playerId = cookie.slice(0, dot)
  const presented = cookie.slice(dot + 1)
  if (!UUID_V4.test(playerId) || presented === '') return { ok: false, playerId: null }

  const expected = createHmac('sha256', config.secret).update(playerId).digest('base64url')
  const a = Buffer.from(presented, 'utf8')
  const b = Buffer.from(expected, 'utf8')
  // Độ dài khác nhau ⇒ timingSafeEqual ném. Trả false ngay, nhưng vẫn tính HMAC
  // ở trên để không rút ngắn đáng kể thời gian so với trường hợp đúng.
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return { ok: false, playerId: null }
  }
  return { ok: true, playerId }
}

/** Giá trị cookie dùng để xóa: `Max-Age=0`. */
export const EXPIRED_COOKIE = `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`
