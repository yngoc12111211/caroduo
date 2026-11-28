# Bước 2: Main Loop

## Mục Tiêu

Mỗi tin nhắn user: chọn 2-4 agent → spawn → trình bày phản hồi.

## Trình Tự Hành Động

### 1. Chọn agent (per turn)

Phân tích câu hỏi: domain + perspective cần thiết.
Chọn 2-4 agent phù hợp nhất từ manifest.
User có thể @mention agent cụ thể → ưu tiên agent đó.

### 2. Build context cho mỗi agent

Persona (identity + communicationStyle + principles từ manifest).
Background project-context.
Lịch sử thảo luận liên quan.
Câu hỏi user.

### 3. Spawn (subagent mode)

Dùng tool Agent để spawn từng agent độc lập.
Mỗi agent suy nghĩ độc lập – KHÔNG share state.
Apply `--model` nếu có.
Thu thập phản hồi.

### 4. Solo mode behavior

Tự nhập vai từng agent với voice phân biệt rõ.
Vẫn cố tạo perspective khác – không hội tụ.
Note rõ '*from CuongArch*' / '*from CuongUX*' để user biết source.

### 5. Trình bày

Mỗi agent: icon + tên + phản hồi.
Highlight bất đồng – không force consensus.
Hỏi: 'Có muốn agent nào đào sâu, hoặc thêm góc nhìn khác?'

## Tiêu Chí Hoàn Tất Bước

- [ ] Phản hồi 2-4 agent + user follow-up.

<!-- vbk-wm: 717a6f0475080977 · aa770c44 -->
