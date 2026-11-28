# Bước 3: Setup Project + OAuth Credentials

## Mục Tiêu

Tạo app trên provider, setup OAuth Google/GitHub trong dashboard provider + Google Cloud Console / GitHub Developer Settings, để user tự paste credential vào `.env`, install SDK, verify ping.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 OAuth client secret + provider secret key user TỰ paste vào `.env` – AI KHÔNG đọc/ghi giá trị.
- 🛑 BẮT BUỘC redirect URL whitelist trong dashboard provider + OAuth provider – KHÔNG để mở wildcard.
- 📂 Tạo `.env.example` template để teammate biết cần khai biến gì.

## Trình Tự Hành Động

### 1. Tạo app trên provider (mode supabase-auth)

Vào supabase.com project → Authentication → Providers.
Bật Email (mặc định bật) + Google. User tự paste Client ID + Secret từ Google Cloud Console vào dashboard.
Authentication → URL Configuration → Site URL = `http://localhost:3000`, Redirect URLs whitelist domain prod.
Settings → API → copy URL + anon key (đã có nếu đã làm `vibekit-tich-hop-database`).

### 2. Tạo app trên provider (mode clerk)

Vào clerk.com → Create application → name = `{project_name}`.
Chọn sign-in methods: Email + Google + GitHub (hoặc tuỳ chọn từ stage 1).
API Keys → user tự copy Publishable Key + Secret Key rồi paste vào `.env`.
Domains → add localhost + domain prod.
Webhooks (sẽ dùng ở step 6) → tạm để đó.

### 3. Tạo app trên provider (mode firebase-auth)

Console.firebase.google.com → project → Build → Authentication → Get started.
Sign-in method tab → enable Email/Password + Google (chọn project support email) + Phone (nếu cần).
Project Settings → General → Web app → copy firebaseConfig (apiKey, authDomain, projectId...).
Project Settings → Service accounts → user tự generate private key cho admin SDK và paste vào `.env`.

### 4. Tạo app trên provider (mode next-auth)

Không có dashboard – cài thư viện và config trong code.
Tạo OAuth credentials ở Google Cloud Console (OAuth consent + OAuth client ID web).
Authorized redirect URI = `http://localhost:3000/api/auth/callback/google` + URI prod tương ứng.
Tạo GitHub OAuth App ở github.com/settings/developers (callback URL tương tự).
Generate `AUTH_SECRET`: `npx auth secret` hoặc `openssl rand -base64 32`.

### 5. Setup Google OAuth (mọi mode trừ clerk có sẵn UI dashboard)

Vào console.cloud.google.com → tạo project hoặc dùng project có sẵn.
APIs & Services → OAuth consent screen → User type External → fill app name, support email, scope (email + profile + openid).
Credentials → Create Credentials → OAuth client ID → Application type Web.
Authorized JavaScript origins: `http://localhost:3000`, prod domain.
Authorized redirect URIs: callback URL của provider chọn (xem doc provider).
User tự copy Client ID + Client Secret rồi paste vào dashboard provider hoặc `.env`.

### 6. Update .gitignore + tạo .env.example

Verify `.gitignore` có `.env*` (trừ `.env.example`).
Tạo `.env.example` (KHÔNG có giá trị thật):

```bash
# .env.example – auth
# Supabase Auth
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
# Clerk
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=
CLERK_SECRET_KEY=
CLERK_WEBHOOK_SECRET=
# Firebase Auth (client)
NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
NEXT_PUBLIC_FIREBASE_PROJECT_ID=
# Firebase Admin (server)
FIREBASE_PROJECT_ID=
FIREBASE_CLIENT_EMAIL=
FIREBASE_PRIVATE_KEY=
# next-auth (Auth.js v5)
AUTH_SECRET=
AUTH_GOOGLE_ID=
AUTH_GOOGLE_SECRET=
AUTH_GITHUB_ID=
AUTH_GITHUB_SECRET=
```

### 7. Install SDK

Supabase Auth (Next.js): `npm i @supabase/supabase-js @supabase/ssr`.
Clerk (Next.js): `npm i @clerk/nextjs`.
Firebase Auth: `npm i firebase firebase-admin`.
next-auth (App Router): `npm i next-auth@beta @auth/prisma-adapter` (hoặc adapter khác).

### 8. Verify ping

Tạo file test `scripts/auth-ping.ts` gọi 1 API auth đơn giản (vd `supabase.auth.getSession()` hoặc `clerkClient.users.getCount()`).
Chạy → confirm credentials đúng + provider phản hồi.
Nếu fail: check `.env` đã load chưa (`process.env.X`), key có dán đúng dòng không, redirect URL whitelist có trùng không.

## Cập Nhật Frontmatter Artifact

- Cập nhật `providers.md` section 'Setup': provider, plan, OAuth Google/GitHub config (Client ID public ok, Secret KHÔNG paste), redirect URLs whitelist.
- Tạo `.env.example` ở project root.

## Tiêu Chí Hoàn Tất Bước

- [ ] App đã tạo trên provider.
- [ ] OAuth provider (Google/GitHub) đã setup + redirect URL whitelist đúng.
- [ ] `.env` có đủ credentials, `.env.example` có template.
- [ ] SDK đã install + ping test pass.

## Bước Tiếp Theo

Tải `steps/step-04-signup-signin.md`.

<!-- vbk-wm: 717a6f0475080977 · a43820fa -->
