---
stepsCompleted: ['step-01', 'step-02', 'step-02b', 'step-02c', 'step-03', 'step-04', 'step-05', 'step-06', 'step-07', 'step-08', 'step-09', 'step-10', 'step-11', 'step-12-complete']
inputDocuments:
  - _vibekitvn-output/planning-artifacts/product-brief-carovi-2026-11-27.md
  - _vibekitvn-output/planning-artifacts/product-brief-carovi-distillate.md
workflowType: prd
project_name: 'CaroDuo'
user_name: 'bạn'
date: '2026-11-27'
status: complete
completed_at: '2026-11-28'
personas:
  - Học sinh / sinh viên VN (15-24)
  - Dân văn phòng VN (25-35)
  - Người Việt hải ngoại (mọi tuổi)
  - Người chơi Gomoku quốc tế
vision_statement: 'Cho người Việt ở bất kỳ đâu chơi cờ caro đúng luật Việt Nam trong 5 giây, không cần cài đặt và không cần tài khoản.'
north_star_metric: 'Số ván hoàn thành mỗi tuần (WCM) — mục tiêu 15.000 ván/tuần @ 10.000 MAU'
okrs:
  - 'O1: Chứng minh người chơi muốn chơi caro đúng luật VN (KR: 60% vào nước đầu, 55% hoàn thành ván, ≥70% dùng luật VN)'
  - 'O2: Tăng trưởng không tốn quảng cáo (KR: ≥30% ván từ link chia sẻ, 1.5 ván/link, top 10 SEO)'
  - 'O3: Sản phẩm tự nuôi (KR: ARPDAU $0.02, MRR $100, hạ tầng ≤$10/tháng @ 1k DAU)'
domain: 'general (bổ sung concern đặc thù: realtime multiplayer, chống gian lận)'
domain_complexity: 'medium'
project_type: 'web_app'
project_type_note: 'Signal "game" bị bỏ qua có chủ đích — xem mục 6'
required_sections: ['browser_matrix', 'responsive_design', 'performance_targets', 'seo_strategy', 'accessibility_level']
in_scope:
  - 'S1 Engine luật caro VN (R1-R8)'
  - 'S2 Phòng riêng + mã 6 số'
  - 'S3 Đánh theo lượt (correspondence)'
  - 'S4 PvP realtime'
  - 'S5 Ghép trận + AI fallback'
  - 'S6 AI đối thủ 1 mức'
  - 'S7 Anonymous persistent ID'
  - 'S8 Leaderboard tuần'
  - 'S9 Xem lại ván'
  - 'S10 Rewarded ads'
  - 'S11 Trang luật chơi (SEO)'
out_of_scope:
  - 'O1 Elo/rank đầy đủ (v1.5)'
  - 'O2 Subscription (v1.5)'
  - 'O3 Cosmetic shop (v2.0)'
  - 'O4 Chat trong ván'
  - 'O5 Tournament (v3.0)'
  - 'O6 App native (v3.0+)'
  - 'O7 i18n framework đầy đủ (v2.0)'
  - 'O8 Puzzle hằng ngày (v1.5)'
  - 'O9 Thông báo email/Zalo (v1.5)'
  - 'O10 Tài khoản/đăng nhập'
feature_count: 24
p0_count: 17
decisions:
  legal: 'B — Launch quốc tế trước, không cần giấy phép G1'
  budget: '$0-10/tháng (Supabase free tier)'
  rules: 'Chặn 2 đầu (một biến thể duy nhất)'
  revenue: 'Rewarded ads + subscription không quảng cáo'
  differentiator_1: 'Luật caro Việt Nam'
---

# Tài Liệu Yêu Cầu Sản Phẩm – CaroDuo

**Author:** bạn
**Ngày:** 2026-11-27

_PRD xây dựng cộng tác qua 13 step VIBEKIT. Section điền dần qua từng giai đoạn._

---

## Executive Summary

Người Việt chơi cờ caro online hiện không có lựa chọn nào tử tế. Sản phẩm ngoại thống trị thị trường (papergames.io, gomoku.com, PlayOK) chơi theo luật Gomoku quốc tế và **cố tình không hỗ trợ luật chặn hai đầu** — papergames.io ghi thẳng điều này trong trang tiếng Việt của họ. Sản phẩm Việt thì design cũ, thiếu xếp hạng thật, và không có bản web mobile-first. Kết quả: người chơi phải chọn giữa "đúng luật" và "trải nghiệm tốt", không bao giờ có cả hai.

CaroDuo là web app mở link là chơi, không cài đặt, không đăng ký, chạy đúng luật caro Việt Nam làm mặc định và có toggle sang luật Gomoku/Renju quốc tế trong cùng một codebase. MVP gồm bốn chế độ: phòng riêng bằng mã, ghép trận, đấu với AI, và xem lại ván — cộng leaderboard theo tuần để tạo lý do quay lại.

Chiến lược launch chọn thị trường quốc tế trước vì ba lý do ghép lại: (1) không cần giấy phép G1 theo Nghị định 147/2024, (2) CPM quảng cáo cao gấp 6–8 lần Việt Nam, (3) nhóm người Việt hải ngoại vừa tạo traffic quốc tế vừa là nhóm khao khát luật VN nhất và sẵn sàng trả subscription. Mục tiêu 12 tháng: 10.000 người dùng hoạt động hàng tháng, D7 retention 20%, doanh thu $300–500/tháng từ ads và subscription.

---

## Vision

**Cho người Việt ở bất kỳ đâu chơi cờ caro đúng luật Việt Nam trong 5 giây — không cần cài đặt, không cần tài khoản, không phải chấp nhận luật của người khác.**

### Future state (12–24 tháng)

- **12 tháng:** 10.000 MAU; là kết quả tìm kiếm đầu tiên cho "luật caro chặn 2 đầu"; có ít nhất 1 giải caro cộng đồng do người dùng tự tổ chức qua tính năng phòng riêng.
- **24 tháng:** 50.000 MAU; đã lập doanh nghiệp và có giấy phép G1 để vận hành hợp pháp tại Việt Nam; subscription đủ nuôi hạ tầng.

### Anti-vision (sản phẩm này KHÔNG là gì)

| Không làm | Lý do |
|---|---|
| Nền tảng đa game (cờ vua, cờ tướng, ô ăn quan…) | AdvCaro đã làm và bị loãng. Tập trung một trò mới tạo được authority. |
| Mạng xã hội cho người chơi cờ | Cần moderation, cần tài khoản, phá vỡ zero-friction. |
| Ứng dụng native iOS/Android ở v1 | Phải qua app store, phải cài đặt — mất lợi thế cốt lõi. |
| Cá cược, đặt tiền, giải thưởng tiền mặt | Rủi ro pháp lý cao, vi phạm chính sách ad network. |
| Engine cờ chuyên nghiệp cho cao thủ | Nhóm này đã có Renju/LittleGolem. Tập trung casual. |

---

## 1. Persona & Pain Point

### Persona

| # | Persona | Đặc điểm | Mục tiêu | Pain point | Severity |
|---|---|---|---|---|---|
| **P1** | **Minh, 20** — sinh viên | Chơi trên điện thoại giờ giải lao. Kiên nhẫn với đăng ký: gần bằng 0. | Vào chơi trong vài giây, rủ bạn cùng lớp ngay | App ngoại bắt đăng nhập hoặc sai luật; app Việt phải tải về | **High** |
| **P2** | **Hằng, 29** — nhân viên văn phòng | Chơi 5–10 phút nghỉ trưa. Dùng máy tính công ty. | Đấu với đồng nghiệp mà không ai phải cài gì | Không có cách rủ đồng nghiệp chơi nhanh; gửi link app mobile thì họ không cài | **High** |
| **P3** | **Chú Bảy, 52** — Việt kiều Mỹ | Ở California, chơi với anh em còn ở Sài Gòn. Lệch múi giờ 14 tiếng. | Chơi với người thân, đúng "kiểu caro Việt Nam" | App ngoại chơi sai luật; không chơi đồng thời được vì lệch múi giờ | **High** |
| **P4** | **Alex, 31** — người chơi Gomoku quốc tế | Đã quen luật quốc tế. Không quan tâm luật VN. | Chơi nhanh, đối thủ ngang trình, miễn phí | Không có pain point đặc biệt — đây là **thị trường doanh thu**, không phải thị trường sứ mệnh | Low |

### Pain point theo mức nghiêm trọng

| Pain point | Ai gặp | Severity | Bằng chứng |
|---|---|---|---|
| Sản phẩm ngoại chơi sai luật Việt Nam | P1, P2, P3 | **High** | papergames.io bản tiếng Việt ghi rõ "Không áp dụng luật chặn hai đầu"; review App Store VN: *"Có luật chặn 2 đầu mà nhiều app caro không có"* |
| Không chia sẻ được link chơi cho người khác | P1, P2 | **High** | Toàn bộ app mobile phải cài đặt; không có bản web Việt mobile-first |
| Lệch múi giờ, không chơi đồng thời được | P3 | **High** | Không sản phẩm nào có chế độ đánh theo lượt |
| Thiếu xếp hạng / không biết mình ở đâu | P1, P4 | Medium | CoCaro.vn không có Elo thật; PlayOK có nhưng UI 2005 |
| Giao diện cũ, không ai muốn chụp màn hình chia sẻ | P1, P2 | Medium | Toàn bộ đối thủ Việt có design cấp 2015 |

### Mục tiêu kinh doanh (có phân hạng ưu tiên)

| Tier | Mục tiêu | Cách đo |
|---|---|---|
| **1** | **Doanh thu** — sản phẩm phải tự nuôi được | ARPDAU ≥ $0.02; MRR subscription > $100 |
| **2** | **Tăng trưởng qua viral link** — không đốt tiền quảng cáo | ≥ 30% ván mới đến từ link được chia sẻ |
| **3** | **Authority về luật caro VN** — hào bảo vệ dài hạn | Top 3 tìm kiếm "luật caro" trong 12 tháng |

### Lợi ích người dùng nếu thành công

1. **P1:** Vào chơi được trong dưới 5 giây, không cần tải app, không cần tạo tài khoản — tiết kiệm 2–3 phút mỗi lần so với cài app.
2. **P2:** Rủ được đồng nghiệp chơi ngay trong giờ nghỉ bằng một link Zalo, không ai phải cài gì.
3. **P3:** Chơi với người thân ở Việt Nam dù lệch 14 tiếng, và chơi đúng luật mình lớn lên cùng.
4. **P1, P2, P3:** Cuối cùng có một nơi chơi caro mà không phải giải thích "không, luật Việt Nam khác cơ".

---

## 2. Success Criteria & North-Star Metric

### North-Star Metric

> **Số ván hoàn thành mỗi tuần (Weekly Completed Matches — WCM)**
> Một ván được tính là "hoàn thành" khi có kết quả thắng/thua/hòa hợp lệ và cả hai bên đã rời bàn hoặc bấm xem kết quả.

**Vì sao chọn chỉ số này:** Đây là chỉ số duy nhất mà cả bốn persona đều đóng góp — P1 chơi giờ giải lao, P2 đấu đồng nghiệp, P3 chơi xuyên múi giờ, P4 chơi casual. Nếu WCM tăng thì retention tăng, viral tăng, và doanh thu tăng theo sau. Ngược lại nếu WCM giảm thì mọi chỉ số khác đều là ảo giác.

**Counter-metric (chỉ số đối trọng):**
- **Tỉ lệ bỏ giữa ván** — chặn việc làm ván ngắn đi để tăng số ván.
- **Tỉ lệ ghép vào AI fallback** — chặn việc đếm ván AI thành ván PvP để làm đẹp con số. Ngưỡng cảnh báo: nếu >40% ván là AI fallback thì WCM không còn phản ánh sức khỏe PvP.

### Công thức tính WCM và các chỉ số dẫn xuất

| Bước | Công thức | Giá trị mục tiêu tháng 12 |
|---|---|---|
| MAU | người dùng duy nhất có ≥1 phiên trong 30 ngày | 10.000 |
| WAU | người dùng duy nhất có ≥1 phiên trong 7 ngày | ~4.000 (≈40% MAU, chuẩn casual) |
| Ván / WAU / tuần | WCM ÷ WAU | 3,75 |
| **WCM** | **tổng ván hoàn thành trong tuần** | **15.000** |

> **Giả định cần hiệu chỉnh:** tỉ lệ WAU/MAU = 40% và 3,75 ván/WAU/tuần là ước lượng theo chuẩn ngành casual. Brief ban đầu ghi 8 ván/người/tuần — mình hạ xuống 3,75 vì 8 là mức của người chơi đã nghiện, không phải mức trung bình của tệp người dùng mới. **Hiệu chỉnh lại sau 3 tháng dữ liệu thật.**

### Lộ trình WCM theo quý

| Mốc | WCM/tuần | MAU | Điều kiện để đạt |
|---|---|---|---|
| Tháng 3 | 300 | 400 | Có ít nhất 1 nhóm chat/trường/văn phòng dùng thật |
| Tháng 6 | 2.000 | 2.000 | Viral link hoạt động; D7 ≥ 15% |
| Tháng 9 | 7.000 | 5.500 | Có SEO traffic từ "luật caro"; subscription ra mắt |
| Tháng 12 | 15.000 | 10.000 | Đã lập DN, chuẩn bị xin G1 cho thị trường VN |

### OKR

**Objective 1 — Chứng minh người chơi thực sự muốn chơi caro đúng luật Việt Nam**

| KR | Chỉ số | Baseline | Mục tiêu | Đo khi |
|---|---|---|---|---|
| KR1.1 | Tỉ lệ phiên mở link có ≥1 nước đi | 0 | 60% | Tháng 3 |
| KR1.2 | Tỉ lệ ván bắt đầu được hoàn thành | 0 | 55% | Tháng 6 |
| KR1.3 | Tỉ lệ ván dùng luật VN | — | ≥70% | Tháng 6 |

**Objective 2 — Xây vòng lặp tăng trưởng không tốn tiền quảng cáo**

| KR | Chỉ số | Baseline | Mục tiêu | Đo khi |
|---|---|---|---|---|
| KR2.1 | Tỉ lệ ván mới đến từ link chia sẻ | 0 | ≥30% | Tháng 6 |
| KR2.2 | Số ván tạo ra từ mỗi link được chia sẻ | 0 | ≥1,5 | Tháng 6 |
| KR2.3 | Thứ hạng tìm kiếm "luật caro" / "cờ caro online" tại VN | — | Top 10 | Tháng 12 |

**Objective 3 — Sản phẩm tự nuôi được**

| KR | Chỉ số | Baseline | Mục tiêu | Đo khi |
|---|---|---|---|---|
| KR3.1 | ARPDAU (ads) | 0 | ≥$0,02 | Tháng 9 |
| KR3.2 | MRR subscription | 0 | ≥$100 | Tháng 12 |
| KR3.3 | Chi phí hạ tầng ở 1.000 DAU | 0 | ≤$10/tháng | Tháng 6 |

### Lead indicator vs Lag indicator

| Loại | Chỉ số | Vì sao quan trọng |
|---|---|---|
| **Lead** (đo sớm, báo trước) | Tỉ lệ vào được nước đầu; tỉ lệ tạo phòng riêng thành công | Sửa được ngay trong tuần; dự báo WCM 2–4 tuần sau |
| **Lead** | Số link chia sẻ / người dùng / tuần | Dự báo tăng trưởng viral |
| **Lag** (đo muộn, xác nhận) | D7 / D30 retention; ARPDAU; MRR | Xác nhận sản phẩm có giá trị thật, không phải bùng nổ nhất thời |

### Ngưỡng cảnh báo sớm (kill criteria)

Dừng và xem lại chiến lược nếu sau **6 tháng**:
- D7 retention < 8% → sản phẩm không tạo thói quen
- Tỉ lệ ván dùng luật VN < 40% → định vị "luật VN" không phải lý do người ta chơi
- WCM < 500/tuần → không đạt được khối lượng tới hạn

> **Điều kiện kỹ thuật để đo được tất cả chỉ số trên:** phải có **anonymous persistent ID** (localStorage + cookie fallback). Không có nó thì không tính được WAU/MAU/retention, và toàn bộ mục Success Criteria này vô nghĩa. Đây là yêu cầu P0 ở phần Functional Requirements.

---

## 3. User Journeys

> **Quyết định phạm vi sau khi vẽ journey:** chế độ đánh theo lượt (correspondence) được **đưa vào v1**, không để v1.5. Lý do: đây là điều kiện để nhóm khách hàng trả tiền chính (P3 — Việt kiều) dùng được sản phẩm. Xây subscription cho một nhóm không dùng được sản phẩm là vô nghĩa.

### Journey 1 — Onboarding: Minh (P1) mở link từ nhóm lớp

| Bước | Hành động | Touch point | Pain point dự kiến | Cách thiết kế giảm pain |
|---|---|---|---|---|
| 1 | Thấy link trong nhóm Zalo lớp | Zalo | Không biết link là gì, sợ spam | OG preview hiện bàn cờ + "Thách đấu caro" + tên người mời |
| 2 | Bấm link | Browser | Chờ load lâu thì bỏ | Load < 2s; bàn cờ render trước, phần còn lại lazy load |
| 3 | Thấy bàn cờ + nước đi của đối thủ đã có sẵn | Màn hình chơi | Không hiểu luật, sợ đi sai | Highlight nước đi gợi ý đầu tiên; tooltip "chạm để đặt quân" |
| 4 | Đặt quân đầu tiên | Màn hình chơi | Chạm nhầm ô trên mobile | Double-tap để xác nhận (có preview quân mờ) |
| 5 | Chơi xong ván | Màn hình kết quả | Không biết chơi tiếp thế nào | Hiện 2 nút: "Thách lại" + "Tạo phòng mới" |
| 6 | Bấm "Tạo phòng mới", nhận mã 6 số | Màn hình phòng | Không biết gửi cho ai | Nút "Chia sẻ qua Zalo" một chạm |

**Success indicator:** Minh vào được nước đi đầu trong < 5 giây kể từ lúc bấm link.

### Journey 2 — Core value moment: Hằng (P2) rủ đồng nghiệp giờ nghỉ trưa

| Bước | Hành động | Touch point | Pain point | Cách giảm pain |
|---|---|---|---|---|
| 1 | 12h, Hằng mở web trên máy công ty | Desktop browser | Máy công ty chặn nhiều site | Không cần tài khoản; không cần cài extension |
| 2 | Tạo phòng, copy link | Màn hình phòng | Không muốn gõ mã 6 số cho đồng nghiệp | Link đã chứa mã phòng — chỉ cần gửi link |
| 3 | Đồng nghiệp mở link trên điện thoại | Mobile browser | Bàn cờ desktop và mobile khác tỉ lệ | Responsive; bàn cờ luôn vuông, tự scale |
| 4 | Chơi 3 ván liên tiếp | Màn hình chơi | Phải tạo phòng lại mỗi ván | Nút "Đấu lại" giữ nguyên phòng, đổi bên đi trước |
| 5 | Hết giờ nghỉ, đóng tab | — | Ván dở bị mất | Ván dở lưu 24h; mở lại link thì chơi tiếp |

**Success indicator:** Hoàn thành ≥3 ván trong một phiên, không cần tạo phòng lại.

### Journey 3 — Habit loop: Chú Bảy (P3) chơi xuyên múi giờ

> **Journey này chạy được ở v1** nhờ chế độ correspondence.

| Bước | Hành động | Touch point | Pain point | Cách giảm pain |
|---|---|---|---|---|
| 1 | 8h tối California, mở web | Desktop | Anh ở Sài Gòn đang ngủ | Vào phòng riêng chế độ "đánh theo lượt" đã tạo sẵn |
| 2 | Thấy anh đã đi 1 nước từ 6h sáng | Màn hình chơi | Không biết đã bao lâu | Hiện "Anh đã đi 14 giờ trước" |
| 3 | Đi nước của mình | Màn hình chơi | Sợ anh phải chờ lâu | Thông báo "Anh sẽ thấy nước này khi mở lại" |
| 4 | Đóng tab, đi làm | — | Quên mất ván đang dở | Trang chủ hiện "Ván đang dở" khi quay lại |
| 5 | Tối hôm sau mở lại link cũ | Browser | Không nhớ link ở đâu | Link lưu trong Zalo/Facebook chat history; trang chủ cũng liệt kê |
| 6 | Chơi tiếp đến khi kết thúc | Màn hình chơi | Không biết ai thắng khi cả hai không online | Kết quả tính khi cả hai đã xem; thông báo khi quay lại |

**Success indicator:** Một ván xuyên múi giờ hoàn thành trong ≤ 7 ngày.

### Journey 4 — Recovery: mất kết nối giữa ván

| Bước | Hành động | Touch point | Pain point | Cách giảm pain |
|---|---|---|---|---|
| 1 | Đang chơi, mạng rớt | Màn hình chơi | Không biết ván còn không | Banner "Đang kết nối lại…" — không xóa bàn cờ |
| 2 | Reconnect thành công | Màn hình chơi | Sợ mất nước vừa đi | Server là nguồn sự thật; client sync lại toàn bộ trạng thái |
| 3 | Đối thủ đã đi trong lúc mất mạng | Màn hình chơi | Không thấy nước đó | Animation replay nước bị lỡ |
| 4 | Đối thủ rớt quá 60 giây | Màn hình chơi | Phải chờ vô ích | Hiện "Đối thủ mất kết nối" + **cho chọn: nhận thắng hoặc tiếp tục chờ** |
| 5 | Đóng tab hẳn | — | Ván treo | Ván dở lưu 24h, mở lại chơi tiếp |

**Success indicator:** Không có ván nào bị mất trạng thái khi mạng rớt < 60 giây.

### Journey 5 — Re-engagement: quay lại sau 3 ngày

| Bước | Hành động | Touch point | Pain point | Cách giảm pain |
|---|---|---|---|---|
| 1 | Mở web sau 3 ngày | Browser | Không nhớ đã chơi gì | Trang chủ hiện "Ván đang dở" + "Bảng xếp hạng tuần" |
| 2 | Thấy mình tụt hạng | Leaderboard | Không có lý do leo lại | Hiện "Còn 2 ván để vào top 10" |
| 3 | Chơi 1 ván nhanh với AI | Màn hình chơi | Không có ai online | AI luôn sẵn sàng; tính vào thống kê riêng, không vào PvP |
| 4 | Thấy thế cờ hôm nay | Trang chủ | Không có gì mới | (v1.5) Thế cờ hằng ngày |

**Success indicator:** Người dùng quay lại trong 7 ngày có ≥1 ván hoàn thành.

### Coverage matrix: Journey × Persona

| Journey | P1 Minh | P2 Hằng | P3 Chú Bảy | P4 Alex |
|---|---|---|---|---|
| J1 Onboarding qua link | ✅ chính | ✅ | ✅ | ✅ |
| J2 Đấu đồng nghiệp | — | ✅ chính | — | — |
| J3 Xuyên múi giờ | — | — | ✅ chính | — |
| J4 Mất kết nối | ✅ | ✅ | ✅ | ✅ |
| J5 Quay lại sau 3 ngày | ✅ | ✅ | ✅ | ✅ |

---

## 4. Domain Analysis

### Xác định domain

`domain-complexity.csv` trả về **`gaming → redirect`** cho keyword "game/multiplayer". Theo quy trình, đây là tín hiệu phải dừng và chuyển sang module Game.

**Quyết định: không redirect.** Lý do:

| Tiêu chí module Game yêu cầu | CaroDuo có không |
|---|---|
| Level / màn chơi | ❌ Không |
| Nhân vật, cốt truyện | ❌ Không |
| Gameplay loop có progression | ❌ Không |
| Cần Game Design Document (GDD) | ❌ Không |
| Art pipeline, animation nhân vật | ❌ Không |

CaroDuo là **web app realtime phục vụ một bàn cờ 15×15**. Signal khớp với `web_app` (SPA, browser support, realtime, accessibility) mạnh hơn hẳn. Module Game cũng **không được cài** trong bản VIBEKIT này (`_vibekitvn/modules/` chỉ có `core-skills`, `vbk-dev`, `vbk-marketing`).

**Kết quả:** `domain = general` + bổ sung thủ công các concern đặc thù multiplayer.

### Complexity: Medium

Không phải Low vì có realtime sync + chống gian lận. Không phải High vì không có yêu cầu regulatory, không có tiền thật, không có dữ liệu y tế/tài chính.

### Key concerns

| # | Concern | Mức độ | Vì sao quan trọng với CaroDuo |
|---|---|---|---|
| **C1** | **Realtime state sync** | Cao | Hai client phải thấy cùng một bàn cờ. Lệch trạng thái = ván vô nghĩa. Server phải là nguồn sự thật duy nhất. |
| **C2** | **Chống gian lận** | Cao | Không có tài khoản → không ban được. Cần chặn ở tầng khác: rate limit, kiểm tra nước đi hợp lệ phía server, phát hiện pattern bất thường. |
| **C3** | **Luật chơi chính xác** | Cao | Nếu engine luật sai thì toàn bộ định vị sụp. Cần test case cho mọi biến thể: chặn 2 đầu, overline, hòa bàn đầy. |
| **C4** | **Chính sách quảng cáo với người dùng <18** | Trung bình | Persona P1 là 15–24, gồm vị thành niên. Ad network (AdMob/AdSense) có yêu cầu riêng cho nội dung trẻ em. |
| **C5** | **Quyền riêng tư dữ liệu** | Trung bình | Anonymous ID là dữ liệu cá nhân theo nghĩa rộng. Cần chính sách rõ, không thu thập quá mức. |
| **C6** | **Chi phí hạ tầng realtime** | Trung bình | Ngân sách $0–10/tháng. Supabase free tier giới hạn 200 kết nối đồng thời. |

### Required knowledge để build

| Lĩnh vực | Cụ thể cần biết |
|---|---|
| Realtime | WebSocket lifecycle, reconnect + resync, presence tracking, optimistic update vs server authority |
| Rule engine | Thuật toán kiểm tra 5 quân liên tiếp, phát hiện chặn 2 đầu, xử lý overline, phát hiện hòa |
| Matchmaking | Hàng đợi theo trình độ, timeout, AI fallback |
| Elo / rating | Công thức Elo cơ bản, xử lý K-factor cho người mới |
| AI đối thủ | Minimax + alpha-beta, hoặc heuristic scoring đơn giản cho mức "vừa" |
| Ad integration | Rewarded video SDK, frequency cap, policy cho nội dung trẻ em |
| SEO | SSR hoặc prerender cho trang luật chơi; OG meta cho preview link |

### Đề xuất research bổ sung

`domain = general` không yêu cầu `domain-research` bắt buộc. Tuy nhiên có **hai điểm chưa có nền kiến thức** và nên nghiên cứu trước khi vào kiến trúc:

1. **Chính sách quảng cáo cho nội dung có người dùng vị thành niên** — ảnh hưởng trực tiếp tới việc chọn ad network và cách khai báo. Nên chạy `vibekit-tich-hop-ai` không phù hợp; cần đọc trực tiếp chính sách AdMob/AdSense.
2. **Chi phí và giới hạn thực tế của Supabase Realtime ở free tier** — ảnh hưởng tới ngưỡng scale trong NFR. Cần đo thực tế trước khi cam kết mục tiêu 10.000 MAU.

---

## 5. Innovation Signal

### Innovation matrix

| | Công nghệ hiện có | Công nghệ mới |
|---|---|---|
| **Thị trường hiện có** | ✅ **CaroDuo nằm ở đây** — cờ caro là trò chơi hàng trăm năm, công nghệ web realtime đã chín | — |
| **Thị trường lân cận** | Ghép luật VN + luật quốc tế trong một sản phẩm | — |
| **Thị trường mới** | — | — |

**Kết luận thẳng: CaroDuo KHÔNG phải sản phẩm đột phá về công nghệ.** Đây là sản phẩm **thực thi tốt hơn ở một ngách bị bỏ trống**. Và điều đó hoàn toàn ổn — phần lớn sản phẩm thắng trên thị trường là loại này, không phải loại đột phá.

Việc gọi đúng bản chất quan trọng vì nó quyết định chiến lược: không thể thắng bằng "công nghệ tiên tiến", phải thắng bằng **thực thi + định vị + tốc độ**.

### Ba điểm khác biệt (có dẫn chứng)

| # | Khác biệt | Dẫn chứng |
|---|---|---|
| **D1** | **Luật caro Việt Nam là mặc định, không phải tùy chọn ẩn** | papergames.io bản tiếng Việt ghi rõ "Không áp dụng luật chặn hai đầu"; không đối thủ nào đặt luật VN làm mặc định |
| **D2** | **Một codebase, hai luật** — toggle VN ↔ Gomoku/Renju | Không đối thủ nào làm cả hai. Board Game Arena có biến thể "Caro" nhưng là game riêng, không phải toggle |
| **D3** | **Correspondence + zero-friction kết hợp** | Không sản phẩm nào vừa cho chơi xuyên múi giờ vừa không cần tài khoản. PlayOK có correspondence nhưng bắt đăng ký |

### Innovation signal từ project type (`web_app`)

`project-types.csv` gợi ý cho `web_app`: *"Interaction mới; WebAssembly"*.

| Gợi ý | Áp dụng cho CaroDuo? | Đánh giá |
|---|---|---|
| WebAssembly | ❌ Không | Engine cờ 15×15 chạy JavaScript thuần là đủ. WASM là over-engineering ở quy mô này. |
| Interaction mới | ⚠️ Có chọn lọc | Double-tap preview trên mobile là cải tiến nhỏ nhưng có thật (giải quyết pain chạm nhầm). Không nên đầu tư nhiều hơn. |

**Khuyến nghị:** không dành nguồn lực cho innovation công nghệ ở v1. Dồn vào **chất lượng thực thi luật + tốc độ load + trải nghiệm mobile**. Đây là nơi đối thủ yếu và người dùng đau.

---

## 6. Project Type & Required Sections

### Project type: `web_app`

**Detection signals khớp:**

| Signal trong CSV | CaroDuo |
|---|---|
| website / webapp / browser | ✅ Web app, mở bằng trình duyệt |
| SPA / PWA | ✅ SPA (không cần PWA ở v1) |
| Real-time | ✅ WebSocket cho PvP |
| SEO | ✅ Cần cho trang luật chơi |
| Accessibility | ✅ Cần cho phổ thông |

### Ghi đè signal "game" — có chủ đích

`project-types.csv` dòng `game` ghi `REDIRECT TO Vibekit Game Module – HALT`. **Mình bỏ qua redirect này** vì:

1. Module Game không được cài trong bản VIBEKIT hiện tại — không có nơi để redirect tới.
2. CaroDuo không có bất kỳ thuộc tính nào của sản phẩm game cần GDD (không level, không nhân vật, không progression loop).
3. Các section bắt buộc của `web_app` (browser matrix, responsive, SEO, accessibility, performance) **đều cần thật** cho CaroDuo.

> **Ghi chú minh bạch:** đây là quyết định có ý thức bỏ qua một rule của skill. Nếu bạn muốn tuân thủ tuyệt đối, cần cài module Game rồi chạy lại từ Step 5.

### Required sections theo `web_app`

| Section | Áp dụng cho CaroDuo | Ghi chú |
|---|---|---|
| `browser_matrix` | ✅ Bắt buộc | Chrome/Safari/Firefox/Edge + iOS Safari + Android Chrome |
| `responsive_design` | ✅ Bắt buộc | Mobile-first; bàn cờ vuông tự scale |
| `performance_targets` | ✅ Bắt buộc | Load < 2s; nước đi phản hồi < 100ms |
| `seo_strategy` | ✅ Bắt buộc | Trang luật chơi + OG meta cho link chia sẻ |
| `accessibility_level` | ✅ Bắt buộc | WCAG 2.1 AA một phần |
| `native_features` | ❌ Skip | Không dùng native API ở v1 |
| `cli_commands` | ❌ Skip | Không có CLI |

### Key questions của `web_app` — đã trả lời

| Câu hỏi | Trả lời |
|---|---|
| SPA hay MPA? | **SPA** cho phần chơi; **SSR/prerender** cho trang luật chơi để SEO |
| Browser support? | 2 phiên bản gần nhất của Chrome, Safari, Firefox, Edge; Safari iOS 15+ |
| SEO cần không? | **Có** — nhưng chỉ cho trang nội dung (luật chơi, hướng dẫn), không cho bàn cờ |
| Real-time? | **Có** — WebSocket cho PvP; polling cho correspondence |
| Accessibility? | **WCAG 2.1 AA một phần** — contrast, keyboard nav, screen reader cho bàn cờ |

---

## 7. Scope (In / Out / Assumption / Dependency)

### In scope (v1)

| # | Nhóm tính năng | Mô tả | Lý do giữ |
|---|---|---|---|
| **S1** | **Engine luật caro VN** | Bàn 15×15/19×19, kiểm tra 5 quân + chặn 2 đầu, phát hiện hòa, biến thể luật (2 trục) | Differentiator #1. Không có nó thì không có sản phẩm. |
| **S2** | **Phòng riêng + mã 6 số** | Tạo phòng, link chia sẻ có OG preview, mã 6 số dự phòng | Trục chính, không phụ thuộc thanh khoản. J1, J2, J3 đều dùng. |
| **S3** | **Đánh theo lượt (correspondence)** | Ván lưu DB, chơi tiếp bất kỳ lúc nào, không cần đồng thời | Điều kiện để P3 (nhóm trả tiền) dùng được sản phẩm. |
| **S4** | **PvP realtime** | WebSocket, sync trạng thái, reconnect + resync, xử lý mất kết nối >60s | Core value moment của P1, P2. |
| **S5** | **Ghép trận + AI fallback** | Hàng đợi theo trình độ, timeout 15s → gợi ý AI | Giải quyết thanh khoản giai đoạn đầu. |
| **S6** | **AI đối thủ 1 mức** | Mức "vừa" — đủ để luyện, không quá mạnh | Cho người chơi một mình; giữ chân khi không có ai online. |
| **S7** | **Anonymous persistent ID** | localStorage + cookie fallback, không cần đăng ký | **Bắt buộc** để đo mọi chỉ số ở Step 3. Không có nó thì Success Criteria vô nghĩa. |
| **S8** | **Leaderboard tuần** | Xếp hạng theo số ván thắng, reset hàng tuần | Hào bảo vệ duy nhất + lý do quay lại (J5). |
| **S9** | **Xem lại ván (replay cơ bản)** | Xem lại từng nước, không cần share link | Học hỏi + debug; rẻ vì dữ liệu đã có sẵn. |
| **S10** | **Rewarded ads** | 1 ad/ván: gợi ý nước đi, đổi theme | Doanh thu chính. |
| **S11** | **Trang luật chơi (SEO)** | Nội dung tĩnh, SSR/prerender, giải thích luật chặn 2 đầu | Authority + acquisition miễn phí. |

### Out of scope (v1)

| # | Không làm | Lý do | Xem lại khi |
|---|---|---|---|
| **O1** | Elo / rank đầy đủ | Leaderboard tuần đủ cho v1; Elo cần dữ liệu thật để calibrate | v1.5, sau 3 tháng dữ liệu |
| **O2** | Subscription | Cần có người dùng trước khi bán gì | v1.5, khi có ≥1.000 MAU |
| **O3** | Cosmetic shop | Cần người dùng + hệ thống thanh toán | v2.0 |
| **O4** | Chat trong ván | Cần moderation, cần tài khoản, phá zero-friction | Chỉ khi có cơ chế report |
| **O5** | Tournament / giải đấu | Cần hạ tầng + điều phối | v3.0 |
| **O6** | App native iOS/Android | Mất lợi thế zero-friction | v3.0+ |
| **O7** | i18n framework đầy đủ | Launch tiếng Anh chính, tiếng Việt thứ hai — không cần framework | v2.0 |
| **O8** | Thế cờ hằng ngày (puzzle) | Nice-to-have, không phải core | v1.5 |
| **O9** | Thông báo email/Zalo khi đến lượt | Cần tích hợp bên thứ ba | v1.5 |
| **O10** | Tài khoản / đăng nhập | Phá zero-friction | Chỉ khi cần đồng bộ đa thiết bị |

### Assumption

| # | Giả định | Rủi ro nếu sai | Cách kiểm chứng |
|---|---|---|---|
| **A1** | Người chơi chấp nhận không có tài khoản | Không tài khoản → không lý do quay lại; D7 thấp | Đo D7 ở beta; nếu < 8% thì thêm tài khoản tùy chọn |
| **A2** | Supabase free tier đủ cho 10.000 MAU | Chạm trần 200 kết nối đồng thời → phải nâng cấp → vượt ngân sách | Đo tải thực tế ở 1.000 DAU |
| **A3** | Rewarded ads được duyệt cho nội dung có người dùng 15–17 tuổi | Ad network từ chối → không có doanh thu | Đọc chính sách AdMob trước khi tích hợp |
| **A4** | Luật "chặn 2 đầu" là biến thể phổ biến nhất, không gây tranh cãi | Người chơi phản đối "đây không phải luật chỗ tôi" | Khảo sát; ghi rõ trong trang luật |
| **A5** | Người chơi quốc tế chấp nhận sản phẩm có tiếng Việt | Không tiếp cận được thị trường trả tiền | Launch tiếng Anh làm mặc định |
| **A6** | AI mức "vừa" đủ khó để giữ chân người chơi khá | Người chơi giỏi bỏ đi vì AI quá dễ | Đo tỉ lệ thắng AI; hiệu chỉnh độ sâu tìm kiếm |
| **A7** | Solo dev ship được v1 trong **14–15 tuần** | Trễ deadline, mất động lực | Khóa scope; không thêm feature giữa đường |

### Dependency

| Loại | Phụ thuộc | Ảnh hưởng |
|---|---|---|
| **External** | Supabase (DB + Realtime) | Free tier giới hạn 200 kết nối; nếu down thì PvP chết |
| **External** | Ad network (AdMob/AdSense hoặc tương đương) | Cần duyệt tài khoản; chính sách nội dung trẻ em |
| **External** | Domain registrar | Cần chốt tên trước khi launch |
| **External** | Vercel/Netlify (hosting) | Free tier đủ cho v1 |
| **Internal** | Rule sheet luật VN phải chốt trước khi code engine | Không chốt được thì không viết được S1 |
| **Internal** | Tên thương hiệu + domain phải chốt trước khi làm OG preview | Ảnh hưởng tới S2 và S11 |

---

## 8. Functional Requirements

### 8.0 Rule Sheet — Luật caro Việt Nam (nguồn sự thật duy nhất)

Đây là dependency nội bộ quan trọng nhất. Engine phải implement đúng chính xác bảng dưới, và bảng này phải được công khai ở trang luật chơi để người chơi đối chiếu.

| # | Tình huống | Kết quả | Ghi chú |
|---|---|---|---|
| R1 | 5 quân liên tiếp, **cả hai đầu đều trống** | **THẮNG** | Luật cơ bản |
| R2 | 5 quân liên tiếp, **một đầu bị chặn** | **THẮNG** | Khác biệt then chốt so với cách hiểu sai phổ biến |
| R3 | 5 quân liên tiếp, **cả hai đầu bị chặn** | **KHÔNG thắng** | Đây là "luật chặn hai đầu" — differentiator của sản phẩm |
| R4 | 6 quân liên tiếp trở lên (overline) | **KHÔNG thắng** — nhưng **xét theo mọi đoạn con dài 5** | Phải đúng 5. Chuỗi dài hơn 5 **không tự thắng**, nhưng nếu bên trong nó có một đoạn 5 thỏa R1/R2 thì **thắng theo đoạn đó**. Ví dụ: `_XXXXXX_` → **thắng** (đoạn 5 đầu tiên có đầu trái trống); `OXXXXXXO` → **không thắng** (mọi đoạn 5 đều bị chặn 2 đầu). |
| R5 | Bàn cờ đầy, không ai thắng | **HÒA** | |
| R6 | Nước đi tạo ra 2 chuỗi 5 cùng lúc | **THẮNG** | Double threat |
| R7 | Người đi trước | **Quân đen** (hoặc màu tối) | Đổi bên mỗi ván khi "đấu lại" |
| R8 | Bàn 19×19 | Áp dụng **cùng luật** R1–R6 | Không có biến thể luật theo kích thước bàn |

> ✅ **R2 và R4 đã được xác nhận bởi chủ sản phẩm ngày 2026-11-28.** Không còn là giả định.

> ✅ **R4 làm rõ ngày 2026-11-28 (chốt cuối):** luật VN đánh giá **mọi đoạn con dài đúng 5** trong một chuỗi liền mạch, không phải chỉ chuỗi dài nhất.
> Hệ quả: `_XXXXXX_` **thắng** (chứa đoạn 5 chỉ bị chặn 1 đầu → R2), `OXXXXXXO` **không thắng** (mọi đoạn 5 bị chặn 2 đầu → R3).
> Điều này giữ đúng tinh thần "chặn 2 đầu": **chỉ thua khi cả hai đầu bị chặn**. Đây là khác biệt so với **Standard** — Standard đánh giá trên toàn chuỗi dài nhất nên `_XXXXXX_` **không** thắng.
> Được mã hoá ở `LineWinRule.scan` (`'five-subsegment'` cho VN, `'whole-run'` cho Standard/Free-style/Renju) — story 1-4.

### 8.0.1 Mô hình hai trục — biến thể luật

Biến thể luật được mô hình hoá thành **hai trục độc lập**, không phải một danh sách phẳng. Lý do: Swap2 là **giao thức khai cuộc**, không phải điều kiện thắng — nó kết hợp được với bất kỳ ruleset nào. Nếu nhét chung vào một enum (`'vn' | 'gomoku' | 'renju' | 'swap2'`) thì **không diễn đạt được** "Swap2 + Renju".

```
Trục A — Điều kiện thắng + nước cấm:   vn | freestyle | standard | renju
Trục B — Giao thức khai cuộc:          none | swap2
```

**Bảng luật đầy đủ — nguồn sự thật:**

| | **VN (Caro)** | **Free-style** | **Standard** | **Renju** |
|---|---|---|---|---|
| **Đen thắng bằng** | đúng 5, không bị chặn 2 đầu | 5 trở lên | đúng 5 | đúng 5 |
| **Trắng thắng bằng** | như Đen (đối xứng) | 5 trở lên | đúng 5 | **5 trở lên** |
| **Overline (6+)** | ❌ không thắng | ✅ thắng | ❌ không thắng | ❌ Đen **thua ngay** / ✅ Trắng thắng |
| **5 bị chặn 2 đầu** | ❌ **không thắng** | ✅ thắng | ✅ thắng | ✅ thắng |
| **5 bị chặn 1 đầu** | ✅ thắng | ✅ thắng | ✅ thắng | ✅ thắng |
| **Cấm 3-3 / 4-4** | — | — | — | ❌ **chỉ Đen**, thua ngay |
| **Cách quét chuỗi** | **mọi đoạn con dài 5** | chuỗi dài nhất | chuỗi dài nhất | chuỗi dài nhất |
| **Đối xứng hai bên** | ✅ | ✅ | ✅ | ❌ **bất đối xứng** |

> ⚠️ **"Cách quét chuỗi" là trục thứ ba, không thể suy ra từ `overline`.** VN quét **mọi đoạn con dài 5** trong một chuỗi liền mạch; ba ruleset còn lại chỉ xét **chuỗi dài nhất**. Đây là lý do `_XXXXXX_` **thắng** ở VN (chứa đoạn 5 chỉ chặn 1 đầu → R2) nhưng **không thắng** ở Standard (chuỗi dài nhất là 6 → overline → không thắng). Nếu chỉ có một trường `overline` thì không diễn đạt được sự khác biệt này.

> ⚠️ **Renju không đối xứng.** Đen chỉ thắng bằng **đúng 5**; đi overline/3-3/4-4 là **thua ngay**. Trắng thắng bằng **5 trở lên** và không bị cấm gì. Đây là điểm dễ implement sai nhất.

> ⚠️ **"Gomoku" một mình là tên mơ hồ.** Mặc định quốc tế = **Standard** (overline không thắng). "Overline thắng" là **Free-style**. Sản phẩm phải gọi đúng tên, nếu không người chơi quốc tế sẽ chơi sai luật họ biết.

**Trục B — Swap2 (giao thức khai cuộc):**

1. Người A đặt 3 quân: **Đen, Trắng, Đen** (vị trí tuỳ ý trên bàn)
2. Người B chọn 1 trong 3:
   - Nhận **Đen** → A là Trắng, A đi tiếp
   - Nhận **Trắng** → B đi tiếp
   - Đặt thêm **2 quân** (Trắng, Đen) → quyền chọn màu về lại A
3. Màu chốt xong → **người cầm Trắng đi nước tiếp theo**

> Nguồn: RenjuNet (gomoku.renju.net/rule/7), gomokuparty.com/swap2, Wikipedia "Pente", RIF rules.

**Lộ trình ship:**

| Ruleset | v1 | v1.1 | Lý do |
|---|---|---|---|
| VN | ✅ | — | Định vị cốt lõi |
| Free-style | ✅ | — | Chỉ là biến thể điều kiện thắng |
| Standard | ✅ | — | Chỉ là biến thể điều kiện thắng |
| **Renju** | ⏭ | ✅ | Cần logic phát hiện nước cấm **đệ quy** (4.5–5.5 ngày) |
| **Swap2** | ⏭ | ✅ | Cần state machine khai cuộc riêng |

> Quyết định: `SC-2026-11-28-01`, Option B. Kiểu dữ liệu hai trục khai báo **ngay trong v1** để v1.1 chỉ cần thêm file implement, không phải sửa schema.

### 8.1 Danh sách tính năng

#### F-00 · Engine kiểm tra luật
**User story:** Là hệ thống, tôi cần kiểm tra chính xác mọi nước đi theo rule sheet, để ván đấu luôn công bằng.
- **AC1:** Given bàn cờ và nước đi vừa đặt, When kiểm tra, Then trả về `win | draw | continue` trong < 5ms cho bàn 19×19.
- **AC2:** Given R1–R8, When chạy bộ test case, Then 100% pass.
- **AC3:** Given bất kỳ ruleset nào đã khai báo, When kiểm tra, Then áp đúng luật của ruleset đó — kể cả bất đối xứng Đen/Trắng của Renju.
- **AC4:** Given nước đi vào ô đã có quân, When kiểm tra, Then từ chối và không thay đổi trạng thái.
- **Ưu tiên:** P0 · **Phụ thuộc:** —

#### F-01 · Render bàn cờ
**User story:** Là người chơi, tôi muốn thấy bàn cờ rõ ràng trên mọi thiết bị, để biết mình đang chơi ở đâu.
- **AC1:** Given màn hình 320px–2560px, When mở bàn, Then bàn cờ luôn vuông và vừa khung, không cuộn ngang.
- **AC2:** Given bàn 15×15, When render lần đầu, Then hiện trong < 500ms trên 4G.
- **AC3:** Given người dùng bật prefers-reduced-motion, When đặt quân, Then không có animation.
- **Ưu tiên:** P0 · **Phụ thuộc:** —

#### F-02 · Đặt quân (mobile-safe)
**User story:** Là người chơi trên điện thoại, tôi muốn không bị đặt nhầm ô, để không mất ván vì lỗi chạm.
- **AC1:** Given ô trống, When chạm lần 1, Then hiện quân mờ preview tại ô đó.
- **AC2:** Given quân mờ, When chạm lần 2 trong 1,5s, Then đặt quân thật và gửi lên server.
- **AC3:** Given quân mờ, When không chạm gì trong 1,5s, Then hủy preview.
- **AC4:** Given quân mờ ở ô A, When chạm ô B, Then chuyển preview sang B (không đặt quân).
- **AC5:** Given thiết bị có chuột, When click, Then đặt quân ngay (không cần double-click).
- **Ưu tiên:** P0 · **Phụ thuộc:** F-01

#### F-03 · Tạo phòng riêng
**User story:** Là người chơi, tôi muốn tạo phòng và gửi link cho bạn, để chơi với người tôi biết.
- **AC1:** Given trang chủ, When bấm "Tạo phòng", Then nhận mã 6 số + link trong < 1s.
- **AC2:** Given phòng đã tạo, When chọn chế độ "đánh ngay" hoặc "đánh theo lượt", Then lưu đúng chế độ vào phòng.
- **AC3:** Given phòng đã tạo, When chọn ruleset (VN/Free-style/Standard) và opening (none/Swap2), Then lưu cả hai trục vào phòng và hiện cho cả hai bên.
- **AC4:** Given phòng trống quá 30 phút, When không ai vào, Then tự động hủy.
- **Ưu tiên:** P0 · **Phụ thuộc:** F-13

#### F-04 · Vào phòng bằng link hoặc mã
**User story:** Là người được mời, tôi muốn vào phòng chỉ bằng một cú bấm, để không phải gõ gì.
- **AC1:** Given link có mã phòng hợp lệ, When mở, Then vào thẳng bàn cờ, không qua màn hình trung gian.
- **AC2:** Given trang nhập mã, When gõ đủ 6 số, Then vào phòng trong < 1s.
- **AC3:** Given mã không tồn tại hoặc phòng đã đầy, When nhập, Then báo lỗi rõ ràng bằng ngôn ngữ người dùng.
- **AC4:** Given phòng đang có ván, When vào, Then chỉ xem được (spectator) — không chen vào ván.
- **Ưu tiên:** P0 · **Phụ thuộc:** F-03

#### F-05 · OG preview cho link chia sẻ
**User story:** Là người nhận link trong Zalo/Messenger, tôi muốn thấy đây là gì trước khi bấm, để không sợ link lạ.
- **AC1:** Given link phòng được paste vào Zalo/Facebook/Messenger, When hiện preview, Then có tiêu đề, mô tả, và ảnh bàn cờ.
- **AC2:** Given ảnh preview, When render, Then kích thước 1200×630 và < 300KB.
- **AC3:** Given link không phải phòng (trang chủ, luật chơi), When share, Then preview tương ứng đúng trang.
- **Ưu tiên:** P1 · **Phụ thuộc:** F-03, tên thương hiệu chốt

#### F-06 · PvP realtime
**User story:** Là người chơi, tôi muốn thấy nước đi của đối thủ ngay lập tức, để cảm giác như đang ngồi cùng bàn.
- **AC1:** Given hai người trong cùng phòng, When một người đặt quân, Then người kia thấy trong < 200ms (p95).
- **AC2:** Given server là nguồn sự thật, When client gửi nước đi, Then server validate trước khi broadcast.
- **AC3:** Given hai client gửi nước đi cùng lúc, When server xử lý, Then chỉ nước đến trước được chấp nhận, nước sau bị từ chối kèm resync.
- **AC4:** Given ván đang chơi, When một người đóng tab, Then người kia thấy trạng thái "đối thủ đã rời" trong < 5s.
- **Ưu tiên:** P0 · **Phụ thuộc:** F-00, F-13

#### F-07 · Reconnect và resync
**User story:** Là người chơi bị rớt mạng, tôi muốn quay lại ván ngay, để không mất công đang chơi.
- **AC1:** Given mất kết nối, When mạng trở lại, Then tự động reconnect trong < 3s, không cần bấm gì.
- **AC2:** Given reconnect thành công, When sync, Then client lấy toàn bộ trạng thái từ server (không tin state local).
- **AC3:** Given có nước đi bị lỡ trong lúc mất mạng, When sync xong, Then phát animation replay các nước đó.
- **AC4:** Given mất mạng > 30s, When quay lại, Then vẫn vào đúng ván nếu ván chưa bị hủy.
- **Ưu tiên:** P0 · **Phụ thuộc:** F-06

#### F-08 · Xử lý đối thủ mất kết nối
**User story:** Là người chơi còn kết nối, tôi muốn không bị treo vô ích, để không mất thời gian chờ người đã bỏ đi.
- **AC1:** Given đối thủ mất kết nối, When qua 60s, Then hiện thông báo + 2 nút "Nhận thắng" và "Tiếp tục chờ".
- **AC2:** Given người chơi chọn "Nhận thắng", When xác nhận, Then ván kết thúc với kết quả thắng, ghi vào lịch sử.
- **AC3:** Given người chơi chọn "Tiếp tục chờ", When đối thủ quay lại, Then ván tiếp tục bình thường.
- **AC4:** Given đối thủ không quay lại sau 10 phút, When hết hạn, Then tự động xử thắng cho người còn lại.
- **Ưu tiên:** P0 · **Phụ thuộc:** F-06, F-07

#### F-09 · Đánh theo lượt (correspondence)
**User story:** Là Việt kiều lệch múi giờ, tôi muốn đi nước rồi đóng tab, để chơi với người thân mà không cần online cùng lúc.
- **AC1:** Given phòng chế độ "đánh theo lượt", When một người đi nước, Then trạng thái lưu vào DB ngay, không cần người kia online.
- **AC2:** Given ván đang dở, When mở lại link sau 24 giờ, Then vẫn chơi tiếp được đúng trạng thái.
- **AC3:** Given ván đang dở, When mở lại sau 7 ngày, Then vẫn còn (không bị xóa).
- **AC4:** Given người chơi mở ván, When xem, Then thấy "đối thủ đã đi X giờ trước".
- **AC5:** Given cả hai đã đi xong, When kết thúc, Then kết quả hiển thị cho cả hai khi họ mở lại.
- **Ưu tiên:** P0 · **Phụ thuộc:** F-00, F-13

#### F-10 · Ghép trận
**User story:** Là người chơi không có bạn online, tôi muốn gặp đối thủ ngang trình, để có trận đấu cân sức.
- **AC1:** Given bấm "Chơi ngay", When vào hàng đợi, Then ghép được đối thủ trong < 15s nếu có người phù hợp.
- **AC2:** Given hàng đợi, When ghép, Then ưu tiên người có số ván thắng gần giống (±20%).
- **AC3:** Given chờ quá 15s, When hết thời gian, Then hiện lựa chọn "Chơi với AI" hoặc "Tiếp tục chờ".
- **AC4:** Given ghép thành công, When vào ván, Then cả hai thấy cùng bàn cờ với người đi trước ngẫu nhiên.
- **Ưu tiên:** P0 · **Phụ thuộc:** F-06

#### F-11 · AI fallback
**User story:** Là người chơi mới, tôi muốn vẫn chơi được khi không có ai online, để không phải chờ.
- **AC1:** Given chọn "Chơi với AI" từ fallback, When bắt đầu, Then ván AI bắt đầu trong < 1s.
- **AC2:** Given ván AI, When kết thúc, Then **không** tính vào leaderboard PvP và **không** tính vào WCM.
- **AC3:** Given ván AI, When xem lịch sử, Then hiển thị nhãn "vs AI" rõ ràng.
- **Ưu tiên:** P1 · **Phụ thuộc:** F-12

#### F-12 · AI đối thủ mức "vừa"
**User story:** Là người chơi một mình, tôi muốn có đối thủ đủ khó để luyện, để không thấy nhàm chán.
- **AC1:** Given AI mức "vừa", When đi nước, Then phản hồi trong < 1s.
- **AC2:** Given AI mức "vừa", When đấu với người chơi trung bình, Then tỉ lệ thắng của AI khoảng 40–60%.
- **AC3:** Given AI, When gặp nước thắng ngay của người chơi, Then chặn được ≥ 90% trường hợp.
- **AC4:** Given AI, When gặp cơ hội thắng của chính nó, Then tận dụng được ≥ 90% trường hợp.
- **Ưu tiên:** P0 · **Phụ thuộc:** F-00

#### F-13 · Anonymous persistent ID
**User story:** Là hệ thống, tôi cần nhận diện người dùng quay lại mà không bắt họ đăng ký, để đo được retention.
- **AC1:** Given người dùng mới, When mở lần đầu, Then tạo ID ngẫu nhiên, lưu localStorage + cookie fallback.
- **AC2:** Given người dùng xóa localStorage, When mở lại, Then khôi phục ID từ cookie (nếu còn).
- **AC3:** Given người dùng xóa cả hai, When mở lại, Then tạo ID mới (chấp nhận mất lịch sử).
- **AC4:** Given ID, When lưu, Then **không** chứa thông tin cá nhân nào (không IP, không fingerprint sinh trắc).
- **AC5:** Given ID, When người dùng bấm "Xóa dữ liệu của tôi", Then xóa toàn bộ lịch sử ván gắn với ID đó.
- **Ưu tiên:** P0 · **Phụ thuộc:** —

#### F-14 · Leaderboard tuần
**User story:** Là người chơi, tôi muốn biết mình đang ở đâu, để có lý do chơi tiếp.
- **AC1:** Given leaderboard, When xem, Then hiển thị top 50 theo số ván thắng trong tuần hiện tại.
- **AC2:** Given người chơi ngoài top 50, When xem, Then thấy thứ hạng của mình + khoảng cách tới top 50.
- **AC3:** Given tuần mới, When bắt đầu, Then reset bảng, lưu bảng cũ vào lịch sử.
- **AC4:** Given ván AI, When kết thúc, Then không ảnh hưởng leaderboard.
- **AC5:** Given người chơi, When xem, Then thấy tên hiển thị mặc định (không bắt đặt tên) — có thể sửa tùy chọn.
- **Ưu tiên:** P0 · **Phụ thuộc:** F-13, F-18

#### F-15 · Xem lại ván
**User story:** Là người chơi, tôi muốn xem lại ván đã chơi, để học từ nước sai.
- **AC1:** Given ván đã kết thúc, When bấm "Xem lại", Then phát lại từng nước theo thứ tự.
- **AC2:** Given chế độ xem lại, When bấm tua, Then nhảy tới nước bất kỳ.
- **AC3:** Given ván đã kết thúc, When xem lại, Then thấy nước thắng được highlight.
- **Ưu tiên:** P1 · **Phụ thuộc:** F-18

#### F-16 · Rewarded ads
**User story:** Là người chơi, tôi muốn xem quảng cáo để đổi lấy lợi ích, để không phải trả tiền.
- **AC1:** Given kết thúc ván, When hiện màn hình kết quả, Then có nút "Xem quảng cáo để xem gợi ý nước đi".
- **AC2:** Given người dùng bấm, When xem xong ad, Then nhận được lợi ích đã hứa.
- **AC3:** Given người dùng tắt ad giữa chừng, When quay lại, Then không nhận lợi ích, không bị phạt.
- **AC4:** Given một phiên, When đã xem 3 ad, Then không hiện thêm ad trong phiên đó (frequency cap).
- **AC5:** Given người dùng < 18 tuổi (nếu khai báo), When hiện ad, Then chỉ dùng ad network phù hợp chính sách trẻ em.
- **Ưu tiên:** P1 · **Phụ thuộc:** F-18, ad network được duyệt

#### F-17 · Trang luật chơi (SEO)
**User story:** Là người tìm kiếm "luật caro", tôi muốn tìm được trang giải thích rõ ràng, để hiểu luật đúng.
- **AC1:** Given trang luật, When Google crawl, Then render server-side, có title + meta description + heading đúng.
- **AC2:** Given trang luật, When đọc, Then có bảng R1–R8 dạng dễ hiểu + ví dụ minh họa bằng hình.
- **AC3:** Given trang luật, When so sánh luật VN vs quốc tế, Then có bảng so sánh rõ ràng.
- **AC4:** Given trang luật, When đo, Then Lighthouse SEO ≥ 95.
- **Ưu tiên:** P0 · **Phụ thuộc:** rule sheet chốt

#### F-18 · Kết quả ván và đấu lại
**User story:** Là người chơi, tôi muốn biết kết quả và chơi tiếp ngay, để không phải làm lại từ đầu.
- **AC1:** Given ván kết thúc, When hiện kết quả, Then có thắng/thua/hòa + lý do (5 quân, bàn đầy, đối thủ bỏ).
- **AC2:** Given màn hình kết quả, When bấm "Đấu lại", Then tạo ván mới cùng phòng, đổi bên đi trước.
- **AC3:** Given màn hình kết quả, When bấm "Về trang chủ", Then lưu ván vào lịch sử.
- **AC4:** Given ván PvP kết thúc, When ghi nhận, Then cập nhật leaderboard + đếm WCM.
- **Ưu tiên:** P0 · **Phụ thuộc:** F-00, F-13

#### F-19 · Chọn biến thể luật (hai trục)
**User story:** Là người chơi quốc tế, tôi muốn chuyển sang luật Gomoku Standard hoặc Free-style, để chơi theo cách tôi quen.
- **AC1:** Given tạo phòng, When chọn luật, Then có 2 trục: **ruleset** (VN mặc định / Free-style / Standard / Renju) và **opening** (none mặc định / Swap2).
- **AC2:** Given phòng đã chọn luật, When vào ván, Then cả hai thấy nhãn đầy đủ (vd "Standard · Swap2").
- **AC3:** Given ván đang chơi, When đổi luật, Then **không cho phép** (phải tạo phòng mới).
- **AC4:** Given chọn Renju hoặc Swap2, When vào v1, Then hiện "Sắp có ở v1.1" và **không cho chọn** — không được ship ruleset chưa implement.
- **Ưu tiên:** P1 · **Phụ thuộc:** F-00

#### F-20 · Chống gian lận cơ bản
**User story:** Là hệ thống, tôi cần ngăn người chơi thao túng kết quả, để bảng xếp hạng có ý nghĩa.
- **AC1:** Given client gửi nước đi, When server validate, Then từ chối nếu không đúng lượt, ô đã có quân, hoặc ván đã kết thúc.
- **AC2:** Given một ID, When tạo > 20 phòng trong 1 giờ, Then rate limit.
- **AC3:** Given một ID, When gửi > 10 nước đi trong 5 giây, Then rate limit.
- **AC4:** Given pattern bất thường (thắng 20 ván liên tiếp trong < 5 phút), When phát hiện, Then đánh dấu để review thủ công, không tự ban.
- **Ưu tiên:** P0 · **Phụ thuộc:** F-06, F-13

#### F-21 · Responsive toàn diện
**User story:** Là người chơi, tôi muốn dùng được trên cả điện thoại và máy tính, để chơi ở bất kỳ đâu.
- **AC1:** Given màn hình 320px, When mở, Then mọi nút bấm được, không có phần tử tràn.
- **AC2:** Given desktop 1920px, When mở, Then bàn cờ không chiếm quá 60% chiều rộng.
- **AC3:** Given xoay ngang điện thoại, When mở, Then bàn cờ vẫn vừa khung.
- **Ưu tiên:** P0 · **Phụ thuộc:** F-01

#### F-22 · Trang chủ hiện ván đang dở
**User story:** Là người chơi quay lại, tôi muốn thấy ngay ván đang dở, để chơi tiếp không cần tìm link.
- **AC1:** Given có ván dở, When mở trang chủ, Then hiện danh sách ván dở kèm đối thủ + lượt ai đi.
- **AC2:** Given không có ván dở, When mở trang chủ, Then hiện nút "Tạo phòng" + "Chơi ngay" nổi bật.
- **AC3:** Given ván dở > 7 ngày, When hiện, Then đánh dấu "sắp hết hạn".
- **Ưu tiên:** P1 · **Phụ thuộc:** F-09, F-13

#### F-23 · Chọn kích thước bàn
**User story:** Là người chơi có kinh nghiệm, tôi muốn bàn 19×19, để có trận đấu dài hơn.
- **AC1:** Given tạo phòng, When chọn kích thước, Then có 15×15 (mặc định) và 19×19.
- **AC2:** Given bàn 19×19, When chơi, Then áp dụng cùng rule sheet R1–R8.
- **Ưu tiên:** P2 · **Phụ thuộc:** F-00, F-03

### 8.2 Tổng hợp

| Ưu tiên | Số lượng | Danh sách |
|---|---|---|
| **P0** | 17 | F-00, F-01, F-02, F-03, F-04, F-06, F-07, F-08, F-09, F-10, F-12, F-13, F-14, F-17, F-18, F-20, F-21 |
| **P1** | 6 | F-05, F-11, F-15, F-16, F-19, F-22 |
| **P2** | 1 | F-23 |

### 8.3 Coverage check: Journey × Feature

| Journey | Tính năng đáp ứng | Đủ? |
|---|---|---|
| J1 Onboarding qua link | F-01, F-02, F-04, F-05, F-21 | ✅ |
| J2 Đấu đồng nghiệp | F-03, F-04, F-06, F-18, F-22 | ✅ |
| J3 Xuyên múi giờ | F-03, F-09, F-22 | ✅ |
| J4 Mất kết nối | F-07, F-08 | ✅ |
| J5 Quay lại sau 3 ngày | F-14, F-22, F-11 | ✅ |

**Gap phát hiện:** không có. Mọi journey đều có feature P0/P1 đáp ứng.

### 8.4 Dependency graph (thứ tự build)

```
F-00 (engine luật) ──┬─→ F-12 (AI) ──→ F-11 (AI fallback)
                     ├─→ F-06 (PvP) ──┬─→ F-07 (reconnect) ──→ F-08 (đối thủ mất kết nối)
                     │                ├─→ F-10 (ghép trận)
                     │                └─→ F-20 (chống gian lận)
                     ├─→ F-09 (correspondence) ──→ F-22 (ván dở)
                     └─→ F-19 (toggle luật)

F-13 (anonymous ID) ─┬─→ F-03 (tạo phòng) ──→ F-04 (vào phòng) ──→ F-05 (OG preview)
                     └─→ F-14 (leaderboard)

F-01 (render bàn) ──→ F-02 (đặt quân) ──→ F-21 (responsive)

F-18 (kết quả) ──┬─→ F-15 (replay)
                 └─→ F-16 (ads)

F-17 (trang luật) — độc lập, làm sớm để có SEO sớm
```

---

## 9. Non-Functional Requirements

### 9.1 Performance

| # | Yêu cầu | Target | Cách đo |
|---|---|---|---|
| **NFR-P1** | First Contentful Paint | < 1,2s trên 4G | Lighthouse mobile |
| **NFR-P2** | Time to Interactive (bàn cờ chơi được) | < 2s trên 4G | Lighthouse + Real User Monitoring |
| **NFR-P3** | Độ trễ nước đi PvP | p50 < 100ms, p95 < 200ms | Đo server-side từ nhận → broadcast |
| **NFR-P4** | Engine kiểm tra luật | < 5ms cho bàn 19×19 | Benchmark |
| **NFR-P5** | Phản hồi AI mức "vừa" | < 1s | Đo server-side |
| **NFR-P6** | Bundle JS ban đầu | < 200KB gzipped | Build output |
| **NFR-P7** | Reconnect sau mất mạng | < 3s | Test thủ công + log |

### 9.2 Security

| # | Yêu cầu | Chi tiết |
|---|---|---|
| **NFR-S1** | Server là nguồn sự thật duy nhất | Client không bao giờ tự quyết định kết quả ván; mọi nước đi phải được server validate |
| **NFR-S2** | Không có dữ liệu cá nhân trong anonymous ID | ID là UUID ngẫu nhiên; không IP, không fingerprint sinh trắc, không email |
| **NFR-S3** | Rate limiting | 20 phòng/giờ/ID; 10 nước đi/5 giây/ID; 100 request/phút/IP |
| **NFR-S4** | HTTPS bắt buộc | HSTS, không cho phép HTTP |
| **NFR-S5** | Không lưu secret trong client | Ad network key, DB credential chỉ ở server env |
| **NFR-S6** | Quyền xóa dữ liệu | Người dùng bấm "Xóa dữ liệu của tôi" → xóa toàn bộ ván + ID trong < 24h |

**Threat model (top 3):**

| Threat | Mô tả | Mitigation |
|---|---|---|
| **T1** | Client gửi nước đi không hợp lệ để thắng | Server validate mọi nước: đúng lượt, ô trống, ván chưa kết thúc (NFR-S1) |
| **T2** | Tạo nhiều ID để thao túng leaderboard | Rate limit theo IP + phát hiện pattern bất thường (F-20) |
| **T3** | DoS bằng cách mở nhiều kết nối WebSocket | Giới hạn 1 kết nối/ID; đóng kết nối idle sau 5 phút |

### 9.3 Accessibility

**Mục tiêu: WCAG 2.1 Level AA một phần** (không đạt toàn bộ AA ở v1 — lý do ghi rõ bên dưới).

| # | Yêu cầu | Mức |
|---|---|---|
| **NFR-A1** | Contrast ratio ≥ 4,5:1 cho text, ≥ 3:1 cho UI component | AA |
| **NFR-A2** | Điều hướng bàn cờ bằng bàn phím (mũi tên + Enter) | AA |
| **NFR-A3** | Bàn cờ có `role="grid"` + `aria-label` cho từng ô (vd "Hàng 8, cột 8, trống") | AA |
| **NFR-A4** | Tôn trọng `prefers-reduced-motion` | AA |
| **NFR-A5** | Không dùng màu làm phương tiện truyền tải thông tin duy nhất (quân đen/trắng có hình dạng khác nhau) | AA |
| **NFR-A6** | Screen reader đọc được trạng thái ván ("đến lượt bạn", "đối thủ vừa đi H8") | A |

**Không đạt ở v1:** full keyboard-only play với screen reader cho toàn bộ luồng ghép trận — cần nhiều thời gian hơn. Ghi nhận là gap có ý thức.

### 9.4 Scalability

| Mốc | MAU | Concurrent users (ước tính) | Ràng buộc |
|---|---|---|---|
| **6 tháng** | 2.000 | ~50 | Supabase free tier (200 kết nối) — thoải mái |
| **12 tháng** | 10.000 | ~250 | **Vượt giới hạn free tier** → phải nâng cấp |
| **24 tháng** | 50.000 | ~1.250 | Cần Supabase Pro hoặc kiến trúc khác |

> **⚠️ Ràng buộc cứng:** ngân sách $0–10/tháng giả định Supabase free tier = 200 kết nối đồng thời. Mục tiêu 10.000 MAU ở tháng 12 **vượt giới hạn này**. Ước tính 250 concurrent users vượt trần 200.
>
> **Nghĩa là:** hoặc (a) nâng ngân sách lên ~$25/tháng ở tháng 9–12, hoặc (b) giảm mục tiêu MAU xuống ~8.000, hoặc (c) dùng kiến trúc nhẹ hơn (chỉ dùng Realtime cho phòng đang hoạt động, correspondence dùng polling).

**Bottleneck đầu tiên:** số kết nối WebSocket đồng thời, không phải CPU hay băng thông.

**Chiến lược scale:**
1. Correspondence dùng **polling** thay vì WebSocket → giảm tải kết nối thường trú đáng kể.
2. Chỉ giữ WebSocket cho ván PvP đang mở thực sự.
3. Đóng kết nối idle sau 5 phút.
4. Cache leaderboard (tính lại mỗi 5 phút, không realtime).

### 9.5 Observability

| # | Yêu cầu | Chi tiết |
|---|---|---|
| **NFR-O1** | Structured logging | JSON log cho mọi event quan trọng: tạo phòng, vào phòng, nước đi, kết thúc ván, lỗi |
| **NFR-O2** | Error tracking | Bắt lỗi client + server, có stack trace, gắn với anonymous ID |
| **NFR-O3** | Metric RED | Rate (request/phút), Error (tỉ lệ lỗi), Duration (p50/p95/p99) cho mọi endpoint |
| **NFR-O4** | Đo WCM tự động | Job chạy mỗi giờ, đếm ván hoàn thành trong 7 ngày gần nhất |
| **NFR-O5** | Alert | Báo khi tỉ lệ lỗi > 5% trong 5 phút, hoặc khi WCM giảm > 30% so với tuần trước |

**Công cụ đề xuất (miễn phí):** Vercel Analytics (hoặc Umami self-host), Sentry free tier (5.000 event/tháng), Supabase logs.

### 9.6 Compliance

| # | Yêu cầu | Chi tiết |
|---|---|---|
| **NFR-C1** | Chính sách quyền riêng tư | Trang riêng, giải thích rõ thu thập gì (chỉ anonymous ID + dữ liệu ván), không bán dữ liệu |
| **NFR-C2** | Chính sách quảng cáo cho người dùng trẻ | Nếu phát hiện hoặc người dùng khai báo < 18, chỉ dùng ad network tuân thủ chính sách trẻ em; không dùng personalized ads |
| **NFR-C3** | Không cá cược | Không có yếu tố đặt tiền, không giải thưởng tiền mặt — tránh phân loại game cờ bạc |
| **NFR-C4** | Cookie consent | Chỉ dùng cookie cho anonymous ID (essential), không cần banner phức tạp; nhưng phải thông báo rõ |
| **NFR-C5** | Không vi phạm bản quyền | Toàn bộ asset (âm thanh, hình) tự tạo hoặc giấy phép cho phép thương mại |

> **Ghi chú pháp lý:** v1 launch thị trường quốc tế, **không** cần giấy phép G1 theo NĐ 147/2024. Nếu sau này mở cho người dùng Việt Nam, cần lập doanh nghiệp + xin G1 + phê duyệt nội dung (xem Risk R1).

---

## 10. Risk & Open Question

### Risk register

| # | Loại | Nội dung | Severity | Mitigation |
|---|---|---|---|---|
| **R1** | Risk | **Pháp lý VN** — PvP realtime = game G1 theo NĐ 147/2024. Không thể kiếm tiền nghiêm túc tại VN nếu không có giấy phép | **High** | v1 launch quốc tế, không nhắm VN. Chỉ mở VN sau khi lập DN + xin G1 (tháng 12+) |
| **R2** | Risk | **Giới hạn hạ tầng** — Supabase free tier 200 kết nối; mục tiêu 10.000 MAU cần ~250 concurrent | **High** | Correspondence dùng polling; đóng kết nối idle; dự phòng nâng ngân sách lên $25/tháng ở tháng 9 |
| **R3** | Risk | **Thanh khoản ghép trận** — ít người online thì không ghép được | **High** | Phòng riêng là trục chính; AI fallback sau 15s; correspondence không cần đồng thời |
| **R4** | Risk | **Không có hào bảo vệ** — đối thủ copy toggle luật trong vài ngày | **High** | Leaderboard tuần ở v1; authority SEO qua trang luật; định vị văn hóa không copy được |
| **R5** | Risk | **Không có tài khoản → không chống gian lận** | **Medium** | Server validate mọi nước; rate limit; phát hiện pattern bất thường (F-20) |
| **R6** | Risk | **Ad network từ chối do người dùng vị thành niên** | **Medium** | Đọc chính sách AdMob trước; có phương án dự phòng (EthicalAds, hoặc subscription sớm hơn) |
| **R7** | Risk | **Luật VN không thống nhất** — người chơi phản đối "đây không phải luật chỗ tôi" | **Medium** | Rule sheet công khai; ghi rõ biến thể; cho phép tùy chỉnh luật ở v1.5 nếu phản hồi nhiều |
| **R8** | Risk | **Solo dev + scope 23 tính năng** — trễ deadline | **Medium** | Khóa scope; P2 (F-23) cắt được; build theo dependency graph |
| **R9** | Risk | **SEO cạnh tranh** — papergames/gomoku đã chiếm top | **Low** | Tấn công từ khóa ngách tiếng Việt trước ("luật caro chặn 2 đầu") |
| **R10** | Risk | **Bản quyền asset** — dùng nhầm âm thanh/hình không có phép | **Low** | Chỉ dùng asset tự tạo hoặc CC0; ghi nguồn rõ ràng |

### Assumption đang dựa vào (tóm tắt từ Step 8)

| # | Giả định | Nếu sai thì |
|---|---|---|
| A1 | Người chơi chấp nhận không tài khoản | D7 < 8% → phải thêm tài khoản tùy chọn |
| A2 | Supabase free đủ cho 10k MAU | Vượt ngân sách hoặc giảm mục tiêu |
| A3 | Ads được duyệt cho nội dung 15–17 tuổi | Không có doanh thu ads |
| A4 | "Chặn 2 đầu" là biến thể phổ biến nhất | Mất uy tín, cần hỗ trợ nhiều biến thể |
| A5 | Người chơi quốc tế chấp nhận sản phẩm có tiếng Việt | Không tiếp cận được thị trường trả tiền |
| A6 | AI mức "vừa" đủ khó | Người chơi giỏi bỏ đi |
| A7 | Solo dev ship được v1 trong **14–15 tuần** | Trễ, mất động lực |

### Open questions

| # | Câu hỏi | Ảnh hưởng tới | Cần trả lời trước |
|---|---|---|---|
| **Q1** | Tên miền đã mua chưa? `caroduo.com` / `caroduo.io` / `caroduo.vn`? | OG preview (F-05), SEO (F-17), thương hiệu | Trước khi code F-05 |
| **Q2** | Ad network nào? AdMob / AdSense / EthicalAds / khác? | F-16, NFR-C2, doanh thu | Trước khi code F-16 |
| **Q3** | Stack cụ thể? Next.js / SvelteKit / Vue? | Toàn bộ kiến trúc | Trước khi code F-00 |
| **Q4** | Rule sheet: R2 (chặn 1 đầu vẫn thắng) và R4 (overline không thắng) có đúng ý bạn không? | F-00, F-17, uy tín sản phẩm | **Trước khi code F-00** |
| **Q5** | Có chấp nhận nâng ngân sách lên ~$25/tháng khi đạt 8.000 MAU không? | NFR scalability, mục tiêu 12 tháng | Trước tháng 9 |
| **Q6** | Subscription bắt đầu từ v1.5 hay v1? | F-16, doanh thu, Journey 3 | Trước khi launch |
| **Q7** | Có cần tài khoản tùy chọn để đồng bộ đa thiết bị không? | F-13, D7 retention | Sau 3 tháng dữ liệu |

### Kill criteria (từ Step 3, nhắc lại để không quên)

Dừng và xem lại chiến lược nếu sau **6 tháng**:
- D7 retention < 8%
- Tỉ lệ ván dùng luật VN < 40%
- WCM < 500 ván/tuần

---

## Changelog

| Ngày | Step | Thay đổi |
|---|---|---|
| 2026-11-27 | step-01..02c | Khởi tạo PRD; điền Executive Summary, Vision, Persona & Pain Point từ Product Brief đã qua phản biện 2 lớp |
| 2026-11-28 | step-03 | Chốt North-Star = WCM (15.000 ván/tuần @ 10.000 MAU); tính lại ván/WAU từ 8 → 3,75; thêm counter-metric + kill criteria |
| 2026-11-28 | step-04 | 5 user journey + coverage matrix. Quyết định đưa correspondence vào v1 để phục vụ P3 |
| 2026-11-28 | step-05..07 | Domain = general (bỏ redirect `gaming` có chủ đích); Innovation quadrant = existing market/existing tech; Project type = web_app |
| 2026-11-28 | step-08 | Scope: 11 in / 10 out / 7 assumption / 6 dependency. Correspondence được đưa vào v1 |
| 2026-11-28 | step-09 | Rule sheet R1–R8 chốt; 24 tính năng (16 P0, 6 P1, 1 P2); coverage matrix pass |
| 2026-11-28 | step-10 | NFR: performance/security/a11y/scalability/observability/compliance. Phát hiện ràng buộc cứng: 10k MAU vượt Supabase free tier |
| 2026-11-28 | step-11 | Risk register 10 mục; 7 open question; phát hiện mâu thuẫn hạ tầng vs mục tiêu MAU |
| 2026-11-28 | step-12 | **Đóng PRD.** Đổi tên CaroVi → **CaroDuo** |

---

## Appendix A · Cross-Section Sync Check (Step 11)

| Kiểm tra | Kết quả |
|---|---|
| Mỗi feature có persona ở Step 1? | ✅ Tất cả 24 feature đều phục vụ P1–P4 |
| Mỗi journey ở Step 4 có feature support? | ✅ Coverage matrix 5/5 pass |
| Mỗi success criteria ở Step 3 có cách đo? | ✅ Có NFR-O4 (job đếm WCM) + F-13 (anonymous ID) |
| Mỗi assumption ở Step 8 có feature/NFR break nếu sai? | ✅ A1→F-13, A2→NFR scalability, A3→NFR-C2, A6→F-12 |
| Mọi in-scope S1–S11 có feature tương ứng? | ✅ 11/11 map được |

**Gap phát hiện khi sync:** không có gap về feature. Nhưng phát hiện **1 mâu thuẫn chiến lược** đã ghi vào NFR-9.4 và Risk R2: ngân sách $0–10/tháng (Supabase free = 200 kết nối) không đủ cho mục tiêu 10.000 MAU (~250 concurrent). Cần bạn quyết ở Open Question Q5.

## Appendix B · PRD Purpose Checklist

| Tiêu chí | Trạng thái | Dẫn chứng |
|---|---|---|
| Vision rõ ràng, specific | ✅ Pass | "Cho người Việt ở bất kỳ đâu chơi cờ caro đúng luật VN trong 5 giây" |
| Executive summary ≤ 1 trang | ✅ Pass | 3 đoạn, ~350 từ |
| Persona cụ thể (3–5 nhóm) | ✅ Pass | 4 persona có demographic + psychographic + use case |
| Success criteria đo được | ✅ Pass | North-star WCM + 3 OKR + 9 KR + counter-metric + kill criteria |
| User journey 3–5 | ✅ Pass | 5 journey có touch point + success indicator |
| Domain analysis | ✅ Pass | general + 6 concern đặc thù, có ghi rõ lý do bỏ redirect |
| Project type | ✅ Pass | web_app + 5 required section, có ghi rõ lý do bỏ signal game |
| Scope rõ (in/out/assumption/dependency) | ✅ Pass | 11 in / 10 out / 7 assumption / 6 dependency |
| Functional req với AC | ✅ Pass | 24 feature, mỗi cái 3–5 AC Given/When/Then |
| NFR đầy đủ | ✅ Pass | 6 nhóm: perf/security/a11y/scalability/observability/compliance |
| Risk register top 5–7 | ✅ Pass | 10 risk có severity + mitigation |
| Changelog | ✅ Pass | 7 dòng, truy vết đủ |
