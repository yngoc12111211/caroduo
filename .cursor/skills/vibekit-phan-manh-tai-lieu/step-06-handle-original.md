# Bước 6: Handle Original Document

## Mục Tiêu

Hỏi user: delete / archive / keep tài liệu gốc.

## Quy Tắc Thực Thi Bắt Buộc

- 📋 Giữ cả gốc + shard mất ý nghĩa sharding + dễ nhầm lẫn.

## Trình Tự Hành Động

### 1. Trình bày 3 option

**`[d]`** Delete (khuyến nghị – luôn rebuild được từ shard).
**`[m]`** Move to archive.
**`[k]`** Keep (KHÔNG khuyến nghị – đi ngược mục đích sharding).

> Lựa chọn (d/m/k)?

**DỪNG — đợi phản hồi người dùng trước khi tiếp tục.**

### 2. If d (delete)

Xoá source file.
Confirm: 'Đã xoá: [path].'
Note: rebuild được bằng cách concat shards theo thứ tự.

### 3. If m (move)

Default archive: cùng folder + subfolder `archive/`. Vd `/path/architecture.md` → `/path/archive/architecture.md`.
Hỏi `[y]` confirm hoặc custom path.
Tạo archive folder nếu chưa có.
Move file → confirm.

### 4. If k (keep)

Cảnh báo:
  • Discover_inputs có thể nạp nhầm version.
  • Edit ở 1 bản không reflect bên kia.
  • Nội dung trùng lặp tốn dung lượng.
  • Đề xuất delete/archive sau.
Confirm: 'Giữ nguyên gốc: [path].'

## Tiêu Chí Hoàn Tất Bước

- [ ] User đã chọn + action thực thi.

<!-- vbk-wm: 717a6f0475080977 · a17c0c9c -->
