# Bước 6: Seed Dữ Liệu Dev/Test

## Mục Tiêu

Tạo seed script sinh dữ liệu giả để dev có thể chạy app với data hiển thị + test query không cần register thật. Seed chỉ cho dev/staging – KHÔNG chạy trên production.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 KHÔNG chạy seed trên production – chỉ dev/staging.
- 🛑 Seed phải idempotent (chạy nhiều lần không tạo duplicate).
- 📂 Dùng faker library để sinh data realistic, không dùng tên test placeholder.

## Trình Tự Hành Động

### 1. Cài faker

`npm i -D @faker-js/faker`.
Set locale 'vi' để có tên/địa chỉ Việt: `faker.locale = 'vi'`.

### 2. Tạo seed script

Tạo `scripts/seed.ts`.
Logic: kiểm tra DB đã có data chưa → nếu có thì skip, nếu chưa thì insert.
Số lượng đủ test: 5-10 user, 10-20 post, 30-50 comment.

```typescript
import { faker } from '@faker-js/faker/locale/vi';
// ... khởi tạo client DB

const userCount = await db.from('users').select('*', { count: 'exact', head: true });
if (userCount.count > 0) { console.log('Already seeded, skip.'); return; }

const users = Array.from({ length: 10 }, () => ({
  email: faker.internet.email(),
  name: faker.person.fullName(),
}));
await db.from('users').insert(users);
```

### 3. Chạy seed

Thêm script `package.json`: `"db:seed": "tsx scripts/seed.ts"`.
Chạy `npm run db:seed`.
Verify dashboard: bảng có data.

### 4. Reset seed (nếu cần)

Tạo `scripts/db-reset.ts` (cho dev): TRUNCATE tất cả bảng + chạy lại seed.
BẮT BUỘC kiểm tra `NODE_ENV !== 'production'` trước khi truncate.

## Cập Nhật Frontmatter Artifact

- Cập nhật `schema.md` section 'Seed': số lượng record/bảng, faker locale, script path.

## Tiêu Chí Hoàn Tất Bước

- [ ] Seed script đã tạo + chạy thành công.
- [ ] DB có data hiển thị.
- [ ] Script idempotent (chạy lần 2 không lỗi).
- [ ] Production guard có sẵn.

## Bước Tiếp Theo

Tải `steps/step-07-query-patterns.md`.

<!-- vbk-wm: 717a6f0475080977 · a6c91fe8 -->
