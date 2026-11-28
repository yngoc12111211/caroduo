---
name: vibekit-tich-hop-auth
description: "Setup authentication production-ready cho project: discovery yêu cầu auth → chọn provider → setup project → sign-up & sign-in flow → session & middleware bảo vệ route → đồng bộ profile vào DB → RBAC roles & permissions → security hardening (rate limit, MFA, audit log). 8 stages, 4 provider option (Supabase Auth, Clerk, Firebase Auth, NextAuth). Dùng khi user nói 'thêm đăng nhập', 'login Google', 'protected route', 'phân quyền user', hoặc 'setup Clerk'."
category: implementation
module: vbk
version: 1.0.0
trigger_keywords:
  - auth
  - tich hop auth
  - tích hợp auth
  - đăng nhập
  - đăng ký
  - login
  - signup
  - signin
  - oauth
  - google login
  - magic link
  - session
  - protected route
  - middleware auth
  - rbac
  - phân quyền
  - role
  - permission
  - clerk
  - supabase auth
  - firebase auth
  - next-auth
  - authjs
source_inspiration: structural-only
---

# Tích Hợp Auth – Setup Đăng Nhập / Đăng Ký An Toàn

## Tổng Quan

Skill này là 'người gác cổng' cho non-tech vibe coder – KHÔNG bao giờ tự hash password thủ công, KHÔNG bao giờ lưu token trong localStorage không có lý do, KHÔNG bao giờ để route nhạy cảm không kiểm tra session. Mọi flow đều được kiểm chứng theo OWASP Auth Cheat Sheet và best practice của provider.

Đầu ra: app có sign-up + sign-in (email/password + OAuth Google/GitHub + magic link tuỳ chọn), session bảo vệ route nhạy cảm qua middleware/SSR check, profile user đồng bộ vào bảng DB tương ứng, hệ thống role + permission cho phép phân quyền tinh vi, và có sẵn rate limit + MFA option + audit log.

**Nguyên tắc:** dùng provider quản lý thay vì tự build (auth là chỗ rất dễ sai – CVE password reset, OAuth redirect, session fixation). Token dùng cookie httpOnly + secure + sameSite. Mọi server action có route guard. Email verification mandatory cho production. Pair tốt với `vibekit-tich-hop-database` để sync profile.

## Chế độ giao tiếp

Skill có 2 chế độ, chọn tự động theo biến `{user_skill_level}`:

| `{user_skill_level}` | Chế độ |
|---|---|
| `beginner`, `intermediate`, hoặc trống | **Giải thích kỹ** (mặc định) |
| `expert` | **Đi nhanh** |

### Giải thích kỹ (mặc định — cho người không chuyên)

- Giải thích thuật ngữ trước khi dùng (session, cookie, JWT, OAuth, OIDC, MFA, RBAC, scope, claim, refresh token). Vẽ flow diagram bằng text trước khi viết code. Hỏi xác nhận trước MỌI action ảnh hưởng tới user thật (xoá user, reset password hàng loạt, đổi role admin).

### Đi nhanh (cho người đã rành)

- Đi nhanh, ít commentary. Output gọn dạng code + JSON config. Có thể skip discovery nếu user paste sẵn requirement. Bật cảnh báo nếu thấy anti-pattern (token in localStorage, password regex yếu, redirect URL whitelist mở, role check ở client side).

- **Ghi đè động**: nếu người dùng đổi yêu cầu giữa phiên (vd "nói gọn thôi" hoặc "giải thích kỹ hơn"), ưu tiên yêu cầu đó ngay.

## Dành cho người mới

**Kỹ năng này làm gì:** Giúp bạn lắp 'cánh cửa đăng nhập' an toàn cho app – nơi user tạo tài khoản, đăng nhập bằng email hoặc Google, và chỉ thấy được dữ liệu của mình. Bạn chỉ cần nói app cần ai đăng nhập được + đăng nhập bằng gì, AI sẽ chọn provider, setup OAuth, viết UI sign-in/sign-up, gắn middleware bảo vệ route, và đồng bộ profile vào database.

**Khi nào dùng:**

- App cần phân biệt user (mỗi user có data riêng, dashboard riêng).
- Cần đăng nhập bằng Google / GitHub / Apple / Magic Link.
- Cần protected route (chỉ user đã login mới vào được `/dashboard`).
- Cần phân quyền (admin/user/editor – mỗi role có UI khác).
- Cần MFA cho user nhạy cảm (admin, finance).
- Đã có DB từ `vibekit-tich-hop-database`, giờ cần auth tầng trên.

**Ví dụ đơn giản:**

**Bạn nói:** "thêm đăng nhập Google + email cho app, dùng Clerk đi"

**Hệ thống sẽ làm:**

1. Hỏi 5 câu nghiệp vụ: ai login? login bằng gì? có verify email? có MFA? có role gì?
2. Đề xuất Clerk vì user nói rõ + Next.js + cần UI prebuilt đẹp.
3. Tạo Clerk app, hướng dẫn user tự lấy publishable key + secret key và tự paste vào `.env.local`.
4. Setup OAuth Google trong Clerk dashboard (paste Google OAuth client ID).
5. Cài `@clerk/nextjs`, wrap layout `<ClerkProvider>`, thêm `<SignIn>`, `<SignUp>` page.
6. Tạo `middleware.ts` bảo vệ `/dashboard/*` với `clerkMiddleware`.
7. Sync user vào bảng `profiles` qua webhook `user.created`.
8. Setup RBAC: metadata `role` (admin/editor/user), helper `requireRole(role)`.
9. Bật rate limit cho `/api/login`, MFA optional, audit log mọi event auth.

**Bạn nhận được:**

- Sign-up + sign-in UI hoạt động, OAuth Google ready.
- Protected route qua middleware, server action có route guard.
- Profile user tự đồng bộ vào bảng `profiles` (FK tới user provider id).
- 5 file artifact: `auth-flow.md`, `providers.md`, `rbac.md`, `security.md`, `.env.example`.
- Helper functions sẵn dùng (`getCurrentUser()`, `requireAuth()`, `requireRole('admin')`).

**Thuật ngữ quan trọng:**

- **session:** 'Phiên đăng nhập' – sau khi login thành công, server cấp 1 token (cookie hoặc JWT) để các request sau biết user là ai mà không cần nhập password lại. Session hết hạn = phải login lại.
- **cookie httpOnly:** Cookie không thể đọc bằng JavaScript (`document.cookie` không thấy) – ngăn XSS đánh cắp token. BẮT BUỘC cho session token. Đi kèm `secure` (chỉ HTTPS) và `sameSite=lax` hoặc `strict` (chống CSRF cơ bản).
- **JWT (JSON Web Token):** Token dạng `header.payload.signature` chứa thông tin user đã ký. Server không cần lưu session – verify chữ ký là biết hợp lệ. Tiện cho microservice. Nhược: không revoke ngay được, payload public (chỉ encode).
- **OAuth / OIDC:** OAuth = giao thức cho phép app dùng tài khoản Google/GitHub/Apple. OIDC = OAuth + thêm phần xác thực user info chuẩn (id_token). Khi bạn nhấn 'Login with Google', đó là OIDC flow.
- **magic link:** Đăng nhập bằng cách nhấn link trong email – không cần password. An toàn nếu email user an toàn, UX tốt cho non-tech user. Hỗ trợ sẵn ở Supabase Auth, Clerk, Auth.js.
- **MFA (Multi-Factor Authentication):** Đăng nhập 2 lớp – mật khẩu + 1 yếu tố thứ 2 (code TOTP từ app authenticator, SMS, biometric). Bắt buộc cho admin/finance. Provider quản lý cả flow + recovery codes.
- **RBAC (Role-Based Access Control):** Phân quyền theo role – mỗi user có 1 role (admin, editor, user), mỗi role có quyền khác. Đơn giản hơn ABAC (attribute-based). Đa số app SaaS chỉ cần RBAC.
- **claim / metadata:** Thông tin gắn vào user/token – vd `role: admin`, `tenant_id: 42`. Provider lưu trong user metadata, JWT carry trong payload. Đọc claim để decision authorization.
- **redirect URL whitelist:** Danh sách URL được phép nhận callback OAuth. Nếu để mở (`*`), attacker có thể lừa user về site giả lấy code. BẮT BUỘC khai cụ thể trong dashboard provider.
- **refresh token:** Token sống dài (vài tuần - tháng) dùng để xin access token mới khi access token hết hạn (vài phút - giờ). Refresh token chỉ gửi qua cookie httpOnly, không lộ ra client JS.

## Phát Hiện Chế Độ Kích Hoạt

Kiểm tra ngữ cảnh khởi động:

1. **Chế độ supabase-auth**: Auth managed kèm Postgres + RLS + magic link + OAuth + MFA. Default cho project full-stack JS đang dùng Supabase DB.
   - Dùng `@supabase/ssr` + `@supabase/supabase-js` cho Next.js / Remix.
   - Sign-in qua `signInWithPassword`, `signInWithOAuth`, `signInWithOtp` (magic link).
   - Session lưu cookie qua middleware `updateSession`.
   - User row tự tạo trong `auth.users`; sync sang `public.profiles` qua trigger SQL.
   - Pair tốt với `vibekit-tich-hop-database` mode `supabase`.
   - Định tuyến → `steps/step-01-discovery.md` với `{mode}=supabase-auth`

2. **Chế độ clerk**: Auth full-managed có UI prebuilt (SignIn/SignUp/UserButton) đẹp + OAuth + MFA + organizations + webhooks. Nhanh nhất để có auth production-grade.
   - Dùng `@clerk/nextjs` (App Router) hoặc `@clerk/clerk-react` cho SPA.
   - UI components prebuilt: `<SignIn>`, `<SignUp>`, `<UserButton>`, `<OrganizationSwitcher>`.
   - Middleware: `clerkMiddleware` với `createRouteMatcher` cho protected routes.
   - Webhook `user.created` → sync sang DB của bạn (Supabase/Neon/...).
   - RBAC qua metadata: `publicMetadata.role` hoặc Organizations + Roles built-in.
   - Định tuyến → `steps/step-01-discovery.md` với `{mode}=clerk`

3. **Chế độ firebase-auth**: Auth của Google – OAuth providers nhiều (Google/Apple/FB/Twitter/GitHub/phone), free tier rộng. Phù hợp app mobile-first hoặc đã dùng Firestore.
   - Dùng `firebase/auth` (client) + `firebase-admin` (server).
   - Sign-in qua `signInWithEmailAndPassword`, `signInWithPopup` (OAuth), `signInWithPhoneNumber`.
   - Session: ID token (JWT) gửi lên server, verify bằng `admin.auth().verifyIdToken`.
   - Custom claims cho role: `admin.auth().setCustomUserClaims(uid, { role: 'admin' })`.
   - Pair tốt với `vibekit-tich-hop-database` mode `firebase`.
   - Định tuyến → `steps/step-01-discovery.md` với `{mode}=firebase-auth`

4. **Chế độ next-auth**: Auth.js (kế thừa NextAuth) – open-source, self-hosted, plug nhiều provider OAuth + DB adapter (Prisma/Drizzle/Mongo). Phù hợp khi cần kiểm soát hoàn toàn + không vendor lock.
   - Dùng `next-auth@beta` (v5) cho App Router.
   - Provider config: Google, GitHub, Credentials (email/password), Email (magic link).
   - DB adapter sync user/account/session vào DB của bạn.
   - Middleware: export từ `auth.ts`, dùng matcher cho protected routes.
   - Session strategy: 'jwt' (default, không cần DB) hoặc 'database' (cần adapter).
   - Định tuyến → `steps/step-01-discovery.md` với `{mode}=next-auth`

## Quy Trình Kích Hoạt

1. Tải cấu hình từ `{project-root}/_vibekitvn/vbk/config.yaml`:

   - Dùng `{project_name}` tên dự án để đặt tên app trên provider (Clerk/Firebase/Supabase project).
   - Dùng `{user_name}` cá nhân hoá hội thoại.
   - Dùng `{communication_language}` cho mọi câu thoại.
   - Dùng `{document_output_language}` cho 5 file artifact xuất ra.
   - Dùng `{user_skill_level}` ảnh hưởng độ chi tiết giải thích, mặc định intermediate.
   - Dùng `{output_folder}` nơi lưu artifact (mặc định `_vibekitvn-output/auth/`).
   - Dùng `{implementation_artifacts}` đường dẫn project gốc để đọc package.json, framework, DB hiện có.
   - Dùng `{auth_provider}` provider ưu tiên (supabase-auth | clerk | firebase-auth | next-auth), mặc định clerk.
   - Dùng `{db_provider}` DB hiện có (supabase | neon | firebase | turso | none) để biết sync profile thế nào.
   - Dùng `{framework}` framework FE (next | remix | astro | sveltekit | vite-react), ảnh hưởng SDK + middleware.

2. Chào người dùng bằng `{user_name}` và `{communication_language}`.

3. **Giai đoạn 1: Discovery yêu cầu auth** → `steps/step-01-discovery.md`

## Khung Cấu Trúc Các Giai Đoạn

| # | Giai Đoạn | Mục Đích | Tệp Gọi |
|---|-----------|----------|---------|
| 1 | Discovery yêu cầu auth | Hỏi user app cần auth thế nào (ai login, login bằng gì, role gì, có MFA), chốt requirement trước khi chọn provider. | `steps/step-01-discovery.md` |
| 2 | Choose provider | Xác nhận provider phù hợp với requirement + framework + DB hiện có. | `steps/step-02-choose-provider.md` |
| 3 | Setup project + OAuth credentials | Tạo app trên provider, setup OAuth Google/GitHub, paste credential vào `.env`, install SDK, verify ping. | `steps/step-03-setup-project.md` |
| 4 | Sign-up & Sign-in flows | Tạo UI + server logic cho sign-up, sign-in, sign-out, password reset, email verification. | `steps/step-04-signup-signin.md` |
| 5 | Session & middleware | Bảo vệ route nhạy cảm qua middleware + SSR check; viết helper `getCurrentUser` / `requireAuth`. | `steps/step-05-session-middleware.md` |
| 6 | Profile sync vào DB | Đồng bộ user từ provider sang bảng `profiles` của DB (qua trigger / webhook), đảm bảo FK consistency. | `steps/step-06-profile-sync.md` |
| 7 | RBAC roles & permissions | Định nghĩa role + permission, viết helper `requireRole`, gắn vào server action + UI conditional. | `steps/step-07-rbac.md` |
| 8 | Security hardening | Rate limit login, password policy, MFA optional, audit log, redirect URL whitelist, tổng kết phiên. | `steps/step-08-security-hardening.md` |

## Lưu file ở đâu

- Mặc định lưu vào `{output_folder}/auth/`.
- <project>/auth-flow.md – diagram + giải thích sign-up/sign-in/sign-out flow + edge case.
- <project>/providers.md – cấu hình OAuth providers (Google/GitHub/Apple) + redirect URL whitelist.
- <project>/rbac.md – định nghĩa roles, permissions matrix, helper code mẫu.
- <project>/security.md – rate limit, MFA, audit log, threat model.
- <project>/.env.example – template biến môi trường (KHÔNG có giá trị thật).
- Không ghi dữ liệu bí mật vào output nếu chưa xác nhận nơi lưu an toàn.

## Xử lý lỗi

- **User chưa quyết được provider**: Đề xuất Clerk làm default (best UX cho non-tech, có UI prebuilt) trừ khi đã dùng Supabase DB → switch sang supabase-auth.
- **OAuth Google redirect fail (redirect_uri_mismatch)**: Show troubleshoot: check (1) URI trong Google Console khớp tuyệt đối với URI provider, (2) http vs https, (3) trailing slash, (4) port localhost.
- **Webhook Clerk verify fail**: Check (1) CLERK_WEBHOOK_SECRET copy đúng từ dashboard, (2) raw body không bị parse, (3) header svix-* đầy đủ, (4) domain webhook publicly accessible.
- **User chưa verify email cố vào dashboard**: Middleware redirect đến trang `/auth/verify-email` + nút resend; KHÔNG cho qua tới khi verified.
- **Token JWT expired giữa session**: Provider tự refresh qua refresh token cookie. Nếu refresh fail → clear cookie + redirect /sign-in.
- **Role admin bị xoá ngoài ý muốn**: Audit log cảnh báo + có nút undo trong 24h (soft delete role thay vì hard delete).
- **User báo không nhận email reset**: Check (1) spam folder, (2) provider rate limit, (3) email template trong dashboard provider, (4) DNS SPF/DKIM nếu dùng custom domain email.

## Gợi ý chuyển tiếp

- `vibekit-trien-khai-len-mang`
- `vibekit-go-roi`
- `vibekit-tich-hop-database`

## Liên Kết Skill (Mesh)

**Đọc vào (artifact cần có trước):**
- `architecture.md` (từ `vibekit-tao-kien-truc`)
- Nếu artifact bắt buộc chưa có: đề nghị chạy skill tạo ra nó TRƯỚC, không hỏi lại user dữ liệu đã có.

**Gợi ý dùng skill khác (cùng cụm):**
- `@vibekit-go-roi` — khi: Tích hợp auth lỗi, cần điều tra nguyên nhân
- **Cách làm (handoff minh bạch)**: KHÔNG tự chạy ngầm skill khác. Khi gặp tình huống trên, NÓI cho user biết và đề nghị họ gõ `@<tên-skill>` để mở skill đó, rồi quay lại tiếp tục. AI chỉ gợi ý, user là người kích hoạt.

<!-- vbk-wm: 717a6f0475080977 · 6bad5664 -->
