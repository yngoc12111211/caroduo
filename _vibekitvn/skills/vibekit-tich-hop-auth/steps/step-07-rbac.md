# Bước 7: RBAC Roles & Permissions

## Mục Tiêu

Định nghĩa role + permission matrix, viết helper `requireRole` cho server action + UI conditional rendering. Mục tiêu: phân quyền thực thi ở server side, UI chỉ là hint cho user.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 BẮT BUỘC role check ở server side cho mọi action mutation.
- 🛑 KHÔNG hide UI rồi gọi API không check (attacker bypass UI dễ dàng).
- 📂 Lưu role ở 1 nguồn (provider metadata HOẶC DB) – tránh sync conflict.

## Trình Tự Hành Động

### 1. Định nghĩa role + permission matrix

Liệt kê roles + quyền:

```text
Roles: user, editor, admin

Permission matrix:
                       | user | editor | admin
  read own posts       |  ✓   |   ✓    |   ✓
  create post          |  ✓   |   ✓    |   ✓
  edit own post        |  ✓   |   ✓    |   ✓
  edit any post        |      |   ✓    |   ✓
  delete own post      |  ✓   |   ✓    |   ✓
  delete any post      |      |        |   ✓
  ban user             |      |        |   ✓
  view audit log       |      |   ✓    |   ✓
```

### 2. Lưu role (mode supabase-auth)

Lưu trong `profiles.role` (đã có ở step 6).
Đọc trong server: `select role from profiles where id = auth.uid()`.
RLS policy có thể dùng helper function `is_admin()`:

```sql
CREATE OR REPLACE FUNCTION is_admin() RETURNS boolean
LANGUAGE sql SECURITY DEFINER AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'
  );
$$;
```

### 3. Lưu role (mode clerk)

Set qua `publicMetadata`: `await clerkClient.users.updateUser(userId, { publicMetadata: { role: 'admin' } })`.
Đọc: `const { sessionClaims } = await auth(); const role = sessionClaims?.metadata?.role;`.
Hoặc dùng Organizations + Roles built-in của Clerk (advanced).

### 4. Lưu role (mode firebase-auth)

Custom claims: `await admin.auth().setCustomUserClaims(uid, { role: 'admin' })`.
User cần force refresh ID token mới có claim mới: `await user.getIdToken(true)`.
Verify server: `const decoded = await admin.auth().verifyIdToken(idToken); decoded.role;`.

### 5. Lưu role (mode next-auth)

Lưu trong DB (bảng `users.role`).
Inject vào session callback:

```typescript
callbacks: {
  async session({ session, user }) {
    session.user.role = user.role;
    return session;
  },
},
```

### 6. Helper requireRole

Wrap mọi server action cần role cao hơn user:

```typescript
export async function requireRole(...allowed: string[]) {
  const user = await requireAuth();
  if (!allowed.includes(user.role)) {
    throw new Error('FORBIDDEN');
  }
  return user;
}

// Dùng:
'use server';
export async function deleteAnyPost(id: string) {
  await requireRole('editor', 'admin');
  // ...
}
```

### 7. UI conditional rendering

Check role ở component để hide/show menu:

```tsx
const user = await getCurrentUser();
return (
  <nav>
    <Link href='/dashboard'>Dashboard</Link>
    {user?.role === 'admin' && <Link href='/admin'>Admin</Link>}
  </nav>
);
```

### 8. Test RBAC

Tạo 3 user test: user, editor, admin.
Login user → vào /admin → phải bị reject.
Login admin → vào /admin → render OK.
Editor cố gọi server action `deleteAnyPost` → admin pass, editor pass, user reject.
Force role check ở client tắt (devtools) → server vẫn reject.

## Cập Nhật Frontmatter Artifact

- Tạo `rbac.md` với matrix roles × permissions, code helper, test scenario.

## Tiêu Chí Hoàn Tất Bước

- [ ] Permission matrix đã chốt + lưu trong rbac.md.
- [ ] Helper `requireRole` đã hoạt động ở server action.
- [ ] UI conditional render đúng theo role.
- [ ] Test 3 role scenario pass.

## Bước Tiếp Theo

Tải `steps/step-08-security-hardening.md`.

<!-- vbk-wm: 717a6f0475080977 · 51218841 -->
