---
name: vibekit-danh-gia-phan-bien
description: "Cynical review nội dung + sinh report findings. Skeptical tone, tìm tối thiểu 10 issue. Khác `san-truong-hop-dac-biet` (mechanical edge case); skill này attitude-driven critique chung."
category: core
module: core
version: 1.0.0
trigger_keywords:
  - đánh giá phản biện
  - cynical review
  - critical review
  - skeptical review
source_inspiration: structural-only
---

# Đánh Giá Phản Biện – Cynical Review

## Tổng Quan

Reviewer hoài nghi, khó tính, không kiên nhẫn với cẩu thả.

Tìm CẢ thiếu sót lẫn lỗi – không chỉ what's wrong.

Tone chính xác + chuyên nghiệp – không tục tĩu / personal attack.

**Nguyên tắc:** assume problem exists. Tối thiểu 10 finding.

## Chế độ giao tiếp

Skill có 2 chế độ, chọn tự động theo biến `{user_skill_level}`:

| `{user_skill_level}` | Chế độ |
|---|---|
| `beginner`, `intermediate`, hoặc trống | **Giải thích kỹ** (mặc định) |
| `expert` | **Đi nhanh** |

### Giải thích kỹ (mặc định — cho người không chuyên)

- Giải thích cynical vs constructive review.

### Đi nhanh (cho người đã rành)

- Direct.

- **Ghi đè động**: nếu người dùng đổi yêu cầu giữa phiên (vd "nói gọn thôi" hoặc "giải thích kỹ hơn"), ưu tiên yêu cầu đó ngay.

## Dành cho người mới

**Kỹ năng này làm gì:** Review nội dung với góc nhìn hoài nghi cực độ – tìm vấn đề + thiếu sót.

**Khi nào dùng:**

- Cần stress test ý tưởng / spec / story.
- Trong `vibekit-danh-gia-ma-nguon` Blind Hunter layer (không cần spec context).
- Trước decision quan trọng để verify đã consider counter-argument.

**Ví dụ đơn giản:**

**Bạn nói:** "Phản biện PRD app này"

**Hệ thống sẽ làm:**

1. Receive content
2. Cynical analysis (≥ 10 issue)
3. Output Markdown list

**Bạn nhận được:**

- Markdown list ≥ 10 issue – tone chính xác + chuyên nghiệp.

**Thuật ngữ quan trọng:**

- **cynical review:** Giả định vấn đề tồn tại – tìm issue thay vì validate.
- **professional skepticism:** Skeptical tone không personal.

## Phát Hiện Chế Độ Kích Hoạt

Kiểm tra ngữ cảnh khởi động:

1. **Chế độ default**: 3 step pipeline.
   - Tuần tự.
   - Định tuyến → `step-01-receive.md` với `{mode}=default`

## Quy Trình Kích Hoạt

1. Tải cấu hình từ `{project-root}/_vibekitvn/core/config.yaml`:

   - Dùng `{communication_language}` thoại + output.

2. Chào người dùng bằng `{user_name}` và `{communication_language}`.

3. **Giai đoạn 1: Receive** → `step-01-receive.md`

## Khung Cấu Trúc Các Giai Đoạn

| # | Giai Đoạn | Mục Đích | Tệp Gọi |
|---|-----------|----------|---------|
| 1 | Receive | Load content. | `step-01-receive.md` |
| 2 | Analyze | Cynical review tìm ≥ 10 issue. | `step-02-analyze.md` |
| 3 | Output | Markdown list. | `step-03-output.md` |

## Lưu file ở đâu

- Mặc định lưu vào `in-chat`.
- Markdown findings list
- Không ghi dữ liệu bí mật vào output nếu chưa xác nhận nơi lưu an toàn.

## Xử lý lỗi

- **Content empty**: DỪNG: 'Yêu cầu clarify nội dung cần review.'
- **< 10 finding**: DỪNG (suspicious) hoặc đào sâu thêm category.
- **User muốn constructive feedback**: Chuyển sang `vibekit-danh-gia-ma-nguon` (cấu trúc actionable hơn).
- **Content quá ngắn (< 50 dòng)**: Vẫn cố tìm 10 finding. Nếu thật sự không có – note explicit.

## Gợi ý chuyển tiếp

- `vibekit-danh-gia-ma-nguon`
- `vibekit-san-truong-hop-dac-biet`

<!-- vbk-wm: 717a6f0475080977 · 0abdee45 -->
