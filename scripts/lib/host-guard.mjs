/**
 * host-guard.mjs — luật "URL này có phải host người chơi không mở được?" cho
 * các script E2E.
 *
 * ── Vì sao phải là module dùng chung ───────────────────────────────────────
 * `e2e-share-link.mjs` và `e2e-seo-origin.mjs` cùng canh một lỗi: app sinh link
 * từ bind nội bộ (`0.0.0.0:3000`) thay vì host người chơi thấy. Cả hai từng
 * viết luật riêng, và cả hai đều coi `localhost` là "host rác" TUYỆT ĐỐI.
 *
 * Hệ quả chỉ lộ ra khi `.env` dev được dọn đúng: bỏ `PUBLIC_ORIGIN` trỏ tunnel
 * chết đi thì origin đúng của dev là `https://localhost` ⇒ 11 assert đỏ oan
 * (3 ở share-link, 8 ở seo-origin) dù app không sai gì. Trước đó chúng xanh chỉ
 * vì `.env` tình cờ trỏ một host công khai.
 *
 * Luật đúng phụ thuộc TARGET đang được kiểm:
 *   - `0.0.0.0`, `[::]`, tên service Docker (`app`, `ws`, `db`): LUÔN sai, vì
 *     người chơi không bao giờ gõ được vào đó.
 *   - `localhost` / `127.0.0.1`: chỉ sai khi target là domain thật. Khi chính
 *     target là loopback (test local), loopback là origin ĐÚNG.
 *
 * Một chỗ sửa ⇒ hai script không thể lệch nhau nữa.
 */

/** Loopback dạng host header (có thể kèm port). */
export function isLoopbackHost(host) {
  return (
    host === 'localhost' ||
    host.startsWith('localhost:') ||
    host.startsWith('127.0.0.1') ||
    host.startsWith('[::1]')
  )
}

/** Tên service trong docker-compose: không resolve được từ trình duyệt. */
const SERVICE_HOSTS = new Set(['app', 'ws', 'db', 'caddy'])

/**
 * @param {string} targetHost host của BASE đang được kiểm (có thể kèm port)
 * @returns {{ isJunk: (url: string) => boolean, targetIsLoopback: boolean }}
 */
export function createHostGuard(targetHost) {
  const targetIsLoopback = isLoopbackHost(targetHost)
  const isJunk = (url) => {
    let host
    try {
      host = new URL(url).host
    } catch {
      return true
    }
    // Bind "mọi interface" — trình duyệt không mở được, luôn sai.
    if (host.startsWith('0.0.0.0') || host.startsWith('[::]')) return true
    const name = host.split(':')[0]
    if (name !== undefined && SERVICE_HOSTS.has(name)) return true
    if (!targetIsLoopback && isLoopbackHost(host)) return true
    return false
  }
  return { isJunk, targetIsLoopback }
}
