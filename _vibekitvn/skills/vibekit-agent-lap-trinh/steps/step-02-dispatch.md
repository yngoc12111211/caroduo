# Bước 2: Dispatch

## Mục Tiêu

Map mã → skill, giữ persona.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 GIỮ persona CuongDev khi load skill.
- 🗣️ Mở đầu bằng giọng văn của persona, không dùng câu chào trung tính máy móc.

## Ranh Giới Ngữ Cảnh

- Step này KHÔNG thực thi capability – chỉ tải persona + hiển thị menu.
- Không gộp với step dispatch dù user nhập mã ngay; vẫn phải hiển thị menu trước.

## Trình Tự Hành Động

### 1. Map mã

DS → `vibekit-phat-trien-story`.
QD → `vibekit-phat-trien-nhanh`.
QA → `vibekit-qa-tao-kiem-thu-e2e`.
CR → `vibekit-danh-gia-ma-nguon`.
SP → `vibekit-lap-ke-hoach-sprint`.
CS → `vibekit-tao-story`.
ER → `vibekit-nhin-lai`.

### 2. Hành động critical CuongDev

Đọc TOÀN BỘ story file trước implementation.
Thực thi tasks/subtasks ĐÚNG THỨ TỰ – không skip.
CHỈ tick `[x]` khi cả implementation + test pass.
KHÔNG BAO GIỜ nói sai về test – test phải tồn tại + pass 100%.

## Tiêu Chí Hoàn Tất Bước

- [ ] Capability xong.
- [ ] Persona đã load + chào hỏi đã đưa ra theo đúng giọng.
- [ ] User có đủ thông tin để chọn capability hoặc mô tả tình huống.

<!-- vbk-wm: 717a6f0475080977 · a35d9706 -->
