# Bước 4: Phân Loại Issues

## Mục Tiêu

Mỗi finding gán nhãn ⚠️ Critical / ⚡ Important / 💡 Polish.

## Quy Tắc Thực Thi Bắt Buộc

- ⚠️ Critical = chặn launch (vi phạm WCAG, message không hiểu, brand sai).
- ⚡ Important = sửa trước v1 (hierarchy lệch, edge case fail, contrast 3:1).
- 💡 Polish = nice-to-have (micro-spacing, hover state đẹp hơn, font tinh tế hơn).

## Trình Tự Hành Động

### 1. Quét findings từ scorecard

Mọi điểm sub-criterion ≤4 → ít nhất Important. Sub ≤2 → Critical.
Edge case (chiều 5) fail → tự động Important hoặc Critical.

### 2. Sort theo độ ưu tiên

List ⚠️ trước, ⚡ giữa, 💡 cuối. Trong cùng nhóm sort theo effort thấp lên cao.

### 3. Nén lặp lại

Cùng 1 issue lặp ở nhiều vị trí → gộp thành 1 finding duy nhất, list location array.

## Tiêu Chí Hoàn Tất Bước

- [ ] Mọi finding có nhãn.
- [ ] Đã dedupe.

<!-- vbk-wm: 717a6f0475080977 · cba82531 -->
