/**
 * Ghi nhớ lựa chọn bật/tắt nhạc nền — localStorage, KHÔNG phải credential.
 *
 * ── Vì sao localStorage là đúng ở đây ──────────────────────────────────────
 * Đây là *ý thích thiết bị*, không phải danh tính. Cookie `caroduo_pid` vẫn là
 * nguồn sự thật duy nhất về người chơi (F-13); sửa key này chỉ đổi việc máy
 * bạn có phát nhạc hay không, không mạo danh được ai và không gửi gì lên
 * server (NFR-S1).
 *
 * Mọi truy cập đều bọc try/catch: Safari chế độ riêng tư và trình duyệt chặn
 * storage ném lỗi ngay khi đọc — nhạc không được phép làm hỏng trang.
 */

import { DEFAULT_MUSIC_STYLE, isMusicStyle, type MusicStyle } from './style'

export const MUSIC_PREFERENCE_KEY = 'caroduo_music'

/**
 * Khoá nhớ KIỂU nhạc (Chill / Lo-fi). Tách khỏi khoá bật/tắt để người tắt
 * nhạc vẫn giữ được bản mình chọn cho lần sau.
 */
export const MUSIC_STYLE_KEY = 'caroduo_music_style'

export type MusicPreference = 'on' | 'off'

export interface PreferenceStorage {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

/** `null` khi không có localStorage (SSR) hoặc trình duyệt chặn truy cập. */
function defaultStorage(): PreferenceStorage | null {
  try {
    const storage = (globalThis as { localStorage?: PreferenceStorage }).localStorage
    return storage ?? null
  } catch {
    return null
  }
}

export function readMusicPreference(
  storage: PreferenceStorage | null = defaultStorage(),
): MusicPreference {
  if (storage === null) return 'off'
  try {
    return storage.getItem(MUSIC_PREFERENCE_KEY) === 'on' ? 'on' : 'off'
  } catch {
    return 'off'
  }
}

export function writeMusicPreference(
  value: MusicPreference,
  storage: PreferenceStorage | null = defaultStorage(),
): void {
  if (storage === null) return
  try {
    storage.setItem(MUSIC_PREFERENCE_KEY, value)
  } catch {
    // Hết quota / chế độ riêng tư ⇒ chỉ là không nhớ được lựa chọn.
  }
}

/** Kiểu nhạc đã chọn; rác/không có storage ⇒ mặc định (Chill). */
export function readMusicStyle(
  storage: PreferenceStorage | null = defaultStorage(),
): MusicStyle {
  if (storage === null) return DEFAULT_MUSIC_STYLE
  try {
    const value = storage.getItem(MUSIC_STYLE_KEY)
    return isMusicStyle(value) ? value : DEFAULT_MUSIC_STYLE
  } catch {
    return DEFAULT_MUSIC_STYLE
  }
}

export function writeMusicStyle(
  style: MusicStyle,
  storage: PreferenceStorage | null = defaultStorage(),
): void {
  if (storage === null) return
  try {
    storage.setItem(MUSIC_STYLE_KEY, style)
  } catch {
    // Như trên: không nhớ được kiểu nhạc không phải lỗi của người chơi.
  }
}
