# Product Brief – CaroDuo

**Phiên bản:** 1.0
**Ngày:** 2026-11-27
**Tác giả:** bạn
**Trạng thái:** reviewed

> **Tên thương hiệu đã chốt: CaroDuo.** Tên miền chưa mua — xem Câu Hỏi Mở.

---

## Tóm Tắt Điều Hành

CaroDuo là web app chơi cờ caro online, mobile-first, mở link là chơi, không cần cài đặt và không cần đăng ký. Điểm khác biệt gốc: chạy **đúng luật caro Việt Nam** (hàng 5 quân bị chặn cả hai đầu không tính thắng) — điều mà toàn bộ sản phẩm ngoại đang thống trị thị trường (papergames.io, gomoku.com, PlayOK) cố tình không làm. Trong cùng một codebase, người chơi có thể chuyển sang luật Gomoku/Renju quốc tế, biến sản phẩm thành cầu nối giữa hai cộng đồng. MVP gồm bốn chế độ: phòng riêng bằng mã, ghép trận, đấu với AI, xem lại ván. Doanh thu dự kiến từ rewarded video ads.

**Nhưng có một điều kiện tiên quyết chưa được giải quyết:** cờ caro PvP realtime là **game G1** theo Nghị định 147/2024/NĐ-CP. Không chốt được mô hình pháp lý thì không nên viết dòng code nào — xem mục *Điều Kiện Tiên Quyết*.

---

## Vấn Đề

**Pain point cốt lõi:** Người Việt muốn chơi caro online phải chọn giữa ba lựa chọn đều dở:

| Lựa chọn hiện có | Vấn đề |
|---|---|
| App/web ngoại (papergames.io, gomoku.com, PlayOK) | UI tốt nhưng **sai luật Việt Nam** — papergames.io ghi thẳng "Không áp dụng luật chặn hai đầu" |
| Web Việt (CoCaro.vn, AdvCaro, GameVui) | Đúng luật hơn nhưng design cơ bản, thiếu Elo/rank thật, trải nghiệm rời rạc |
| App mobile (Cờ Caro Online, Renju Rules) | Phải cài đặt, không chia sẻ link được, không chơi trên máy tính |

**Dẫn chứng:**
- Review App Store VN (Cờ Caro Online, 4,5★, 5.100 đánh giá): *"App Caro chất lượng. Có luật chặn 2 đầu mà nhiều app caro không có."* → người chơi **nhận biết và quan tâm** sự khác biệt luật.
- Board Game Arena định nghĩa riêng biến thể "Caro" là Gomoku+ (phải có overline) — chứng tỏ luật VN là một biến thể có danh tính riêng trên thị trường quốc tế.

**Tác động nếu không giải quyết:** Không có sản phẩm nào vừa đúng luật, vừa đẹp, vừa mở link là chơi được trên mọi thiết bị.

**⚠️ Phản biện từ Skeptic — chưa kiểm chứng:** Bằng chứng trên là **một review duy nhất trên app mobile**, không phải web, không đo quy mô. Chưa có search volume, chưa có traffic đối thủ, chưa khảo sát người chơi. Giả định "người Việt đủ quan tâm luật để đổi sản phẩm" **cần kiểm chứng trước khi build** (xem *Bước Kiểm Chứng Rẻ*).

---

## Đối Tượng & Persona

| persona | đặc điểm | pain point | kênh tiếp cận |
|---|---|---|---|
| **Học sinh / sinh viên** (15–24) | Chơi giờ giải lao, mobile, kiên nhẫn thấp với đăng ký | Muốn vào chơi ngay, app ngoại bắt đăng nhập hoặc sai luật | TikTok, nhóm Facebook lớp/trường, Zalo |
| **Dân văn phòng** (25–35) | Chơi 5–10 phút nghỉ trưa, thích đấu đồng nghiệp | Không có cách rủ đồng nghiệp chơi nhanh trong giờ nghỉ | Zalo nhóm công ty, Messenger |
| **Người Việt hải ngoại** (mọi tuổi) | Chơi với bạn cũ/gia đình, lệch múi giờ | Không chơi đồng thời được, nhớ "kiểu caro Việt Nam" | Group người Việt ở nước ngoài, Facebook |
| *(giai đoạn 2)* **Gomoku casual quốc tế** | Đã quen luật quốc tế, chơi nhiều nền tảng | Không có nhu cầu đặc biệt — đây là thị trường doanh thu, không phải thị trường sứ mệnh | Reddit r/gomoku, Discord, SEO tiếng Anh |

**Ghi chú từ Opportunity reviewer:** Nhóm người Việt hải ngoại có ARPU cao nhất, ít dùng ad-block, và sẵn sàng trả để có bản không quảng cáo — đây là nhóm bị đánh giá thấp nhất trong draft đầu.

---

## Giải Pháp Đề Xuất

Web app mobile-first, không cần tải, **không cần đăng ký** (guest mode với anonymous persistent ID).

**Bốn chế độ MVP:**
1. **Phòng riêng** — tạo phòng, nhận mã 6 số + link chia sẻ. Đây là trục chính, không phụ thuộc thanh khoản.
2. **Ghép trận** — hàng đợi theo trình độ, AI fallback nếu chờ quá 15 giây.
3. **Đấu với AI** — 3 mức, chơi được offline một mình.
4. **Xem lại ván** — replay từng nước, chia sẻ link ván đấu.

**Bàn cờ:** 15×15 mặc định, tùy chọn 19×19.
**Luật:** Việt Nam là mặc định; toggle sang Gomoku / Renju cho người chơi quốc tế.

---

## Differentiator

1. **Luật caro Việt Nam chuẩn** — app ngoại cố tình không làm, app Việt làm chưa tới.
2. **Zero-friction** — mở link → nước đi đầu tiên trong dưới 5 giây, không tài khoản, không cài đặt.
3. **Chất lượng thị giác** — board rendering sắc nét, animation đặt quân mượt, âm thanh tinh tế (đây là điểm yếu chung của toàn bộ đối thủ Việt).

### ⚠️ Hào bảo vệ — điểm yếu nghiêm trọng nhất của brief

Skeptic chỉ ra đúng: cả ba differentiator trên **đều copy được trong vài ngày**. Papergames chỉ cần thêm toggle luật. Không có network effect, không có switching cost, không có data moat.

**Hào bảo vệ khả thi (phải đưa vào sớm, không để v1.5):**
- **Định vị văn hóa, không chỉ kỹ thuật.** Luật chặn hai đầu là ký ức chơi với ông bà, bạn học trên trang vở — không phải thông số kỹ thuật. App ngoại copy được code nhưng không copy được ký ức.
- **Trở thành nguồn tham chiếu luật caro VN.** Chưa có trang nào sở hữu chủ đề này. Sở hữu "luật caro", "cách chơi caro", các biến thể vùng miền → authority + SEO traffic gần như miễn phí.
- **Leaderboard nhẹ + thành tích ngay v1** (không phải v1.5) — tạo lý do quay lại và switching cost tối thiểu.

---

## Điều Kiện Tiên Quyết: Pháp Lý (chặn toàn bộ dự án)

Cờ caro PvP realtime = **trò chơi điện tử G1** theo Nghị định 147/2024/NĐ-CP (tương tác nhiều người chơi đồng thời qua server của doanh nghiệp).

**Yêu cầu pháp lý để vận hành hợp pháp tại VN:**
- Giấy phép cung cấp dịch vụ trò chơi điện tử G1 (Bộ VHTTDL, xử lý 20 ngày)
- Quyết định phê duyệt nội dung, kịch bản **cho từng game**
- Phải là **doanh nghiệp** có ngành nghề đăng ký, tên miền, hạ tầng đạt chuẩn

**Ba phương án — phải chọn một trước khi build:**

| Phương án | Ưu | Nhược |
|---|---|---|
| **A. Lập DN + xin G1** | Hợp pháp đầy đủ, mở đường kiếm tiền tại VN | Cần vốn, thời gian, hạ tầng đạt chuẩn; solo full-time khó làm song song |
| **B. Launch quốc tế trước** (tiếng Anh, luật Gomoku) | Không cần G1, eCPM cao gấp 5–10× VN, kiếm doanh thu để tài trợ giấy phép sau | Phủ định định vị "VN first" ban đầu |
| **C. Chạy xám tại VN** | Nhanh nhất | Rủi ro bị chặn đúng lúc cần giữ user; không thể kiếm tiền nghiêm túc qua ads network lớn |

**Khuyến nghị của mình:** Phương án **B**. Không phải vì bỏ thị trường VN, mà vì **thứ tự** — dùng doanh thu quốc tế để tài trợ cho việc hợp pháp hóa tại VN. Sản phẩm vẫn xây luật VN từ đầu, chỉ là thị trường launch đầu tiên là quốc tế.

**Đây là mâu thuẫn chưa được giải quyết trong brief.** Bạn chọn "VN trước, quốc tế sau" — nhưng "VN trước" mà không có G1 thì không thể kiếm tiền nghiêm túc. Cần bạn quyết.

---

## Unit Economics (đã làm lại bằng số)

**Công thức:** `ARPDAU = (số ad/người/ngày × eCPM) ÷ 1000`

**Giả định:** 3 ván/người/ngày, 1 rewarded ad mỗi ván (gợi ý nước đi, đổi theme, xem lại ván full).

| Thị trường | Rewarded eCPM | Ad/ngày | ARPDAU | Doanh thu @ 10.000 DAU |
|---|---|---|---|---|
| **Việt Nam** | $1–2 | 3 | **$0.003–0.006** | $30–60/ngày (~$900–1.800/tháng) |
| **US / EU** | $8–15 | 3 | **$0.024–0.045** | $240–450/ngày (~$7.200–13.500/tháng) |

**Kết luận thẳng:**
- VN một mình **không đủ nuôi** sản phẩm ở quy mô nhỏ. Cần ~10.000 DAU mới ra ~$1.350/tháng — và đó là con số lạc quan.
- Quốc tế cho ARPDAU cao gấp 6–8 lần với cùng lượng người dùng.
- **Phải có dòng thu thứ hai.** Rewarded ads đơn thuần là mô hình chết ở VN.

**Dòng thu bổ sung cần cân nhắc (theo thứ tự ưu tiên):**
1. **Subscription "không quảng cáo"** — nhắm người Việt hải ngoại (nhóm ARPU cao nhất, ít ad-block, sẵn sàng trả)
2. **Cosmetic** — skin bàn cờ, hiệu ứng đặt quân, theme Tết/Trung thu
3. **Battle pass theo mùa** — chuẩn hybrid-casual 2025

---

## Success Metric

| chỉ số | công thức | baseline | mục tiêu | thời gian |
|---|---|---|---|---|
| **Tỉ lệ vào được nước đầu** | (số phiên có ≥1 nước đi) ÷ (số phiên mở link) | 0 | 75% | tháng 1 |
| **Tỉ lệ hoàn thành ván đầu** | (ván kết thúc) ÷ (ván bắt đầu) | 0 | 60% | tháng 2 |
| **Ván / người / tuần** | tổng ván ÷ số anonymous ID active trong tuần | 0 | 8 | tháng 4 |
| **D7 retention** | ID active ngày 7 ÷ ID active ngày 0 | 0 | 20% | tháng 6 |
| **ARPDAU (VN)** | doanh thu ads ÷ DAU | 0 | $0.004 | tháng 6 |
| **ARPDAU (quốc tế)** | doanh thu ads ÷ DAU | 0 | $0.025 | tháng 9 |
| **% ván dùng luật VN** | ván luật VN ÷ tổng ván | — | >70% | tháng 6 |

**Điều kiện để các metric trên đo được:** phải có **anonymous persistent ID** (localStorage + cookie fallback + device fingerprint nhẹ). Không có nó thì không tính được retention, không phân biệt user mới và user trung thành — mâu thuẫn trực tiếp với guest mode nếu không xử lý.

---

## Phạm Vi MVP

**Phải có (v1):**
- Bàn cờ + engine luật VN (có rule sheet + test case)
- Phòng riêng + mã 6 số + OG preview hiển thị trạng thái bàn khi share link
- Ghép trận + AI fallback sau 15 giây
- AI 1 mức (chỉ mức "vừa" — đủ để luyện, không cần 3 mức)
- Replay cơ bản (xem lại nước đi, không cần share)
- Anonymous persistent ID để đo lường
- Leaderboard nhẹ (theo tuần, reset)
- Responsive mobile-first

**Sẽ không có ở v1:**
- Elo / rank đầy đủ
- Chat
- Tournament
- Native app
- Cosmetic shop
- Đánh theo lượt (correspondence)
- Puzzle hằng ngày
- i18n tiếng Anh

**Roadmap:**
| Phiên bản | Nội dung | Điều kiện |
|---|---|---|
| **v1.0** | 4 chế độ trên, thị trường launch theo quyết định pháp lý | — |
| **v1.5** | Elo + leaderboard đầy đủ, cosmetic shop cơ bản | D7 retention ≥ 15% |
| **v2.0** | i18n tiếng Anh + luật Gomoku/Renju cho thị trường quốc tế | ARPDAU ổn định, có doanh thu |
| **v2.5** | Đánh theo lượt (correspondence) cho người hải ngoại | Có ≥1.000 user hải ngoại |
| **v3.0** | Tournament + puzzle hằng ngày | Có cộng đồng đủ lớn |

**Ghi chú phạm vi từ Skeptic:** Scope 4 tuần cho một solo dev với 4 chế độ + AI + replay là **không khả thi**. Đã cắt AI xuống 1 mức và replay xuống bản cơ bản. Ước tính thực tế: **6–8 tuần** nếu làm full-time.

---

## Rủi Ro & Giả Định

| loại | mô tả | tác động | giảm thiểu |
|---|---|---|---|
| **risk** | Pháp lý G1 chưa giải quyết | **Cao** — có thể không được vận hành tại VN | Chọn phương án A/B/C trước khi build |
| **risk** | Thanh khoản ghép trận — ít người online thì không ghép được | **Cao** — chết ngay giai đoạn đầu | Phòng riêng là trục chính; AI fallback; đánh theo lượt ở v1.5 |
| **risk** | Luật caro VN không thống nhất toàn quốc (biến thể 4 quân, cấm 3-3, overline 6+) | **Cao** — tuyên bố "chuẩn" có thể bị tranh cãi, mất uy tín | Viết rule sheet công khai + ghi rõ xử lý biến thể vùng miền |
| **risk** | Không tài khoản → không chống gian lận, không ban được, không xử lý smurf | **Cao** — trải nghiệm PvP bị phá | Anonymous ID + rate limit + report thủ công ở v1 |
| **risk** | Gánh nặng hạ tầng realtime (WebSocket, scaling, uptime) với solo dev | **Cao** — chưa có ngân sách, chưa có ước tính | Dùng managed service (Supabase Realtime / Partykit); ước tính trước khi build |
| **risk** | CPM quảng cáo VN thấp | **Trung bình** | Không phụ thuộc ads đơn thuần — cần dòng thu thứ hai |
| **risk** | Cạnh tranh SEO — papergames/gomoku đã chiếm top | **Trung bình** | Tấn công từ khóa ngách tiếng Việt ("luật caro", "caro chặn 2 đầu") |
| **risk** | Người dùng 15–24 gồm vị thành niên → quảng cáo, dữ liệu, bảo vệ trẻ em | **Trung bình** | Tuân thủ chính sách ads; không thu thập dữ liệu cá nhân; không yếu tố cược |
| **assumption** | Người Việt chơi casual thực sự phân biệt được luật chặn 2 đầu | **Cao** nếu sai | Kiểm chứng bằng landing page test trước khi build |
| **assumption** | Rewarded ads sinh doanh thu đáng kể ở VN | **Cao** nếu sai | Đã tính lại — VN không đủ, cần dòng thu thứ hai |
| **assumption** | Solo dev ship được MVP trong 6–8 tuần | **Trung bình** | Cắt scope, khóa deadline, không thêm feature giữa đường |
| **assumption** | AI fallback là phương án thay thế chấp nhận được cho PvP | **Trung bình** | Người tìm PvP vì yếu tố xã hội — AI không thỏa mãn; đo tỉ lệ bỏ khi gặp fallback |

---

## Bước Kiểm Chứng Rẻ (làm trước khi build)

Skeptic đúng khi nói brief này dựa trên một review duy nhất. Trước khi viết code, làm 3 việc tốn dưới 1 tuần:

1. **Landing page test** — một trang giới thiệu + video demo bàn cờ luật VN + nút "Thông báo khi ra mắt". Chạy ads $50–100 nhắm VN. Đo tỉ lệ đăng ký. Dưới 3% thì giả định sai.
2. **Kiểm tra search volume** — Google Keyword Planner cho "cờ caro online", "chơi caro 2 người", "luật caro chặn 2 đầu". Nếu volume thấp, kênh SEO không đáng đầu tư.
3. **Khảo sát 20–50 người chơi** — hỏi thẳng: bạn có biết luật chặn 2 đầu không? Bạn có bỏ app hiện tại vì nó sai luật không? Đây là câu hỏi sống còn của định vị.

---

## Go-to-Market (chưa có trong draft đầu)

| kênh | cách làm | chi phí | đo bằng |
|---|---|---|---|
| **Viral link trong Zalo/Messenger** | Mỗi ván tạo link có OG preview hiển thị bàn cờ. Chơi xong hiện "thách lại" | $0 | Số ván tạo từ link được share |
| **SEO tiếng Việt** | Sở hữu "luật caro", "cách chơi caro", "caro chặn 2 đầu" — chủ đề chưa ai sở hữu | Thời gian viết | Traffic organic |
| **TikTok / Reels** | Clip highlight nước cờ hay, "thế cờ hiểm", reaction khi thắng bằng double threat | $0 ban đầu | View → click |
| **Group Facebook lớp/trường/công ty** | Giải caro nội bộ, bảng xếp hạng nhóm | $0 | Số phòng tạo theo nhóm |
| *(giai đoạn 2)* **Reddit / Discord Gomoku** | Tham gia cộng đồng quốc tế, chia sẻ bản dual-rule | $0 | Traffic quốc tế |

**Kênh bị đánh giá thấp — Zalo Mini App:** hàng chục triệu người dùng VN sống trong Zalo mỗi ngày, không cần cài đặt. Đây có thể là kênh phân phối bản địa mạnh hơn web thuần.

---

## Câu Hỏi Mở

1. **Pháp lý — câu hỏi chặn toàn bộ dự án:** chọn A (lập DN xin G1), B (launch quốc tế trước), hay C (chạy xám)? Đây phải trả lời **trước khi build**.
2. **Tên miền:** tên thương hiệu đã chốt là **CaroDuo**. Cần kiểm tra và mua `caroduo.com` (hoặc `.io`/`.vn`).
3. **Ngân sách hạ tầng:** bao nhiêu/tháng cho server realtime? Ảnh hưởng trực tiếp tới lựa chọn managed service.
4. **Rule sheet luật VN:** biến thể nào là "chuẩn" — có cấm 3-3/4-4 không? Overline 6+ tính sao? Bàn 15×15 và 19×19 khác luật gì?
5. **Có sẵn sàng bỏ thị trường VN khỏi v1 nếu pháp lý không giải quyết được?**
6. **Dòng thu thứ hai:** subscription, cosmetic, hay battle pass — ưu tiên cái nào?

---

## Phụ Lục: Đối Thủ Đã Khảo Sát

| Đối thủ | Điểm mạnh | Khe hở |
|---|---|---|
| papergames.io | Đa game, có tiếng Việt, ghép trận, giải đấu, không cần tài khoản | UI generic, không bản sắc Việt, 15×15 cứng |
| gomoku.com | Có Renju, leaderboard, AI nhiều cấp | Bản Việt là dịch máy, UI nặng |
| PlayOK | Cộng đồng cực lớn (~15.700 online), có phòng chơi | UI 2005, không mobile-first |
| CoCaro.vn | Tiếng Việt, blog SEO mạnh, phòng riêng + ghép trận | Design cơ bản, không Elo/rank thật |
| AdvCaro | Sáng tạo (caro đè quân), hệ sinh thái game Việt | Loãng, không tập trung caro chuẩn |
| Cờ Caro Online (App Store VN) | 5.100 đánh giá, 4,5★, đúng luật chặn 2 đầu | Mobile-only, không có bản web |
| Board Game Arena | 795.000 ván đã chơi, uy tín | Không phải sản phẩm Việt, tiếng Anh là chính |
| Gomoku Let's Go (Steam) | 883 review "Very Positive", Zen style, 8 mức AI | Desktop only, trả phí |
