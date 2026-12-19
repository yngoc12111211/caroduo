/**
 * Danh mục bộ E2E — nguồn sự thật DUY NHẤT về script nào được chạy.
 *
 * ── Vì sao tách khỏi `e2e-all.mjs` ─────────────────────────────────────────
 * Danh mục từng nằm inline trong runner. Kết quả: `e2e-room-lifecycle.mjs` ra
 * đời để khoá lỗi "phòng không bao giờ đóng ⇒ mã phòng cạn ⇒ người chơi bị trỏ
 * sang bàn người lạ", được chạy tay vài lần, nhưng KHÔNG được thêm vào danh
 * mục. `pnpm e2e:all` — cổng mà mọi báo cáo "E2E xanh" dựa vào — đơn giản là
 * không chạy nó. Không script nào báo đỏ vì không ai gọi.
 *
 * Tách ra file riêng để `tests/unit/e2e-runner-coverage.test.ts` so danh mục
 * với thư mục `scripts/` thật: thêm script mới mà quên đăng ký ⇒ test đỏ.
 *
 * ── Ba nhóm ────────────────────────────────────────────────────────────────
 *   SUITE    — chạy mặc định mỗi lần `e2e:all`.
 *   EXTRA    — chỉ chạy khi `--full` (tốn thời gian / tạo tải).
 *   EXCLUDED — không tự chạy; BẮT BUỘC kèm `why` để người đọc biết vì sao.
 */

/**
 * Mỗi mục: script + có cần WS không.
 * `needWs: false` vì các script đó chỉ dùng HTTP (không có tham số thứ 3).
 */
export const SUITE = [
  { name: 'pages', script: 'e2e-pages.mjs', needWs: false, what: 'trang public render' },
  { name: 'session', script: 'e2e-session.mjs', needWs: false, what: 'cookie ẩn danh + HMAC' },
  { name: 'play', script: 'e2e-play.mjs', needWs: false, what: 'ván correspondence' },
  { name: 'rule-vn', script: 'e2e-rule-vn.mjs', needWs: false, what: 'luật VN' },
  { name: 'daily', script: 'e2e-daily.mjs', needWs: false, what: 'thử thách ngày' },
  { name: 'share-link', script: 'e2e-share-link.mjs', needWs: false, what: 'link mời đúng host' },
  // Canh hai lỗi SEO chỉ lộ trên domain thật: og:url luôn là "/", và origin bị
  // nướng lúc build (sitemap ghi caroduo.com dù chạy domain khác).
  { name: 'seo-origin', script: 'e2e-seo-origin.mjs', needWs: false, what: 'canonical/og:url/sitemap cùng origin' },
  { name: 'ads', script: 'e2e-ads.mjs', needWs: false, what: 'rewarded ads (provider none)' },
  { name: 'ads-ssv', script: 'e2e-ads-ssv.mjs', needWs: false, what: 'SSV từ chối khi chưa cấu hình' },
  { name: 'realtime', script: 'e2e-realtime.mjs', needWs: true, what: 'ván realtime qua WS' },
  { name: 'ai-match', script: 'e2e-ai-match.mjs', needWs: true, what: 'đánh với AI' },
  { name: 'chat', script: 'e2e-chat.mjs', needWs: true, what: 'chat nhanh qua WS' },
  { name: 'matchmaking', script: 'e2e-matchmaking.mjs', needWs: true, what: 'ghép trận ngẫu nhiên (F-10)' },
  { name: 'disconnect', script: 'e2e-disconnect.mjs', needWs: true, what: 'đối thủ rớt mạng' },
  // Vòng đời phòng đi qua ĐÚNG đường production: tạo → nhận ghế → chơi tới
  // thắng → phòng đóng → mã tái dùng → đấu lại. Unit test INSERT thẳng status
  // nên không bắt được lớp lỗi "phòng không bao giờ đóng".
  { name: 'room-lifecycle', script: 'e2e-room-lifecycle.mjs', needWs: true, what: 'vòng đời phòng + mã tái dùng (bug #3)' },
  { name: 'rematch', script: 'e2e-rematch.mjs', needWs: true, what: 'đấu lại (HTTP)' },
  { name: 'rematch-sse', script: 'e2e-rematch-sse.mjs', needWs: true, what: 'đấu lại qua SSE' },
  { name: 'sse-limit', script: 'e2e-sse-limit.mjs', needWs: false, what: 'trần stream + trả suất' },
  // Cuối: cố tình bắn hết quota một người chơi.
  { name: 'rate-limit', script: 'e2e-rate-limit.mjs', needWs: false, what: '2 lớp rate limit' },
]

/** Chạy thêm khi có `--full` — tốn thời gian / tạo tải nên không mặc định. */
export const EXTRA = [
  { name: 'load-200', script: 'load-200.mjs', args: ['{BASE}', '{WS}', '200'], what: '200 người chơi thật' },
  { name: 'capacity', script: 'capacity-probe.mjs', args: ['{WS}', '200', '20', '{BASE}'], what: '200 socket idle' },
  // `rtt-probe` là DỤNG CỤ ĐO, không phải test: nó in số rồi thôi, không có
  // PASS/FAIL. Đánh dấu để runner không coi "không có verdict" là hỏng, nhưng
  // vẫn in số ra để người đọc tự đối chiếu với ngưỡng trong README.
  { name: 'rtt', script: 'rtt-probe.mjs', args: ['{BASE}', '{WS}', '10'], what: 'RTT thật (đo, không chấm)', measureOnly: true },
  // Chờ hết TTL 3 phút (+đệm) để chứng minh suất SSE được trả trên proxy KHÔNG
  // lan truyền abort. Không đưa vào SUITE vì mỗi lần chạy tốn ≥4 phút.
  { name: 'sse-ttl', script: 'e2e-sse-ttl.mjs', args: ['{BASE}', '240'], what: 'TTL trả suất SSE khi proxy bỏ abort' },
]

/**
 * Không tự chạy ở đây. Mỗi mục PHẢI có `why` — để danh mục không trở thành
 * nơi chôn những bài kiểm quan trọng một cách âm thầm (đúng lỗi đã xảy ra với
 * `e2e-room-lifecycle`).
 */
export const EXCLUDED = [
  {
    script: 'e2e-all.mjs',
    why: 'Chính runner này — tự gọi mình sẽ đệ quy vô hạn.',
  },
  {
    script: 'e2e-suite.mjs',
    why: 'File dữ liệu danh mục, không phải bài kiểm — không có gì để chạy.',
  },
]

/**
 * Tính argv cho một mục. Hàm THUẦN để test được không cần chạy runner.
 *
 * ── Vì sao có `{BASE}` / `{WS}` trong danh mục ─────────────────────────────
 * Trước đây argv được viết tay trong `e2e-all.mjs`, mỗi script một kiểu:
 * `load-200` cần `[BASE, WS, '200']`, `capacity-probe` cần `[WS,'200','20',BASE]`,
 * `rtt-probe` cần `[BASE, WS, '10']`. Viết sai thứ tự ⇒ script nhận URL vào ô
 * số ⇒ chạy ra kết quả rỗng mà vẫn exit 0. Mẫu tham số nằm cạnh script trong
 * danh mục, và hàm này thay thế một chỗ duy nhất.
 */
export function resolveArgs(entry, base, ws) {
  if (entry.args === undefined) {
    return entry.needWs === true ? [base, ws] : [base]
  }
  return entry.args.map((a) => (a === '{BASE}' ? base : a === '{WS}' ? ws : a))
}
