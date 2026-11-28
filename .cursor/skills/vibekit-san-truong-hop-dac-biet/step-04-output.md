# Bước 4: Output JSON Array

## Mục Tiêu

Format theo spec exact – CHỈ JSON array, không markdown wrap.

## Quy Tắc Thực Thi Bắt Buộc

- 📄 Output phải có frontmatter đầy đủ + đường dẫn lưu chính xác.
- ✅ Mọi field trong template phải được điền hoặc đánh dấu N/A có lý do – không bỏ trống lặng lẽ.
- 🛑 Nếu thiếu input bắt buộc cho artifact, dừng và yêu cầu user bổ sung trước khi viết.

## Ranh Giới Ngữ Cảnh

- Không gộp nhiều artifact vào một file trừ khi schema đã khai báo gộp.
- Step này không thay đổi runtime state, chỉ ghi file ra đĩa.

## Trình Tự Hành Động

### 1. Format

```json
[{
  "location": "file:start-end (or file:line, or file:hunk)",
  "trigger_condition": "one-line desc (max 15 words)",
  "guard_snippet": "single-line escaped string – minimal code sketch closes gap",
  "potential_consequence": "what could go wrong (max 15 words)"
}]
```

### 2. Quy tắc

Empty array `[]` valid khi không có gap.
KHÔNG markdown wrap.
KHÔNG explanation, prose, filler.
guard_snippet single-line escaped (no raw newline, no unescaped quote).

## Tiêu Chí Hoàn Tất Bước

- [ ] Valid JSON array output.
- [ ] User đã được thông báo đường dẫn artifact + cấu trúc nội dung.
- [ ] File đã ghi tại đường dẫn đúng + có frontmatter đủ field.

<!-- vbk-wm: 717a6f0475080977 · 72706f8f -->
