---
name: vibekit-bat-dau-lai
description: "Đọc checkpoint từ phiên trước và khôi phục toàn bộ context để AI biết tiếp tục từ đâu. Dùng đầu phiên làm việc mới."
category: implementation
module: vbk
version: 1.0.0
trigger_keywords:
  - bắt đầu lại
  - tiếp tục
  - resume
  - hôm nay làm gì
  - context
  - load session
  - khởi động
  - mở phiên
  - phiên mới
source_inspiration: structural-only
---

# Bắt Đầu Lại - Session Resume

## Tổng Quan

Đọc session-state.md từ {planning_artifacts}/ — do vibekit-ghi-nho tạo ra.

Đọc thêm artifacts được reference trong checkpoint (PRD, architecture, sprint...) nếu tồn tại.

Present toàn bộ context đã khôi phục và đề xuất bước tiếp theo.

## Chế độ giao tiếp

Skill có 2 chế độ, chọn tự động theo biến `{user_skill_level}`:

| `{user_skill_level}` | Chế độ |
|---|---|
| `beginner`, `intermediate`, hoặc trống | **Giải thích kỹ** (mặc định) |
| `expert` | **Đi nhanh** |

### Giải thích kỹ (mặc định — cho người không chuyên)

- Giải thích resume là gì, đọc chậm từng section, hỏi xác nhận trước khi suggest next step.

### Đi nhanh (cho người đã rành)

- Đọc và inject context silent, chỉ present next step.

- **Ghi đè động**: nếu người dùng đổi yêu cầu giữa phiên (vd "nói gọn thôi" hoặc "giải thích kỹ hơn"), ưu tiên yêu cầu đó ngay.

## Dành cho người mới

**Kỹ năng này làm gì:** Đọc file checkpoint từ phiên trước để AI biết đã làm gì, đang dở ở đâu, và bước tiếp theo là gì — không cần giải thích lại.

**Khi nào dùng:**

- Đầu phiên làm việc mới sau khi đã lưu checkpoint hôm trước.
- Khi context bị mất sau compact hoặc restart IDE.
- Khi muốn AI nhớ lại context mà không cần tự gõ lại.

**Ví dụ đơn giản:**

**Bạn nói:** ""bắt đầu lại" hoặc "hôm nay làm gì""

**Hệ thống sẽ làm:**

1. Đọc session-state.md
2. Đọc artifacts liên quan
3. Present summary + suggest next step

**Bạn nhận được:**

- AI biết đầy đủ context và có thể tiếp tục công việc ngay.

**Thuật ngữ quan trọng:**

- **session-state.md:** File checkpoint do vibekit-ghi-nho tạo ra, chứa trạng thái phiên trước.
- **resume:** Khôi phục context từ checkpoint để tiếp tục làm việc.

## Phát Hiện Chế Độ Kích Hoạt

Kiểm tra ngữ cảnh khởi động:

1. **Chế độ default**: Mặc định. Đọc checkpoint + tải artifacts + present context.
   - Đọc session-state.md.
   - Tải artifacts liên quan.
   - Present summary + suggest next step.
   - Định tuyến → `step-01-doc-checkpoint.md` với `{mode}=default`

## Quy Trình Kích Hoạt

1. Tải cấu hình từ `{project-root}/_vibekitvn/vbk/config.yaml`:

   - Dùng `{user_name}` thoại với user.
   - Dùng `{communication_language}` ngôn ngữ phản hồi.
   - Dùng `{planning_artifacts}` nơi đọc session-state.md và session.log.
   - Dùng `{implementation_artifacts}` đọc sprint-status nếu được reference.

2. Chào người dùng bằng `{user_name}` và `{communication_language}`.

3. **Giai đoạn 1: Đọc Checkpoint** → `step-01-doc-checkpoint.md`

## Khung Cấu Trúc Các Giai Đoạn

| # | Giai Đoạn | Mục Đích | Tệp Gọi |
|---|-----------|----------|---------|
| 1 | Đọc Checkpoint | Đọc và validate session-state.md. | `step-01-doc-checkpoint.md` |
| 2 | Tái Hiện Ngữ Cảnh | Đọc artifacts được reference + tổng hợp mental model. | `step-02-tai-hien-nguyen.md` |
| 3 | Phân Tích Tiếp | Present summary đã khôi phục + suggest next step. | `step-03-phan-tich-tiep.md` |

## Lưu file ở đâu

- Mặc định lưu vào `in-chat`.
- Context summary
- Không ghi dữ liệu bí mật vào output nếu chưa xác nhận nơi lưu an toàn.

## Xử lý lỗi

- **session-state.md không tồn tại**: Hướng dẫn: 'Chưa có checkpoint. Chạy @vibekit-ghi-nho trước khi kết thúc phiên.' → DỪNG.
- **Checkpoint >7 ngày**: Warn user, hỏi có muốn dùng không.
- **Artifact được reference không tồn tại**: Ghi nhận missing, tiếp tục với những gì còn lại.
- **session-state.md corrupt/invalid format**: Thông báo 'Checkpoint bị lỗi format. Cần chạy lại vibekit-ghi-nho để tạo checkpoint mới.' → DỪNG.

## Gợi ý chuyển tiếp

- `vibekit-ghi-nho`
- `vibekit-trang-thai-sprint`
- `vibekit-phat-trien-story`

<!-- vbk-wm: 717a6f0475080977 · 138a3dc8 -->
