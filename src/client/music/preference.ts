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
 * Khoá nhớ KIỂU nhạc (Ballad / Chill / Lo-fi / Valse). Tách khỏi khoá bật/tắt để người tắt
 * nhạc vẫn giữ được bản mình chọn cho lần sau.
 */
export const MUSIC_STYLE_KEY = 'caroduo_music_style'

/**
 * Hiệu ứng âm thanh (đặt quân / chat / thắng thua) — khoá RIÊNG với nhạc nền.
 *
 * ── Vì sao tách khỏi `caroduo_music` ───────────────────────────────────────
 * Nhạc nền mặc định TẮT (người ngồi nơi công cộng không bị bất ngờ); hiệu ứng
 * ngắn, gắn với thao tác của chính người chơi nên mặc định BẬT như mọi game
 * cờ. Người muốn im hoàn toàn có thể tắt riêng phần này mà không mất lựa
 * chọn nhạc (và ngược lại).
 */
export const SFX_PREFERENCE_KEY = 'caroduo_sfx'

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

/**
 * Hiệu ứng âm thanh bật/tắt — mặc định BẬT; chỉ 'off' mới tắt.
 * Không có storage (SSR / chế độ riêng tư) ⇒ mặc định để logic gọi tự bỏ qua
 * khi không có Web Audio.
 */
export function readSfxPreference(
  storage: PreferenceStorage | null = defaultStorage(),
): boolean {
  if (storage === null) return true
  try {
    return storage.getItem(SFX_PREFERENCE_KEY) !== 'off'
  } catch {
    return true
  }
}

export function writeSfxPreference(
  enabled: boolean,
  storage: PreferenceStorage | null = defaultStorage(),
): void {
  if (storage === null) return
  try {
    storage.setItem(SFX_PREFERENCE_KEY, enabled ? 'on' : 'off')
  } catch {
    // Như trên: không nhớ được lựa chọn không phải lỗi của người chơi.
  }
}

/** Kiểu nhạc đã chọn; rác/không có storage ⇒ `DEFAULT_MUSIC_STYLE` (Ballad). */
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
