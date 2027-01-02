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

let modulePromise: Promise<typeof import('./sfx')> | null = null
let enginePromise: Promise<SfxEngine> | null = null

/**
 * Nạp trước CHUNK `sfx.ts` (không tạo AudioContext) khi vào phòng.
 *
 * Vì sao: nước đi đầu tiên của đối thủ (hoặc chính mình) kích hoạt `playSfx`
 * từ message WS — nếu chờ tới lúc đó mới `import()` thì tiếng đặt quân có thể
 * trễ/mất trong lúc chunk đang tải. Chỉ tải khi người chơi đang bật hiệu ứng;
 * tắt hiệu ứng ⇒ không tải, không network.
 */
export function preloadSfx(): void {
  if (!readSfxPreference()) return
  modulePromise ??= import('./sfx').catch((error: unknown) => {
    modulePromise = null
    throw error
  })
  void modulePromise.catch(() => undefined)
}

/** Phát một hiệu ứng nếu người chơi đang bật (mặc định bật). Không ném lỗi. */
export function playSfx(kind: SfxKind): void {
  if (!readSfxPreference()) return
  enginePromise ??= (modulePromise ?? import('./sfx')).then((mod) => mod.createSfxEngine())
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
