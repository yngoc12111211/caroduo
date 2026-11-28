# Bước 3: Setup Project + Connection

## Mục Tiêu

Tạo DB project trên provider chọn, lấy connection credentials, để user tự paste vào `.env` local, install SDK/driver tương ứng, verify kết nối.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 Connection string + service role key user TỰ paste vào `.env` – AI KHÔNG đọc/ghi giá trị.
- 🛑 BẮT BUỘC `.env` trong `.gitignore` trước khi paste credential.
- 📂 Tạo `.env.example` template để teammate biết cần khai biến gì.

## Trình Tự Hành Động

### 1. Tạo project trên provider (mode supabase)

Vào supabase.com → New Project → đặt name = `{project_name}`, chọn region gần VN nhất (Singapore).
Đợi 1-2 phút provision.
Settings → API → user tự copy Project URL, anon key, service_role key rồi paste vào `.env`.
Settings → Database → user tự copy connection string (URI mode) rồi paste vào `.env`.

### 2. Tạo project trên provider (mode neon)

Vào console.neon.tech → New Project → name + region Singapore.
Dashboard → Connection Details → user tự copy DATABASE_URL (pooled connection) rồi paste vào `.env`.
Tạo branch `dev` riêng nếu muốn DB nhánh cho dev.

### 3. Tạo project trên provider (mode firebase)

Vào console.firebase.google.com → Add project → name.
Build → Firestore Database → Create database → chọn region (asia-southeast1) → start in production mode.
Project Settings → Service Accounts → user tự generate private key cho Admin SDK và paste vào `.env`.
Project Settings → General → Web app → user tự copy firebaseConfig (cho client SDK).

### 4. Tạo project trên provider (mode turso)

Cài Turso CLI: ưu tiên Homebrew hoặc hướng dẫn chính thức. Nếu dùng `curl -sSfL https://get.tur.so/install.sh | bash`, phải hiển thị command cho user xác nhận trước vì đây là pipe-to-shell.
Login: `turso auth signup` hoặc `turso auth login`.
Tạo DB: `turso db create {project_name} --location sin` (Singapore).
Lấy URL: `turso db show {project_name} --url`.
Tạo token: `turso db tokens create {project_name}`.

### 5. Update .gitignore + tạo .env.example

Verify `.gitignore` có `.env*` (trừ `.env.example`).
Tạo `.env.example` với tên biến (giá trị để trống hoặc placeholder):

```bash
# .env.example (KHÔNG có giá trị thật)
# Supabase
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
# Neon
DATABASE_URL=
# Firebase
FIREBASE_PROJECT_ID=
FIREBASE_CLIENT_EMAIL=
FIREBASE_PRIVATE_KEY=
# Turso
TURSO_DATABASE_URL=
TURSO_AUTH_TOKEN=
```

### 6. Install SDK

Supabase: `npm i @supabase/supabase-js`.
Neon: `npm i pg @types/pg` hoặc ORM (`npm i drizzle-orm postgres`).
Firebase: `npm i firebase firebase-admin`.
Turso: `npm i @libsql/client` hoặc `npm i drizzle-orm @libsql/client`.

### 7. Verify kết nối

Tạo file test `scripts/db-ping.ts` query đơn giản (vd `SELECT 1` hoặc list collection).
Chạy → confirm kết nối thành công.
Nếu fail: check `.env` đã load chưa, network có chặn không, credentials đúng không.

## Cập Nhật Frontmatter Artifact

- Cập nhật `schema.md` section 'Connection': provider, region, plan, env vars list (tên), SDK version, ping test status.
- Tạo `.env.example` ở project root.

## Tiêu Chí Hoàn Tất Bước

- [ ] DB project đã tạo trên provider.
- [ ] `.env` có đủ credentials (giá trị thật, không commit).
- [ ] `.env.example` đã tạo (chỉ tên biến).
- [ ] SDK đã install + ping test pass.

## Bước Tiếp Theo

Tải `steps/step-04-schema-design.md`.

<!-- vbk-wm: 717a6f0475080977 · 3b3e17a7 -->
