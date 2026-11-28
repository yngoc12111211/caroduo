# Bước 2: Trình Bày Lựa Chọn & Xử Lý Phản Hồi

## Mục Tiêu

Hiển thị menu 1-5/r/a/x, xử lý phản hồi user, áp method, hỏi duyệt, loop.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 CHỈ áp thay đổi khi user 'y'.
- 🛑 LUÔN hiển thị lại menu sau mỗi lần áp.

## Trình Tự Hành Động

### 1. Format menu

```
**Advanced Elicitation Options**
_If party mode is active, agents will join in._
Choose a number (1-5), [r] to Reshuffle, [a] List All, or [x] to Proceed:

1. {method_name_1}
2. {method_name_2}
3. {method_name_3}
4. {method_name_4}
5. {method_name_5}
r. Reshuffle the list with 5 new options
a. List all methods with descriptions
x. Proceed / No Further Actions
```

### 2. Xử lý '1-5' (chọn method)

Áp method theo description trong CSV.
Điều chỉnh độ phức tạp output theo context.
Hiển thị bản nâng cấp + giải thích method đã phát hiện/cải thiện điều gì.
Hỏi: 'Bạn có muốn áp thay đổi vào tài liệu? (y/n/other)' → DỪNG chờ.
Nếu 'y': áp + lưu vào current_section_content + thêm vào applied_methods.
Nếu 'n': bỏ qua đề xuất.
Nếu khác: cố làm theo chỉ dẫn user.
Hiển thị lại menu 1-5/r/a/x để loop.

### 3. Xử lý 'r' (reshuffle)

Chọn random 5 method khác từ methods.csv.
Cố gắng đa dạng category.
Vị trí 1-2 nên là method có khả năng hữu ích cao nhất với context.
Hiển thị menu mới.

### 4. Xử lý 'a' (list all)

Liệt kê tất cả method dưới dạng table gọn (num, name, category, description ngắn).
Cho user chọn theo num hoặc tên.
Áp method theo Trường hợp 1-5.

### 5. Xử lý 'x' (proceed)

Hoàn tất khai thác.
Trả lại current_section_content cho skill gọi (indirect mode) hoặc hiển thị final cho user (direct mode).
Liệt kê applied_methods để truy vết.

### 6. Xử lý phản hồi trực tiếp

User trả lời text thay vì số: cố apply trực tiếp vào current_section_content rồi loop menu.

### 7. Xử lý nhiều số

User gõ '1,3,5': áp tuần tự 3 method, mỗi cái xây trên kết quả trước, sau đó loop menu.

## Cập Nhật Frontmatter Artifact

- Không update file.

## Tiêu Chí Hoàn Tất Bước

- [ ] User chọn 'x'.
- [ ] Có current_section_content cuối cùng.
- [ ] Có applied_methods log.

<!-- vbk-wm: 717a6f0475080977 · 135ed4d1 -->
