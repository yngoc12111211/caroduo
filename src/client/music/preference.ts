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

export const MUSIC_PREFERENCE_KEY = 'caroduo_music'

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
