# Bước 5: Migration Ban Đầu

## Mục Tiêu

Apply schema từ stage 4 lên DB qua migration tool tương ứng provider. Mỗi migration là 1 file riêng có timestamp, không sửa migration đã chạy.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 KHÔNG chạy migration trên production khi chưa test ở dev/staging.
- 🛑 KHÔNG sửa migration đã chạy – nếu sai, tạo migration mới fix.
- 🛑 BACKUP trước migration phá huỷ (DROP COLUMN, DROP TABLE, ALTER TYPE).

## Trình Tự Hành Động

### 1. Migration với Supabase CLI

Cài: `npm i -D supabase`.
Init: `supabase init` → tạo `supabase/` folder.
Link: `supabase link --project-ref <ref>` (lấy ref từ dashboard URL).
Tạo migration: `supabase migration new init_schema` → tạo file SQL trống.
Paste SQL CREATE TABLE từ stage 4 vào file.
Test local: `supabase db reset` (start local Postgres, apply migration).
Push lên cloud: `supabase db push`.

### 2. Migration với Drizzle (mode neon/turso)

Cài: `npm i drizzle-orm` + `npm i -D drizzle-kit`.
Tạo `drizzle/schema.ts` định nghĩa table bằng TS.
Tạo `drizzle.config.ts` config DATABASE_URL từ env.
Generate migration: `npx drizzle-kit generate` → tạo file SQL trong `drizzle/`.
Apply: `npx drizzle-kit migrate` (hoặc tự viết script chạy migration).

### 3. Migration với Firebase

Firestore không có migration SQL – schema lỏng.
Tạo Security Rules ở file `firestore.rules`.
Deploy rules: `firebase deploy --only firestore:rules`.
Tạo composite index nếu cần: `firebase deploy --only firestore:indexes` (file `firestore.indexes.json`).

### 4. Verify migration

Mở dashboard provider → Database/Tables → confirm bảng đã tạo + đúng schema.
Chạy SELECT thử trên 1 bảng để confirm structure.
Confirm index đã được tạo (Postgres: `\d <table>` trong psql, hoặc dashboard).

### 5. Ghi migrations.md

Tạo `migrations.md` ở `{output_folder}/database/<project>/`.
Liệt kê migration đã chạy: timestamp, file name, mô tả ngắn, môi trường đã apply (dev/staging/prod).
Section 'Rollback': nếu cần revert thì làm gì (thường: viết migration ngược, không downgrade).

## Cập Nhật Frontmatter Artifact

- Tạo `migrations.md` với log migration đầu tiên.
- Cập nhật `schema.md` section 'Migration status': đã apply, môi trường nào, timestamp.

## Tiêu Chí Hoàn Tất Bước

- [ ] Schema đã apply lên DB cloud.
- [ ] Bảng/index hiển thị đúng trên dashboard.
- [ ] File migration đã commit Git.
- [ ] migrations.md đã tạo.

## Bước Tiếp Theo

Tải `steps/step-06-seed-data.md`.

<!-- vbk-wm: 717a6f0475080977 · 9cf98c83 -->
