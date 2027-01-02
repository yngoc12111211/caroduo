# Việc cần làm bên ngoài code (CaroDuo)

Tài liệu này tổng hợp các hạng mục **không thể hoặc không nên tự động “chốt” chỉ bằng sửa code** trong repo hiện tại. Cập nhật ngày: 2027-01-02.

## Trạng thái nhanh (tham khảo)

- `pnpm.cmd verify`: **186 file / 2420 test pass** (sau tối ưu smoothness đợt 2 ngày 2027-01-02), coverage core rules 100/100/100/100; `pnpm lint` + `pnpm typecheck` exit 0. Trước đợt 2: 184 file / 2413 test.
- Docker `app`/`ws`/`db`/`caddy` chạy qua Caddy (`https://localhost`, bỏ qua TLS tự ký), migration **018** đã áp (`rooms.best_of` smallint NOT NULL DEFAULT 1, CHECK `IN (1,3,5)`; `games.series_no` smallint NOT NULL DEFAULT 1, CHECK `>= 1`; image `caroduo-jobs:local` có đủ 18 file migration). `node scripts/e2e-all.mjs https://localhost wss://localhost/ws`: **17/19 suite đạt, 309 assert pass / 0 fail** — 2 SKIP là `ads`/`ads-ssv` vì `ADS_PROVIDER=none` (đúng AQ3). `load-200` (200 người) + `capacity` (200 socket idle) + `health-check` 4/4 đều pass.
- Kiểm bằng **trình duyệt thật** (in-app browser):
  - 2026-12-27 (Caddy phụ HTTP `:8080`, đã dọn container sau khi kiểm) — **đấu loạt Bo3**:
    - Form `/new-room` ở 320/390px: fieldset "Thể thức" có 3 radio `1 ván`/`Bo3`/`Bo5`, label cao 44px, tràn ngang 0; chọn Bo3 ⇒ "Luật hiện tại: Caro Việt Nam · Bình thường · Bo3"; đổi sang "Đánh theo lượt" ⇒ 3 radio bị khoá + tự về `1 ván` + dòng nhãn loạt biến mất; tạo phòng ⇒ panel "Caro Việt Nam · Bình thường · Bàn 15 × 15 · Bo3".
    - Phòng thật `944490` (Bo3, người tạo = Đen, đối thủ thứ hai là script WS): ván 1 xin thua ⇒ màn kết quả "Bạn thua — Bạn đã xin thua. Loạt Bo3 · Ván 1/3 đã xong — tỉ số: Bạn 0 – 1 Đối thủ. Còn tiếp!" + nút **"Ván tiếp theo (đổi bên)"**; bấm ⇒ tự reload sang ván 2, đổi sang `Bạn là Trắng`, dòng tiến độ "Bo3 · Ván 2/3 · Bạn 0 – 1 Đối thủ" (khớp snapshot đối thủ `series.gameNumber=2`, `blackWins=1`). Đối thủ xin thua ở ván 2 ⇒ tab người chơi tự nhảy màn kết quả (không F5) "Bạn thắng — Đối thủ đã xin thua. Loạt Bo3 · Ván 2/3 đã xong — tỉ số: Bạn 1 – 1 Đối thủ."; bấm tiếp "Ván tiếp theo" ⇒ ván 3 "Bo3 · Ván 3/3 · Bạn 1 – 1 Đối thủ", `Bạn là Đen`. Đối thủ xin thua ván 3 ⇒ "Bạn thắng loạt Bo3 2–1. Ván cuối: Bạn thắng — Đối thủ đã xin thua." + nút **"Đấu lại (đổi bên)"**; bấm ⇒ loạt mới `series_no=2`, "Bo3 · Ván 1/3 · Bạn 0 – 0 Đối thủ", `Bạn là Trắng` (đổi bên đúng).
    - SSE reload: tab đứng ở màn kết quả giữa loạt (`Ván 1/3`, "Bạn 1 – 0 Đối thủ"), đối thủ gọi `POST /api/rooms/944490/rematch` ⇒ tab **tự tải lại** sang ván 2 "Bo3 · Ván 2/3 · Bạn 1 – 0 Đối thủ" (`Bạn là Đen`), không cần bấm gì.
    - Đo bằng iframe 320/390px trên `/new-room` và `/r/944490` lúc đang chơi: tràn ngang 0, 0 nút/link < 44px; console 0 lỗi.
  - 2026-12-25 (Caddy phụ HTTP `:8080`, đã dọn container sau khi kiểm) — **turn timer**:
    - Phòng `992896` (30 giây, 15×15): chọn radio 30 giây ở `/new-room` ⇒ panel "Mã phòng: 992896 · Mỗi lượt 30 giây"; vào phòng với 1 người chờ ⇒ KHÔNG có đồng hồ; đối thủ (script) nhận ghế + WS join ⇒ hiện `⏱ Lượt này còn 27 giây` + "2 người trong phòng" (LiveRoom tự xin snapshot khi `peer_joined` đủ 2). Người chơi không đi ⇒ hết 30 giây: đối thủ nhận `game_over {winner:'white', reason:'timeout'}`; tab người chơi tự chuyển sang "Bạn thua — Bạn đã hết giờ." + nút "Đấu lại (đổi bên)".
    - Bấm "Đấu lại (đổi bên)" ⇒ tab tự reload sang ván mới, đổi sang `Bạn là Trắng`, vẫn `Mỗi lượt 30 giây`, đồng hồ `27 giây`, đối thủ POST rematch idempotent (`created:false`) + snapshot `turnRemainingMs=29976`. Đối thủ (Đen) không đi ⇒ 30 giây sau tab hiện "Bạn thắng — Đối thủ đã hết giờ.".
    - Phòng `630362` (15 giây): người chơi (Đen) đi `H8` (pointerdown trên canvas) lúc còn ~10 giây ⇒ nước đi broadcast (`moveNumber:1`), đồng hồ reset `Lượt này còn 15 giây` và chuyển `Đến lượt Trắng`; Trắng không đi ⇒ `game_over {winner:'black', reason:'timeout'}` đúng ~15.6 giây sau nước đi; tab hiện "Bạn thắng — Đối thủ đã hết giờ · 1 nước đã đi.". Recorder 80ms trong tab bắt được chuỗi trạng thái cuối lượt: "Sắp hết giờ" (`soon=true`) → `Hết giờ — đang chờ kết quả` (`expired=true`) + nút `Xin thua` `disabled=true` → reload sang màn kết quả. Console 0 lỗi.
    - Phòng `101025` (60 giây) đo bằng iframe 320/360/390px lúc đang chơi (có đồng hồ, 2 người): **tràn ngang 0**, có bàn cờ, 0 nút/link < 44px, đồng hồ hiện `Lượt này còn 54/52/51 giây`. `/new-room` ở 320/360/390: **tràn ngang 0**, 4 label radio thời gian cao `44px` (320px) / `64px` (360/390, xuống 2 dòng), 0 control < 44px, mọi fieldset có `scrollWidth = clientWidth`.
    - Đánh theo lượt: `POST /api/rooms {mode:'correspondence', turnSeconds:30}` ⇒ **400 `invalid_settings`**; phòng correspondence mặc định (`238555`) không có chữ "Mỗi lượt"/"Lượt này còn"/"giây" trong SSR.
  - 2026-12-20 (Caddy phụ HTTP `:8080`): phòng realtime `795661` — nút `Chat nhanh` mở panel 8 câu, gửi/nhận qua WS với đối thủ (script) hiện đúng `Đối thủ: Nước hay!`, `Đối thủ: Ván hay!`, `Bạn: Chào bạn!`; bong bóng `role="status"` tự ẩn sau 6 giây; nút `Hiệu ứng: bật/tắt` đổi `aria-pressed` + `localStorage.caroduo_sfx` (`off`/`on`), console 0 lỗi. Đo bằng iframe 320/360/390px: tràn ngang 0, 0 phần tử tương tác < 44px, nút Chat 48px + 8 câu 44px + SfxToggle 48px + nhạc 44px, nút nhạc không đè bàn cờ (overlap 0). Trước đó (2026-12-19): `Xin thua` 2 bước hoạt động ở ván realtime (phòng `004884`, Đen xin thua ⇒ "Bạn thua — Bạn đã xin thua", phòng đóng, nút "Đấu lại" + "Chia sẻ kết quả" hiện; nút 48px); "Chia sẻ kết quả" fallback hiện `<p role="status">` "Không chép được tự động. Hãy chép link này: …/replay/004884"; `/replay/004884` xem lại đúng; ván correspondence (phòng `884001`) xin thua qua REST cũng đổi sang màn kết quả; `/manifest.webmanifest` 200 `application/manifest+json`, icon 192/512 + apple-touch 180 PNG 200. Caddy phụ `:8080` đã dọn sau khi kiểm.
- Chưa làm / chưa kiểm ngoài code: **chưa nghe được âm thanh** trong phiên agent (Web Audio không có loa) ⇒ chưa ai xác nhận 4 hiệu ứng đặt quân/chat/thắng/thua và 4 bản nhạc Ballad/Chill/Lo-fi/Valse nghe hay/dở, độ to, rè trên loa điện thoại; chưa kiểm browser chat/SFX ở ván AI, vai khán giả và 2 tab thật (đã có integration test WS + SSR). **PWA chưa có service worker / offline** (cố ý — chỉ đủ điều kiện "Thêm vào màn hình chính"); **chưa thử cài thật lên màn hình chính** trên Android/iOS (cần thiết bị thật, nhất là HTTPS công khai — `localhost` cài được trên desktop Chrome). Nút "Chia sẻ kết quả" fallback do `navigator.share` không có trong browser desktop; Web Share API thật (mobile) chưa kiểm. Nút "Xin thua" trong ván AI thắng/thua, ván PvP **cả hai phía** và lý do "Đối thủ đã xin thua" mới kiểm qua integration test (WS PGlite), chưa kiểm browser 2 tab. Turn timer: chưa kiểm trên **điện thoại thật** (chỉ iframe 320/360/390 trong browser desktop), chưa kiểm tab nền bị throttle (setInterval 250ms có thể trễ — client vẫn lấy mốc từ `Date.now()` nên về tab tự đúng), chưa kiểm nhịp "Sắp hết giờ" ở màn hình 320px (đã kiểm chữ xuất hiện + nút disabled qua recorder), chưa kiểm ván AI/correspondence bằng browser (đã có unit + integration). Bo3/Bo5: đã kiểm browser (phòng `944490`) với đối thủ là script WS; chưa kiểm trên **điện thoại thật** và chưa kiểm 2 tab trình duyệt thật cùng lúc (đã có integration PGlite + WS snapshot); nhánh Bo5 mới kiểm unit/integration, chưa kiểm browser.
- Job NFR-O4: `wcm-job` (3005 trận / 10 ngày) và `leaderboard-job` (3 tuần) chạy 2 lần ⇒ md5 `leaderboard_weekly` và `wcm_daily` **không đổi** (idempotent); `rooms-job` + `purge-ad-sessions` exit 0. Image `caroduo-jobs:local` được build lại từ HEAD (`pnpm build` trong Docker pass, 28 trang tĩnh).
- Diễn tập backup→restore trong container `db`: dump ~1MB, `pg_restore --list` OK, restore vào DB tạm `caroduo_drill` ⇒ **12/12 bảng khớp số row**, có 1 trigger (I6) + 29 index.
- `check-alerts` trên DB test báo `wcm_drop` (tuần trước 2705 trận do dữ liệu test, tuần này 301) — **đúng logic NFR-O5**, không phải lỗi code.
- E2E qua Cloudflare Quick Tunnel (host công khai, đo trước đây): `e2e-pages` 30/30, `e2e-play` 34/34, `e2e-realtime` 23/23, `e2e-share-link` 16/16.
- Git: `main` đang track `origin/main` tại `git@github.com:yngoc12111211/caroduo.git`; đã push đến HEAD hiện tại.

### Đã đóng trong phiên 2026-12-02

- [x] **Bug F-03 — link mời bạn trỏ host sai.** Trước: API trả `https://0.0.0.0:3000/r/<code>`,
      HTML trang phòng hiện `https://localhost/r/<code>`, `og:url` cũng sai ⇒ gửi link cho bạn là
      bạn mở không được (mất USP "chơi bằng link"). Nay origin lấy theo
      `PUBLIC_ORIGIN` → `X-Forwarded-Host` → `Host` → `request.nextUrl.origin` → `NEXT_PUBLIC_SITE_URL`
      (`src/shared/public-origin.ts`), áp cho API, ô "Link phòng", `og:url`/`metadataBase`.
      Thêm `scripts/e2e-share-link.mjs` (16 assert) làm lưới hồi quy. Commit `f6c7ef4`.

### Đã đóng trong phiên 2026-12-08

- [x] **`deletedUntil` không còn là mốc bịa.** `POST /api/session/delete` từng trả
      `deletedUntil = now + 24h` trong khi `anonymizePlayer` đã xoá xong NGAY trong
      transaction. NFR-S6 nói "xoá trong vòng 24h" — đó là **hạn chót**, không phải
      thời điểm xoá. Nay response tách hai trường: `deletedAt` (mốc thật, đọc từ
      `RETURNING deleted_at`) và `deadline` (hạn chót 24h để đối chiếu). `deletedAt`
      là `null` khi không có gì để xoá (idempotent). Không cần cơ chế trì hoãn 24h:
      xoá sớm hơn hạn là hợp lệ và tốt hơn cho người dùng.
- [x] **`issueReward` phân biệt `disabled` và `cap`.** Trước trả `error: 'cap'` khi
      provider tắt ⇒ UI/log đọc thành "hết lượt hôm nay" dù người chơi chưa xem ad nào.
      Nay có mã `disabled` riêng (route map → 403).
- [x] **`takeQuickPlaySocket` đóng socket chết.** Trước xoá `handedOff` rồi trả `null`
      mà không `close()` khi `readyState !== OPEN` ⇒ socket rò rỉ tới khi server idle-timeout
      5 phút. Nay `close()` ngay.

### Đã đóng trong phiên 2026-12-09

- [x] **Nhãn chế độ "Đánh theo lượt" bị viết sai thành "Dành theo luật".**
      `src/shared/room-options.ts` khai literal hiển thị của mode `correspondence`;
      lỗi gõ từ commit `94f2dfd` lọt thẳng ra form tạo phòng. Test cũ chỉ kiểm
      `id`/`implemented` nên không bắt được lỗi chữ. Nay đã sửa + test khoá nhãn
      của từng mode. Đây là bài học: chuỗi UI khai trong `shared/` phải được test
      khoá cả nội dung, không chỉ khoá id.
- [x] **`og:url` trỏ về trang chủ ở 5 trang + `/r/[code]`.** `ogMetadata(key)`
      không truyền `path` ⇒ `openGraph.url` kế thừa `'/'`. Cùng lớp lỗi đã sửa
      2026-12-02 cho `/rules`, `/how-to-play`, `/privacy` nhưng test cũ chỉ quét
      đúng 3 trang đó ⇒ xanh giả. Nay cả 6 trang truyền path; `/r/[code]` chuyển
      sang `generateMetadata` (mặt chia sẻ chính của sản phẩm). Test mới
      `tests/unit/page-metadata.test.ts` phủ mọi trang có metadata, đọc metadata
      thật thay vì quét source.
- [x] **`/history` và `/board` được index dù không nên.** `/history` là trang cá
      nhân hoá (nội dung khác nhau theo cookie) ⇒ `noindex, follow`; `/board` là
      trang debug có link từ `/rules` ⇒ `noindex, nofollow`. Cả hai trước đây
      không khai `robots`, nên Google index được một trang rỗng / trang debug
      cạnh tranh với nội dung thật.

### Đã đóng trong phiên 2026-12-12

- [x] **Nhạc nền (yêu cầu mới của chủ sản phẩm).** Sinh bằng Web Audio, không
      file, không bản quyền, **0 KB asset** (`src/client/music/score.ts` = dữ liệu
      thuần: D pentatonic, 64 bước × 0.42s ≈ 26.9s loop — nâng cấp 2026-12-15:
      4 bè bass/pad/lead/bell, câu A/B khác nhau, pan trái-phải). Lập lịch kiểu
      lookahead 400ms/1.5s của `engine.ts` để nhịp không lệch khi tab bị throttle.
      **Mặc định TẮT** — chỉ `start()` sau cú chạm của người dùng (autoplay
      policy); lựa chọn nhớ trong `localStorage` khoá `caroduo_music` (không phải
      credential, không gửi server, đã công bố ở `/privacy`). Mount một lần ở
      `src/app/layout.tsx` nên có mặt ở mọi trang; tab ẩn ⇒ dừng, hiện lại ⇒ phát
      tiếp; unmount ⇒ `dispose()` đóng `AudioContext`.
      Nút có **nhãn chữ** + `aria-pressed` + icon `aria-hidden` (NFR-A5: không
      chỉ dùng màu/icon để truyền tải trạng thái).
- [x] **Cú chạm đầu tiên vào chính nút nhạc bị listener "gesture đầu tiên" bắt.**
      Người quay lại (đã lưu `on`) chạm nút ⇒ `pointerdown` khởi động nhạc, rồi
      `click` đọc state React còn `false` và `start()` lần nữa / hoặc tắt ngay.
      Nay listener bỏ qua mọi event có `target.closest('[data-music-toggle]')`,
      và handler click đọc `getEngine().isPlaying()` (trạng thái THẬT) thay vì
      state. Test khoá cả hai đầu để không đổi tên một bên.
- [x] **Câu nhắc "chạm vào ô" ở trang chủ SAI trên điện thoại** (kiểm bằng
      trình duyệt thật, 2026-12-12). `DailyPuzzleCard` ghi "Chạm vào ô bạn muốn
      đi", nhưng `placementReducer` coi `pointerType === 'touch'` là hai bước:
      chạm 1 chỉ hiện **quân mờ**, chạm 2 trong 1,5 giây mới gửi nước đi. Đo
      trong trang: một lần chạm ⇒ `aria-label` = "ô H8, trống, quân đen mờ, chạm
      lần nữa để đặt", **0 request** `/api/daily/solve`. Người chơi chạm một lần,
      không thấy gì xảy ra, tưởng bàn treo — đúng lúc đang giữ chuỗi ngày.
      Trang phòng có câu nhắc đúng nhưng **viết tay tại chỗ** ⇒ hai bản sao của
      cùng một luật, đổi `DOUBLE_TAP_MS` là một bên nói số cũ. Nay cả hai đọc
      `PLACEMENT_HINT` (`src/shared/placement-hint.ts`); số giây lấy từ
      `GUIDE_LABELS.doubleTap`, mà số đó đã có test parity với `DOUBLE_TAP_MS`.
      Số liệu + nhãn tách sang `src/shared/guide-numbers.ts` (file nhỏ) để
      component client không kéo cả trang hướng dẫn (~7 KB chuỗi) vào bundle;
      `how-to-play.ts` re-export nên không chỗ nào phải sửa đường import.
      `tests/unit/placement-hint.test.ts` (10 test) render card thật + kiểm
      trang phòng dùng hằng; đã mutation-check (đổi "2 lần" → "1 lần" ⇒ 2 test
      đỏ). `scripts/e2e-pages.mjs` trước đây khoá **nguyên văn câu SAI**
      ("Chạm vào ô bạn muốn đi") nên xanh dù hành vi sai — nay kiểm câu đúng
      ("chạm 2 lần vào một ô", 46 assert).
      Còn **bản sao thứ ba** ở trang xem thử `/board`
      (`src/app/board/interactive-preview.tsx`: "cảm ứng: chạm 2 lần trong
      1,5s") — đã đổi sang `GUIDE_LABELS.doubleTap` và thêm test cấm viết tay
      lại `1,5s` (mutation-check: trả lại "1,5s" ⇒ đỏ).
- [x] **`pnpm preflight` — kiểm `.env` production trước khi build (nền cho B2).**
      `scripts/preflight-deploy.mjs` + 60 test. Chặn đúng bốn lỗi đã gặp thật:
      `PUBLIC_ORIGIN` còn trỏ tunnel; `NEXT_PUBLIC_SITE_URL` ≠ `https://DOMAIN`;
      password trong `DATABASE_URL` ≠ `POSTGRES_PASSWORD` (app chết dù `db`
      healthy); `COOKIE_HMAC_SECRET` yếu/placeholder/secret dev. Cảnh báo: `www`
      có DNS nhưng Caddy chỉ phục vụ apex, thiếu `ALERT_WEBHOOK_URL`, cổng
      80/443 bị chiếm, đĩa < 5 GB. Kiểm DNS A record (và `--expect-ip` để bắt
      DNS còn cache IP cũ). Nối vào `docs/deploy.md` §2.3 + checklist deploy.
- [x] **Dev `.env` đang cài sẵn quả mìn: `PUBLIC_ORIGIN` trỏ tunnel đã chết.**
      Vì có nó, `e2e-share-link` và `e2e-seo-origin` "xanh" chỉ vì link được
      sinh ra từ một host công khai (tunnel) — gỡ nó ra (đúng việc phải làm) là
      **11 assert đỏ oan** (3 + 8): hai script đòi link phải là host công khai
      kể cả khi target là `https://localhost`. Nay luật "host nội bộ" nằm ở
      **một module dùng chung** `scripts/lib/host-guard.mjs` (+
      `tests/unit/host-guard.test.ts`): `0.0.0.0`/`[::]`/`app`/`ws`/`db` luôn
      sai; `localhost` chỉ sai khi target là domain thật. Một chỗ sửa ⇒ hai
      script không thể lệch nhau nữa. Đã xoá `PUBLIC_ORIGIN` + biến chết
      `NEXT_PUBLIC_WS_URL` khỏi `.env` dev và build lại image (origin prerender
      giờ là `https://localhost`, khớp `.env`).

### Đã đóng trong phiên 2026-12-13

- [x] **Ván AI không có nút "Đấu lại" — mất vòng chơi lại rẻ nhất.** Kiểm bằng
      trình duyệt thật: chơi xong một ván "Đánh với AI", màn hình kết quả chỉ có
      "Tạo phòng mới" (form 4 lựa chọn) vì `findFinishedGamePlayers` lọc
      `is_ai = false`, còn `createRematch` trả `no_finished_game` cho ván AI.
      Trong khi đó đây là **đường rơi chính** của sản phẩm (nút đầu tiên ở trang
      chủ). Nay:
      - `findFinishedGamePlayers` trả cả ván AI + cờ `isAi` (ghế Trắng `null`).
      - `createRematch` nhánh AI tạo ván AI MỚI trong cùng phòng, người chơi vẫn
        Đen (AI luôn Trắng — 4-5 D2), giữ nguyên rule/opening/board; vẫn chặn
        phòng `correspondence` và vẫn idempotent.
      - `RematchButton` có prop `ai`: **không mở SSE/poll** (không có ai để chờ —
        đừng chiếm 1 stream trong trần 500), nhãn "Đấu lại với AI".
      Test: +2 integration `findFinishedGamePlayers` (AI + PvP), +4 integration
      nhánh rematch AI (tạo mới / idempotent / người khác bị chối / mode sai),
      +2 unit khoá thứ tự `if (ai) return` trước `new EventSource` + nhãn nút.
- [x] **Màn hình kết quả nói "Trắng thắng" với người vừa thua.** Trang chỉ đọc
      `games.status` nên với người chơi Đen thua AI vẫn hiện "Trắng thắng", không
      trả lời được F-18 AC1 ("thắng/thua/hòa"). Nay trang suy màu của NGƯỜI XEM
      từ 2 ghế DB (`viewerColor`) rồi dùng chung `describeResult` với dialog
      trong ván ⇒ "Bạn thua — 5 quân liên tiếp — hai đầu không bị chặn · 12 nước
      đã đi." Khán giả vẫn thấy "Đen/Trắng thắng".
      Ba script E2E từng khoá **nguyên văn** "Đen thắng" đã sửa thành
      `Bạn thắng|Đen thắng` (đây là đổi copy có chủ đích, không phải assert hỏng).
- [x] **Thắng do đối thủ rời ván bị ghi lý do "5 quân liên tiếp".** Khi màn
      hình kết quả bắt đầu dùng `describeResult`, nó chỉ có `games.status` nên
      một ván thắng do disconnect (1–2 nước) vẫn nói "5 quân liên tiếp — hai đầu
      không bị chặn". F-18 AC1 yêu cầu lý do gồm cả "đối thủ bỏ". Nay
      `findFinishedGamePlayers` trả thêm `games.end_reason`, `describeResult`
      nhận tham số thứ 5 (tuỳ chọn — caller cũ không đổi) và chọn câu theo cả
      người xem: người thắng "Đối thủ đã rời ván", người thua "Bạn đã rời ván",
      khán giả "Một bên đã rời ván". `e2e-disconnect` thêm 1 assert khoá đúng
      câu này trên đường wire (11 assert).
- [x] **Nút "Đang tìm đối thủ…" kẹt vĩnh viễn khi socket còn CONNECTING.**
      `quick-play.ts` gọi `socket.send('match_cancel')` sau 20s mà không kiểm
      `readyState`; trình duyệt thật ném `InvalidStateError` **đồng bộ** ⇒ nó
      nuốt luôn `reject()` trong `try` ⇒ UI không bao giờ thoát. Nay chỉ `send()`
      khi `OPEN`; fake socket trong unit test cũng ném lỗi khi CONNECTING (fake cũ
      nhận mọi lúc nên CHE bug). Kiểm lại bằng trình duyệt: hết 20s UI tự về
      "Không tìm thấy đối thủ…", 0 lỗi console.
- [x] **Cả hai cùng đóng tab ⇒ người quay lại KHÔNG "Nhận thắng" được, ván treo.**
      `games.disconnected_player` là MỘT ô: người đóng sau không ghi được; nếu
      người đóng TRƯỚC quay lại, `clearDisconnected` xoá nốt ô duy nhất ⇒ DB
      sạch trong khi đối thủ đã biến mất (không WCM/leaderboard, sweep 10 phút
      không đụng vì `disconnected_at` NULL, ván treo tới `expireStaleRooms` 7
      ngày). Nay gateway giữ `gonePlayers` (gameId → playerId đã đóng socket
      trong tiến trình này, trần 500) và đánh dấu lại đối thủ lúc `join`. Cố ý
      KHÔNG dùng "không có socket" làm bằng chứng — sau restart gateway chưa ai
      kết nối, làm vậy sẽ đánh dấu oan (ws-restart AC5 đỏ khi thử cách đó).
      Kiểm bằng trình duyệt: 2 người ghép trận, cả hai đóng, mở lại `/r/<mã>` ⇒
      banner "Đối thủ mất kết nối" → sau 60s "Nhận thắng" → kết quả
      "Bạn thắng — Đối thủ đã rời ván", `games.status=white_win`,
      `end_reason=disconnect`, `ledger_recorded_at` đã ghi. Test: +1 integration
      AC1b (mutation-check: bỏ nhánh đánh dấu là đỏ).

### Đã đóng trong phiên 2026-12-14

- [x] **Câu trạng thái ghế in HAI lần trong phòng đánh theo lượt.** Kiểm bằng
      trình duyệt thật trên `/r/<mã>` (phòng `correspondence`, bàn 19): câu
      "Đánh theo lượt — bạn là Đen. Đi xong có thể đóng tab." hiện hai lần liền
      nhau, cả hai đều `role="status"` ⇒ trình đọc màn hình đọc hai lần.
      Nguyên nhân: `app/r/[code]/page.tsx` và `CorrespondenceRoom` **mỗi bên tự
      viết** câu này (cùng lỗi "hai đường vào, chỉ một đường được sửa"). Nay câu
      gom về MỘT nguồn `src/shared/seat-status-copy.ts` (`seatStatusLine`) do
      trang sở hữu; phòng theo lượt không vẽ lại (kể cả câu khán giả — trang đã
      có). Test: 6 case cho `seatStatusLine` + 2 case SSR khoá "phòng không lặp
      câu của trang" (mutation-check: chèn lại banner là đỏ).
- [x] **Kiểm lại bằng trình duyệt + REST những đường chưa từng chạy trọn vẹn:**
      - Tạo phòng qua `/new-room`: chọn `correspondence` + Free-style + bàn 19 ⇒
        DB `rooms(mode=correspondence, rule_set=freestyle, board_size=19)`, bàn
        render 361 ô. (Nút "Tạo phòng" chạy đúng khi bấm bằng chuột/phím thật;
        lần trước kết luận "không tạo được" là do click tổng hợp `MouseEvent`.)
      - F-09: người thứ hai vào bằng ghế Trắng, đi nước ⇒ người đầu thấy
        "Đối thủ đã đi 3 giờ trước." (backdate `games.last_move_at`), lưu nước
        báo "Đã lưu — đối thủ sẽ thấy nước này khi mở lại."
      - F-18 AC1/AC2 (PvP): bấm "Đấu lại (đổi bên)" ⇒ ván mới trong cùng phòng,
        **đổi màu thật** (DB ván mới đảo `black_player`/`white_player`), trang tự
        chuyển sang "Bạn là Trắng trong ván này" mà không F5 (SSE
        `room_changed`), không còn bàn cũ.
      - Luật: `standard` (đúng 5) — Đen xếp 6 quân liền (đi chừa lỗ để nước thứ
        6 mới tạo overline) vẫn `playing`, rồi xếp đúng 5 ở hàng khác ⇒
        `black_win`; `freestyle` bàn 19 — 5 quân liền ⇒ `black_win`.
      - F-09 AC5/F-18: HTML SSR của **cả hai** người chơi nói theo góc nhìn của
        họ ("Bạn thắng" / "Bạn thua — 5 quân liên tiếp · 9 nước đã đi").
      - Kết thúc ván PvP ghi đủ: `games(status, end_reason=five, ledger)`,
        `leaderboard_weekly` (1 thắng/1 ván cho người thắng), `wcm_daily` +1,
        `rooms.status=finished`.

### Đã đóng trong phiên 2026-12-15

- [x] **Ván mới có MỘT người bị xử thắng cho ghế TRỐNG (người chơi nhận một
      ván THUA oan).** Đo trên DB thật bằng trình duyệt: tạo phòng realtime, mở
      link một mình (chưa ai join), rồi đóng tab ⇒ 10 phút sau ván thành
      `white_win` + `end_reason=disconnect` trong khi `white_player IS NULL` và
      `move_count=0`. Hệ quả: `/history` ghi "Thua", `leaderboard_weekly` của
      người chơi bị cộng 1 ván (thua), `wcm_daily` +1 — tất cả cho một ván chưa
      từng có đối thủ. Nguyên nhân: `sweepAbandonedGames` chỉ lọc
      `disconnected_at`, rồi tính "người còn lại thắng" kể cả khi ghế kia rỗng.
      Nay sweep chỉ đụng ván **đủ 2 ghế** (`black_player`/`white_player` NOT
      NULL, guard cả SELECT và UPDATE); ván thiếu ghế thuộc nhóm "kẹt" do
      `abandonStaleGames` dọn sau 7 ngày (`abandoned` — không ai thắng), đúng
      chủ đích đã ghi trong `rooms.ts`.
      Test: +1 integration "ván chỉ có MỘT ghế … KHÔNG xử thắng cho ghế trống"
      (mutation-check: gỡ cả 2 guard là đỏ). Kiểm lại trên image mới: backdate
      `disconnected_at` 12 phút ⇒ sweep để nguyên `playing` (2 ván 1 ghế); ván
      đủ 2 ghế cùng điều kiện vẫn được xử `white_win`/`disconnect` + ghi sổ.
      E2E sau rebuild: `disconnect` 11/11, `rematch-sse` 10/10.
- [x] **Kiểm lại bằng trình duyệt: tab KHÔNG bấm gì cũng tự vào ván mới sau khi
      đối thủ bấm "Đấu lại".** Dùng client WS thô (người B) đi nốt ván, rồi B
      gọi `POST /api/rooms/<mã>/rematch` — tab trình duyệt đang đứng ở màn hình
      kết quả tự chuyển sang ván mới qua SSE `room_changed` (đảo sang Trắng,
      bàn trống, không F5), DB có ván mới với 2 ghế hoán đổi. Đây là nhánh
      "người KHÔNG bấm nút" — trước đó mới chỉ kiểm tab bấm nút.
- [x] **Kiểm lại `/replay` + `/history` khi phòng có nhiều ván (Đấu lại).**
      `/replay/<mã>` trần vẫn mở đúng ván đã kết thúc (không 404 vì ván mới
      đang `playing`); link trong `/history` mang `?g=N` đúng thứ tự ván, mỗi
      ván một dòng "Xem lại từng nước".
- [x] **Nâng cấp nhạc nền cho bớt "trơ" (yêu cầu của chủ sản phẩm).** Bản cũ
      chỉ có 2 bè (bass + giai điệu) trên vòng 32 bước ≈ 13.4s ⇒ nghe đơn điệu
      và nhận ra vòng lặp rất nhanh. Nay:
      - 4 bè: `bass` (gốc hợp âm, sine), `pad` (3 nốt hợp âm D→Bm→G→A, sine
        lên đỉnh chậm 0.45s để "phồng" chứ không gõ), `lead` (giai điệu
        triangle), `bell` (1 nốt chuông nhỏ ngay sau mỗi lần đổi hợp âm).
      - 64 bước ≈ 26.9s, câu A (0–31) và câu B (32–63) khác nhau.
      - `VOICE_TIMBRE` (`engine.ts`) tách riêng: dạng sóng, attack, pan, kiểu
        envelope (`pluck` tắt dần / `sustain` giữ rồi nhả 0.45–0.7s).
      - Pan trái/phải bằng `StereoPannerNode` **tuỳ chọn**: thiếu hoặc
        `createStereoPanner` ném lỗi ⇒ phát mono, nhạc vẫn chạy (Safari/WebView
        cũ). Panner disconnect cùng `onended` nên không rò rỉ node.
      - Quãng 4 bè **không chồng nhau** (bass < 50, pad 50–69, lead 71–78,
        bell 81–88) để test khoá "không lẫn vai" bằng một trục.
      Test: 12 case score (thêm: đủ 4 bè, quãng tách bè, mỗi ô đúng 3 nốt pad,
      câu A ≠ câu B, vòng ≥ 24s) + 5 case engine mới (timbre theo bè suốt vòng,
      chuỗi envelope→panner→master + giá trị pan, thiếu/`createStereoPanner`
      ném lỗi ⇒ mono, pad giữ âm tới cuối ô / lead tắt dần sau attack ngắn).
      Vẫn **mặc định TẮT**, 0 KB asset, không gọi network.
- [x] **Kiểm bằng trình duyệt: luồng "Đánh với AI" chạy trọn vòng, kể cả đấu
      lại.** Trước đó DB không có ván AI nào đã kết thúc nên màn hình kết quả
      của ván AI chưa từng được nhìn thấy. Đã chơi thật (phím Enter trên ô bàn)
      tới `white_win`/`end_reason=five`, rồi:
      - Màn hình kết quả nói theo góc nhìn người xem: "Bạn thua — 5 quân liên
        tiếp — hai đầu không bị chặn · 14 nước đã đi", nút **"Đấu lại với AI"**.
      - Bấm nút ⇒ ván AI MỚI trong CÙNG phòng `/r/841503` (DB: 2 ván cùng mã,
        ván mới `black_player` = người chơi, `white_player NULL`), bàn trống,
        không F5, không SSE vô ích.
      - `/history` gắn nhãn "vs AI · không tính xếp hạng"; link replay mang
        `?g=1` đúng ván cũ. `/replay/841503?g=1` mở đúng "Trắng thắng · 14 nước".
      - Ván AI KHÔNG cộng `leaderboard_weekly` (vẫn 4 thắng/5 ván) và KHÔNG
        cộng `wcm_daily` — số WCM 32 khớp đúng số ván PvP đã kết thúc trong
        ngày, `wcm-job` recompute ra cùng 32 (idempotent).
      - `RewardedHint` ẩn đúng khi `ADS_PROVIDER=none` (`/api/ads/status` trả
        `enabled:false`): không có chữ "quảng cáo" trong HTML phòng lẫn trang chủ.
- [x] **Hai chỗ tràn ngang trên điện thoại 320px (đo bằng iframe thật).**
      Quét 10 trang ở 320/360/390px:
      - `/leaderboard`: người chơi đặt tên 24 ký tự ⇒ **cả trang rộng 393px**
        (tiêu đề và mọi khối đều 393px). Nguyên nhân kinh điển: flex item mặc
        định `min-width: auto` nên không co dưới min-content, mà tên lại
        `white-space: nowrap`. Nay `minWidth: 0` ở dòng + ở span tên, tên dài
        ellipsis (`#1 xxxxx… (bạn)`), phần "N thắng / M ván" giữ nguyên.
      - `/replay/<mã>`: tràn 5px vì hàng 5 nút điều khiển (mỗi nút `minWidth`
        48) cộng nút "Phát lại" dài hơn nội dung 273px. Nay `flexWrap: 'wrap'`
        — xuống dòng thay vì bóp nút, vùng chạm vẫn ≥ 48px (NFR-A2).
      Test mới `tests/unit/mobile-overflow.test.ts` (3 case, khoá đúng thuộc
      tính CSS đã sửa; mutation-check: gỡ `minWidth`/`flexWrap` riêng từng cái
      ⇒ đỏ). Đo lại sau rebuild: **10/10 trang × 3 bề rộng đều `overflow = 0`**.
- [x] **Trang 404 toàn cục vẫn là tiếng Anh "This page could not be found."**
      `/r/<mã sai>` đã có 404 tiếng Việt từ F-04 AC3, nhưng `/replay/<mã sai>`
      (link xem lại ván đã bị xoá) và mọi URL không khớp route rơi về trang mặc
      định của Next — không tiếng Việt, không một link nào để bấm tiếp. Nay có
      `src/app/not-found.tsx`: "Không tìm thấy trang" + 4 đường về (trang chủ,
      nhập mã, tạo phòng, cách chơi), mỗi link cao 44px, tiêu đề tab 404 riêng,
      Next tự chèn `robots noindex`. `r/[code]/not-found.tsx` vẫn thắng cho mã
      phòng sai (gần segment hơn). Test: 4 case unit render markup thật + 10
      assert E2E mới trong `e2e-pages` cho `/replay/000000` và `/khong-ton-tai`
      (status 404, tiếng Việt, không còn câu mặc định, có link, noindex) ⇒ 56
      assert. Đo lại trong iframe: 0 tràn ngang ở 320/360/390.
      **Hệ quả phải biết:** Next gửi root `not-found.tsx` kèm MỌI route (payload
      RSC), nên câu "Link có thể đã hết hạn" xuất hiện trong HTML của cả trang
      đang chơi. Ba assert cũ của `e2e-room-lifecycle` khớp cụm trần
      `/đã hết hạn/` (để phát hiện banner hết hạn) lập tức đỏ oan. Nay chúng
      khớp ĐÚNG câu banner `/Phòng này đã hết hạn/` — cũng là test chính xác
      hơn. E2E sau sửa: **286 assert pass / 0 fail**, 2 suite SKIP (`ads`).
- [x] **Ba câu chữ nói sai với NGƯỜI ĐANG XEM (khán giả / ván đã xong).** Kiểm
      bằng trình duyệt trên phòng đánh theo lượt của người khác và một ván
      `abandoned`:
      - Khán giả đọc "Đối thủ đã đi 4 giờ trước." — khán giả không có đối thủ.
        Nay `moveTimeLabel` (viewer `null`) đọc TÊN MÀU: "Trắng đã đi 4 giờ
        trước.", khớp câu "Đến lượt Đen" ngay dưới, vẫn không lộ danh tính.
        Người chơi thật vẫn thấy "Bạn/Đối thủ" (kiểm lại trên phòng của chính
        mình: "Đối thủ đã đi 13 giờ trước.").
      - Khán giả xem ván `abandoned` đọc "Đối thủ đã rời ván" (cùng lý do) ⇒
        nay "Một bên đã rời ván", thống nhất với nhánh thắng do disconnect.
      - Vùng `aria-live` của bàn cuối đọc "Đến lượt Trắng" NGAY DƯỚI banner
        "Ván kết thúc — Một bên đã rời ván": `replay()` dựng bàn ở trạng thái
        `playing` (chỉ DB biết kết quả) nên `Board` tự suy lượt. Nay trang kết
        quả truyền `announcement={resultAnnouncement(resultCopy)}` — trình đọc
        màn hình nghe đúng kết quả, không nghe câu mâu thuẫn.
      Test: sửa 3 assert cũ đang khoá đúng câu SAI (unit `relative-time`,
      integration `relative-time-view`, `result-copy`) + 3 case
      `resultAnnouncement` + 2 case SSR `Board` (có announcement ⇒ không tự
      suy; không có ⇒ vẫn suy lượt cho bàn đang xem) + 1 guard khoá trang
      `/r/[code]` truyền announcement ở nhánh kết quả (mutation-check: gỡ dòng
      ⇒ đỏ).
- [x] **Link mời phòng KHÔNG có đường vào, và biến mất khi đang chờ đối thủ.**
      Kiểm bằng trình duyệt: tạo phòng xong panel chỉ có ô link + "Chép link" —
      không có link vào phòng, người tạo phải tự chép rồi dán vào thanh địa chỉ.
      Mở link đó (ván realtime được tạo NGAY khi mở) thì ô link biến mất, vì
      trang chỉ render khi `!isPlaying`; câu trạng thái lại nói "Bạn là Đen
      trong ván này. Chạm để đi." trong khi phòng chỉ có 1 người. Đây là USP
      "chơi qua link" — hỏng đúng ở bước mời bạn.
      Nay: panel tạo phòng có nút chính **"Vào phòng <mã> →"**; trang phòng
      hiện `ShareLink` (ô link bôi đen được + nút "Chép link" 48px) khi phòng
      chưa có ván HOẶC ván còn ghế trống — kể cả khi người xem đã ngồi ghế.
      Chép link bị trình duyệt chặn ⇒ câu "Chọn link ở ô trên rồi chép thủ
      công.", ô link đã bôi đen sẵn khi chạm.
      Cố ý GIỮ NGUYÊN câu trạng thái "Bạn là Đen trong ván này. Chạm để đi.":
      câu đó là HTML SSR, còn đối thủ vào phòng qua WebSocket không tải lại
      trang — mọi câu "đang chờ đối thủ" sẽ thành nói dối ngay khi họ vào.
      Việc "đang chờ" do ô link ngay dưới + "N người trong phòng" (client) đảm
      nhiệm.
      Test: 4 case SSR `ShareLink`/`CreatedRoomPanel` + guard dây nối
      (mutation-check: bỏ `|| seat.openSlot` ⇒ đỏ) + 3 assert E2E mới trong
      `e2e-share-link` (nhận ghế xong vẫn thấy link, trang ở nhánh đang chơi)
      ⇒ 20 pass. Đo 320/360/390: 0 tràn ngang ở `/r/<mã>` và `/new-room`.
- [x] **Kiểm thêm bằng trình duyệt, các nhánh ít chạm — không thấy lỗi:**
      - `/join`: nhập 5 số ⇒ lỗi tại chỗ "Nhập đủ 6 chữ số…" + `aria-invalid`,
        không điều hướng; mã đủ 6 số nhưng không tồn tại ⇒ 404 "Không tìm thấy
        phòng" + 2 lối về.
      - Bài caro hôm nay: chọn đúng đầu đường chéo (H4) ⇒ "Đã giải hôm nay…",
        chuỗi 1 → 2 ngày; ô bàn bôi đen/Enter được, thông báo đúng.
      - `/leaderboard`: đổi tên "Bé Na" → RSC `router.refresh()` cập nhật dòng
        "#1 Bé Na (bạn)" trong ~1,2s (có request `?_rsc=`), không cần F5; đổi
        lại tên 24 ký tự để giữ dữ liệu test ellipsis.
      - "Đánh với AI" từ trang chủ ⇒ `/r/<mã>?qp=1`, banner "Đang chơi với AI"
        ngay từ SSR (`initialIsAi`), không hiện link mời (ván AI không có ghế).
      - Phòng `expired` ⇒ banner "Phòng này đã hết hạn…" + nút tạo phòng mới.
      - `/history` người chơi mới ⇒ "Chưa có ván nào kết thúc."
      - Đo 13 URL × 320/390 (kể cả `/board`, 19×19 `/r/900129`, 404, replay):
        **0 tràn ngang** ở mọi trang.
- [x] **Thêm bản nhạc "Lo-fi / chill ambient" (yêu cầu của chủ sản phẩm).**
      Bản Chill cũ không có nhịp nên dễ trôi; người quen "lo-fi để tập trung"
      muốn có beat. Nay có HAI bản, chọn ngay trên nút nhạc:
      - **Chill** (bản cũ, không đổi một nốt): D pentatonic, 4 bè, 26.9s.
      - **Lo-fi**: 75 BPM (bước 0.4s), vòng 96 bước ≈ 38.4s, hợp âm 7 màu
        jazz (Dmaj7→Bm7→Gmaj7→A7, nửa sau Em7→A7→Gmaj7→A7→Dmaj7), bass
        "boom-bap" lệch nhịp, TRỐNG thật: kick (sine rơi 130→45Hz), snare
        (nhiễu bandpass 1.8kHz) phách 2 & 6, hat (nhiễu highpass 7kHz) bước
        lẻ. Hit ở bước lẻ bị đẩy muộn 0.06s ⇒ swing.
      - Trống dùng MỘT `AudioBuffer` nhiễu cho cả context (không cấp phát mỗi
        hit). Thiếu `createBuffer`/`createBufferSource`/`createBiquadFilter`
        ⇒ bỏ phần phụ đó, nhạc vẫn chạy — không bao giờ để thiếu API Web Audio
        làm sập trang chủ.
      - UI: nút "🎵 Chill/Lo-fi" chỉ hiện khi nhạc ĐANG bật, cả hai nút cao
        ≥ 44px (NFR-A2), nhãn chữ + `aria-label` nên không dựa vào màu
        (NFR-A5). Kiểu nhớ riêng ở `localStorage[caroduo_music_style]` và được
        nạp vào engine TRƯỚC lần `start()` đầu — nếu không người chọn Lo-fi sẽ
        nghe Chill trước. Nhãn nút kiểu chỉ ghi "Chill"/"Lo-fi" (không lặp chữ
        "Kiểu nhạc") vì `aria-label` đã nói đủ; hai nút xếp NGANG, tự xuống
        dòng khi hẹp.
      - Cấu trúc: `track.ts` = danh mục + timbre (`VOICE_TIMBRE`), `lofi.ts` =
        dữ liệu bản lo-fi, `engine.ts` chỉ còn "cách phát". Thêm bản thứ ba
        không phải sửa engine.
      Test: 12 case dữ liệu lo-fi (vòng ≥ 24s, quãng 4 bè, 4 nốt pad/ô, câu A
      ≠ B, kick/snare/hat đúng ô, kick > snare > hat về biên độ) + 9 case engine
      (kick rơi cao độ, snare/hat qua lọc, buffer tạo một lần, swing chỉ ở bước
      lẻ, `onended` dọn node, 3 nhánh thiếu API, `setStyle` trước/khi đang
      phát) + preference/UI. Mutation-check: bỏ swing ⇒ đỏ; `trackFor` trả
      Chill ⇒ đỏ 11 case.
- [x] **Lỗi thật (bắt bằng trình duyệt): nút nhạc nổi CHE 24 Ô CỜ trên điện
      thoại.** Nút nhạc đặt `position: fixed` góc dưới-phải; đo trên 320×640 ở
      `/r/118872` thì nút (cao 44px) nằm trùm lên 24 ô của bàn 15×15 — những ô
      đó KHÔNG chạm được, mà đó lại là nửa dưới bàn, chỗ hay phải đi. Nay
      `MusicToggle` đọc `usePathname()`: trang `/r/<mã>` render nút trong luồng
      trang (dưới bàn cờ, `justify-content: center`), mọi trang khác vẫn nổi ở
      góc. Quyết định tách thành `isGamePage()` + `stackStyleFor()` để test được
      mà không cần router; HTML SSR cũng đã đúng (kiểm bằng `fetch`: `/` có
      `position:fixed`, `/r/118872` có `padding:8px 16px 24px`), không có lỗi
      hydration trong console. Đo lại: `coveredCells = 0`, `overflowX = 0`.
      Test: `isGamePage` nhận `/r/<mã>` (+ query) và loại `/replay/<mã>`;
      `stackStyleFor('/r/…').position` là `undefined` còn trang khác là
      `'fixed'`; guard "component dùng `stackStyleFor`". Mutation-check: cho
      `isGamePage` trả `false` ⇒ đỏ 2 case.
      Sau khi sửa: đo lại 20 lần tải qua 9 trang ⇒ 0 lỗi console, 0 tràn
      ngang; `/r/<mã>` có `coveredCells = 0`. (Có một lần thấy React #418
      "hydration" trên `/leaderboard` ngay sau lúc thay container; thử lại
      10–12 lần trên CẢ bản trước và bản sau khi sửa đều không tái hiện ⇒ coi
      là HTML cũ của lần deploy trước bị hydrate bằng JS mới, không phải lỗi
      của đợt này. Nếu người dùng gặp lại: ghi URL + thời điểm.)
      **Chưa ai xác nhận nghe thật**: công cụ browser không phát ra âm thanh
      (không có loa trong phiên), nên mọi thứ phía trên chỉ chứng minh "đúng
      dữ liệu + đúng luồng phát + không lỗi console". Cảm nhận "hay/dở", độ to
      và việc bản lo-fi có bị rè trên loa điện thoại hay không phải do người
      nghe thử: bật nhạc ở trang bất kỳ → bấm nút "🎵 Chill" để sang "Lo-fi" →
      nghe ~40 giây (một vòng).
- Ghi chú dữ liệu test: hai phòng 1 ghế dùng để tái hiện lỗi đã được đánh dấu
  `abandoned` + đóng phòng để dashboard không còn hiện "đang dở". Phòng
  `841503` (ván AI đã kết thúc + ván AI đang chơi) và tên hiển thị test dài 24
  ký tự được giữ lại để lần sau còn chỗ kiểm ellipsis/`/history`.
- [x] **Thắng do đối thủ rời ván trước đây KHÔNG bị `flagSuspiciousWinStreak`
      soi — đã vá theo hướng (b) (2026-12-16).** Bối cảnh: hai cookie cố tình
      "tạo phòng → rời tab → chờ 60s → nhận thắng" cộng dồn được thắng trên
      `leaderboard_weekly` (trần 20 phòng/giờ/ID, mỗi ván `move_count = 0`).
      Ba hướng đã cân: (a) không tính thắng disconnect khi `move_count = 0` vào
      leaderboard — lệch F-08 AC2/F-18 AC4 và chỉ cần 1 nước là lách; (b) vẫn
      tính + gắn cờ suspicious cho mọi chuỗi thắng nhanh kể cả disconnect;
      (c) giữ nguyên. **Chọn (b)**: bỏ bộ lọc `end_reason = 'five'` trong
      `flagSuspiciousWinStreak` (`src/server/repo/suspicious.ts`) — giờ ≥20
      thắng liên tiếp trong < 5 phút, bất kể thắng bằng 5 quân hay đối thủ rời
      ván, đều sinh 1 cờ `rapid_win_streak` để operator review (không tự ban,
      không đụng leaderboard). Farm 20 phòng song song nhận thắng trong ~2 phút
      sẽ chạm ngưỡng; 20 ván thắng trong 5 phút không có đường chơi thật nào
      tạo được. Ván AI vẫn bị loại (`AI_EXCLUDED`). Test: `suspicious.test.ts`
      thêm 2 case (20 thắng disconnect; chuỗi trộn 19+1) + case đi qua
      `claimDisconnectWin` thật như `commitMove`; mutation-check trả lại bộ lọc
      ⇒ đỏ 6 case.

### Đã đóng trong phiên 2026-12-18

- [x] **Lỗi thật (đo bằng trình duyệt): nút sau `match_timeout` ở trang chủ và
      nút trong banner `LiveRoom` chỉ cao 40px** — NFR-A2 yêu cầu ≥44px.
      Chỉ lộ ở trạng thái động nên quét 15 route tĩnh trước đó không thấy:
      - `QuickPlay`: "Tiếp tục chờ" / "Chơi với AI" sau 15s không có đối thủ
        có `minHeight: 40` (đo thật 40px);
      - `LiveRoom`: 4 nút "Chơi với AI"/"Tiếp tục chờ" (timeout) và
        "Nhận thắng"/"Tiếp tục chờ" (đối thủ rớt > 60s) dùng chung
        `bannerStyle` với div ⇒ 14px chữ + 20px padding ≈ 40px.
      Sửa: `QuickPlay` dùng `tapButton` + `TAP_MIN_PX` (`timeoutActionStyle`),
      `LiveRoom` thêm `bannerButtonStyle = { ...bannerStyle, ...tapButton }`.
      Cùng đợt soi tiếp nút ẩn theo provider: nút "Xem quảng cáo để xem gợi ý
      nước đi" trong `RewardedHint` (mount ở `/board`, chỉ render khi
      `ADS_PROVIDER` = demo/gam) trước đây KHÔNG có style ⇒ nút mặc định ~21px
      — sửa bằng `rewardButtonStyle = { ...tapButton, ... }`.
      Test `tap-targets.test.ts` lên 25 case (thêm 2 file vào danh sách nối
      `...tapButton`, khoá `QuickPlay` không còn `minHeight: 40` và `LiveRoom`
      có đúng 4 nút dùng `bannerButtonStyle`). Kiểm bằng trình duyệt thật sau
      rebuild (F-10 AC3): bấm "Ghép người thật", chờ 16.5s → hiện status
      "Không tìm thấy đối thủ…" + 2 nút cao **44px**; bấm "Tiếp tục chờ" →
      vào lại hàng chờ rồi timeout lần 2; bấm "Chơi với AI" → chuyển
      `/r/190697?qp=1`, banner "Đang chơi với AI", 225 ô, nút nhạc `static`.
- Ghi chú kiểm chứng 2026-12-18: `tool browser.wait` với `condition: "time"`
  là sai (API nhận `delayMs`/`time`) ⇒ trả về ngay, dễ kết luận oan "timeout
  không chạy"; đo lại bằng `delayMs` mới thấy nút 40px. Tương tự, đọc
  `[role="status"]` đầu tiên có thể trúng route announcer rỗng — phải scoped
  trong section.

### Đã đóng trong phiên 2026-12-16

- [x] **Lỗi thật (đo bằng trình duyệt): 20 mục bấm trên 12 trang thấp hơn 44px**
      — NFR-A2 nói vùng chạm ≥ 44px, nhưng đo thật thấy:
      - link chữ trong `nav` chỉ cao **20px**: `← Trang chủ`, `Tạo phòng →`,
        `Lịch sử ván →`, `Xếp hạng tuần →`, `Luật chơi →`, `Cách chơi →`,
        `Quyền riêng tư →`, `Xem lại từng nước →`, `Xem hướng dẫn từng bước`;
      - nút "Xóa dữ liệu của tôi" 20px (hành động KHÔNG đảo ngược được!);
      - 5 nút `/replay` cao 40px, thanh tua (`input[type=range]`) cao 16px;
      - ô nhập tên + ô chọn bàn cao **43px** (padding 10px + chữ 15px);
      - nút "Đấu lại với AI" trên màn kết quả **41px**;
      - ô "Link phòng" (readOnly) 41px — người chơi phải chạm vào để bôi đen
        khi clipboard bị chặn;
      - 2 link nằm GIỮA câu (`Xem hướng dẫn từng bước` ở `/rules`, `Cách chơi`
        dưới bàn cờ) cao 17–20px.
      Nguyên nhân gốc: mỗi trang tự khai một `style` link riêng
      (`{ color, font }`), không chỗ nào khai `minHeight` ⇒ cùng một lỗi lặp ở
      10 file. Nay gom về `src/client/ui/tap.ts` (`TAP_MIN_PX = 44`, `tapLink`,
      `tapButton`) và nối vào 15 file. Hai link nằm giữa câu được **tách thành
      dòng riêng** (giữ nguyên nghĩa câu) thay vì ép `minHeight` vào giữa dòng
      chữ — ép sẽ làm giãn dòng văn bản trông hỏng.
      Test: `tests/unit/tap-targets.test.ts` (21 case) khoá hằng số 44px, kiểu
      `inline-flex`/căn giữa (nếu không chữ dính đỉnh hộp), danh sách file đã
      nối, và "không còn link tự khai style chỉ có màu + font". Mutation-check:
      xoá `...tapLink` khỏi `history-card.tsx` ⇒ đỏ đúng case đó.
      Đo lại bằng trình duyệt thật sau khi rebuild: **16/16 trang 0 mục < 44px**
      (`/`, `/new-room`, `/join`, `/leaderboard`, `/history`, `/how-to-play`,
      `/rules`, `/privacy`, `/board`, `/board/readonly`, `/r/<mã>` realtime,
      `/r/<mã>?qp=1`, `/r/<mã>` correspondence,
      `/replay/<mã>`, `/r/khongco` 404); hộp kết quả 2 nút đúng 44px; 0 tràn
      ngang ở 320/390px trên cả 14 trang.
- [x] **Lỗi thật (đo bằng trình duyệt): nút nhạc `fixed` đè 21 ô bàn thử thách
      mỗi ngày ở trang chủ `/`** — `isGamePage` chỉ nhận `/r/<mã>` nên `/` (có
      `<Board>` của `DailyPuzzleCard`), `/replay/<mã>`, `/board`,
      `/board/readonly` vẫn dùng nút nổi. Đo 320×640: cuộn bàn tới góc
      dưới-phải thì 21 ô N/O bị che; `elementFromPoint` tại ô J13/K13 trả về
      chính nút nhạc ⇒ chạm ô lại bật/tắt nhạc. Đã thay bằng `hasBoardPage`
      phủ đủ 5 route render `<Board>` (chuẩn hoá `/` cuối), test
      `music-toggle-ui.test.ts` lên 17 case; mutation-check trả lại
      `startsWith('/r/')` ⇒ đỏ 2 case. Đo lại sau rebuild trên 6 route có bàn
      (`/`, `/r/920523`, `/r/781687?qp=1`, `/replay/118872`, `/board`,
      `/board/readonly`) × 3 bề rộng 320/360/390: `coveredMax=0`,
      `blockedMax=0`, nút `static`; quét 15 route ở 320/390: 0 mục < 44px,
      0 tràn ngang, UUID trong HTML chỉ là `gameId` (React key; đối chiếu DB:
      4/4 game, 0 room, 0 player).
- Bài học lặp lại: **đo bằng trình duyệt mới thấy** — 2100 test xanh mà 20 mục
  bấm vẫn không chạm được, và sửa "trang chơi" chỉ theo `/r/` để lọt bàn cờ
  thử thách mỗi ngày ở `/`. Test unit không có layout engine nên chỉ giữ được
  phần "hằng số + đã nối dây"; phần pixel phải đo thật, ghi lại ở đây.

### Tối ưu hiệu năng (2026-12-18) — đo trước/sau bằng trình duyệt + fetch thật

- [x] **Nhạc nền tải lười**: tách `src/client/music/style.ts` (kiểu + nhãn +
      preference nhẹ, không import engine); `MusicToggle` chỉ
      `import type { MusicEngine }` và nạp `import('./engine')` động qua
      `ensureEngine(styleToApply)` (cache promise module-level). Mặc định
      `caroduo_music=off` ⇒ KHÔNG tải chunk engine (`4481.*.js` = 11.6KB raw /
      3.1KB gzip); `on` ⇒ nạp sớm; style áp vào engine trước `start()` đầu.
      Trong container: `AudioContext` / engine / dữ liệu 2 bản nhạc chỉ nằm ở
      chunk `4481.*.js`; layout chunk còn **5.5KB raw / 2.2KB gzip** (chỉ
      ErrorReporter + MusicToggle + loader động). Test
      `music-toggle-ui.test.ts` 18 case; mutation-check đặt nạp sớm trên guard
      và bỏ `import()` đều đỏ đúng case.
      Kiểm trình duyệt thật sau rebuild: pref `off` ⇒ chunk 4481 chưa có
      trong `performance` tới khi bấm nút; bấm Enter vào nút nhạc khi pref
      `off` ⇒ chunk 4481 nạp, `aria-pressed=true`, `localStorage` `on`, nhạc
      chạy (dynamic import trong click vẫn giữ sticky user activation); bấm
      "Kiểu nhạc" đổi `lofi` → `chill`; pref `on` + reload ⇒ nạp sớm nhưng
      KHÔNG tự phát; gõ phím ngoài nút nhạc ⇒ phát; tắt ⇒ pref `off`.
- [x] **Song song hoá query SSR + gộp roundtrip**:
      - `/`: `findOngoingGames` + `puzzleProgress` → `Promise.all`;
      - `/leaderboard`: `weeklyTop` + `myRank` + `getDisplayName` →
        `Promise.all` (3 roundtrip còn 1);
      - `/r/[code]`: `buildRoomView` + `headers()` song song; sau đó
        `findGamePlayers` + `findLastMoveAtMs` + `seatAvailability` song song;
      - `buildRoomView` (`room-lookup.ts`): một SQL `LEFT JOIN LATERAL` thay
        2 query `findRoomForCode` → `findGameForRoom` (giữ nguyên `ORDER BY`
        cả hai tầng; test tích hợp `room-lookup` + `state-route` xanh);
      - `/api/rooms/[code]/state`: bỏ lần gọi thêm `isCorrespondenceRoom`,
        đọc `view.room.mode` từ cùng `buildRoomView` (vẫn 404 `room_not_found`,
        400 `wrong_mode` đúng thứ tự; cập nhật `state-route.test.ts`).
- [x] **`/leaderboard` inline style → CSS module**
      (`src/app/leaderboard/leaderboard.module.css`): 50 dòng × 3 style
      object lặp lại trong HTML + RSC flight payload. Sau rebuild: raw
      101–103KB → **53.8KB**, gzip wire 27.6KB → **8.8KB**, `styledTags`
      262 → **12**, `styleBytes` 29.8KB → **0.9KB**. Vẫn giữ `min-width: 0` +
      ellipsis tên: đo iframe 320/360/390 ⇒ overflow 0, name
      `text-overflow: ellipsis`, `clientWidth` 105/142/169 < `scrollWidth` 205,
      0 mục < 44px. `mobile-overflow.test.ts` đọc CSS module thay vì style
      inline; mutation-check bỏ `min-width: 0` ⇒ đỏ đúng case.
- [x] **Đo lại sau tối ưu** (node fetch `http://localhost:8080`, p50/p95):
      - `/` 22.5/28.7ms (trước ~30), `/leaderboard` 25.4/42ms (trước ~60+),
        `/r/900129` 19.3/23ms (trước 24–37), `/replay/781687` 17.7/29.3ms
        (trước 25–56), `/history` 18.6/24ms (trước 26–30), `/rules`
        8.2/11.4ms, `/how-to-play` 8.7/11.5ms, `/new-room` 6.7ms, `/join`
        6.4ms, `/privacy` 6.6ms.
      - Wire gzip: `/` 6.9KB, `/leaderboard` 8.8KB, `/rules` 9.3KB,
        `/how-to-play` 13.3KB, `/history` 4.4KB, `/r/900129` 6.5KB.
      - Cổng kiểm sau tối ưu: `pnpm verify` **166 file / 2110 test pass,
        exit 0**; E2E `https://localhost`: **16/18 suite, 290 assert pass /
        0 fail** (SKIP `ads`/`ads-ssv` do `ADS_PROVIDER=none`).
- [x] **Đợt 2 (cùng ngày) — 3 nốt còn để dành**:
      - `myRank` cache theo (tuần, playerId), TTL 5 phút; `resetLeaderboardCache()`
        xoá CẢ `leaderboardCache` lẫn `myRankCache`; có guard thế hệ
        (`myRankCache === cache`) để `reset` xảy ra giữa `await` không ghi kết
        quả cũ vào cache mới. Test: reset thấy số mới ngay + hết hạn TTL
        (sửa SQL trực tiếp, `now + 5 phút + 1ms` thấy số mới).
      - `seatAvailability` gộp còn **1 SQL** (`LEFT JOIN LATERAL` cho ván, giữ
        nguyên thứ tự phòng `created_at DESC`, ván playing trước rồi
        `started_at DESC`); test PGlite 6 nhánh: mã lạ, phòng waiting,
        1 ghế (người ngoài/khán giả/người đã ngồi), đủ 2 ghế, ván AI, ván
        finished mới hơn ván playing.
      - Hot path nước đi: `CommitMoveResult` thêm `state` (state server vừa
        replay+validate); gateway dùng `viewAfterMove(entry.view, state,
        status)` thay `buildRoomView` sau mỗi nước WS; `/api/rooms/[code]/moves`
        tra phòng **1 lần** (`buildRoomView`, đọc mode từ `view.room.mode` như
        `state/route.ts` — bỏ `isCorrespondenceRoom` gọi riêng) và trả
        `result.state`, không gọi `buildRoomView` lần hai sau commit. Test
        `room-view.test.ts` (4 nhánh `viewAfterMove`) + `correspondence-route`
        cập nhật (mode từ view, `room_not_found`, `wrong_mode`, nước quyết
        định chỉ 1 lần `buildRoomView`).
      - Cổng kiểm: `pnpm verify` **166 file / 2123 test pass, exit 0**; rebuild
        Docker `app` + `ws`; E2E `https://localhost`: **16/18 suite, 290
        assert pass / 0 fail** (SKIP `ads`/`ads-ssv` do `ADS_PROVIDER=none`).

### Nhóm 3 tính năng nhỏ (2026-12-19): Xin thua · Chia sẻ kết quả · PWA

- **Xin thua (`resign`)**
  - Migration `016_resign_end_reason.sql` mở CHECK `games_end_reason_check` thêm `'resign'`; đã áp lên DB Docker (image `migrate`/`jobs` build lại từ HEAD).
  - `repo/resign.ts` `resignGame()`: một UPDATE nguyên tử `WHERE id=$1 AND status='playing' AND (black_player=$2 OR white_player=$2)` đặt `status` (đối thủ thắng) + `end_reason='resign'` + `ended_at`; 0 row ⇒ phân biệt `game_not_started` / `not_a_player` / `game_over`. Mọi đường kết thúc vẫn qua cửa chung `applyGameFinished`.
  - WS: `{type:'resign'}` ở `gateway.ts` dùng chung `finishByForfeit(code, winner, gameId, 'resign'|'disconnect')` ⇒ broadcast `game_over {code,winner,reason:'resign'}`, ghi sổ, đóng phòng, huỷ timer AI. Ván AI: Trắng thắng, KHÔNG leaderboard/WCM, AI không đi thêm nước (có test).
  - REST cho đánh theo lượt: `POST /api/rooms/[code]/resign` (401 thiếu header, 400 mã sai/wrong_mode, 404, 409 `game_not_playing`/`game_not_started`/`game_over`, 403 `not_a_player`, 200 `{status,winner}`), rồi `applyGameFinished`.
  - UI: `ResignButton` 2 bước ("Xin thua" → nhóm "Xác nhận xin thua"/"Hủy", 48px, auto-focus nút xác nhận) ở `LiveRoom` (realtime + AI) và `CorrespondenceRoom`; `describeResult` có nhánh `resign` theo góc người xem ("Đối thủ đã xin thua" / "Bạn đã xin thua" / "Một bên đã xin thua"); `noticeFor` thêm các mã lỗi mới.
  - Test mới: `tests/integration/resign.test.ts` (repo, đua 2 lệnh, AI), `tests/integration/ws-resign.test.ts` (PvP 2 WS thật, khán giả, ngoài phòng, phòng chưa có ván, ván xong ⇒ `GAME_OVER`, ván AI), `tests/unit/resign-route.test.ts`, `tests/unit/ws-protocol.test.ts`, `db-schema`/`db-migrate`/`end-reason`/`result-copy`/`notice-for-coverage` cập nhật.
  - Kiểm browser thật: realtime (phòng `004884`, Đen xin thua ⇒ thua đúng, phòng `finished`, nút "Đấu lại (đổi bên)" + "Chia sẻ kết quả" + link "Xem lại ván này →" hiện, vùng chạm 48px); correspondence (phòng `884001`, xin thua ⇒ màn kết quả). Chưa kiểm browser: phía người THẮNG thấy "Đối thủ đã xin thua" ở tab thứ hai, "Đấu lại" sau khi xin thua, ván AI trên UI (đã có integration test WS).
- **Chia sẻ kết quả sau ván**
  - `ShareResultButton` (client) nhận `{url,text}`: `navigator.share` nếu có, fallback `navigator.clipboard.writeText`, lỗi ⇒ thông báo `<p role="status">` kèm link để chép tay; nút 48px `tapButton`.
  - `/r/[code]` nhánh finished render `ShareResultButton` với `url = ${shareOrigin}/replay/${view.room.code}` (mã phòng, KHÔNG UUID) và `text = resultShareText(resultCopy)` ("Mình vừa thắng…" khi thắng, "Xem lại ván caro…" khi thua/hòa).
  - Test unit `tests/unit/share-result.test.ts` (SSR + dây nối `/r/[code]`); browser: fallback hiện đúng link `/replay/004884`, `/replay/004884` mở xem lại được. Chưa kiểm `navigator.share` thật trên mobile.
- **PWA (cài lên màn hình chính, không service worker)**
  - `scripts/generate-icons.mjs` (Node thuần zlib+CRC32) sinh `public/icons/icon-192.png` (981 B), `icon-512.png` (4009 B), `apple-touch-icon.png` (180×180, 930 B); `public/manifest.webmanifest` (name/short_name/start_url `/`/display standalone/orientation any/màu `#f5f3ec`/2 icon purpose "any maskable").
  - `src/app/layout.tsx` metadata: `manifest: '/manifest.webmanifest'`, `appleWebApp`, `icons` (icon.svg + 2 PNG + apple-touch); `middleware.ts` loại `manifest\.webmanifest` khỏi matcher để không tốn rate limit.
  - Test unit `tests/unit/pwa-manifest.test.ts` (JSON, PNG header + kích thước thật, dây nối layout/middleware, không UUID). Browser: manifest + 3 icon trả 200 đúng content-type, HTML có thẻ manifest/apple-touch-icon/theme-color.
  - Còn lại (ngoài code): cài thật lên màn hình chính Android/iOS qua HTTPS công khai, thêm service worker/offline nếu muốn (không bắt buộc để cài).
- Cổng kiểm đợt này: `pnpm verify` **171 file / 2180 test pass, exit 0**; Docker `migrate`/`jobs`/`app`/`ws` build lại; E2E `https://localhost` **16/18 suite, 290 assert pass / 0 fail** (SKIP `ads`/`ads-ssv`).

### Lô Chat nhanh + hiệu ứng âm thanh (2026-12-20)

- **Chat nhanh (chỉ câu dựng sẵn, không ô nhập tự do)**
  - `src/shared/quick-chat.ts`: 8 câu (`hello`, `good_luck`, `nice_move`, `oops`, `thinking`, `almost`, `good_game`, `rematch`), `isQuickChatId`, `quickChatLine`, `quickChatSenderLabel` (người xem thấy "Bạn"/"Đối thủ", khán giả thấy "Đen"/"Trắng").
  - WS: client `{type:'chat', id}`; parser chỉ nhận `id` trong danh mục (bỏ mọi field lạ, không có văn bản tự do), id lạ ⇒ `INVALID_MESSAGE`. Gateway: `NOT_IN_ROOM` → rate limit `CHAT_LIMIT=6` / `CHAT_WINDOW_MS=10s` (dùng lại `MoveRateLimiter` với tham số `limit`, mặc định `MOVE_LIMIT`; vượt ⇒ `CHAT_RATE_LIMITED`) → `GAME_NOT_STARTED`/`GAME_OVER` (tra DB bằng `findGameSeatsForChat(gameId)` + `findPlayingGameForRoom` khi `gameIds` trống) → ván AI ⇒ `INVALID_MESSAGE` → không thuộc 2 ghế ⇒ `NOT_A_PLAYER` → broadcast `{type:'chat', code, id, player:'black'|'white'}` tới cả phòng (kể cả khán giả), KHÔNG có UUID/playerId. Race-guard `registry.findCode(socket) !== code` sau `await`.
  - UI: `QuickChat.tsx` (nút `Chat nhanh` 48px `aria-expanded` + panel 8 nút 44px `...tapButton`; khán giả thấy bong bóng nhưng không có nút gửi; panel đóng mặc định; chọn xong tự đóng), `LiveRoom` gửi `sendChat` chỉ khi socket `OPEN`, nhận chat hiện `<p role="status" aria-live="polite">` tự ẩn sau `CHAT_BUBBLE_MS=6000` (key `seq` reset timer), ẩn `QuickChat` trong ván AI (`!isAi`). `noticeFor` thêm `CHAT_RATE_LIMITED`.
  - Test: `tests/unit/quick-chat.test.ts` (dữ liệu + parser + câu theo góc nhìn), `tests/unit/quick-chat-ui.test.ts` (SSR + dây nối LiveRoom/delay), `tests/integration/ws-chat.test.ts` 6 case (PvP tới A/B/khán giả + không UUID/văn bản tự do, id lạ, khán giả `NOT_A_PLAYER`, ngoài phòng `NOT_IN_ROOM`, phòng chờ `GAME_NOT_STARTED`, ván xong `GAME_OVER`, vượt 6 câu ⇒ `CHAT_RATE_LIMITED` không broadcast, ván AI `INVALID_MESSAGE`), `tests/unit/notice-for-coverage.test.ts`, `tests/unit/tap-targets.test.ts`; `scripts/e2e-chat.mjs` (19 assert) + đăng ký `chat` trong `scripts/e2e-suite.mjs`.
- **Hiệu ứng âm thanh (đặt quân / chat / thắng / thua)**
  - `src/client/music/sfx.ts`: dữ liệu thuần `SFX_NOTES` (`SfxKind='place'|'chat'|'win'|'lose'`, `sfxDurationSeconds`), engine `createSfxEngine` (Web Audio lazy; thiếu API/`createOscillator` ném lỗi ⇒ im lặng; `resume()` reject được bắt; trần `MAX_CONCURRENT_VOICES=24`; `dispose()` đóng context).
  - `src/client/music/sfx-player.ts`: facade lazy `import('./sfx')` — tôn trọng `caroduo_sfx` (mặc định BẬT, khác nhạc nền mặc định TẮT) TRƯỚC khi nạp chunk; `stopSfx()` nhả AudioContext; `RESULT_SFX_DELAY_MS=700` > `sfxDurationSeconds('win')` (~0.57s).
  - `preference.ts`: `SFX_PREFERENCE_KEY='caroduo_sfx'`, `readSfxPreference`/`writeSfxPreference` (storage hỏng ⇒ mặc định bật, không throw); `SfxToggle.tsx` 48px `tapButton` + `aria-pressed` + nhãn chữ + icon `aria-hidden`, nhãn "Hiệu ứng: bật/tắt".
  - `LiveRoom`: nước mới (`fresh.moves.length > expectedRef.current`) ⇒ `playSfx('place')` (snapshot trùng độ dài không kêu); nhận chat không phải của mình ⇒ `playSfx('chat')`; `game_over` ⇒ theo `winner`: người chơi thắng/thua phát `win`/`lose` rồi mới `reloadForResult(RESULT_SFX_DELAY_MS)` (hòa/khán giả tải lại ngay); unmount/rời phòng ⇒ `stopSfx()` + clear timer; `SfxToggle` nằm cùng hàng nút với `ResignButton`.
  - Test: `tests/unit/sfx.test.ts` (dữ liệu nốt, độ dài < delay, thiếu API/lỗi/resume reject không ném, 1 AudioContext, nhả node, trần 24, dispose), `tests/unit/music-preference.test.ts` (pref SFX), `tests/unit/quick-chat-ui.test.ts` (nối LiveRoom/SfxToggle/sfx-player lazy), `tests/unit/tap-targets.test.ts`.
- Mutation-check 4/4 đỏ đúng chỗ: bỏ nhánh `CHAT_RATE_LIMITED` trong `noticeFor`, bỏ `...tapButton` ở `QuickChat`, đổi `RESULT_SFX_DELAY_MS` 700→100, cố định `player:'black'` trong broadcast chat.
- Cổng kiểm đợt này: `pnpm verify` **175 file / 2240 test pass, exit 0**; `pnpm build:ws`; Docker `app`/`ws` build lại + `up -d` (không có migration mới); E2E `https://localhost` **17/19 suite, 309 assert pass / 0 fail** (SKIP `ads`/`ads-ssv`); browser thật qua Caddy phụ `:8080` (đã dọn container `caroduo-preview`): chi tiết ở "Trạng thái nhanh".
- Còn lại (ngoài code): **chưa nghe được âm thanh** trong phiên agent ⇒ cần người thật xác nhận 4 hiệu ứng + 2 bản nhạc Chill/Lo-fi nghe hay/dở, độ to, rè trên loa điện thoại; chat/SFX trong ván AI, vai khán giả, hai tab thật chưa kiểm browser (đã có integration test WS + SSR); `e2e-chat` mới chạy trên `https://localhost` (Docker local), chưa chạy domain công khai.

### Lô bản nhạc thứ ba "Valse" (2026-12-20)

- **Dữ liệu thuần `src/client/music/valse.ts`**: nhịp van-xe 3/4 thật — `VALSE_STEP_SECONDS=0.26`, `VALSE_STEPS_PER_BEAT=2`, `VALSE_BEATS_PER_BAR=3`, `VALSE_BAR_STEPS=6`, `VALSE_BARS=24`, `VALSE_PHRASE_STEPS=144` (≈37.44s), `VALSE_SWING_SECONDS=0` (không swing). Hợp âm Rê trưởng đầy đủ (có nửa cung): A `D|D|G|A7|D|Bm|Em|A7`, B `G|Em|A7|D|Bm|Em|A7|A7`, A' khác giai điệu câu A. Bass "um" phách 1 + quãng năm nhẹ phách 3; pad 3 nốt ngân cả ô; lead 24 ô (B4–F#5); bell A5/B5/D6; trống "um-pa-pa": kick phách 1, hat phách 2–3 mỗi ô, snare mỏng phách 2 chỉ ở câu B (ô 8–15). Quãng 4 bè giữ đúng như hai bản kia (`VOICE_TIMBRE` dùng chung).
- **Danh mục `style.ts` / `track.ts`**: `MusicStyle = 'chill' | 'lofi' | 'valse'`; `MUSIC_STYLES = ['chill','lofi','valse']`; `STYLE_LABELS` map đủ 3 nhãn (`Chill`/`Lo-fi`/`Valse`; `Record<MusicStyle,string>` buộc thêm nhãn khi thêm kiểu); `nextStyle` theo vòng `MUSIC_STYLES`; `isMusicStyle` nhận `'valse'`; `TRACKS.valse` nối `VALSE_NOTES`/`VALSE_DRUMS`/tempo/`swingSeconds=0`. `style.ts` vẫn KHÔNG import nhạc. `MusicToggle` title đổi kiểu còn `(Chill / Lo-fi / Valse)`; `/privacy` công bố "Chill, Lo-fi hay Valse".
- **Test**: `tests/unit/music-valse.test.ts` 15 case (ô 6 bước khác 8 bước 4/4, vòng ≥24s, không swing, quãng bè, 3 pad/ô, bass um-pa, đủ lead mỗi ô, A/B/A' khác nhau, density <1.2, trống kick/hat mỗi ô + snare chỉ câu B, `TRACKS.valse` nối đúng, `notesAtStep`/`drumsAtStep` khớp lọc thủ công + ngoài vòng `[]`, nhãn + vòng 3 bản); `tests/unit/music-engine.test.ts` thêm 1 case (kick 0.12s, hat phách 2 đúng `0.12+2×0.26=0.64s` không bị swing, lead 74→76 đúng mốc); cập nhật `tests/unit/music-lofi.test.ts` (vòng 3 kiểu) + `tests/unit/music-preference.test.ts` (đọc/ghi `valse`).
- **Mutation-check**: đổi `VALSE_SWING_SECONDS` 0→0.06 ⇒ 3 test đỏ đúng chỗ (valse 2 + engine 1), đã khôi phục.
- **Cổng kiểm**: `pnpm verify` **176 file / 2256 test pass, exit 0**; Docker `app` build lại + `up -d`; browser thật qua Caddy phụ `:8080` (đã dọn `caroduo-preview`): bật nhạc ⇒ nút kiểu `🎵 Chill` → click → `🎵 Lo-fi` (`caroduo_music_style=lofi`) → `🎵 Valse` (`valse`) → `🎵 Chill` (`chill`), aria-label/title đổi đúng, cả hai nút 44px; đặt sẵn `valse` + `on` rồi reload: trước gesture nút "tắt"/không có nút kiểu, sau `pointerdown` đầu tiên ⇒ "bật" + `🎵 Valse`; console 0 lỗi.
- Còn lại (ngoài code): **chưa nghe được Valse thật** bằng tai trên loa điện thoại (hay/dở, độ to, rè, âm lượng kick/hat so với hai bản kia); nếu duyệt bằng tai thấy kick/hat nhỏ quá hoặc pad bè dày quá thì chỉnh biên độ trong `valse.ts`.

### Lô bản nhạc thứ tư "Ballad" (2026-12-20) — mặc định mới

- **Bối cảnh**: người dùng nghe thử trên điện thoại đánh giá ba bản cũ "dở"; research app cờ cho thấy app cờ nghiêm túc (Lichess/OGS/Chess.com) gần như chỉ có SFX, còn app Gomoku casual dùng lo-fi/ambient nhẹ; người dùng chốt hướng "nhạc hot hiện tại, giai điệu nhẹ nhàng". Nguyên nhân "beep nhựa" nằm ở oscillator khô không reverb; Ballad sửa GỐC âm thanh.
- **`src/client/music/ballad.ts`**: `BALLAD_STEP_SECONDS=0.42`, `BALLAD_BAR_STEPS=8`, `BALLAD_BARS=16`, `BALLAD_PHRASE_STEPS=128` (≈53.8s, ~71 BPM), không swing, **không trống**. Đô trưởng, tiến trình ballad 16 ô: A `Cmaj7|G/B|Am7|Fmaj7|Cmaj7|Em7|Fmaj7|G`, B `Fmaj7|G|Em7|Am7|Dm7|G|Cmaj7|Cadd9`. Giai điệu piano TỰ VIẾT (không chép bài có bản quyền): câu A dịu (đỉnh E5), câu B mở lên G5 rồi hạ về C5; mọi bước nhảy liền kề ≤ 5 nửa cung. Bass gốc mỗi ô (`<50`), pad 4 nốt/ô (`50–69`), lead `67–79`, bell thưa `80–88`. `BALLAD_TIMBRE` riêng (không dùng `VOICE_TIMBRE`): lead/EP có `partials` hài tắt dần; `BALLAD_EFFECTS = { toneHz: 4800, reverb: { seconds: 2.8, decay: 2.4, wet: 0.38, highpassHz: 200 } }`.
- **Engine `engine.ts` (tương thích ngược)**: `VoiceTimbre.partials?` + `createPeriodicWave` (thiếu API ⇒ về `wave` gốc); `TrackEffects` toàn bản dựng graph qua `ensureGraph()`: khô `master → [lowpass] → loa`, ướt `master → [highpass 200] → convolver (impulse stereo nhiễu tắt dần, sinh 1 lần) → wet gain → loa`; thiếu `createConvolver`/`createBuffer` ⇒ phát khô; track KHÔNG có `effects` (Chill/Lo-fi/Valse) giữ graph cũ `master → loa`; đổi kiểu nhạc tháo graph cũ và dựng lại; `dispose()` dọn node FX/impulse. Engine mặc định `DEFAULT_MUSIC_STYLE`; `style.ts` vẫn KHÔNG import gì; `track.ts` thêm `TRACKS.ballad`.
- **`style.ts`/UI**: `MusicStyle = 'ballad' | 'chill' | 'lofi' | 'valse'`; `MUSIC_STYLES = ['ballad','chill','lofi','valse']`; `DEFAULT_MUSIC_STYLE='ballad'`; nhãn `Ballad`; vòng `Ballad → Chill → Lo-fi → Valse → Ballad`; `MusicToggle` title + `/privacy` liệt kê đủ 4 bản. Người đã lưu kiểu cũ trong `localStorage` vẫn giữ kiểu cũ; người mới nhận Ballad.
- **Test**: `tests/unit/music-ballad.test.ts` 14 case (16 ô, vòng ≥50s, không trống, quãng 4 bè, 4 pad + 1 bass/ô, đủ lead mỗi ô, bước nhảy ≤5 và G5 chỉ ở câu B, A≠B, density <1.2, reverb/lowpass có thật, partials giảm dần + attack, wiring `TRACKS.ballad` là mặc định); `tests/unit/music-engine.test.ts` thêm 6 case ballad (graph lowpass/highpass/convolver/wet/impulse, PeriodicWave từ partials, fallback thiếu API, start lại không dựng lại graph, đổi kiểu tháo graph, không rò node) + `FakeNode.disconnect` xoá `connected` cho đúng graph thật; cập nhật `music-lofi.test.ts`, `music-valse.test.ts`, `music-preference.test.ts` (mặc định `ballad`, vòng 4 bản).
- **Mutation-check**: đổi `BALLAD_EFFECTS.toneHz` 4800→9000 ⇒ `music-ballad.test` đỏ đúng chỗ, đã khôi phục.
- **Cổng kiểm**: `pnpm verify` **177 file / 2276 test pass, exit 0** (lần 1 flake `ws-disconnect` AC5 timeout 3s khi suite đang tải; chạy riêng pass, lần 2 full pass). Docker `app` build lại + `up -d`; browser thật qua Caddy phụ `:8080`: localStorage trống ⇒ bật nhạc hiện `🎵 Ballad` (aria "Kiểu nhạc: Ballad. Bấm để đổi.", title đủ 4 bản) → click → `Chill` → `Lo-fi` → `Valse` → `Ballad`, `caroduo_music_style` đổi đúng, nút 44px, console 0 lỗi.
- **Đo tiếng thật (AnalyserNode gắn vào master gain, browser thật)**: Ballad CÓ tiếng — RMS 0.013–0.021, đỉnh 0.050, đỉnh phổ 117–141 Hz (bass), impulse = 1 buffer, convolver = 1; Chill RMS 0.024; Lo-fi 0.014 (noise buffer chỉ tạo khi có trống); Valse 0.005; vòng Ballad → Chill → Lo-fi → Valse → Ballad đều còn tiếng, quay lại Ballad dựng convolver MỚI (`conv=2`) nhưng KHÔNG tạo lại impulse (đúng thiết kế cache). Lưu ý khi đo lại: `ensureGraph()` gọi `master.disconnect()` nên analyser tự chế phải gắn lại sau mỗi lần đổi kiểu, và tab phải đang hiện (tab ẩn ⇒ `stop()` ⇒ im).
- **Tunnel**: Quick Tunnel `trycloudflare` có thể chết bất cứ lúc nào (`Tunnel not found` ⇒ hostname không còn phân giải). URL cũ `genetics-...` đã chết, đã tạo lại tunnel mới và xác nhận phục vụ bản mới (`/privacy` có "Ballad, Chill, Lo-fi hay Valse"; chunk `layout-*.js` chứa `Ballad` + `valse`). Vì URL đổi mỗi lần chạy lại, luôn đọc URL từ log `cf-tunnel2.err.log`, đừng dùng link cũ.
- Còn lại (ngoài code): **chưa nghe được Ballad bằng tai** trên loa điện thoại — cần người thật xác nhận; nếu reverb quá ướt/khô hoặc lead quá to/nhỏ thì chỉnh `BALLAD_EFFECTS.reverb.wet` (0.38) / gain trong `ballad.ts`.

### Turn timer 15/30/60 giây (2026-12-25)

- **Mục tiêu**: chống bỏ ngang trong ván realtime PvP — mỗi lượt có hạn 15/30/60 giây (tắt = 0, mặc định). Hết giờ ⇒ bên đến lượt thua, `end_reason='timeout'`; vẫn đi qua cửa chung `applyGameFinished` (leaderboard + WCM + đóng phòng + SSE `room_changed`).
- **Schema**: `db/migrations/017_turn_seconds.sql` — `rooms.turn_seconds smallint NOT NULL DEFAULT 0 CHECK (turn_seconds IN (0,15,30,60))`; `RoomSettings.turnSeconds` + `DEFAULT_ROOM_SETTINGS.turnSeconds=0`; `isImplementedSettings` từ chối `correspondence` + `turnSeconds>0`; `POST /api/rooms` nhận `turnSeconds` tuỳ chọn (sai ⇒ 400 `invalid_settings`).
- **Luật thời gian (`src/server/repo/timeout.ts`)**: hạn = `COALESCE(games.last_move_at, games.started_at) + turn_seconds`; chỉ áp khi `status='playing' AND is_ai=false AND mode='realtime' AND turn_seconds>0 AND black_player IS NOT NULL AND white_player IS NOT NULL`. `move_count` chẵn ⇒ Đen đến lượt ⇒ `white_win`; lẻ ⇒ `black_win`. Đồng hồ chạy cả khi đối thủ disconnect.
- **Race an toàn**: `expireTimedOutGames` / `expireTimedOutGame` là MỘT câu `UPDATE ... WHERE` kèm predicate hết hạn + `status='playing'` (Postgres khoá row; `commitMove` ghi `last_move_at=now()` trước thì sweep đọc row mới ⇒ predicate false; sweep ghi trước thì `commitMove` `WHERE ... status='playing'` trả 0). Đã có integration test race.
- **Gateway (`src/server/ws/gateway.ts`)**: sweep định kỳ `deps.turnSweepIntervalMs ?? 1000` (kẹp ≥ 50ms), cờ `turnSweepRunning` chặn chồng, timer `unref()`; chạy MỘT lần lúc startup TRƯỚC `listen` (ván quá hạn trong lúc restart vẫn được xử + `recordFinishedGame` dù chưa có socket nào); `close()` clear interval. Mỗi outcome: `buildRoomView` → cập nhật cache registry → broadcast `game_over {code, winner, reason:'timeout'}` → log `GAME_ENDED` → `recordFinishedGame` (không ném, `applyGameFinished`).
- **1 ghế chờ đối thủ**: `games.started_at` được đặt lại `now()` khi người thứ 2 lấp ghế trống (`joinRoomSeat` trong `room-seat.ts`) + `bothSeated` (`black_player` và `white_player` đều có) trong `GameInfo`/`turnDeadlineFor`/`viewFor`; trước khi đủ ghế ⇒ KHÔNG có đồng hồ và predicate timeout cũng không áp. `viewAfterMove` reset `turnDeadlineMs = nowMs + turnSeconds*1000`.
- **SSR/WS view**: `RoomInfo.turnSeconds`, `GameInfo.lastMoveAtMs/startedAtMs/bothSeated`; `RoomView.playing` có `turnDeadlineMs | null` + `turnRemainingMs | null`; `WireRoomView` map tường minh (test byte JSON); `room-lookup` thêm epoch ms alias; `LiveRoom` nhận `initialTurnRemainingMs` (SSR) và `turnRemainingMs` (snapshot) — TƯƠNG ĐỐI, client tự cộng `Date.now()` (không phụ thuộc lệch giờ máy), đếm ngược 250ms chỉ setState khi số giây hiển thị đổi.
- **UI (`LiveRoom.tsx`, `new-room-form.tsx`, `created-room-panel.tsx`, `page.tsx`, `result-copy.ts`)**: dòng `⏱ Lượt này còn N giây`; ≤5s ⇒ `Sắp hết giờ — còn N giây` (chữ + màu, không chỉ màu — NFR-A5); 0 ⇒ khoá bàn (`Board interactive=false`) + `Hết giờ — đang chờ kết quả…` + `Xin thua` disabled; `announcement` có `turnExpired`. `/new-room` fieldset "Thời gian mỗi lượt" radio Tắt/15/30/60 (label `minHeight:44`), disable + reset về 0 khi chọn "Đánh theo lượt", ghi chú "Hết giờ là thua lượt đó. Chỉ áp dụng khi đánh với người thật."; panel phòng đã tạo + dòng settings trang phòng hiện `· Mỗi lượt N giây` khi >0. Kết quả: `end_reason='timeout'` ⇒ "Bạn đã hết giờ." / "Đối thủ đã hết giờ." (nhánh trong `shared/result-copy.ts`). `LiveRoom` gửi lại `join` một lần khi `peer_joined` đưa phòng từ <2 lên ≥2 người (lấy snapshot có `turnRemainingMs` ngay khi đối thủ nhận ghế; `peerCountRef` chặn vòng lặp).
- **Test**: `tests/unit/turn-timer-ui.test.ts` (13), `tests/integration/timeout.test.ts`, `tests/integration/ws-timeout.test.ts`, `tests/unit/room-view.test.ts` (+ case `bothSeated`), `wire-view.test.ts`, `rooms-route.test.ts`, `room-options.test.ts`, `result-copy.test.ts`, `db-migrate.test.ts` (17 migration), `db-schema.test.ts` (CHECK `turn_seconds`). Tổng verify 180 file / 2343 test + coverage 100%; E2E 17/19 (309 assert).
- **Đã kiểm browser thật** (chi tiết ở "Trạng thái nhanh"): chọn 30s → tạo phòng → chờ đủ 2 người có đồng hồ → hết giờ thua (`Bạn thua — Bạn đã hết giờ.`) → "Đấu lại (đổi bên)" giữ 30s và đồng hồ reset; phòng 15s đi `H8` ⇒ đồng hồ reset 15s → đối thủ hết giờ ⇒ `Bạn thắng — Đối thủ đã hết giờ.`; recorder bắt `Sắp hết giờ` → `Hết giờ — đang chờ kết quả` + `Xin thua` disabled; 320/360/390px 0 tràn ngang, control ≥ 44px; correspondence từ chối `turnSeconds:30` (400) và không render đồng hồ.
- **Còn lại (ngoài code)**: người dùng thử trên điện thoại thật (đồng hồ có dễ đọc không, 15s có quá gấp không); nhịp tab nền/throttle; cân nhắc **Bo3** làm ứng viên kế tiếp.

### Tối ưu smoothness (2026-12-31)

- **Mục tiêu**: “làm cho app chạy mượt nhất có thể” — cắt công việc lặp lại mỗi tick đồng hồ lượt, mỗi lần cha re-render và mỗi nốt nhạc; sửa nền trang bị margin mặc định của trình duyệt.
- **Canvas — không reset backing store vô ích** (`src/client/board/geometry.ts`): `syncCanvasSize` chỉ gán `canvas.width`/`canvas.height` khi kích thước đích KHÁC giá trị hiện tại (trước đây gán lại mỗi lần vẽ ⇒ trình duyệt xoá + cấp phát lại backing store, trên Retina vài MB mỗi lần). Tầng vẽ luôn tô kín canvas nên không cần xoá thủ công. Thêm test đếm số lần ghi `width`/`height` (`tests/unit/board-geometry.test.ts`: lần đầu ghi 1, cùng đích ghi 0, đổi kích thước ghi tiếp).
- **Board/AccessibleGrid — chặn re-render & redraw theo tick đồng hồ** (`src/client/board/Board.tsx`, `AccessibleGrid.tsx`):
  - `lastMoveOf(state)` trả object MỚI mỗi lần gọi ⇒ trước đây nằm trong deps effect vẽ canvas, mỗi re-render cha (đồng hồ lượt mỗi giây, bong bóng chat, banner…) đều chạy lại `drawBoard` toàn bộ. Nay `lastMove` bọc `useMemo` theo `state`/`lastMoveProp`; `handleGridFocusCell`/`handleGridBlur`/`handleGridTap` bọc `useCallback`; `Board` và `AccessibleGrid` bọc `React.memo` (225 `<td>` + 225 closure + aria-label không còn bị đối chiếu lại mỗi giây).
- **Nền toàn cục** (`src/app/globals.css`, import từ `src/app/layout.tsx`): trước đây không có stylesheet toàn cục, `<body>` vẫn mang `margin: 8px` mặc định ⇒ viền trắng 8px quanh trang và trang cao hơn màn hình 16px (cuộn dọc nhẹ trên mobile). Nay reset `html, body { margin:0; padding:0 }`, nền `#f5f3ec`, `color-scheme: light`, `text-size-adjust: 100%`; không đổi box-sizing/font form control.
- **Nhạc nền — cache `PeriodicWave`** (`src/client/music/engine.ts`): mỗi nốt có `partials` trước đây cấp phát 2 `Float32Array` + `PeriodicWave` mới (2–4 lần/giây khi phát ⇒ rác GC định kỳ). Nay cache theo bộ partials trong Map, xoá cache khi tạo context mới / `dispose()`; thêm test trong `tests/unit/music-engine.test.ts` (start 6 giây, số `createPeriodicWave` không tăng dù số oscillator tăng).
- **Đo bằng trình duyệt thật** (in-app browser, Docker `app` rebuild, phòng realtime 60s `507759`, 2 ghế đã nhận):
  - SSR/hydrate hiện `Lượt này còn 43 giây` → sau ~5 giây `36 giây` (đồng hồ tự đếm).
  - Trong suốt 5 giây đó: ghi `canvas.width` = **0**, ghi `canvas.height` = **0**, gọi `getContext` = **0**, mutation trên `<table role="grid">` = **0**, `longtask` = **0** (trước đây mỗi tick đổi giây sẽ vẽ lại canvas + gán lại width/height + đối chiếu 225 ô).
  - `getComputedStyle(document.body)`: margin `0px`, padding `0px`, background `rgb(245,243,236)`.
  - Iframe 320/360/390px × 9 route công khai (`/`, `/new-room`, `/join`, `/rules`, `/how-to-play`, `/leaderboard`, `/privacy`, `/board`, `/r/507759`) = **27/27 không tràn ngang**, body margin `0px`.
- **Cổng kiểm**: `pnpm lint` + `pnpm typecheck` exit 0; `pnpm verify` **184 file / 2413 test pass, exit 0**, coverage 100%; Docker `app` build lại + `up -d`; `node scripts/e2e-all.mjs https://localhost wss://localhost/ws` **17/19 suite, 310 assert pass / 0 fail** (SKIP `ads`/`ads-ssv` do `ADS_PROVIDER=none`).
- **Còn lại (ngoài code)**: chưa đo cảm giác trên điện thoại thật (máy yếu, Safari iOS, tab nền throttle); tunnel pinggy cũ đã hết hạn (chỉ test local `https://localhost` / Caddy phụ HTTP `:8081`). Khi có điện thoại/tunnel mới nên xem lại đồng hồ 15/30/60s + nhạc 4 bản.

### Tối ưu smoothness đợt 2 (2027-01-02)

- **Tách đồng hồ lượt khỏi `LiveRoom`** (`src/client/room/TurnClock.tsx` mới): trước đây `turnLeftSec` + `setInterval(250ms)` nằm trong `LiveRoom` ⇒ mỗi giây cả cây phòng (banner, chat nhanh, nút, bàn…) re-render dù chỉ một dòng chữ đổi. Nay `TurnClock` tự giữ `leftSec`/interval, nhận `deadlineMs` + `initialLeftSec` + `visible`; cha chỉ giữ boolean `turnExpired` (đổi một lần khi về 0 / có hạn mới) qua `onExpiredChange={setTurnExpired}` để khoá bàn, khoá "Xin thua" và câu thông báo. `LiveRoom` không còn `turnLeftSec`/`setInterval(tick)`; SSR vẫn giữ đúng chuỗi `Lượt này còn N giây` / `Sắp hết giờ — còn N giây` / `Hết giờ — đang chờ kết quả…` (test `turn-timer-ui.test.ts` cũ vẫn xanh). Thêm `tests/unit/turn-clock.test.ts` (6 test SSR + khoá nguồn: LiveRoom không tự đếm ngược, render TurnClock đúng props).
- **`AccessibleGrid` — memo từng hàng** (`src/client/board/AccessibleGrid.tsx`): `GridRow` so sánh chuỗi `b/w/.` theo giá trị; mỗi hàng chỉ nhận `lastCol`/`previewCol` nếu ô vừa đi / quân mờ nằm ĐÚNG hàng đó (hàng khác nhận `-1`) ⇒ một nước mới chỉ re-render hàng chứa ô mới (và hàng mất đánh dấu cũ), 13–14 hàng còn lại bị `memo` bỏ qua. `moveFocus` bọc `useCallback`; `Board` giữ `handleGridTap` ổn định qua ref (`gridTapStateRef`) để memo hàng không vỡ theo `board`. Thêm `tests/unit/accessible-grid.test.ts` (225 gridcell, roving tabindex, aria-label nước vừa đi/quân mờ/live region).
- **`QuickChat` bọc `React.memo`** (`src/client/room/QuickChat.tsx`): `sendChat` ổn định + props đổi ít ⇒ panel 8 nút khi đang mở không bị đối chiếu lại theo tick đồng hồ.
- **Tải trước chunk SFX** (`src/client/music/sfx-player.ts`, `LiveRoom.tsx`): thêm `preloadSfx()` gọi trong effect vào phòng — chỉ tải module `sfx.ts` (KHÔNG tạo AudioContext, không chạy trước gesture), tôn trọng `caroduo_sfx` (đang tắt ⇒ không tải gì); `playSfx` dùng chung `modulePromise` để nước đi đầu tiên không bị trễ vì chờ chunk. Vẫn giữ lazy `import('./sfx')` (test `quick-chat-ui.test.ts` xanh).
- **Đo bằng trình duyệt thật** (in-app browser, phòng realtime 60s `705281`, 2 ghế đã nhận, Caddy phụ `http://localhost:8081`): `Lượt này còn 55 giây → 48 giây`; trong ~7 giây: ghi `canvas.width` = **0**, ghi `canvas.height` = **0**, gọi `getContext` = **0**, `longtask` = **0**, mutation trên DOM = **7** — tất cả đều là text node trong thẻ `<p>` của đồng hồ (`nonClockMutations=0`), 225 `role=gridcell`. Iframe 320/360/390px × 6 route (`/`, `/new-room`, `/join`, `/how-to-play`, `/board`, `/r/511568`) = **18/18 không tràn ngang**, body margin `0px`; phần tử < 44px duy nhất là `<input type="radio">` 13px ẩn trong label 44px của `/new-room` (đúng thiết kế).
- **Cổng kiểm**: `pnpm lint` + `pnpm typecheck` exit 0; `pnpm verify` **186 file / 2420 test pass, exit 0**, coverage 100%; Docker `app` build lại + `up -d` (container `caroduo-preview` cổng 8081 được tạo lại với `--restart unless-stopped` sau khi Docker Desktop khởi động lại); `node scripts/e2e-all.mjs https://localhost wss://localhost/ws` **17/19 suite, 310 assert pass / 0 fail** (SKIP `ads`/`ads-ssv` do `ADS_PROVIDER=none`).
- **Còn lại (ngoài code)**: vẫn chưa đo trên điện thoại thật (máy yếu/Safari iOS/tab nền) và chưa có tunnel công khai mới (pinggy cũ hết hạn); `.env` local vẫn đang trỏ origin pinggy cũ.

---

## 1) Git / Remote (bắt buộc nếu muốn backup/publish)

- [x] Repo remote đã cấu hình và đã push `main`.
  - Remote: `git@github.com:yngoc12111211/caroduo.git` (https://github.com/yngoc12111211/caroduo)
  - Branch tracking: `main...origin/main`
- [ ] (Tùy chọn) Thêm remote HTTPS/backup khác nếu cần.

---

## 2) Hạ tầng production thật (B2)

- [ ] **B2**: mua domain, trỏ DNS về server (ví dụ Hetzner CX22 Singapore).
- [ ] Cấu hình Caddy/domain thật theo `docs/deploy.md` (không chỉ dùng `https://localhost`).
- [ ] Chạy `node scripts/preflight-deploy.mjs --expect-ip <IP-VPS>` trên VPS: **0 lỗi chặn**. (Script đã có; chỉ chờ domain + VPS thật để chạy.)
- [ ] Triển khai stack Docker Compose theo `docs/deploy.md` (app/ws/caddy/db; jobs nếu dùng WCM theo lịch).
- [ ] Xác nhận chạy thực tế: health/metrics/robots, HTTPS hợp lệ, OG crawler dùng domain thật (sau khi có domain).

---

## 3) Đo/khảo sát thật (có script sẵn)

Trong `package.json`:

- `pnpm probe:capacity` → `node scripts/capacity-probe.mjs`
- `pnpm probe:rtt` → `node scripts/rtt-probe.mjs`

### AQ1 — PoC socket capacity trên CX22 (chưa đo thật)

- [ ] Chạy từ máy/hạ tầng **khác VPS** (hoặc đúng chiến lược đo mạng thật) để kết quả đáng tin cậy.
- Ví dụ (tham khảo trong script comment):
  ```bash
  node scripts/capacity-probe.mjs wss://<domain>/ws 200 30 https://<domain>
  ```
- [ ] Điều chỉnh `TARGET`, `DURATION_S` theo mục tiêu; ghi lại: tỷ lệ kết nối thành công, RTT ping (p50/p95/p99), số disconnect/bất thường.
- [ ] Lưu kết quả vào artifact ghi chú. Có sẵn template: `_vibekitvn-output/implementation-artifacts/aq1-capacity-probe-template.md`.

### AQ2 — RTT Singapore → Việt Nam (chưa đo thật)

- [ ] Chạy từ **máy ở Việt Nam**.
- Ví dụ:
  ```bash
  node scripts/rtt-probe.mjs https://<domain> wss://<domain>/ws 10
  ```
- [ ] Ghi lại p50/p95/p99 cho HTTP `/health`, WS ping/pong và phần round-trip move nếu script có thực hiện (theo output thực tế).
- [ ] Lưu kết quả cùng nơi với AQ1 hoặc file riêng có ngày. Có sẵn template: `_vibekitvn-output/implementation-artifacts/aq2-rtt-probe-template.md`.

---

## 4) Ads / Monetization thật (AQ3)

- [ ] **AQ3**: có tài khoản Google Ad Manager (GAM), rewarded web ad unit/line item phù hợp, **shared secret** cho SSV.
- [ ] Xác nhận **định dạng SSV callback/fields/signature thật** cho web (hiện có `TODO(AQ3-confirm)` trong code: `src/server/ads/ssv.ts`, `src/app/api/ads/ssv/route.ts`). Chỉ sau khi xác nhận mới cân nhắc bật.
- [ ] Khi sẵn sàng: cấu hình env theo `docs/deploy.md` (production mặc định `ADS_PROVIDER=none`). Cân nhắc bật `ADS_PROVIDER=gam` và điền các biến liên quan.
- [ ] Tuân thủ: **không personalized ads cho minors**; không dùng provider “giả tạo doanh thu ảo”.

---

## 5) F-12 AC2 — Win rate AI với người thật (chưa đo)

- [ ] Lên kế hoạch test: số người, tiêu chí “người trung bình”, cách ghi nhận kết quả (ván thắng/thua/hòa theo rule set phù hợp).
- [ ] Mục tiêu PRD: AI “vừa” **40–60% thắng trước người trung bình thật** (scrimmage trong repo chỉ là proxy).
- [ ] Cập nhật artifact/sprint status khi có số liệu chính thức. Có sẵn template: `_vibekitvn-output/implementation-artifacts/f12-ai-winrate-human-template.md`.

---

## 6) Deferred (v1.1) — không bắt buộc cho v1 hiện tại

- [ ] `1-8` Renju (deferred v1.1, theo sprint).
- [ ] `1-9` Swap2 (deferred v1.1, theo sprint).

---

## 7) Checklist nhanh (tick khi xong)

- [x] Remote + push `main`
- [ ] Domain + DNS + Caddy/domain thật (B2)
- [ ] AQ1 hoàn tất, kết quả đã lưu
- [ ] AQ2 hoàn tất, kết quả đã lưu
- [ ] AQ3 + SSV xác nhận + (nếu có) bật GAM đúng chính sách
- [ ] F-12 AC2 đo người thật + cập nhật tài liệu
- [ ] Quyết định lịch v1.1 cho Renju/Swap2
