/**
 * Khoá hai lỗi SSE đã sửa 2026-12-02 — cả hai đều HỎNG IM LẶNG, không có lỗi
 * nào để nhìn thấy trong log hay trên màn hình.
 *
 * ── Lỗi 1: heartbeat là comment `: ping` ──────────────────────────────────
 * Comment giữ TCP sống nhưng **không dispatch** sự kiện nào tới JS. `EventSource`
 * bỏ qua hoàn toàn. Nhìn log server thì đúng (ping được gửi đều), nhìn network
 * thì đúng (kết nối mở), nhưng client không nhận gì ⇒ sau 60s tự lùi về poll
 * chậm dù hạ tầng hoàn toàn tốt. Mọi người dùng trả giá 2 request/phút.
 *
 * ── Lỗi 2: `open` bị tính là "stream đã có dữ liệu" ────────────────────────
 * `open` bắn khi HEADER tới. Proxy đệm response (đo 2026-12-02: Cloudflare
 * Quick Tunnel trả header sau 475ms rồi treo body 30s+) vẫn bắn `open` ngay.
 * Nếu tính `open` là có-frame thì watchdog bỏ ngưỡng firstByte 8s ⇒ client lại
 * chờ 60s trên màn hình kết quả.
 *
 * Test bằng đọc source: hai lỗi này không biểu hiện qua hành vi hàm thuần, chỉ
 * biểu hiện ở cách nối dây với `EventSource`.
 */

import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const read = (name: string): string => fs.readFileSync(path.join(root, name), 'utf8')

/** Bỏ comment để không khớp với chính phần giải thích trong code. */
const codeOnly = (text: string): string =>
  text
    .split(/\r?\n/)
    .filter((line) => {
      const t = line.trimStart()
      return !t.startsWith('//') && !t.startsWith('*') && !t.startsWith('/*')
    })
    .join('\n')

const route = codeOnly(read('src/app/api/rooms/[code]/events/route.ts'))
const button = codeOnly(read('src/client/room/RematchButton.tsx'))

describe('SSE heartbeat phải dispatch được tới JS', () => {
  it('server gửi `event: ping`, KHÔNG phải comment `: ping`', () => {
    expect(route).toContain('event: ping')
    // Comment chỉ giữ TCP sống, JS không bao giờ thấy.
    expect(route).not.toContain("': ping\\n\\n'")
    expect(route).not.toContain('`: ping')
  })

  it('server gửi `event: ready` ngay khi mở stream', () => {
    /**
     * `ready` là frame THẬT đầu tiên. Client dùng nó để chứng minh đường ống
     * thông (khác header 200, vốn có thể tới từ proxy đệm khi body còn rỗng).
     */
    expect(route).toContain('event: ready')
  })

  it('client nghe cả `ping` và `ready` để nuôi watchdog', () => {
    expect(button).toContain("addEventListener('ping'")
    expect(button).toContain("addEventListener('ready'")
  })
})

describe('`open` không được tính là có dữ liệu', () => {
  it('client KHÔNG gọi watchdog.onFrame() trong listener `open`', () => {
    /**
     * Nếu có, ngưỡng firstByte 8s bị vô hiệu ngay khi header tới — đúng lúc
     * proxy đệm trả header mà chưa có byte body. Client lại chờ 60s.
     */
    expect(button).not.toMatch(/addEventListener\(\s*['"]open['"]\s*,\s*\(\s*\)\s*=>\s*watchdog/)
    // Và không có biến thể dùng hàm đặt tên trỏ tới watchdog.
    const openListeners = [...button.matchAll(/addEventListener\(\s*['"]open['"][^)]*\)/g)].map(
      (m) => m[0],
    )
    for (const listener of openListeners) {
      expect(listener).not.toContain('onFrame')
      expect(listener).not.toContain('watchdog')
    }
  })

  it('watchdog vẫn được nuôi bởi frame thật', () => {
    expect(button).toContain('watchdog?.onFrame()')
    expect(button).toContain("addEventListener('room_changed'")
  })
})

describe('watchdog phải có HAI ngưỡng', () => {
  it('dùng firstByteMs ngắn hơn silenceMs', () => {
    /**
     * Một ngưỡng duy nhất không giải quyết được cả hai kiểu hỏng:
     *  - chưa có byte nào  ⇒ proxy đệm, chờ tiếp vô ích (cần ngắn)
     *  - đã có frame rồi mà im ⇒ có thể chỉ chậm (cần dài)
     */
    expect(button).toContain('firstByteMs')
    expect(button).toContain('silenceMs')
    expect(button).toContain('startSseWatchdog')
  })
})

describe('ván AI: không mở SSE chờ đối thủ', () => {
  it('effect trả sớm khi `ai`, TRƯỚC khi tạo EventSource', () => {
    /**
     * Ván solo không có đối thủ thứ hai để chờ. Mở một stream SSE trên trần
     * `MAX_STREAMS_TOTAL=500` cho một sự kiện không bao giờ tới là lãng phí;
     * tệ hơn, watchdog/poll sẽ chạy mãi trên màn hình kết quả của người chơi
     * một mình. Vị trí tương đối là điều cần khoá — chỉ "có chuỗi if (ai)"
     * không chứng minh được nó chạy trước `new EventSource`.
     */
    const earlyReturn = button.indexOf('if (ai) return')
    const firstSource = button.indexOf('new EventSource')
    expect(earlyReturn).toBeGreaterThan(-1)
    expect(firstSource).toBeGreaterThan(-1)
    expect(earlyReturn).toBeLessThan(firstSource)
  })

  it('nhãn nút nói rõ là đấu lại với AI, không phải "đổi bên"', () => {
    expect(button).toContain('Đấu lại với AI')
  })
})

describe('fallback poll phải chạy NGAY lần đầu', () => {
  it('gọi `poll()` trước `setInterval`, không đợi 30s', () => {
    /**
     * ── Lỗi (sửa 2026-12-08) ──────────────────────────────────────────────
     * `startFallback` chỉ đặt `setInterval(poll, 30_000)`. SSE có thể đã chết
     * TỪ TRƯỚC khi watchdog phát hiện (proxy đệm hết 8s firstByte, hoặc
     * `EventSource` báo CLOSED ngay). Trong khoảng đó đối thủ có thể đã bấm
     * "Đấu lại" và đang chờ — người chơi nhìn màn hình kết quả đứng yên thêm
     * 30 giây rồi mới thấy ván mới, dù chỉ cần một request là biết ngay.
     *
     * Kiểm bằng đọc source: hành vi này chỉ biểu hiện ở thứ tự nối dây timer,
     * không có hàm thuần nào để gọi trong unit test (dự án không có jsdom).
     */
    const start = button.indexOf('const startFallback')
    expect(start).toBeGreaterThan(-1)
    const body = button.slice(start, start + 1600)
    /**
     * Đúng thứ tự cần khoá: đặt interval, RỒI gọi poll ngay bên ngoài arrow.
     * `void poll()` nằm trong arrow của `setInterval` cũng khớp chuỗi nên phải
     * khẳng định vị trí TƯƠNG ĐỐI, không chỉ "có xuất hiện". `codeOnly` đã bỏ
     * comment nên hai dòng này đứng cạnh nhau trong `body`.
     */
    expect(body).toMatch(/setInterval\([^\n]*\n\s*void poll\(\)/)
  })
})
