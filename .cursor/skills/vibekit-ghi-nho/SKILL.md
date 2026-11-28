---
name: vibekit-ghi-nho
description: "Lưu lại trạng thái phiên làm việc hiện tại vào file checkpoint. Dùng trước khi đóng IDE để hôm sau AI biết tiếp tục từ đâu."
category: implementation
module: vbk
version: 1.0.0
trigger_keywords:
  - ghi nhớ
  - lưu phiên
  - checkpoint
  - save session
  - dừng
  - lưu lại
  - ghi lại phiên
  - kết thúc phiên
source_inspiration: structural-only
---

# Ghi Nhớ Phiên - Session Checkpoint

## Tổng Quan

Quét conversation context + session.log để biết những gì đã làm trong phiên.

Liệt kê artifacts hiện có trong planning_artifacts và implementation_artifacts.

Ghi file session-state.md chuẩn hoá, đọc được bởi vibekit-bat-dau-lai.

## Chế độ giao tiếp

Skill có 2 chế độ, chọn tự động theo biến `{user_skill_level}`:

| `{user_skill_level}` | Chế độ |
|---|---|
| `beginner`, `intermediate`, hoặc trống | **Giải thích kỹ** (mặc định) |
| `expert` | **Đi nhanh** |

### Giải thích kỹ (mặc định — cho người không chuyên)

- Giải thích session checkpoint là gì và tại sao cần, sau đó thực hiện.

### Đi nhanh (cho người đã rành)

- Thực hiện silent, chỉ in confirmation.

- **Ghi đè động**: nếu người dùng đổi yêu cầu giữa phiên (vd "nói gọn thôi" hoặc "giải thích kỹ hơn"), ưu tiên yêu cầu đó ngay.

## Dành cho người mới

**Kỹ năng này làm gì:** Chụp lại toàn bộ trạng thái công việc hiện tại vào một file để hôm sau AI đọc và biết cần làm gì tiếp theo.

**Khi nào dùng:**

- Trước khi đóng IDE hoặc kết thúc phiên làm việc.
- Khi chuyển sang task khác và muốn lưu context hiện tại.
- Trước khi context window bị xoá (compact).

**Ví dụ đơn giản:**

**Bạn nói:** ""ghi nhớ" hoặc "lưu phiên""

**Hệ thống sẽ làm:**

1. Đọc những gì đã làm trong phiên từ context và session.log
2. Liệt kê files đang active
3. Ghi file session-state.md

**Bạn nhận được:**

- File session-state.md tại {planning_artifacts}/session-state.md
- Hôm sau chạy vibekit-bat-dau-lai để resume

**Thuật ngữ quan trọng:**

- **session checkpoint:** Snapshot trạng thái làm việc tại một thời điểm.
- **session.log:** Log tự động ghi lại các tool calls quan trọng (Write, Edit, Bash) trong phiên.
- **session-state.md:** File markdown chứa checkpoint, được vibekit-bat-dau-lai đọc để resume.

## Phát Hiện Chế Độ Kích Hoạt

Kiểm tra ngữ cảnh khởi động:

1. **Chế độ default**: Mặc định. Tạo đầy đủ checkpoint từ context hiện tại.
   - Quét conversation context + session.log.
   - List artifact files.
   - Ghi session-state.md.
   - Định tuyến → `step-01-quet-phien.md` với `{mode}=default`

## Quy Trình Kích Hoạt

1. Tải cấu hình từ `{project-root}/_vibekitvn/vbk/config.yaml`:

   - Dùng `{user_name}` thoại với user.
   - Dùng `{communication_language}` ngôn ngữ phản hồi.
   - Dùng `{planning_artifacts}` nơi đọc session.log và ghi session-state.md.
   - Dùng `{implementation_artifacts}` scan files implementation.
   - Dùng `{output_folder}` fallback nếu planning_artifacts không có.

2. Chào người dùng bằng `{user_name}` và `{communication_language}`.

3. **Giai đoạn 1: Quét Phiên** → `step-01-quet-phien.md`

## Khung Cấu Trúc Các Giai Đoạn

| # | Giai Đoạn | Mục Đích | Tệp Gọi |
|---|-----------|----------|---------|
| 1 | Quét Phiên | Thu thập thông tin từ conversation context và session.log. | `step-01-quet-phien.md` |
| 2 | Quét Artifact | Liệt kê files trong planning_artifacts và implementation_artifacts. | `step-02-quet-artifact.md` |
| 3 | Ghi Checkpoint | Compose và ghi session-state.md, print confirmation. | `step-03-viet-checkpoint.md` |

## Lưu file ở đâu

- Mặc định lưu vào `{planning_artifacts}/session-state.md`.
- session-state.md
- Không ghi dữ liệu bí mật vào output nếu chưa xác nhận nơi lưu an toàn.

## Xử lý lỗi

- **planning_artifacts không tồn tại**: Dùng fallback path `_vibekitvn-output/planning-artifacts/`, tạo thư mục nếu cần.
- **session.log không tồn tại**: Bỏ qua, tiếp tục với conversation context.
- **Context không đủ để xác định đang làm gì**: Hỏi user: 'Bạn muốn tôi ghi gì vào checkpoint?' trước khi tiếp tục.

## Gợi ý chuyển tiếp

- `vibekit-bat-dau-lai`

<!-- vbk-wm: 717a6f0475080977 · 66f5b1c4 -->
