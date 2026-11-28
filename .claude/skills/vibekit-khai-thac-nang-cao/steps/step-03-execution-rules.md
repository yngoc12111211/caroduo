# Bước 3: Hướng Dẫn Thực Thi

## Mục Tiêu

Quy tắc khi áp method – persona, lặp, bảo toàn, gắn liên quan.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 Mỗi method áp lên VERSION HIỆN TẠI (đã nâng cấp), không phải version gốc.
- 🛑 Theo dõi toàn bộ cải tiến để có thể rollback nếu cần.

## Trình Tự Hành Động

### 1. Áp method

Dùng description trong CSV để hiểu method.
Tuân theo output_pattern (vd 'paths → evaluation → selection') như khung linh hoạt – không ép rigid.
Tùy chỉnh độ phức tạp theo nội dung (đơn giản → tinh vi).
Sáng tạo theo ngữ cảnh nhưng giữ nhất quán pattern.

### 2. Persona handling

Method có 1 persona (vd Socratic, Critic): nêu rõ góc nhìn.
Method nhiều persona (vd Stakeholder Round Table, Red Team vs Blue Team): nếu party mode active, dùng tên member từ agent-manifest; nếu không, generic role.

### 3. Liên quan & gắn nội dung

Mỗi method phải gắn với section hiện tại (không discuss abstract).
Nếu skill caller chỉ định section khác: theo chỉ dẫn caller.

### 4. Lặp & bảo toàn

Mỗi method xây trên cải tiến trước đó.
Track applied_methods + diffs để hiển thị evolution nếu user hỏi.
Nếu user 'n' với đề xuất: KHÔNG đưa vào applied_methods.

### 5. Output focus

Tập trung insight có thể hành động (actionable).
Tránh philosophical detour không dẫn đến cải thiện.

## Cập Nhật Frontmatter Artifact

- Không update.

## Tiêu Chí Hoàn Tất Bước

- [ ] Method áp đúng pattern + persona + liên quan section.
- [ ] applied_methods log đầy đủ.

<!-- vbk-wm: 717a6f0475080977 · 339e296b -->
