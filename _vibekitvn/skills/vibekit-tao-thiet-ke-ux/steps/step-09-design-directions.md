# Bước 9: Design Directions

## Mục Tiêu

Xây 2-3 hướng thiết kế khả dĩ + chọn 1 cho phần còn lại.

## Quy Tắc Thực Thi Bắt Buộc

- 🎨 Mọi quyết định thiết kế gắn với câu chuyện user, không xuất phát từ tính năng kỹ thuật.
- 💞 Đồng cảm và edge case phải nghĩ song song, không vẽ happy path xong mới vá.
- 🧪 Khi đề xuất pattern UI, kèm 1-2 ví dụ tham chiếu thực tế đã thấy hoạt động.

## Ranh Giới Ngữ Cảnh

- Step này không sinh code/component – chỉ ra spec thiết kế.
- Không pick pattern visual khi chưa làm rõ user persona đích.

## Trình Tự Hành Động

### 1. 3 hướng khả dĩ

Mỗi hướng: tên (vd 'Minimal Calm', 'Bold Energetic', 'Friendly Playful'), 3 tính từ, mood reference.
Mock 1 màn hình core với mỗi hướng (mô tả bằng lời, không vẽ).

### 2. So sánh

Bảng: hướng × tiêu chí (brand fit, target user fit, dev feasibility, longevity).

### 3. Chọn 1 hướng + lý do

1 hướng chính cho phần còn lại workflow.
Phần khác (nếu giữ) sẽ làm secondary direction trong tương lai.

> Bạn duyệt hướng nào? Hoặc cần thêm option?

**DỪNG — đợi phản hồi người dùng trước khi tiếp tục.**

## Cập Nhật Frontmatter Artifact

- Artifact: `stepsCompleted` thêm `'step-09'`, `chosen_direction`.

## Tiêu Chí Hoàn Tất Bước

- [ ] Có 3 hướng + bảng so sánh.
- [ ] User chọn 1 + lý do.
- [ ] Mọi quyết định thiết kế có gốc neo từ user persona đã định nghĩa.
- [ ] Edge case + happy path đã được phác thảo song song.

<!-- vbk-wm: 717a6f0475080977 · f6e8a2e1 -->
