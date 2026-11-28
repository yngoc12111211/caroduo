# Distillate – Product Brief CaroDuo

> Nguồn: `product-brief-carovi-2026-11-27.md`
> Mục đích: input cho `vibekit-tao-prd`, `vibekit-tao-kien-truc`, `vibekit-phat-trien-story`
> Ngày: 2026-11-27

---

## 1. Dữ kiện gốc người dùng cung cấp

| # | Dữ kiện | Nguồn |
|---|---|---|
| 1 | Ý tưởng: app chơi cờ caro online | User, tin nhắn 1 |
| 2 | Mục đích: **sản phẩm kiếm tiền** (có người dùng thật, thu phí/quảng cáo sau này) | User, Q&A 1 |
| 3 | Nền tảng: **để AI quyết định** → chọn web mobile-first (lý do: zero-friction, chia sẻ link) | User, Q&A 1 |
| 4 | Chế độ MVP: phòng riêng + mã phòng, ghép trận ngẫu nhiên, đấu AI, xem lại ván (**cả 4**) | User, Q&A 1 |
| 5 | Điểm khác biệt ban đầu user chọn: **"giao diện đẹp, mượt"** | User, Q&A 1 |
| 6 | Thị trường: **cả hai — VN trước, quốc tế sau** | User, Q&A 2 |
| 7 | Kiếm tiền: **rewarded ads** (hướng chính) | User, Q&A 2 |
| 8 | Nguồn lực: **solo, full-time** | User, Q&A 2 |

### Điều chỉnh so với lựa chọn ban đầu của user
- User chọn differentiator là "giao diện đẹp, mượt". Nghiên cứu cho thấy **luật caro VN** là ngách mạnh hơn và bền hơn (giao diện copy được trong vài ngày, luật + định vị văn hóa thì không). Brief giữ visual quality như differentiator #3, nhưng đưa luật VN lên #1. **User chưa xác nhận thay đổi này.**

---

## 2. Kết quả nghiên cứu thị trường

### Đối thủ trực tiếp (8 sản phẩm)
papergames.io · gomoku.com · PlayOK · CoCaro.vn · AdvCaro · Cờ Caro Online (iOS) · Board Game Arena · Gomoku Let's Go (Steam)

### Phát hiện chính
1. **Ngách luật VN trống trên web.** papergames.io bản tiếng Việt ghi thẳng "Không áp dụng luật chặn hai đầu". Review App Store VN xác nhận người chơi quan tâm: *"Có luật chặn 2 đầu mà nhiều app caro không có"*.
2. **Board Game Arena** định nghĩa riêng biến thể "Caro" (Gomoku+, phải có overline) → luật VN là biến thể có danh tính quốc tế.
3. **Không đối thủ Việt nào có Elo/rank thật + web + mobile-first cùng lúc.**

### Benchmark monetization (Appodeal 2025, Tenjin 2025, Applixir 2026)
| Chỉ số | Giá trị |
|---|---|
| Tabletop genre ad ARPU | $2.99–4.90/user |
| Rewarded video/người (Tabletop) | ~12 lượt |
| Interstitial/người (Tabletop) | ~48.7 lượt |
| Web game portal RPM | ~$29.85/session |
| Rewarded CPM (US) | $15–30 |
| Rewarded CPM (APAC) | $0.22–0.38 ARPU range |

---

## 3. Kết quả phản biện

### Skeptic — 5 critical gaps
1. **Pháp lý G1 mâu thuẫn với luận điểm cốt lõi.** 3/4 chế độ là PvP realtime = G1. Các phương án giảm thiểu đều phủ định thị trường mục tiêu.
2. **Unit economics sai.** ARPDAU $0.03 cần 60–150 ad/ngày ở CPM VN — bất khả thi.
3. **Không kiểm chứng nhu cầu.** Chỉ 1 review App Store, không có search volume, không TAM/SAM/SOM.
4. **Differentiator không có hào bảo vệ.** Cả 3 đều copy được. Hào duy nhất (Elo/leaderboard) bị đẩy sang v1.5.
5. **Mâu thuẫn đo lường.** Guest mode + D7 retention 20% không tương thích nếu không có persistent ID.

### Skeptic — 5 giả định chưa kiểm chứng
- Người Việt casual có phân biệt được luật chặn 2 đầu không?
- Rewarded ads có sinh doanh thu đáng kể ở VN không?
- Solo dev ship 4 chế độ trong 4 tuần được không?
- AI fallback có thay thế được PvP không?
- Guest user có quay lại không?

### Skeptic — 5 rủi ro chưa được xét
- Luật caro VN **không thống nhất toàn quốc** (biến thể 4 quân, cấm 3-3, overline 6+)
- Không tài khoản → không chống gian lận/smurf/ban
- Gánh nặng hạ tầng realtime với solo dev
- Cạnh tranh SEO
- Vị thành niên trong persona 15–24 → quy định quảng cáo/bảo vệ trẻ em

### Opportunity — 3 giá trị chưa khai thác
1. **Định vị ký ức văn hóa**, không chỉ "game đúng luật" — luật chặn 2 đầu là ký ức chơi với ông bà, bạn học. Hào cảm xúc app ngoại không copy được.
2. **Trở thành nguồn tham chiếu luật caro VN** — chưa ai sở hữu chủ đề; SEO + authority gần như miễn phí.
3. **Biến replay/ván đấu thành động cơ tăng trưởng** — puzzle hằng ngày, correspondence mode, content TikTok.

### Opportunity — 3 đối tác chiến lược
- **Zalo (Mini App / chia sẻ) + Messenger** — hàng chục triệu user VN, không cần cài đặt
- **KOL TikTok/Facebook gaming + nhà phát hành VN** — acquisition rẻ, có thể hỗ trợ pháp lý G1
- **Trường học / board-game café / cộng đồng hải ngoại / HR công ty** — kênh B2B2C có cụm người chơi sẵn

---

## 4. Quyết định đã chốt trong brief

| Quyết định | Giá trị |
|---|---|
| Nền tảng v1 | Web app, mobile-first |
| Đăng ký | Không bắt buộc — guest + anonymous persistent ID |
| Bàn cờ | 15×15 mặc định, 19×19 tùy chọn |
| Luật | VN mặc định, toggle Gomoku/Renju |
| Số chế độ v1 | 4 (phòng riêng, ghép trận, AI 1 mức, replay cơ bản) |
| AI levels | **Cắt từ 3 xuống 1** (mức "vừa") — do scope 4 tuần không khả thi |
| Replay | Bản cơ bản, **không share link** ở v1 |
| Leaderboard | **Đưa vào v1** (không để v1.5) — tạo switching cost |
| Thời gian MVP | **6–8 tuần**, không phải 4 tuần |
| Dòng thu | Rewarded ads + **cần dòng thu thứ hai** (subscription/cosmetic/battle pass) |

---

## 5. Giả định chưa kiểm chứng (cần verify trước khi build)

| # | Giả định | Cách verify | Chi phí |
|---|---|---|---|
| A1 | Người Việt casual phân biệt được luật chặn 2 đầu và đủ quan tâm để đổi app | Landing page test + ads $50–100, đo CTR đăng ký (ngưỡng: ≥3%) | ~1 tuần |
| A2 | Search volume cho "cờ caro online" / "luật caro" đủ lớn cho SEO | Google Keyword Planner | 1 giờ |
| A3 | Rewarded ads đủ nuôi sản phẩm | Đã tính lại — **VN không đủ**, cần thị trường quốc tế hoặc dòng thu thứ hai | Đã xong |
| A4 | Solo dev ship MVP 6–8 tuần | Không verify được trước — chấp nhận rủi ro, khóa scope | — |
| A5 | AI fallback giữ được người chơi | Đo tỉ lệ bỏ khi gặp fallback ở beta | Trong beta |
| A6 | Guest user quay lại | Đo D1/D7 sau khi có persistent ID | Trong beta |

---

## 6. Chi tiết ngoài phạm vi brief (thu thập âm thầm — dùng cho phase sau)

- User dùng Windows, working directory `C:\Users\DARK\Desktop\thinhml`
- Chưa có code, chưa có git repo — dự án greenfield
- VIBEKIT config: output `_vibekitvn-output/`, planning artifacts `_vibekitvn-output/planning-artifacts/`
- Ngôn ngữ tài liệu: Tiếng Việt
- Chưa có ngân sách hạ tầng được nêu
- Chưa có tên thương hiệu / tên miền
- Chưa có tài khoản cloud/ad network nào

---

## 7. Câu hỏi chặn (phải trả lời trước khi sang PRD)

1. **Pháp lý:** A (lập DN + G1) / B (quốc tế trước) / C (chạy xám)?
2. **Tên thương hiệu + domain**
3. **Ngân sách hạ tầng/tháng**
4. **Rule sheet luật VN:** biến thể nào là chuẩn?
5. **Dòng thu thứ hai:** subscription / cosmetic / battle pass?
6. **Xác nhận thay đổi differentiator:** đồng ý đưa "luật VN" lên #1 thay vì "giao diện đẹp"?

---

## 8. Cấu trúc file đã tạo

```
_vibekitvn-output/planning-artifacts/
├── product-brief-carovi-2026-11-27.md      # Brief chính (cho người đọc)
├── product-brief-carovi-distillate.md       # File này (cho AI phase sau)
└── product-brief-carovi-session.yaml        # Session log
```

## 9. Gợi ý bước tiếp

| Skill | Khi nào dùng |
|---|---|
| `vibekit-tao-prd` | Viết PRD đầy đủ 13 bước — cần trả lời 6 câu hỏi chặn trước |
| `vibekit-prfaq` | Kiểm tra ý tưởng bằng Press Release giả định — làm trước PRD nếu còn nghi ngờ |
| `vibekit-nghien-cuu-thi-truong` | Đào sâu thị trường nếu muốn verify A1/A2 trước |
| `vibekit-dong-nao` | Nếu muốn khám phá thêm hướng khác biệt |
