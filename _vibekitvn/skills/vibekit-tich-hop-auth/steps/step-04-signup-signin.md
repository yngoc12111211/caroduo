# Bước 4: Sign-up & Sign-in Flows

## Mục Tiêu

Tạo UI + server logic cho 5 flow chính: sign-up (email + OAuth), sign-in, sign-out, email verification, password reset. Áp dụng đúng pattern theo provider.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 BẮT BUỘC email verification trước khi cho user vào tính năng nhạy cảm (production).
- 🛑 BẮT BUỘC error message KHÔNG tiết lộ user có tồn tại không (chống enumeration).
- 🛑 KHÔNG redirect tự động đến URL từ query string không whitelist (open redirect).
- 📂 Theme UI khớp design system của project.

## Trình Tự Hành Động

### 1. UI sign-up + sign-in (mode supabase-auth)

Tạo `app/(auth)/sign-in/page.tsx` + `app/(auth)/sign-up/page.tsx` với form custom.
Form gọi `supabase.auth.signInWithPassword({ email, password })` hoặc `signInWithOAuth({ provider: 'google' })`.
Magic link: `signInWithOtp({ email, options: { emailRedirectTo } })`.
Password reset: `auth.resetPasswordForEmail(email)` + page `/reset-password` xử lý token.

### 2. UI sign-up + sign-in (mode clerk)

Tạo `app/(auth)/sign-in/[[...sign-in]]/page.tsx`:

```tsx
import { SignIn } from '@clerk/nextjs';

export default function Page() {
  return <SignIn appearance={{ elements: { card: 'shadow-lg' } }} />;
}
```

### 3. UI sign-up + sign-in (mode firebase-auth)

Tạo form custom hoặc dùng FirebaseUI.
Email/password: `createUserWithEmailAndPassword(auth, email, password)` + `sendEmailVerification(user)`.
Google OAuth: `signInWithPopup(auth, new GoogleAuthProvider())` (web) hoặc `signInWithRedirect` (mobile).
Phone: `signInWithPhoneNumber(auth, '+84...', recaptchaVerifier)` + verify OTP.

### 4. UI sign-up + sign-in (mode next-auth)

Tạo `app/api/auth/[...nextauth]/route.ts`:

```typescript
import NextAuth from 'next-auth';
import Google from 'next-auth/providers/google';
import GitHub from 'next-auth/providers/github';

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [Google, GitHub],
  callbacks: {
    async session({ session, token }) {
      session.user.id = token.sub!;
      return session;
    },
  },
});

export const { GET, POST } = handlers;
```

### 5. Page sign-out

Supabase: `await supabase.auth.signOut()` + redirect `/`.
Clerk: `<UserButton />` có sẵn menu sign-out, hoặc `useClerk().signOut()`.
Firebase: `await signOut(auth)` + redirect.
next-auth: `await signOut({ redirectTo: '/' })`.

### 6. Email verification flow

Provider tự gửi email với link verify.
Trang `/auth/callback` (Supabase) hoặc `/sign-in/verify-email-address` (Clerk auto-handle) xử lý token.
Nếu user chưa verify → redirect đến trang 'Vui lòng kiểm tra email' + nút resend.

### 7. Password reset flow

Form 'Quên mật khẩu' → nhập email → gọi API reset của provider.
Hiển thị message generic: 'Nếu email tồn tại, link reset đã được gửi' (chống enumeration).
User click link → trang /reset-password → nhập password mới → submit → gọi API update.

### 8. Validation client side

Email: regex chuẩn `^[^\s@]+@[^\s@]+\.[^\s@]+$`.
Password: min 8 ký tự, có chữ + số (không bắt buộc ký tự đặc biệt – NIST 2024 khuyến nghị bỏ requirement này).
Hiển thị strength bar realtime + cảnh báo nếu email/password trùng nhau.

## Cập Nhật Frontmatter Artifact

- Cập nhật `auth-flow.md` section 'Implemented flows': liệt kê 5 flow + path file UI.

## Tiêu Chí Hoàn Tất Bước

- [ ] 5 flow đã chạy được trên localhost.
- [ ] Email verification gửi mail thật.
- [ ] Password reset hoạt động end-to-end.
- [ ] Error message không tiết lộ user existence.

## Bước Tiếp Theo

Tải `steps/step-05-session-middleware.md`.

<!-- vbk-wm: 717a6f0475080977 · 56756295 -->
