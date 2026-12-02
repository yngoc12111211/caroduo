/**
 * Watchdog cho luồng SSE ở phía client — logic thuần, test được không cần DOM.
 *
 * ── Hai kiểu hỏng, cần hai ngưỡng khác nhau ─────────────────────────────────
 * Đo 2026-12-02 qua Cloudflare Quick Tunnel bằng `curl -N`:
 *
 *     HTTP/1.1 200 OK
 *     Content-Type: text/event-stream
 *     (rồi KHÔNG có byte body nào trong 40 giây)
 *
 * Tức là kết nối "thành công" nhưng **không có byte đầu tiên**. `EventSource`
 * coi đây là stream sống (readyState = OPEN), `onopen` đã bắn, nên chỉ dựa vào
 * sự kiện `error` hay bộ đếm im lặng thì phải chờ tới 60s mới phát hiện.
 * Trong 60s đó người dùng nhìn màn hình kết quả và tưởng nút "Đấu lại" hỏng.
 *
 * Vì vậy tách hai ngưỡng:
 *   - `firstByteMs` — chưa nhận được BYTE NÀO. Proxy đệm cả response ⇒ chờ
 *     tiếp cũng vô ích, lùi sang poll ngay. Ngắn (8s) vì người dùng đang chờ.
 *   - `silenceMs`   — đã nhận frame rồi rồi mới im. Stream có thể chỉ chậm;
 *     cho dài hơn (60s, gấp >2 lần nhịp ping 25s) trước khi bỏ.
 *
 * ── Vì sao tách file riêng ─────────────────────────────────────────────────
 * Dự án không có jsdom/Testing Library (xem ghi chú trong `vitest.config.ts`:
 * test UI tốn kém, giá trị thấp). Nhưng quyết định "khi nào bỏ SSE" là thứ
 * hỏng âm thầm — đúng loại cần test. Tách thành hàm thuần với timer bơm từ
 * ngoài ⇒ test bằng fake timer, không cần trình duyệt.
 */

export interface SseWatchdogOptions {
  /** Chưa có byte nào trong bao lâu thì bỏ SSE. */
  readonly firstByteMs: number
  /** Đã có frame rồi, im bao lâu thì bỏ SSE. */
  readonly silenceMs: number
  /** Gọi ĐÚNG MỘT LẦN khi phải lùi sang poll. */
  readonly onFallback: () => void
}

export interface SseWatchdog {
  /** Có frame mới (kể cả `: ping`) ⇒ stream còn sống, đặt lại bộ đếm im lặng. */
  onFrame(): void
  /** Dừng mọi timer (unmount, hoặc đã lùi sang poll). */
  stop(): void
  /** Đã nhận được frame nào chưa (dùng cho test và cho nhãn log). */
  readonly hasSeenFrame: boolean
}

export function startSseWatchdog(options: SseWatchdogOptions): SseWatchdog {
  let timer: ReturnType<typeof setTimeout> | null = null
  let sawFrame = false
  let finished = false

  const clear = (): void => {
    if (timer !== null) clearTimeout(timer)
    timer = null
  }

  /**
   * Chỉ bắn một lần. Nếu bắn hai lần, `startFallback` sẽ tạo hai interval poll
   * ⇒ gấp đôi request, đúng thứ SSE sinh ra để tránh.
   */
  const fire = (): void => {
    if (finished) return
    finished = true
    clear()
    options.onFallback()
  }

  const arm = (ms: number): void => {
    clear()
    timer = setTimeout(fire, ms)
  }

  arm(options.firstByteMs)

  return {
    onFrame(): void {
      if (finished) return
      // Frame đầu tiên chuyển từ "chưa có gì" sang "đang chạy" — từ đây đo
      // bằng khoảng lặng, không phải bằng thời điểm mở kết nối.
      sawFrame = true
      arm(options.silenceMs)
    },
    stop(): void {
      finished = true
      clear()
    },
    get hasSeenFrame(): boolean {
      return sawFrame
    },
  }
}
