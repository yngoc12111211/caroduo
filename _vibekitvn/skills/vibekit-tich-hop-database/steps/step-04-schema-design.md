# Bước 4: Schema Design

## Mục Tiêu

Viết schema chi tiết cho từng entity từ ERD stage 1: column type, NOT NULL, UNIQUE, DEFAULT, CHECK constraint, index, foreign key. Output đầy đủ vào `schema.md` để team review trước khi migration.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 BẮT BUỘC primary key cho mọi bảng (UUID hoặc bigint identity).
- 🛑 BẮT BUỘC `created_at` + `updated_at` cho bảng có entity sống lâu (user, post, order...).
- 🛑 Mỗi foreign key BẮT BUỘC có index (postgres không tự tạo).
- ⚠️ Cảnh báo nếu user định lưu password plain – đề xuất dùng auth provider thay vì tự hash.

## Trình Tự Hành Động

### 1. Chọn primary key style

UUID (`uuid_generate_v4()`): an toàn, không lộ thứ tự tạo, dài hơn (16 byte).
Bigint identity (1, 2, 3...): ngắn, query nhanh, nhưng lộ thứ tự + có thể bị enumerate.
Beginner: dùng UUID cho ID nội bộ, bigint cho ID hiển thị (vd order_number).

### 2. Chọn column type chuẩn (Postgres)

Text: `text` (không giới hạn) thay vì `varchar(n)` – Postgres không khác về performance.
Số nguyên: `integer` (4 byte, ±2 tỷ), `bigint` (8 byte, lớn hơn).
Số thực: `numeric(p, s)` cho tiền tệ (chính xác), `double precision` cho data khoa học.
Boolean: `boolean`.
Time: `timestamptz` (always with timezone) – không bao giờ dùng `timestamp` không tz.
JSON: `jsonb` (binary, indexable) thay vì `json`.
Enum: `text CHECK (status IN ('draft','published'))` – flexible hơn type ENUM thật.

### 3. Chọn collection field type (Firestore)

string, number, boolean, timestamp, geopoint, reference, array, map.
KHÔNG có schema enforcement – cần validate ở app + Security Rules.
Tránh nested array sâu > 1 level (khó query).

### 4. Index strategy

Index trên: cột FK, cột filter thường xuyên (email, status, user_id), cột sort (created_at).
Compound index khi query luôn filter 2+ cột cùng lúc (vd `(user_id, created_at DESC)`).
KHÔNG over-index – mỗi index làm chậm INSERT/UPDATE.

### 5. Constraint quan trọng

UNIQUE: email user, slug post, username.
NOT NULL: cột bắt buộc (email, name).
CHECK: validate value range (vd `age >= 0`, `status IN (...)`).
Foreign key với ON DELETE: CASCADE (xoá kéo theo) hoặc SET NULL (giữ row, set null) hoặc RESTRICT (chặn xoá).

### 6. Viết SQL CREATE TABLE

Viết 1 file SQL/bảng cho dễ review.
Vd users table:

```sql
CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text UNIQUE NOT NULL,
  name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX users_email_idx ON users(email);
```

### 7. Ghi schema.md đầy đủ

Mỗi bảng: ERD text, SQL CREATE TABLE, giải thích từng cột bằng tiếng Việt, lý do index.
Section cuối: Constraints + relationships overview.

## Cập Nhật Frontmatter Artifact

- Cập nhật `schema.md` section 'Schema Design': SQL đầy đủ + giải thích + index strategy + constraint.

## Tiêu Chí Hoàn Tất Bước

- [ ] Mỗi entity có CREATE TABLE/collection definition.
- [ ] Tất cả FK có index.
- [ ] PK + timestamp + constraint đầy đủ.
- [ ] schema.md đã update.

## Bước Tiếp Theo

Tải `steps/step-05-migration.md`.

<!-- vbk-wm: 717a6f0475080977 · 1cdcc367 -->
