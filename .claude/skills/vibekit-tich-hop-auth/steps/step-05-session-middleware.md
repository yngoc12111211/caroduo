# Bước 5: Session & Middleware

## Mục Tiêu

Bảo vệ route nhạy cảm bằng middleware (chạy trước mỗi request) + helper SSR `getCurrentUser`. User chưa login truy cập `/dashboard` → redirect `/sign-in?redirectTo=/dashboard`.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 BẮT BUỘC middleware kiểm tra session trước khi render protected page.
- 🛑 KHÔNG check role ở client side rồi gọi API – check ở server.
- 🛑 Cookie session BẮT BUỘC `httpOnly` + `secure` (prod) + `sameSite=lax`.
- 📂 Whitelist redirectTo URL chỉ chấp nhận same-origin path (`/...`), không chấp nhận URL tuyệt đối.

## Trình Tự Hành Động

### 1. Middleware (mode supabase-auth)

Tạo `middleware.ts` ở project root:

```typescript
import { type NextRequest } from 'next/server';
import { updateSession } from '@/lib/supabase/middleware';

export async function middleware(request: NextRequest) {
  return await updateSession(request);
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
};
```

### 2. Middleware (mode clerk)

Tạo `middleware.ts`:

```typescript
import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server';

const isProtected = createRouteMatcher(['/dashboard(.*)', '/admin(.*)']);

export default clerkMiddleware(async (auth, req) => {
  if (isProtected(req)) await auth.protect();
});

export const config = {
  matcher: ['/((?!_next|.*\\..*).*)' , '/(api|trpc)(.*)'],
};
```

### 3. Middleware (mode next-auth)

Tạo `middleware.ts`:

```typescript
export { auth as middleware } from '@/auth';

export const config = {
  matcher: ['/dashboard/:path*', '/admin/:path*'],
};
```

### 4. Helper getCurrentUser (server side)

Supabase: `const { data: { user } } = await supabase.auth.getUser();`.
Clerk: `const { userId } = await auth();` + `const user = await currentUser();`.
Firebase: verify ID token từ cookie `await admin.auth().verifyIdToken(idToken)`.
next-auth: `const session = await auth();` (export từ `auth.ts`).

### 5. Helper requireAuth (server action)

Wrap mọi server action / API route nhạy cảm:

```typescript
export async function requireAuth() {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error('UNAUTHORIZED');
  }
  return user;
}

// Dùng:
'use server';
export async function deletePost(id: string) {
  const user = await requireAuth();
  // ... check ownership rồi delete
}
```

### 6. Test middleware

Mở incognito → vào `/dashboard` → phải redirect `/sign-in`.
Login → quay lại `/dashboard` → render OK.
Logout → `/dashboard` → redirect lại `/sign-in`.
Test redirectTo: `/sign-in?redirectTo=/dashboard/settings` → sau login về đúng `/dashboard/settings`.
Test redirectTo open redirect: `/sign-in?redirectTo=https://evil.com` → phải reject hoặc về `/`.

## Cập Nhật Frontmatter Artifact

- Cập nhật `auth-flow.md` section 'Middleware': matcher pattern + protected route list.

## Tiêu Chí Hoàn Tất Bước

- [ ] Middleware đã bảo vệ route đã liệt kê.
- [ ] Helper `getCurrentUser` + `requireAuth` đã có và dùng được.
- [ ] Test scenario incognito + redirectTo pass.

## Bước Tiếp Theo

Tải `steps/step-06-profile-sync.md`.

<!-- vbk-wm: 717a6f0475080977 · d455a0ca -->
