# Bước 2: Snapshot Artifact

## Mục Tiêu

Có dữ liệu trực quan để chấm. Không chấm từ tưởng tượng.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 KHÔNG chấm artifact mà chưa "nhìn thấy". Nếu chỉ có URL → chụp screenshot (Playwright/curl). Nếu file mockup → mở đọc HTML/CSS.
- 📷 Lưu snapshot vào `{planning_artifacts}/design-review/snapshots/` để reference cho các bước sau.

## Trình Tự Hành Động

### 1. Snapshot URL (nếu artifact là web)

Dùng Playwright headless: viewport 1440×900 (desktop), lưu PNG.
Tuỳ chọn: thêm 375×812 (mobile) nếu artifact là landing/app.

### 2. Đọc file (nếu artifact là HTML/PDF/PPTX)

HTML: đọc file, parse cấu trúc.
PDF/PPTX: hỏi user export PNG từng trang (nếu chưa có tool).

### 3. Paste ảnh (nếu user dán direct)

User attach ảnh trong chat → AI vision đọc trực tiếp.

### 4. Note observation thô

Trước khi mở rubric: ghi 5 quan sát đầu tiên 'thấy gì?' KHÔNG đánh giá. Vd 'gradient tím từ #6B46C1 sang #EC4899', 'font Inter Bold 64px hero', '3 card row, padding 24px'.

## Tiêu Chí Hoàn Tất Bước

- [ ] Snapshot có sẵn cho rubric chấm điểm.
- [ ] 5+ quan sát thô đã ghi (mô tả, không phán xét).

<!-- vbk-wm: 717a6f0475080977 · 674b4937 -->
