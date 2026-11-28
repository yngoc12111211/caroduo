# Bước 4: Hi-Fi v1 – Direction Chính

## Mục Tiêu

Render 1 mockup HTML đầy đủ palette + font + ảnh + interaction cho direction user chọn.

## Quy Tắc Thực Thi Bắt Buộc

- 🎨 Dùng đúng palette + font + composition của direction đã chọn từ stage 2. Không drift.
- 🖼️ Ảnh từ public source (Unsplash CDN / Wikimedia / Met Museum API). Không bịa.
- 🚫 Anti-AI-slop (CRITICAL) — đọc `references/anti-slop-rules.md` VÀ kiểm tra output trước khi giao. Bảng cấm: (1) Purple gradient hung hãn — công thức 'tech-feel' gặp mọi SaaS landing. (2) Emoji làm icon — 'không pro thì độn emoji'. (3) Card bo tròn + left border accent — cliché Material/Tailwind 2020-2024. (4) SVG vẽ người/vật — tỷ lệ kỳ dị, dùng ảnh thật hoặc placeholder. (5) CSS silhouette thay product thật — brand-zero. (6) Inter/Roboto/Arial làm display font — trông như demo chưa polish. (7) Cyber-neon #0D1117 — bản sao GitHub dark mode. Phá lệ duy nhất: brand spec viết rõ dùng (vd Notion dùng emoji). Thay vào: text-wrap:pretty + CSS Grid + oklch(), AI-gen ảnh > SVG vẽ tay, một detail làm 120% phần còn lại 80%.
- ⚛️ React 18 + Tailwind 3 via CDN. 1 file HTML standalone. Đọc `references/html-mockup-skeleton.md` cho template.
- 🧑‍🎨 "Junior pass trước — HTML đầu viết assumption + reasoning + placeholders. Show user SỚM. Confirm hướng → fill placeholder → show lần 2 → iterate detail."

## Trình Tự Hành Động

### 1. 4 câu position (BẮT BUỘC trả lời trước khi code)

**P1 — Vai trò narrative**: section này là hero / transition / data / quote / closing?
**P2 — Khoảng cách viewer**: 10cm phone / 1m laptop / 10m projector? (quyết định type size + density)
**P3 — Visual temperature**: calm / excited / cool / authoritative / tender / sad? (quyết định palette warmth + animation intensity)
**P4 — Capacity estimate**: phác 3 thumbnail 5 giây — có nhồi nhét không? Nếu >5 section hero → cắt. White space là design problem, giải bằng composition, không độn content.
🛑 Show 4 câu trả lời → đợi user gật đầu → mới code HTML.

### 2. Taste anchors (dùng khi KHÔNG có design system sẵn)

**Font**: serif display (Newsreader / Source Serif 4 / EB Garamond) + `-apple-system` body. KHÔNG Inter/Roboto làm display.
**Color**: 1 nền có nhiệt (warm/cool — không pure white #fff) + 1 accent xuyên suốt (rust/moss/deep red). Dùng oklch() cho gradient nếu cần.
**Density**: với AI/Dashboard/Tracker/Copilot → TĂNG density ≥3 differentiation info per screen. Đừng cắt mất khác biệt sản phẩm để 'minimal'.
**Signature detail**: 1 điểm 'đáng screenshot' (oil texture mờ, serif italic quote, full-screen waveform, animated gradient subtle). Một detail 120% phần còn lại 80%.

### 3. Load skeleton

Đọc `references/html-mockup-skeleton.md` để biết structure HTML standalone.

### 4. Pick assets

Đọc `references/asset-sources.md` cho list public domain image source.
Chọn 3-5 ảnh phù hợp audience + mood. Save URL trực tiếp (không tải về).
Test 'honest image': nếu bỏ ảnh đi thông tin có mất không? Mất → giữ. Không mất → bỏ (decoration là slop).

### 5. Render mockup

1 file `mockups/{screen}-v1-{direction-slug}.html`.
Section đầy đủ theo wireframe + palette + font + ảnh + micro-interaction (hover lift / focus ring).
Honest placeholder cho asset chưa có (logo client, screenshot dashboard).
System-first, no filler: mỗi element phải earn its place. White space là design problem, dùng composition giải, không độn content.

### 6. Self-review trước khi giao

5 câu cơ bản: (1) Message 5s test pass? (2) CTA rõ ràng? (3) Slop check — có gradient tím / emoji icon / card cliché nào không? (4) Edge case text dài Vietnamese có dấu 60+ ký tự? (5) Mobile 375 chưa vỡ?
Nếu fail self-review → fix trước khi show user.

## Tiêu Chí Hoàn Tất Bước

- [ ] File HTML standalone mở trình duyệt render đúng.
- [ ] 4 câu position đã trả lời và user confirm.
- [ ] Self-review pass 5 câu cơ bản.
- [ ] User mở file xem, ack 'thấy được'.

<!-- vbk-wm: 717a6f0475080977 · 9181666a -->
