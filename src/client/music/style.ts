/**
 * Kiểu nhạc + nhãn hiển thị — phần NHẸ của module nhạc, tách khỏi `track.ts`.
 *
 * ── Vì sao tách file (tối ưu 2026-12-18) ────────────────────────────────────
 * `track.ts` import cả `ballad.ts` (Ballad), `score.ts` (Chill), `lofi.ts`
 * (Lo-fi) lẫn `valse.ts` (Valse) và DỰNG toàn bộ `TRACKS` ngay lúc nạp module. `MusicToggle` mount
 * trên MỌI trang chỉ cần `styleLabel`/`nextStyle`/`isMusicStyle`/
 * `DEFAULT_MUSIC_STYLE` — nếu import từ `track.ts` thì webpack kéo cả engine
 * + dữ liệu các bản nhạc vào layout chunk (~12KB JS) và chạy việc dựng track
 * trên mọi lần mở trang dù nhạc mặc định TẮT.
 *
 * File này KHÔNG import `ballad`/`score`/`lofi`/`valse`/`engine`.
 */

/** Kiểu nhạc người chơi chọn. Thêm bản mới ⇒ thêm vào đây + `TRACKS`. */
export type MusicStyle = 'ballad' | 'chill' | 'lofi' | 'valse'

/** Thứ tự hiển thị/vòng khi bấm đổi kiểu. */
export const MUSIC_STYLES: readonly MusicStyle[] = ['ballad', 'chill', 'lofi', 'valse']

/**
 * Mặc định là Ballad — bản piano ấm có reverb (âm thanh mới nhất, sửa gốc
 * "beep nhựa" của ba bản đầu). Người đã lưu kiểu cũ vẫn giữ đúng kiểu đó.
 */
export const DEFAULT_MUSIC_STYLE: MusicStyle = 'ballad'

/** Tên riêng (Ballad/Chill/Lo-fi/Valse) nên KHÔNG dịch. `Record` buộc thêm nhãn khi thêm kiểu. */
const STYLE_LABELS: Record<MusicStyle, string> = {
  ballad: 'Ballad',
  chill: 'Chill',
  lofi: 'Lo-fi',
  valse: 'Valse',
}

/** Nhãn hiển thị của từng kiểu nhạc. */
export function styleLabel(style: MusicStyle): string {
  return STYLE_LABELS[style]
}

/** Kiểu kế tiếp khi bấm nút "Kiểu nhạc" (vòng tròn theo `MUSIC_STYLES`). */
export function nextStyle(style: MusicStyle): MusicStyle {
  const index = MUSIC_STYLES.indexOf(style)
  return MUSIC_STYLES[(index + 1) % MUSIC_STYLES.length] ?? DEFAULT_MUSIC_STYLE
}

/** Dùng cho giá trị đọc từ localStorage — rác thì rơi về mặc định. */
export function isMusicStyle(value: string | null | undefined): value is MusicStyle {
  return value === 'ballad' || value === 'chill' || value === 'lofi' || value === 'valse'
}
