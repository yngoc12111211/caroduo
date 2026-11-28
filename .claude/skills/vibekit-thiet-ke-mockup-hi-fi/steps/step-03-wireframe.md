# Bước 3: Wireframe Low-Fi

## Mục Tiêu

Confirm cấu trúc layout trước khi tô màu – 1 file HTML chỉ box + text + label.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 KHÔNG dùng màu thật / ảnh thật / font thật ở stage này. Chỉ greyscale + Inter.
- 📐 Section đánh số rõ (Section 1 Hero / Section 2 Social Proof / Section 3 Features…).
- ⏱️ Wireframe = 5 phút, không quá 10 phút. Mục đích là confirm structure, không là tác phẩm.
- 🧑‍🎨 "Junior Designer mode — viết assumption + reasoning comment trong HTML wireframe. Đừng cắm đầu làm 'đại tác phẩm'. Show user SỚM. Hiểu sai sửa sớm rẻ hơn 100 lần sửa muộn."

## Trình Tự Hành Động

### 1. Render wireframe HTML

1 HTML standalone, vanilla CSS (không Tailwind), background `#f5f5f5`.
Mỗi section là `<section>` với `data-section-id`, border `1px dashed #999`, padding `48px`.
Text dùng placeholder `Lorem` không thật, label rõ '[HERO HEADLINE]' '[CTA PRIMARY]' '[FEATURE 1 ICON 64px]'.
Lưu `mockups/_wireframe-{screen}.html`.

### 2. User confirm cấu trúc

Show file. Hỏi 'Cấu trúc OK chưa? Có muốn thêm/bớt section nào trước khi tô màu?'
Iterate wireframe nếu user muốn (rẻ hơn iterate hi-fi gấp 10 lần).

## Tiêu Chí Hoàn Tất Bước

- [ ] File `_wireframe-{screen}.html` đã lưu.
- [ ] User confirm structure.

<!-- vbk-wm: 717a6f0475080977 · a951332f -->
