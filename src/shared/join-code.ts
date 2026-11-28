/**
 * Chuẩn hoá mã phòng nhập tay — dùng chung form `/join` và validate server.
 * Pure, không React, không DB — nằm ở `shared/` để client lẫn server dùng.
 */

/** Chỉ giữ chữ số, cắt tối đa 6 — người hay gõ nhầm dấu cách/gạch. */
export function normalizeCode(raw: string): string {
  return raw.replace(/\D/g, '').slice(0, 6)
}

export function isValidCode(raw: string): boolean {
  return /^[0-9]{6}$/.test(raw)
}

/** Trả mã đã chuẩn hoá nếu hợp lệ, ngược lại `null`. */
export function parseCode(raw: string): string | null {
  const code = normalizeCode(raw)
  return isValidCode(code) ? code : null
}
