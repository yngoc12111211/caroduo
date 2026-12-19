/**
 * Cửa vào DUY NHẤT cho hiệu ứng âm thanh từ UI (`LiveRoom`).
 *
 * ── Vì sao có lớp mỏng này thay vì import thẳng `sfx.ts` ───────────────────
 * `sfx.ts` là chunk riêng, chỉ được `import()` động ở lần phát đầu tiên —
 * cùng cách làm với engine nhạc (`MusicToggle.loadEngineModule`). Nhờ vậy
 * trang chủ / lịch sử / bảng xếp hạng không kéo code Web Audio SFX vào chunk.
 *
 * Kiểm tra tuỳ chọn người chơi (`caroduo_sfx`) NGAY tại đây để caller không
 * phải nhớ: tắt hiệu ứng ⇒ không tải chunk, không tạo AudioContext.
 */

import { readSfxPreference } from './preference'
import type { SfxEngine, SfxKind } from './sfx'

/**
 * Chờ bao lâu trước khi tải lại màn kết quả để hiệu ứng thắng/thua kịp kêu.
 * Dài hơn `sfxDurationSeconds('win')` (~0.57s) — test `sfx.test.ts` khoá điều
 * kiện này để sửa nốt dài hơn không bị cắt cụt giữa chừng.
 */
export const RESULT_SFX_DELAY_MS = 700

let enginePromise: Promise<SfxEngine> | null = null

/** Phát một hiệu ứng nếu người chơi đang bật (mặc định bật). Không ném lỗi. */
export function playSfx(kind: SfxKind): void {
  if (!readSfxPreference()) return
  enginePromise ??= import('./sfx').then((mod) => mod.createSfxEngine())
  void enginePromise
    .then((engine) => engine.play(kind))
    .catch(() => undefined)
}

/** Tắt hiệu ứng ngay (người chơi bấm tắt) — nhả AudioContext, lần bật sau tạo lại. */
export function stopSfx(): void {
  const pending = enginePromise
  enginePromise = null
  if (pending === null) return
  void pending.then((engine) => engine.dispose()).catch(() => undefined)
}
