# Trang hướng dẫn chơi — 2026-12-02

Trang mới: **`/how-to-play`** — "Cách chơi caro trên CaroDuo".

## Vì sao cần trang riêng, không nhét vào `/rules`

`/rules` trả lời *"luật là gì"*: bảng R1–R8, so sánh 4 ruleset, JSON-LD FAQPage.
Nó là trang cho người **đã biết chơi caro** và đang thắc mắc vì sao 5 quân bị chặn
hai đầu lại không thắng.

Nhưng người mở link mời từ bạn bè thường **chưa từng chơi caro online**. Câu hỏi
đầu tiên của họ không phải "overline tính thế nào" mà là:

- Bấm vào đâu để chơi?
- Chạm một lần mà sao không thấy quân? (→ phải chạm 2 lần)
- Mất mạng thì có bị xử thua không?
- Bạn tôi mở link mà không thấy bàn?

Không có chỗ nào trả lời những câu đó. Người mới vào bàn, chạm một lần, không thấy
gì, kết luận "game hỏng" và đóng tab. Đây là mất người chơi ở đúng bước đầu tiên.

## Nội dung — 7 mục

| Mục | Trả lời câu hỏi | Neo |
|---|---|---|
| Bắt đầu trong 10 giây | Ba cách vào bàn: AI / ghép / link mời | `#start` |
| Đi một nước | Chạm 2 lần trên mobile, 1 click trên desktop, bàn phím | `#moves` |
| Lượt và màu quân | Đen đi trước, chỉ đi khi tới lượt, đấu lại đổi bên | `#turn` |
| Khi nào thắng | 5 quân, chặn hai đầu, chuỗi 6, hoà | `#win` |
| Ghép người thật | Ưu tiên trình độ, cùng luật/bàn, hết 15s thì sao | `#match` |
| Mất mạng, đóng tab | Reconnect 8 lần, grace 60s, tự xử thắng sau 10 phút | `#connection` |
| Hai cách chơi | Đánh ngay vs. chơi theo lượt | `#modes` |

Cộng thêm **bảng tóm tắt 5 con số** (in ra dán cạnh máy được) và **6 câu hỏi hay gặp**.

## Quyết định thiết kế

### D1 — Số liệu nằm ở `GUIDE_NUMBERS`, có test parity

Đây là điểm quan trọng nhất. Hướng dẫn nói "chạm 2 lần trong 1,5 giây", "chờ tối đa
15 giây", "60 giây trước khi nhận thắng", "10 phút thì tự xử thắng", "8 lần thử lại".
**Năm con số này đều là hằng số trong code**, và nếu ai đổi code mà quên trang thì
người chơi làm đúng hướng dẫn và thấy game "lỗi" — kiểu hỏng tệ nhất vì nó phá niềm
tin đúng ở chỗ mình tự tin nhất.

`tests/unit/how-to-play.test.ts` đối chiếu từng số với module gốc:

```
GUIDE_NUMBERS.doubleTapMs        === DOUBLE_TAP_MS              (client/board/placement.ts)
GUIDE_NUMBERS.matchTimeoutSec*1e3 === MATCH_TIMEOUT_MS          (server/ws/match-queue.ts)
GUIDE_NUMBERS.disconnectGraceSec*1e3 === DISCONNECT_GRACE_MS    (server/repo/disconnects.ts)
GUIDE_NUMBERS.abandonMin*60000   === DISCONNECT_ABANDON_MS      (server/repo/disconnects.ts)
GUIDE_NUMBERS.reconnectAttempts  === MAX_RECONNECT_ATTEMPTS     (client/room/reconnect.ts)
```

Mutation-check: đổi `doubleTapMs` thành `2_000` ⇒ test đỏ ngay (đã chạy).

### D2 — `GUIDE_LABELS`: một nguồn cho chuỗi hiển thị

Lỗi tinh vi đã tránh được: trang render `1.5 giây` (dấu chấm, do `toFixed`) trong khi
người Việt đọc `1,5 giây`. Tệ hơn, `1.5` có thể bị đọc thành `15`.

`secondsLabel()` chuyển sang dấu phẩy thập phân, và `GUIDE_LABELS` là nguồn duy nhất
cho cả trang lẫn test — không có chỗ nào tự nối số với đơn vị. Test khoá luôn:
`expect(GUIDE_LABELS.doubleTap).toBe('1,5 giây')`.

### D3 — Tách khỏi JSX, giống `rule-sheet.ts`

`shared/` không được import `client/`, `server/`, `core/` (I1/I2), nên nội dung khai
báo literal ở `shared/how-to-play.ts` rồi ràng buộc bằng test — cùng pattern đã dùng
cho `rule-sheet.ts` và `room-options.ts`.

Lợi ích phụ: test render được toàn bộ trang bằng `renderToStaticMarkup`, không cần
browser.

### D4 — SSR + JSON-LD `HowTo` + `FAQPage`

Trang tĩnh hoàn toàn (chỉ một `<script>` là JSON-LD). Google hiểu đây là hướng dẫn
có bước, không chỉ là đoạn văn — `HowTo` có `totalTime: PT2M` và `step[]` trỏ tới
từng anchor.

### D5 — Nhắc "chạm 2 lần" ngay trong phòng, không chỉ ở trang hướng dẫn

Đây là chỗ dễ mất người chơi nhất mà không ai đi tìm hướng dẫn. Trong `/r/[code]`,
dưới bàn cờ, thêm một dòng:

> Điện thoại: chạm 2 lần vào một ô (lần đầu xem trước, lần hai đặt quân). [Cách chơi]

Chỉ hiện với ván realtime đang chơi (ván theo lượt không có double-tap). Không hiện
cho khán giả vì họ không đi được.

## Lối vào

| Từ đâu | Cái gì |
|---|---|
| Trang chủ `/` | Link "Cách chơi →" trong nav cuối trang |
| `/rules` | Câu mở đầu: "Mới chơi lần đầu? Xem hướng dẫn từng bước" |
| Trong phòng `/r/[code]` | Nhắc double-tap + link, ngay dưới bàn |
| `sitemap.xml` | `/how-to-play` priority 0.9, cùng mức `/rules` |
| Cuối trang hướng dẫn | Nút "Tạo phòng chơi ngay" + "Đọc luật có minh hoạ" |

## Đo được

```
pnpm verify     → 113 file / 1407 test pass, core 100/100/100/100
e2e-pages       → 42/42 (trước 30/30; +12 assert cho /how-to-play)
e2e-all         → 14/16 suite, 222 assert pass / 0 fail
tunnel          → /how-to-play 200, có nội dung + JSON-LD HowTo
```

## File liên quan

| File | Vai trò |
|---|---|
| `src/shared/how-to-play.ts` | Nội dung thuần: 7 mục, bảng số, 6 FAQ, `secondsLabel` |
| `src/app/how-to-play/page.tsx` | Trang SSR + JSON-LD `HowTo`/`FAQPage` |
| `src/shared/og-meta.ts` | Key `howToPlay` (title/description riêng) |
| `src/app/sitemap.ts` | `/how-to-play` priority 0.9 |
| `src/app/page.tsx` | Link "Cách chơi →" |
| `src/app/rules/page.tsx` | Câu dẫn sang hướng dẫn |
| `src/app/r/[code]/page.tsx` | Nhắc double-tap dưới bàn |
| `tests/unit/how-to-play.test.ts` | 23 test: parity 5 con số + HTML + JSON-LD |
| `scripts/e2e-pages.mjs` | 12 assert mới trên trang thật |
