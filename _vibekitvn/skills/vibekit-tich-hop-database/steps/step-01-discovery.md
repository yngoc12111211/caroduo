# Bước 1: Discovery Entities & Relationships

## Mục Tiêu

Hiểu app cần lưu gì TRƯỚC KHI viết schema. Hỏi user về luồng nghiệp vụ, vẽ ERD text liệt kê entities + relationships + cardinality. Sai ở stage này = sai cả dự án DB.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 KHÔNG nhảy thẳng vào CREATE TABLE khi chưa hiểu nghiệp vụ.
- 🛑 KHÔNG copy schema từ tutorial mạng – mỗi app có nhu cầu khác nhau.
- 📂 Đọc code FE/UI hiện có (nếu có) để suy ra entities từ component (vd `<UserCard>`, `<PostList>` → User, Post).

## Trình Tự Hành Động

### 1. Hỏi 4 câu nghiệp vụ

1. App này lưu thông tin về cái gì? (entity chính)
2. Mối quan hệ giữa các entity? (1-1, 1-n, n-n)
3. User flow chính là gì? (đăng ký → tạo post → comment / mua hàng → thanh toán...)
4. Có cần realtime không? Có cần audit log không? Có cần soft-delete không?

### 2. Đọc code FE để gợi ý

Quét `src/components`, `src/pages`, `src/types` (nếu TypeScript).
Tìm interface/type → entity gợi ý. Vd `interface User { id, email, name }` → bảng `users`.
Tìm component list → relationship gợi ý. Vd `<PostList userId={x}>` → User 1-n Post.

### 3. Vẽ ERD text

Liệt kê entities + field từng entity.
Vẽ mũi tên relationship + cardinality.
Vd:

```text
User (id, email, name, created_at)
  ↓ 1-n
Post (id, user_id FK→User, title, body, published, created_at)
  ↓ 1-n
Comment (id, post_id FK→Post, user_id FK→User, body, created_at)
```

### 4. Confirm với user

Show ERD, hỏi: 'ERD này đúng nhu cầu chưa? Cần thêm/bớt entity nào?'
DỪNG, đợi user confirm.

### 5. Note edge case

Soft delete (cột `deleted_at` thay vì DELETE thật)?
Multi-tenancy (cột `organization_id` mọi bảng)?
Audit log (bảng `audit_log` riêng track mọi thay đổi)?
I18n (cột text dạng JSON `{ en, vi }`)?

## Cập Nhật Frontmatter Artifact

- Tạo file `{output_folder}/database/<project>/schema.md` với section 'Discovery': danh sách entity, ERD text, edge case đã chọn.

## Tiêu Chí Hoàn Tất Bước

- [ ] Đã có ERD text với entities + relationships + cardinality.
- [ ] User đã confirm ERD.
- [ ] Đã ghi edge case vào schema.md.

## Bước Tiếp Theo

Tải `steps/step-02-choose-provider.md`.

<!-- vbk-wm: 717a6f0475080977 · bfd56b89 -->
