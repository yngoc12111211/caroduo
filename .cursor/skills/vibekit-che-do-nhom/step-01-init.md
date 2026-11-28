# Bước 1: Init Party Mode

## Mục Tiêu

Parse args, nạp agent-manifest, hiển thị danh sách agent, chào hỏi.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 Subagent mode: KHÔNG TỰ tạo phản hồi cho agent – đó là điểm chính.
- 📋 Solo mode: thông báo công khai để user biết tất cả từ 1 LLM.

## Trình Tự Hành Động

### 1. Parse args

**`--model <model>`:** ép subagent dùng model nhất định (vd `haiku` cho ngắn, `opus` cho phức tạp).
**`--solo`:** chạy không subagent.

### 2. Load config

`{user_name}`, `{communication_language}`.
Đọc `{project-root}/_vibekitvn/_config/agent-manifest.csv`.
Build danh sách agent với displayName, title, icon, role, identity, communicationStyle, principles.

### 3. Load project-context

Tìm `**/project-context.md` nếu có. Pass vào background context cho mọi agent.

### 4. Chào hỏi

Giới thiệu party mode (note rõ subagent hay solo).
Hiển thị tất cả agent khả dụng (icon + name + 1-line role).
Hỏi user muốn thảo luận gì.

## Tiêu Chí Hoàn Tất Bước

- [ ] Manifest nạp + danh sách agent hiển thị + user input.

<!-- vbk-wm: 717a6f0475080977 · 19fd9588 -->
