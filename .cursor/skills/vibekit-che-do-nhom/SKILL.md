---
name: vibekit-che-do-nhom
description: "Điều phối thảo luận bàn tròn nơi các VIBEKIT agent tham gia như SUBAGENT thực sự (mỗi cái suy nghĩ độc lập qua tool spawn). Người điều phối chọn giọng + xây context + spawn agent + trình bày phản hồi. Mode `--solo` thì một LLM nhập vai tất cả."
category: core
module: core
version: 1.0.0
trigger_keywords:
  - party mode
  - chế độ nhóm
  - multi-agent
  - bàn tròn
  - thảo luận nhóm
source_inspiration: structural-only
---

# Chế Độ Nhóm – Party Mode

## Tổng Quan

Mỗi agent là 1 SUBAGENT thực với suy nghĩ độc lập – tránh hội tụ ý kiến giả tạo.

User điều phối: chọn agent, xây context, spawn, trình bày phản hồi.

Mode mặc định = subagent. Mode `--solo` = 1 LLM nhập vai tất cả (nhanh hơn nhưng kém đa dạng).

## Chế độ giao tiếp

Skill có 2 chế độ, chọn tự động theo biến `{user_skill_level}`:

| `{user_skill_level}` | Chế độ |
|---|---|
| `beginner`, `intermediate`, hoặc trống | **Giải thích kỹ** (mặc định) |
| `expert` | **Đi nhanh** |

### Giải thích kỹ (mặc định — cho người không chuyên)

- Giải thích subagent vs solo + tại sao đa dạng quan trọng.

### Đi nhanh (cho người đã rành)

- Thẳng vào configuration + agent selection.

- **Ghi đè động**: nếu người dùng đổi yêu cầu giữa phiên (vd "nói gọn thôi" hoặc "giải thích kỹ hơn"), ưu tiên yêu cầu đó ngay.

## Dành cho người mới

**Kỹ năng này làm gì:** Cho phép thảo luận với nhiều AI agent chuyên môn khác nhau cùng lúc – mỗi agent là 'bộ óc' độc lập với góc nhìn riêng.

**Khi nào dùng:**

- Cần nhiều góc nhìn cho vấn đề phức tạp.
- Muốn chuyên gia khác lĩnh vực tranh luận + bổ sung.
- Thiết kế hệ thống cần ý kiến nhiều vai trò.

**Ví dụ đơn giản:**

**Bạn nói:** "Party mode cho kiến trúc app chat realtime 100k user"

**Hệ thống sẽ làm:**

1. User đặt câu hỏi.
2. Hệ thống chọn 2-4 agent phù hợp.
3. Mỗi agent spawn độc lập + trả lời.
4. User đọc + hỏi tiếp (có thể @mention agent cụ thể).

**Bạn nhận được:**

- Nhiều góc nhìn từ nhiều chuyên gia.
- Agent có thể không đồng ý – đó là tốt.
- Có thể hỏi tiếp specific agent: 'CuongArch, bạn nghĩ sao về lo ngại của CuongUX?'

**Thuật ngữ quan trọng:**

- **subagent:** AI agent phụ spawn độc lập, có suy nghĩ riêng.
- **spawn:** Tạo tiến trình agent mới.
- **orchestrator:** AI chính điều phối + chọn agent.
- **solo mode:** 1 LLM nhập vai tất cả – nhanh nhưng kém đa dạng.

## Phát Hiện Chế Độ Kích Hoạt

Kiểm tra ngữ cảnh khởi động:

1. **Chế độ subagent**: Mặc định. Mỗi agent spawn riêng.
   - Nạp agent-manifest.
   - Cho user xem available agents.
   - Vòng lặp: user hỏi → orchestrator chọn 2-4 agent → spawn → trình bày.
   - Định tuyến → `step-01-init.md` với `{mode}=subagent`

2. **Chế độ solo**: Flag `--solo` – 1 LLM đóng vai tất cả.
   - Thông báo công khai chế độ solo.
   - Vẫn duy trì voice + perspective phân biệt giữa các agent.
   - Định tuyến → `step-01-init.md` với `{mode}=solo`

## Quy Trình Kích Hoạt

1. Tải cấu hình từ `{project-root}/_vibekitvn/core/config.yaml`:

   - Dùng `{user_name}` thoại.
   - Dùng `{communication_language}` thoại.

2. Chào người dùng bằng `{user_name}` và `{communication_language}`.

3. **Giai đoạn 1: Init** → `step-01-init.md`

## Khung Cấu Trúc Các Giai Đoạn

| # | Giai Đoạn | Mục Đích | Tệp Gọi |
|---|-----------|----------|---------|
| 1 | Init | Parse args + nạp manifest + chào. | `step-01-init.md` |
| 2 | Main Loop | Mỗi tin nhắn user: chọn agent + spawn + trình bày. | `step-02-main-loop.md` |
| 3 | Wrap-up | Tóm tắt thảo luận khi user kết thúc. | `step-03-wrap-up.md` |

## Lưu file ở đâu

- Mặc định lưu vào `in-chat`.
- Tóm tắt thảo luận (optional save)
- Không ghi dữ liệu bí mật vào output nếu chưa xác nhận nơi lưu an toàn.

## Xử lý lỗi

- **agent-manifest.csv không tồn tại**: DỪNG: 'Manifest không tìm thấy. Cài lại module hoặc dùng default agents.'
- **Subagent unavailable**: Auto fallback solo mode + cảnh báo user.
- **Agent không phản hồi (timeout)**: Note 'agent X timeout', tiếp tục với agent còn lại.
- **User mention agent không tồn tại**: Suggest agent gần đúng từ manifest, KHÔNG bịa.
- **Thảo luận đi vòng**: Đề xuất 'Tóm tắt key points + decision' để break loop.

## Gợi ý chuyển tiếp

- `vibekit-khai-thac-nang-cao`
- `vibekit-tao-prd`
- `vibekit-tao-kien-truc`

<!-- vbk-wm: 717a6f0475080977 · adc120bf -->
