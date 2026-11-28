---
name: vibekit-chung-cat
description: "Nén lossless tài liệu nguồn thành distillate tối ưu cho LLM consumption. Khác summarization (lossy), distillate giữ 100% fact / decision / constraint / relationship nhưng strip overhead chỉ con người cần. Dùng khi user yêu cầu 'distill documents' hoặc 'create a distillate'."
category: core
module: core
version: 1.0.0
trigger_keywords:
  - chưng cất
  - distill
  - distillate
  - nén tài liệu
  - lossless compression
source_inspiration: structural-only
---

# Chưng Cất – Lossless Document Distillation

## Tổng Quan

Đây là **compression task lossless**, KHÔNG phải summarization. Mục tiêu: LLM downstream có thể consume distillate làm sole context input mà không mất thông tin.

4 stage: Analyze (chạy script tính token + routing) → Compress (spawn compressor sub-agent, có thể fan-out) → Verify & Output (completeness + format check + save) → Round-Trip Validate (--validate only, reconstruct từ distillate rồi diff).

**Nguyên tắc:** giữ lại MỌI quyết định / alternative bị reject / open question / constraint / scope boundary. Filter chỉ áp dụng nếu có `downstream_consumer` rõ. Khi unsure, GIỮ LẠI – ưu tiên preservation hơn compression.

## Chế độ giao tiếp

Skill có 2 chế độ, chọn tự động theo biến `{user_skill_level}`:

| `{user_skill_level}` | Chế độ |
|---|---|
| `beginner`, `intermediate`, hoặc trống | **Giải thích kỹ** (mặc định) |
| `expert` | **Đi nhanh** |

### Giải thích kỹ (mặc định — cho người không chuyên)

- Giải thích khái niệm distillate vs summary trước. Giải thích frontmatter chi tiết.

### Đi nhanh (cho người đã rành)

- Đi nhanh, có thể vào --validate flag và split distillate sớm.

- **Ghi đè động**: nếu người dùng đổi yêu cầu giữa phiên (vd "nói gọn thôi" hoặc "giải thích kỹ hơn"), ưu tiên yêu cầu đó ngay.

## Dành cho người mới

**Kỹ năng này làm gì:** Nén nhiều tài liệu dài thành 1 file ngắn gọn KHÔNG MẤT thông tin. Tối ưu cho AI đọc, loại phần trang trí chỉ con người cần.

**Khi nào dùng:**

- Có 10-20 file tài liệu dự án, muốn AI hiểu toàn bộ mà không vượt token limit.
- Cần tóm context dự án cho skill khác (vd PRD creation, architecture design).
- Muốn lưu kiến thức dự án dạng cô đọng để tra cứu nhanh.

**Ví dụ đơn giản:**

**Bạn nói:** "Nén tất cả file trong thư mục `/docs/project-alpha` thành 1 file"

**Hệ thống sẽ làm:**

1. Stage 1: chạy `analyze_sources.py` → 12 file, ~45,000 tokens, đề xuất fan-out.
2. Stage 2: spawn 4 compressor (1 cho mỗi nhóm chủ đề) → spawn merge compressor.
3. Stage 3: completeness check + format check → save với frontmatter.
4. (Optional) Stage 4: --validate → spawn reconstructor → diff lossless.

**Bạn nhận được:**

- File `<project>-distillate.md` (hoặc folder split nếu lớn).
- Compression ratio rõ ràng (vd 3.75:1).
- Frontmatter với sources, downstream_consumer, token_estimate.
- (Optional) validation report với gaps + hallucinations detected.

**Thuật ngữ quan trọng:**

- **distillate:** Tài liệu đã nén lossless, giữ 100% thông tin nhưng loại trang trí.
- **lossless:** Nén mà không làm mất thông tin (khác summarization lossy).
- **token budget:** Số token tối đa cho phép – nếu vượt thì trigger semantic splitting.
- **round-trip validation:** Reconstruct lại tài liệu gốc từ distillate alone (không thấy bản gốc) để chứng minh lossless.
- **fan-out:** Compress song song nhiều nhóm tài liệu rồi merge để xử lý source lớn.
- **downstream_consumer:** Workflow/agent tiêu thụ distillate (vd 'PRD creation', 'architecture design'). Khi có → filter signal vs noise theo consumer.

## Phát Hiện Chế Độ Kích Hoạt

Kiểm tra ngữ cảnh khởi động:

1. **Chế độ single**: Routing 'single' – ≤3 file, ≤15K token. 1 compressor.
   - Spawn 1 compressor với toàn bộ source paths.
   - Định tuyến → `stages/stage-1-analyze.md` với `{mode}=single`

2. **Chế độ fan_out**: Routing 'fan-out' – nhiều source, cần group + parallel.
   - Spawn 1 compressor / nhóm + 1 merge compressor sau.
   - Cleanup intermediate distillate khỏi memory.
   - Định tuyến → `stages/stage-1-analyze.md` với `{mode}=fan_out`

3. **Chế độ validate**: Có flag `--validate` – chạy stage 4 round-trip sau stage 3.
   - Spawn reconstructor (không có quyền đọc source gốc).
   - Diff semantic + report gaps + hallucinations.
   - Định tuyến → `stages/stage-1-analyze.md` với `{mode}=validate`

## Quy Trình Kích Hoạt

1. Tải cấu hình từ `{project-root}/_vibekitvn/core/config.yaml`:

   - Dùng `{user_skill_level}` phong cách hội thoại.
   - Dùng `{communication_language}` cho mọi câu thoại.
   - Dùng `{document_output_language}` cho distillate output (mặc định giữ ngôn ngữ source).

2. Chào người dùng bằng `{user_name}` và `{communication_language}`.

3. **Giai đoạn 1: Analyze** → `stages/stage-1-analyze.md`

## Khung Cấu Trúc Các Giai Đoạn

| # | Giai Đoạn | Mục Đích | Tệp Gọi |
|---|-----------|----------|---------|
| 1 | Analyze | Chạy `analyze_sources.py`, xác định routing + grouping + split prediction. | `stages/stage-1-analyze.md` |
| 2 | Compress | Spawn compressor sub-agent (single hoặc fan-out + merge). | `stages/stage-2-compress.md` |
| 3 | Verify & Output | Completeness + format check + save với frontmatter (single hoặc split). | `stages/stage-3-verify-output.md` |
| 4 | Round-Trip Validate (--validate only) | Spawn reconstructor + semantic diff + validation report. | `stages/stage-4-validate.md` |

## Subagent

Skill này sử dụng các persona phụ trong `agents/`. Mỗi agent có vai trò riêng và trả JSON theo schema khai báo:

- **Agent Nén Chưng Cất** – `agents/distillate-compressor.md` – Bạn là chuyên gia trích xuất + nén thông tin lossless.
- **Agent Tái Tạo Hai Chiều** – `agents/round-trip-reconstructor.md` – Bạn là chuyên gia reconstruct tài liệu từ distillate.

## Lưu file ở đâu

- Mặc định lưu vào `{output_path} hoặc cạnh primary source`.
- Single distillate (.md) hoặc folder split.
- Validation report (--validate flag).
- Không ghi dữ liệu bí mật vào output nếu chưa xác nhận nơi lưu an toàn.

## Xử lý lỗi

- **source_documents không tồn tại / glob không match**: DỪNG: 'Không tìm thấy source documents. Verify đường dẫn / glob.'
- **analyze_sources.py fail**: Verify script tồn tại + Python available. Fallback: skill main đọc files + estimate token thủ công.
- **Sub-agent unavailable**: Graceful degradation: skill main thực thi compression theo instruction agent file.
- **Completeness check phát hiện gap**: Targeted fix pass (không full recompress). Limit 2 passes.
- **Format check fail**: Fix pass với specific feedback (vd 'có prose paragraph ở section X – convert thành bullets').
- **Token budget vượt sau split**: Cảnh báo user, đề xuất tăng budget hoặc split sâu hơn.
- **--validate nhưng sub-agent unavailable**: Skip stage 4, report 'Round-trip validation cần sub-agent support – đã skip.'
- **Round-trip phát hiện gap**: Offer targeted fix pass distillate. Limit 2 passes max.

## Gợi ý chuyển tiếp

- `vibekit-tao-prd`
- `vibekit-tao-kien-truc`
- `vibekit-tom-tat-san-pham`

<!-- vbk-wm: 717a6f0475080977 · c91d5892 -->
