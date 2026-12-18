/**
 * Kiểu nhạc + nhãn hiển thị — phần NHẸ của module nhạc, tách khỏi `track.ts`.
 *
 * ── Vì sao tách file (tối ưu 2026-12-18) ────────────────────────────────────
 * `track.ts` import cả `score.ts` (Chill) lẫn `lofi.ts` (Lo-fi) và DỰNG toàn bộ
 * `TRACKS` ngay lúc nạp module. `MusicToggle` mount trên MỌI trang chỉ cần
 * `styleLabel`/`nextStyle`/`isMusicStyle`/`DEFAULT_MUSIC_STYLE` — nếu import
 * từ `track.ts` thì webpack kéo cả engine + dữ liệu 2 bản nhạc vào layout chunk
 * (~12KB JS) và chạy việc dựng track trên mọi lần mở trang dù nhạc mặc định TẮT.
 *
 * File này KHÔNG import `score`/`lofi`/`engine`.
 */

/** Kiểu nhạc người chơi chọn. Thêm bản mới ⇒ thêm vào đây + `TRACKS`. */
export type MusicStyle = 'chill' | 'lofi'

/** Thứ tự hiển thị/vòng khi bấm đổi kiểu. */
export const MUSIC_STYLES: readonly MusicStyle[] = ['chill', 'lofi']

/** Mặc định là bản cũ — người quay lại không bị đổi tiếng quen tai. */
export const DEFAULT_MUSIC_STYLE: MusicStyle = 'chill'

/** Nhãn hiển thị. Tên riêng (Chill/Lo-fi) nên KHÔNG dịch. */
export function styleLabel(style: MusicStyle): string {
  return style === 'lofi' ? 'Lo-fi' : 'Chill'
}

/** Kiểu kế tiếp khi bấm nút "Kiểu nhạc" (vòng tròn 2 bản). */
export function nextStyle(style: MusicStyle): MusicStyle {
  return style === 'chill' ? 'lofi' : 'chill'
}

/** Dùng cho giá trị đọc từ localStorage — rác thì rơi về mặc định. */
export function isMusicStyle(value: string | null | undefined): value is MusicStyle {
  return value === 'chill' || value === 'lofi'
}
