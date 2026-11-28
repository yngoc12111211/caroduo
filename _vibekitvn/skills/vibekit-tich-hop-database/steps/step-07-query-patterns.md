# Bước 7: Query Patterns Chuẩn

## Mục Tiêu

Viết helper functions CRUD cho 5-10 use case phổ biến nhất của app (getUser, listPosts, createComment...). Mục đích: không lặp lại query logic ở mỗi component, có chỗ gắn cache/auth/log tập trung.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 KHÔNG concat string SQL với input user (SQL injection) – luôn dùng parameterized query.
- 🛑 Helper phải có TypeScript type cho input + output.
- 📂 Tổ chức theo entity: `lib/db/users.ts`, `lib/db/posts.ts`, `lib/db/comments.ts`.

## Trình Tự Hành Động

### 1. Identify top 10 use case

Hỏi user: 3-10 thao tác data thường xuyên nhất của app là gì?
Vd: getUserByEmail, listPostsByUser, listRecentPosts, createPost, updatePost, deletePost, listComments, createComment, countCommentsByPost...

### 2. Helper pattern (mode supabase)

File `lib/db/posts.ts`:

```typescript
import { supabase } from './client';
import type { Post } from './types';

export async function listRecentPosts(limit = 10): Promise<Post[]> {
  const { data, error } = await supabase
    .from('posts')
    .select('*')
    .eq('published', true)
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data ?? [];
}
```

### 3. Helper pattern (mode neon/turso với Drizzle)

File `lib/db/posts.ts`:

```typescript
import { db } from './client';
import { posts } from './schema';
import { eq, desc } from 'drizzle-orm';

export async function listRecentPosts(limit = 10) {
  return db.select().from(posts)
    .where(eq(posts.published, true))
    .orderBy(desc(posts.createdAt))
    .limit(limit);
}
```

### 4. Helper pattern (mode firebase)

File `lib/db/posts.ts`:

```typescript
import { db } from './client';
import { collection, query, where, orderBy, limit, getDocs } from 'firebase/firestore';

export async function listRecentPosts(maxItems = 10) {
  const q = query(
    collection(db, 'posts'),
    where('published', '==', true),
    orderBy('createdAt', 'desc'),
    limit(maxItems)
  );
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}
```

### 5. Type-safe input

Validate input bằng zod hoặc valibot trước khi query.
Vd: `createPost(input: { title: string, body: string })` – schema validate trước.

### 6. Ghi query-patterns.md

Tạo `query-patterns.md` ở `{output_folder}/database/<project>/`.
Mỗi use case: tên helper, input type, output type, snippet, lưu ý (cache, auth, error handling).

## Cập Nhật Frontmatter Artifact

- Tạo `query-patterns.md` đầy đủ 5-10 helper với snippet.

## Tiêu Chí Hoàn Tất Bước

- [ ] 5-10 helper functions đã code + có type.
- [ ] File theo entity có sẵn.
- [ ] query-patterns.md đầy đủ.
- [ ] Smoke test 1-2 helper (chạy trong app, hiển thị data).

## Bước Tiếp Theo

Tải `steps/step-08-security.md`.

<!-- vbk-wm: 717a6f0475080977 · 1064a24c -->
