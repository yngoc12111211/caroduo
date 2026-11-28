# Bước 8: Row-Level Security & Access Rules

## Mục Tiêu

Bật RLS / Security Rules với nguyên tắc default deny, viết policy cho từng bảng theo nhu cầu nghiệp vụ. Đây là tường lửa CUỐI CÙNG bảo vệ data – ngay cả khi code app bị bug, RLS vẫn chặn truy cập trái phép.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 BẬT RLS từ đầu, không "bật sau". Lỡ tay = data leak ra public.
- 🛑 Default deny – mặc định cấm, policy thêm dần để cho phép.
- 🛑 Test RLS với user khác nhau – policy đúng phải pass user owner + chặn user khác.

## Trình Tự Hành Động

### 1. Bật RLS (mode supabase)

SQL: `ALTER TABLE users ENABLE ROW LEVEL SECURITY;`
Lặp cho mọi bảng có data nhạy cảm.
KHI ENABLE mà chưa có policy → mặc định DENY ALL (không ai đọc/ghi được). Đây là good default.

### 2. Viết policy SELECT (mode supabase)

Vd: 'User chỉ xem post của mình HOẶC post public':

```sql
CREATE POLICY "Users can view own or public posts"
  ON posts FOR SELECT
  USING (auth.uid() = user_id OR published = true);
```

### 3. Viết policy INSERT/UPDATE/DELETE (mode supabase)

Vd: 'User chỉ tạo/sửa/xoá post của chính mình':

```sql
CREATE POLICY "Users can insert own posts"
  ON posts FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own posts"
  ON posts FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own posts"
  ON posts FOR DELETE
  USING (auth.uid() = user_id);
```

### 4. Security Rules (mode firebase)

File `firestore.rules` – sau khi viết, deploy bằng `firebase deploy --only firestore:rules`:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /posts/{postId} {
      allow read: if resource.data.published == true
                  || (request.auth != null && request.auth.uid == resource.data.userId);
      allow create: if request.auth != null && request.auth.uid == request.resource.data.userId;
      allow update, delete: if request.auth != null && request.auth.uid == resource.data.userId;
    }
  }
}
```

### 5. Access pattern app-level (mode neon/turso)

Neon/Turso không có RLS built-in (Postgres có nhưng cần config riêng) – kiểm soát access ở app level.
Nguyên tắc: mỗi query LUÔN có WHERE filter user_id. Tránh `SELECT * FROM posts` không filter.
Dùng pattern Repository hoặc middleware để inject user_id tự động.

### 6. Test policy

Tạo 2 user test: A và B.
User A tạo post → User B SELECT → phải KHÔNG thấy post của A (nếu chưa published).
User B cố INSERT post với user_id = A → phải BỊ CHẶN.
Ghi test result vào security.md.

### 7. Threat model

List 5 threat phổ biến + cách RLS chặn:
1. User A đọc data User B (chặn bằng SELECT policy).
2. User A sửa data User B (chặn bằng UPDATE policy).
3. User chưa login đọc data private (auth.uid() IS NULL → chặn).
4. User mass insert spam (chặn bằng rate limit + auth check).
5. SQL injection qua input (chặn bằng parameterized query, RLS là layer phụ).

### 8. Ghi security.md

Tạo `security.md` ở `{output_folder}/database/<project>/`.
Section: RLS status, Policy cho mỗi bảng (SELECT/INSERT/UPDATE/DELETE), Threat model, Test result.

## Cập Nhật Frontmatter Artifact

- Tạo `security.md` đầy đủ.
- Cập nhật `schema.md` section 'Security': RLS enabled, policy count, test pass.

## Tiêu Chí Hoàn Tất Bước

- [ ] RLS bật cho mọi bảng nhạy cảm.
- [ ] Policy đầy đủ 4 thao tác (SELECT/INSERT/UPDATE/DELETE).
- [ ] Test 2 user khác nhau pass.
- [ ] security.md đã tạo.

## Bước Tiếp Theo

Tải `steps/step-09-backup-monitoring.md`.

<!-- vbk-wm: 717a6f0475080977 · a62b5ada -->
