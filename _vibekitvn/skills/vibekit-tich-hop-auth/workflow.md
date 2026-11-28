# Workflow: Tích Hợp Auth – Setup Đăng Nhập / Đăng Ký An Toàn

## Mục Tiêu Workflow

Đưa non-tech vibe coder từ trạng thái "app chưa có đăng nhập" về "auth production-grade với sign-up/sign-in OAuth + middleware bảo vệ route + RBAC + rate limit + MFA + audit log", trong 60-90 phút, với 4 provider option theo framework + DB hiện có.

## Biến Vận Hành

- `{project_name}`
- `{user_name}`
- `{communication_language}`
- `{document_output_language}`
- `{user_skill_level}`
- `{output_folder}`
- `{implementation_artifacts}`
- `{auth_provider}`
- `{db_provider}`
- `{framework}`

## Cầu Nối Theo Chế Độ

- Chế độ `supabase-auth` → Supabase Auth + RLS dùng auth.uid() + magic link + MFA built-in
- Chế độ `clerk` → Clerk UI prebuilt + Organizations + webhook sync + MFA + rate limit built-in
- Chế độ `firebase-auth` → Firebase Auth + Custom Claims + phone OTP + Cloud Function sync
- Chế độ `next-auth` → Auth.js v5 + DB adapter + JWT session + tự host

## Sơ Đồ Giai Đoạn

### Giai đoạn 1: Discovery yêu cầu auth

**Mục đích:** 5 câu nghiệp vụ + flow diagram + edge case.

**Tệp liên quan:**
- `steps/step-01-discovery.md`

**Điều kiện thoát:** Flow đã confirm.

### Giai đoạn 2: Choose provider

**Mục đích:** Provider + plan + trade-off.

**Tệp liên quan:**
- `steps/step-02-choose-provider.md`

**Điều kiện thoát:** Provider chọn + mode set.

### Giai đoạn 3: Setup project + OAuth

**Mục đích:** Tạo app provider + OAuth Google/GitHub + .env + SDK install.

**Tệp liên quan:**
- `steps/step-03-setup-project.md`

**Điều kiện thoát:** Ping auth API pass.

### Giai đoạn 4: Sign-up & Sign-in flows

**Mục đích:** 5 flow UI + server logic + email verify + password reset.

**Tệp liên quan:**
- `steps/step-04-signup-signin.md`

**Điều kiện thoát:** 5 flow chạy được trên localhost.

### Giai đoạn 5: Session & middleware

**Mục đích:** Middleware bảo vệ route + helper requireAuth + redirectTo whitelist.

**Tệp liên quan:**
- `steps/step-05-session-middleware.md`

**Điều kiện thoát:** Incognito test + redirectTo test pass.

### Giai đoạn 6: Profile sync vào DB

**Mục đích:** Trigger / webhook / adapter sync user → bảng profiles, FK consistency.

**Tệp liên quan:**
- `steps/step-06-profile-sync.md`

**Điều kiện thoát:** Test idempotency pass.

### Giai đoạn 7: RBAC roles & permissions

**Mục đích:** Permission matrix + helper requireRole + UI conditional.

**Tệp liên quan:**
- `steps/step-07-rbac.md`

**Điều kiện thoát:** Test 3 role scenario pass.

### Giai đoạn 8: Security hardening

**Mục đích:** Rate limit + MFA + audit log + threat model checklist + tổng kết.

**Tệp liên quan:**
- `steps/step-08-security-hardening.md`

**Điều kiện thoát:** Hardening checklist tick đủ + tổng kết phiên.

## Xử Lý Lỗi Trong Workflow

- **OAuth redirect_uri_mismatch** → Check URI khớp tuyệt đối giữa Google Console + provider dashboard.
- **Webhook verify fail** → Check secret + raw body + header svix-* + domain public.
- **User chưa verify email** → Middleware redirect tới /verify-email + nút resend.
- **Token expired giữa session** → Refresh tự động qua refresh token; nếu fail clear cookie + redirect.

## Đầu Ra Workflow

- {output_folder}/auth/<project>/auth-flow.md
- {output_folder}/auth/<project>/providers.md
- {output_folder}/auth/<project>/rbac.md
- {output_folder}/auth/<project>/security.md
- .env.example ở project root
- Sign-in/sign-up UI + middleware + RBAC helpers active

<!-- vbk-wm: 717a6f0475080977 · ca800a32 -->
