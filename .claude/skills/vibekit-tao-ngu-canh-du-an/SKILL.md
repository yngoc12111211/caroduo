---
name: vibekit-tao-ngu-canh-du-an
description: "Tạo file `project-context.md` ngắn gọn, chứa quy tắc trọng yếu + mẫu + hướng dẫn mà mọi AI agent phải tuân theo khi sinh code. File tập trung vào chi tiết KHÔNG hiển nhiên mà LLM cần nhắc lại liên tục. Dùng khi user yêu cầu 'tạo ngữ cảnh dự án'."
category: solutioning
module: vbk
version: 1.0.0
trigger_keywords:
  - tạo ngữ cảnh dự án
  - project-context
  - AI rules
  - coding convention
source_inspiration: structural-only
---

# Tạo Ngữ Cảnh Dự Án (project-context.md)

## Tổng Quan

Khác `vibekit-tai-lieu-du-an` (mô tả what + how của codebase), skill này tập trung vào RULE + PATTERN AI cần tuân theo. Đầu ra ngắn (3-5 trang) đặt tại `{output_folder}/project-context.md`.

3 stage: discover (quét code + tài liệu hiện có) → generate (sinh nội dung tinh gọn) → complete (verify + finalize).

**Nguyên tắc:** chỉ ghi điều KHÔNG hiển nhiên. Nếu rule là 'best practice phổ biến' và LLM đã biết → không cần ghi. Tập trung vào quirks đặc thù dự án.

## Chế độ giao tiếp

Skill có 2 chế độ, chọn tự động theo biến `{user_skill_level}`:

| `{user_skill_level}` | Chế độ |
|---|---|
| `beginner`, `intermediate`, hoặc trống | **Giải thích kỹ** (mặc định) |
| `expert` | **Đi nhanh** |

### Giải thích kỹ (mặc định — cho người không chuyên)

- Giải thích vai trò project-context + cách AI agent dùng. Hỏi tỉ mỉ trước khi sinh.

### Đi nhanh (cho người đã rành)

- Đi nhanh, focus vào edge case + non-obvious rule.

- **Ghi đè động**: nếu người dùng đổi yêu cầu giữa phiên (vd "nói gọn thôi" hoặc "giải thích kỹ hơn"), ưu tiên yêu cầu đó ngay.

## Dành cho người mới

**Kỹ năng này làm gì:** Tạo file project-context.md – nơi ghi RULE + PATTERN mà AI agent phải biết để sinh code đúng style + convention dự án.

**Khi nào dùng:**

- Bắt đầu dùng AI agent (Cascade, Claude, Copilot) cho dự án + muốn output nhất quán.
- Đã có codebase với pattern đặc thù mà LLM thường sai.
- Cần ghi convention nội bộ team chưa documented.

**Ví dụ đơn giản:**

**Bạn nói:** "Tạo project-context cho monorepo Next.js + tRPC"

**Hệ thống sẽ làm:**

1. Discover: quét tsconfig / package.json / lint config / test setup.
2. Generate: sinh project-context với 5-7 section trọng yếu.
3. Complete: verify + lưu file.

**Bạn nhận được:**

- File `project-context.md` 3-5 trang.
- Tech stack + version cụ thể.
- Rule triển khai (naming, error handling, test pattern).
- Anti-pattern cần tránh.

**Thuật ngữ quan trọng:**

- **project-context.md:** File AI agent đọc trước khi sinh code – chứa rule + pattern dự án.
- **non-obvious rule:** Quy tắc đặc thù dự án mà LLM không tự biết (vd 'không dùng default export', 'log error qua logger.X').

## Phát Hiện Chế Độ Kích Hoạt

Kiểm tra ngữ cảnh khởi động:

1. **Chế độ guided**: Mặc định. 3 step tuần tự.
   - Pause sau mỗi step để user duyệt.
   - Định tuyến → `steps/step-01-discover.md` với `{mode}=guided`

2. **Chế độ resume**: Tiếp tục từ artifact dở dang dựa trên `sections_completed`.
   - Đọc frontmatter, nhảy đến step kế.
   - Định tuyến → `steps/step-01-discover.md` với `{mode}=resume`

## Quy Trình Kích Hoạt

1. Tải cấu hình từ `{project-root}/_vibekitvn/vbk/config.yaml`:

   - Dùng `{user_name}` cá nhân hoá hội thoại.
   - Dùng `{communication_language}` ngôn ngữ thoại.
   - Dùng `{document_output_language}` ngôn ngữ artifact.
   - Dùng `{planning_artifacts}` vị trí output mặc định.
   - Dùng `{project_knowledge}` context dài hạn dự án.

2. Chào người dùng bằng `{user_name}` và `{communication_language}`.

3. **Giai đoạn 1: Discover** → `steps/step-01-discover.md`

## Khung Cấu Trúc Các Giai Đoạn

| # | Giai Đoạn | Mục Đích | Tệp Gọi |
|---|-----------|----------|---------|
| 1 | Discover | Quét codebase + tài liệu hiện có để xác định stack + pattern + non-obvious rule. | `steps/step-01-discover.md` |
| 2 | Generate | Sinh nội dung project-context từ discovery. | `steps/step-02-generate.md` |
| 3 | Complete | Verify + finalize + thông báo path. | `steps/step-03-complete.md` |

## Lưu file ở đâu

- Mặc định lưu vào `{output_folder}`.
- Ngữ cảnh: `project-context.md`
- Không ghi dữ liệu bí mật vào output nếu chưa xác nhận nơi lưu an toàn.

## Xử lý lỗi

- **Không có dependency manifest**: Hỏi user stack thủ công + có file config nào dùng để detect.
- **User chưa có rule non-obvious**: Skill ưu tiên scan codebase đoán pattern; section đó note 'từ scan tự động – review lại'.
- **Artifact dang dở > 7 ngày**: Hỏi user còn relevance không, đề xuất review lại.
- **File quá dài (> 5 trang)**: Cảnh báo + đề xuất cắt bớt rule hiển nhiên.

## Gợi ý chuyển tiếp

- `vibekit-tai-lieu-du-an`
- `vibekit-phat-trien-story`
- `vibekit-tao-kien-truc`

## Liên Kết Skill (Mesh)

**Ghi ra (artifact tạo ra):**
- `project-context.md`
- Sau khi tạo, cập nhật `_vibekitvn/project-state.yaml` (artifacts + completed_skills + decisions).

<!-- vbk-wm: 717a6f0475080977 · b1b8081e -->
