# Bước 2: Generate Nội Dung

## Mục Tiêu

Sinh project-context tinh gọn 3-5 trang với 5-7 section trọng yếu.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 KHÔNG dài dòng – mỗi câu phải có giá trị.
- 📋 Specific over generic ('Dùng Zod cho validation' > 'Dùng validation library').

## Trình Tự Hành Động

### 1. Section 1: Công Nghệ Stack & Phiên Bản

Bảng: tên, role, version exact.
Note version constraint nếu có (vd 'Node >= 20', 'TypeScript ~5.4').

### 2. Section 2: Quy Tắc Triển Khai Quan Trọng

5-10 rule cụ thể, đánh số + 1 dòng mô tả.
Mỗi rule có ví dụ ngắn nếu cần (✅ vs ❌).

### 3. Section 3: Pattern Áp Dụng

Liệt kê 3-5 pattern dự án dùng (vd 'repository pattern cho data access', 'reducer pattern cho state').
Reference file mẫu nếu có.

### 4. Section 4: Anti-Pattern Cần Tránh

3-5 thứ KHÔNG được làm + lý do.
Vd: 'Không dùng default export – module reference rõ ràng hơn.'

### 5. Section 5: Test Convention

Framework + cấu hình.
Naming (`*.test.ts` / `*.spec.ts`).
Coverage target nếu có.
Mock strategy.

### 6. Section 6: Logging + Error Handling

Logger nào, level convention.
Error class chuẩn.
Cách throw / wrap / propagate.

### 7. Section 7 (optional): Quirks & Gotchas

Thứ KHÔNG hiển nhiên (vd 'time zone phải UTC trong DB', 'field X có constraint Y do regulation').

> Đây là draft project-context. Bạn duyệt từng section hay yêu cầu sửa cụ thể?

**DỪNG — đợi phản hồi người dùng trước khi tiếp tục.**

## Cập Nhật Frontmatter Artifact

- Artifact: `sections_completed: ['discovery', 'generation']`.

## Tiêu Chí Hoàn Tất Bước

- [ ] 5-7 section đầy đủ.
- [ ] Mỗi rule có ví dụ hoặc reference cụ thể.
- [ ] User duyệt content.

<!-- vbk-wm: 717a6f0475080977 · 68c350cb -->
