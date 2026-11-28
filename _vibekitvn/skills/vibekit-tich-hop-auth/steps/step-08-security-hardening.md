# Bước 8: Security Hardening + Tổng kết

## Mục Tiêu

Bật rate limit cho endpoint nhạy cảm, password policy, MFA optional, audit log, redirect URL whitelist. Tổng kết phiên cho user biết thành quả + maintenance plan.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 BẮT BUỘC rate limit cho `/sign-in`, `/sign-up`, `/reset-password` (chống brute force).
- 🛑 BẮT BUỘC redirect URL whitelist (chỉ same-origin path).
- 🛑 BẮT BUỘC audit log cho mọi event auth (login, logout, role change, password reset).
- ⚠️ MFA mandatory cho role admin – cảnh báo nếu chưa bật.

## Trình Tự Hành Động

### 1. Rate limit

Provider có sẵn:
  Supabase: built-in rate limit ở Auth API (60 request/giờ/IP cho password sign-in).
  Clerk: built-in (10 request/phút cho sign-in attempts), tunable trong dashboard.
  Firebase: Identity Platform có Cloud Armor + reCAPTCHA Enterprise.
  next-auth: KHÔNG built-in – tự thêm middleware (Upstash Ratelimit, Vercel KV, hoặc Redis).
Recommend: thêm rate limit ở Edge Middleware cho `/api/auth/*`:

```typescript
import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';

const ratelimit = new Ratelimit({
  redis: Redis.fromEnv(),
  limiter: Ratelimit.slidingWindow(10, '1 m'),
});

export async function middleware(req: NextRequest) {
  if (req.nextUrl.pathname.startsWith('/api/auth')) {
    const ip = req.headers.get('x-forwarded-for') ?? '127.0.0.1';
    const { success } = await ratelimit.limit(ip);
    if (!success) return new Response('Too Many Requests', { status: 429 });
  }
}
```

### 2. Password policy (NIST 2024)

Min 8 ký tự (recommended 12+ cho admin).
KHÔNG bắt buộc ký tự đặc biệt (NIST 2024 bỏ requirement này – làm user tạo pattern dễ đoán).
Block password trong danh sách common (top 10000 leaked password).
Provider hỗ trợ: Supabase password strength + HIBP, Clerk password protection on by default.

### 3. MFA setup

Supabase: bật `Multi-Factor Authentication` trong dashboard, user enroll TOTP qua `auth.mfa.enroll()`.
Clerk: bật trong User & Authentication → Multi-factor → enable TOTP / SMS / Backup codes.
Firebase: Enable Multi-factor authentication trong console + dùng `multiFactor(user).enroll()`.
next-auth: KHÔNG có built-in MFA – cần adapter custom hoặc switch provider khác.
Khuyến nghị: MFA mandatory cho role admin, optional cho role khác.

### 4. Audit log

Tạo bảng `audit_log` (nếu chưa có ở `vibekit-tich-hop-database`):

```sql
CREATE TABLE audit_log (
  id bigint generated always as identity primary key,
  user_id uuid REFERENCES profiles(id) ON DELETE SET NULL,
  event_type text NOT NULL,           -- 'login', 'logout', 'role_change', 'password_reset'
  metadata jsonb,                     -- ip, user_agent, target_user_id...
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX audit_log_user_idx ON audit_log(user_id, created_at DESC);
```

### 5. Audit log – ghi event

Wrap server action với hook ghi event:

```typescript
export async function logAuthEvent(userId: string, type: string, metadata: object = {}) {
  await db.audit_log.insert({
    user_id: userId,
    event_type: type,
    metadata,
  });
}

// Trong sign-in callback:
await logAuthEvent(user.id, 'login', { ip, ua: req.headers.get('user-agent') });
```

### 6. Redirect URL whitelist

Helper sanitize redirectTo:

```typescript
export function safeRedirect(redirectTo: string | null, fallback = '/'): string {
  if (!redirectTo) return fallback;
  // Chỉ chấp nhận same-origin path
  if (!redirectTo.startsWith('/') || redirectTo.startsWith('//')) return fallback;
  return redirectTo;
}
```

### 7. Threat model checklist

✓ XSS: cookie httpOnly + Content-Security-Policy.
✓ CSRF: sameSite=lax cookie + CSRF token cho form mutation.
✓ Brute force: rate limit + account lockout sau N fail.
✓ Credential stuffing: HIBP password check + MFA.
✓ Session fixation: regenerate session ID sau login.
✓ OAuth state: provider tự handle, KHÔNG bypass.
✓ Open redirect: redirect URL whitelist.
✓ Email enumeration: error message generic.

### 8. Tổng kết phiên

Show user:
  Provider chọn + plan.
  5 flow đã ship (sign-up, sign-in, sign-out, verify-email, reset-password).
  Protected route list.
  Roles + permission matrix.
  Security feature đã bật (rate limit, MFA, audit log).
Maintenance plan:
  Review audit log hàng tuần (alert role_change / suspicious login).
  Test password reset + email verify hàng tháng (provider có thể đổi template).
  Cập nhật SDK provider mỗi quý.
  Audit OAuth scope + redirect URL khi domain prod thay đổi.

## Cập Nhật Frontmatter Artifact

- Tạo `security.md` với threat model checklist + rate limit config + MFA policy + audit log schema.
- Cập nhật `auth-flow.md` section 'Hardening done' + 'Maintenance plan'.

## Tiêu Chí Hoàn Tất Bước

- [ ] Rate limit hoạt động cho /sign-in.
- [ ] MFA enroll thử pass cho 1 user test.
- [ ] Audit log ghi đủ 5 event type.
- [ ] Redirect URL whitelist chặn được URL evil.
- [ ] Threat model checklist tick đủ.
- [ ] Tổng kết phiên đã hiển thị + lưu vào auth-flow.md.

<!-- vbk-wm: 717a6f0475080977 · 2609b484 -->
