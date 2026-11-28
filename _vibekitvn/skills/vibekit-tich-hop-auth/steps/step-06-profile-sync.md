# Bước 6: Profile Sync vào DB

## Mục Tiêu

Đồng bộ user từ provider sang bảng `profiles` của DB hiện có (từ `vibekit-tich-hop-database`). Đảm bảo mọi user trong provider có 1 row tương ứng trong `profiles` để FK consistency.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 BẮT BUỘC FK `profiles.id` = ID từ provider (không generate ID riêng).
- 🛑 BẮT BUỘC handle user.deleted để xoá cascade.
- 📂 Trigger / webhook phải idempotent (gọi 2 lần không tạo 2 row).

## Trình Tự Hành Động

### 1. Schema bảng profiles

Postgres (Supabase/Neon):

```sql
CREATE TABLE profiles (
  id uuid PRIMARY KEY,                  -- = auth.users.id (Supabase) hoặc Clerk userId
  email text NOT NULL UNIQUE,
  display_name text,
  avatar_url text,
  role text NOT NULL DEFAULT 'user' CHECK (role IN ('user','editor','admin')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX profiles_role_idx ON profiles(role);
```

### 2. Sync trigger (mode supabase-auth + supabase DB)

Dùng trigger SQL chạy ngay trong DB – không cần webhook external:

```sql
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, display_name)
  VALUES (NEW.id, NEW.email, NEW.raw_user_meta_data->>'name');
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();
```

### 3. Sync webhook (mode clerk)

Trong Clerk dashboard → Webhooks → Add endpoint → URL = `https://<domain>/api/webhooks/clerk`.
Subscribe events: `user.created`, `user.updated`, `user.deleted`.
Tạo `app/api/webhooks/clerk/route.ts`:

```typescript
import { Webhook } from 'svix';
import { headers } from 'next/headers';
import { db } from '@/lib/db';

export async function POST(req: Request) {
  const payload = await req.text();
  const hdrs = headers();
  const wh = new Webhook(process.env.CLERK_WEBHOOK_SECRET!);
  const evt: any = wh.verify(payload, {
    'svix-id': hdrs.get('svix-id')!,
    'svix-timestamp': hdrs.get('svix-timestamp')!,
    'svix-signature': hdrs.get('svix-signature')!,
  });
  if (evt.type === 'user.created' || evt.type === 'user.updated') {
    await db.upsertProfile({
      id: evt.data.id,
      email: evt.data.email_addresses[0].email_address,
      display_name: evt.data.first_name + ' ' + evt.data.last_name,
      avatar_url: evt.data.image_url,
    });
  } else if (evt.type === 'user.deleted') {
    await db.deleteProfile(evt.data.id);
  }
  return new Response('ok');
}
```

### 4. Sync trigger (mode firebase-auth)

Dùng Cloud Function trigger `auth.user().onCreate` + `onDelete`:

```typescript
import { auth } from 'firebase-functions';
import { getFirestore } from 'firebase-admin/firestore';

export const onUserCreate = auth.user().onCreate(async (user) => {
  await getFirestore().collection('profiles').doc(user.uid).set({
    email: user.email,
    display_name: user.displayName ?? '',
    avatar_url: user.photoURL ?? '',
    role: 'user',
    created_at: new Date(),
  });
});
```

### 5. Sync adapter (mode next-auth)

Auth.js có DB adapter tự sync user/account/session vào DB:

```typescript
import NextAuth from 'next-auth';
import { DrizzleAdapter } from '@auth/drizzle-adapter';
import { db } from '@/lib/db';

export const { handlers, auth } = NextAuth({
  adapter: DrizzleAdapter(db),
  providers: [Google, GitHub],
  // ...
});
```

### 6. Test idempotency

Tạo user thử → verify có row trong `profiles`.
Update profile (đổi display_name trên provider) → verify webhook update đúng.
Xoá user → verify row bị xoá hoặc soft-delete.
Replay webhook payload thủ công → KHÔNG được tạo duplicate row.

## Cập Nhật Frontmatter Artifact

- Cập nhật `rbac.md` (sẽ tạo ở step-07) section 'Profile sync': cách sync, idempotency strategy, FK schema.

## Tiêu Chí Hoàn Tất Bước

- [ ] Bảng `profiles` đã tạo + index.
- [ ] Sync mechanism (trigger / webhook / adapter) đã hoạt động.
- [ ] Test idempotency pass (replay không tạo duplicate).

## Bước Tiếp Theo

Tải `steps/step-07-rbac.md`.

<!-- vbk-wm: 717a6f0475080977 · 612cb73c -->
