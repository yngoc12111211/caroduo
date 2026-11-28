---
name: vibekit-tich-hop-database
description: "Setup database production-ready cho project: discovery entities → chọn provider → setup connection → thiết kế schema → migration ban đầu → seed dữ liệu dev → query patterns chuẩn (CRUD helpers) → row-level security → backup/monitoring tối thiểu. 9 stages, 4 provider option (Supabase, Neon, Firebase Firestore, Turso). Dùng khi user nói 'thêm database', 'cần lưu data', 'tạo bảng user', 'setup Supabase', hoặc 'migrate schema'."
category: implementation
module: vbk
version: 1.0.0
trigger_keywords:
  - database
  - tich hop database
  - tích hợp database
  - lưu data
  - tạo bảng
  - schema
  - migration
  - supabase
  - neon
  - firebase
  - firestore
  - turso
  - postgres
  - sqlite
source_inspiration: structural-only
---

# Tích Hợp Database – Setup Lưu Trữ Dữ Liệu Production-Ready

## Tổng Quan

Skill này là 'người setup DB an toàn' cho non-tech vibe coder – KHÔNG bao giờ tạo schema mò, KHÔNG ghi connection string vào artifact, KHÔNG bật RLS rồi quên policy (gây lock toàn bộ data). Mọi bảng/collection đều có lý do nghiệp vụ rõ ràng từ stage discovery, mọi index có cơ sở từ query thực tế.

Đầu ra: database đã active trên provider chọn, có schema khớp nhu cầu app, có dữ liệu seed để dev test, có helper CRUD chuẩn pattern theo stack (TypeScript types nếu Postgres), có RLS rules an toàn, có backup tự động. Đi kèm 4 file artifact: `schema.md`, `migrations.md`, `query-patterns.md`, `security.md`.

**Nguyên tắc:** connection string + service role key chỉ paste trực tiếp vào `.env` local hoặc dashboard deploy platform – KHÔNG bao giờ lên artifact + KHÔNG bao giờ commit lên Git. Mỗi migration là 1 file riêng, không sửa migration đã chạy. RLS bật từ đầu (default deny), policy thêm dần theo nhu cầu.

## Chế độ giao tiếp

Skill có 2 chế độ, chọn tự động theo biến `{user_skill_level}`:

| `{user_skill_level}` | Chế độ |
|---|---|
| `beginner`, `intermediate`, hoặc trống | **Giải thích kỹ** (mặc định) |
| `expert` | **Đi nhanh** |

### Giải thích kỹ (mặc định — cho người không chuyên)

- Giải thích thuật ngữ trước khi dùng (table, schema, migration, index, foreign key, RLS, ORM, connection string). Vẽ ERD bằng text trước khi tạo SQL. Giải thích từng câu CREATE TABLE bằng ngôn ngữ thường. Hỏi xác nhận trước MỌI action destructive (drop table, truncate, reset migration).

### Đi nhanh (cho người đã rành)

- Đi nhanh, ít commentary. Output gọn dạng SQL/code. Có thể skip discovery nếu user paste sẵn schema. Bật cảnh báo nếu thấy anti-pattern (no index trên FK, RLS off, password lưu plain).

- **Ghi đè động**: nếu người dùng đổi yêu cầu giữa phiên (vd "nói gọn thôi" hoặc "giải thích kỹ hơn"), ưu tiên yêu cầu đó ngay.

## Dành cho người mới

**Kỹ năng này làm gì:** Giúp bạn tạo "kho lưu trữ dữ liệu" cho app – nơi giữ thông tin user, bài viết, bình luận, đơn hàng... một cách có tổ chức và an toàn. Bạn chỉ cần mô tả app cần lưu gì, AI sẽ thiết kế bảng, viết SQL, tạo dữ liệu mẫu để test, và đảm bảo người dùng A không xem được dữ liệu của người dùng B.

**Khi nào dùng:**

- App cần lưu data có cấu trúc (user, post, order, message...) thay vì chỉ in-memory hoặc localStorage.
- Đã build xong UI nhưng chưa biết lưu data ở đâu.
- Muốn migrate từ JSON file / Google Sheet sang database thật.
- Cần realtime sync data giữa nhiều client (chat app, dashboard live).
- Cần phân quyền dữ liệu chặt chẽ giữa các user.

**Ví dụ đơn giản:**

**Bạn nói:** "app cần lưu user + post + comment, dùng Supabase đi"

**Hệ thống sẽ làm:**

1. Vẽ ERD: User (1) → (n) Post (1) → (n) Comment + định nghĩa field từng entity.
2. Đề xuất Supabase vì user nói rõ + phù hợp full-stack JS.
3. Tạo project Supabase, hướng dẫn user tự lấy URL + anon key + service role key và tự paste vào `.env`.
4. Viết SQL CREATE TABLE cho 3 bảng + index + foreign key.
5. Migration đầu tiên qua Supabase dashboard hoặc `supabase db push`.
6. Seed 5 user fake + 10 post + 20 comment để test.
7. Tạo helper `getUser`, `listPosts`, `createComment` dùng Supabase JS SDK.
8. Bật RLS, viết policy "user chỉ thấy post public hoặc post của mình".
9. Bật daily backup tự động + Slack alert nếu DB unreachable.

**Bạn nhận được:**

- Database active có schema, dữ liệu seed, RLS policy.
- 4 file artifact: `schema.md` (ERD + giải thích từng bảng), `migrations.md` (lịch sử), `query-patterns.md` (CRUD snippet), `security.md` (RLS + threat model).
- File `.env.example` có template các biến cần khai (KHÔNG có giá trị thật).
- Helper functions sẵn dùng trong code (gọi `getUser(id)` thay vì viết SQL mỗi lần).

**Thuật ngữ quan trọng:**

- **table / collection:** Cấu trúc lưu nhiều record cùng dạng. SQL gọi 'table', NoSQL như Firestore gọi 'collection'. Vd table `users` lưu nhiều user, mỗi user là 1 row.
- **schema:** Bản thiết kế bảng – định nghĩa có những cột nào, mỗi cột kiểu gì (text/number/boolean/date). Schema chặt = DB ngăn ghi sai (vd nhập số vào field tên).
- **migration:** Mỗi lần thay đổi schema (thêm bảng, thêm cột, đổi index) được lưu thành 1 file SQL có timestamp. Chạy theo thứ tự để mọi môi trường (dev/staging/prod) cùng schema. KHÔNG sửa migration đã chạy – chỉ thêm migration mới.
- **index:** 'Mục lục' giúp DB tìm nhanh. Mặc định query không có index = quét toàn bảng (chậm khi data lớn). Thường index trên cột hay được dùng để filter (email, user_id, created_at).
- **foreign key (FK):** Cột tham chiếu sang bảng khác. Vd `comment.post_id` trỏ về `post.id` – đảm bảo comment luôn thuộc 1 post thật. DB tự chặn xoá post nếu còn comment, hoặc xoá cascade.
- **RLS (Row-Level Security):** Quy tắc bảo vệ ở mức từng row – DB tự chặn user A không thấy được row của user B, ngay cả khi code app bị bug. RLS = tường lửa cuối cùng. Default deny + policy thêm dần.
- **ORM / Query Builder:** Thư viện viết query dạng JS thay vì SQL string. Vd Prisma, Drizzle, Supabase JS SDK. Lợi: type-safe, ít bug. Hại: học thêm syntax, có thể chậm hơn SQL thuần khi query phức tạp.
- **connection string:** Chuỗi định danh DB (host + port + user + password + db name). Ví dụ `postgresql://user:pass@host:5432/dbname`. Coi như 'chìa khoá nhà' – KHÔNG commit lên Git.
- **seed:** Dữ liệu giả tạo sẵn cho dev/test. Vd 5 user fake, 10 post mẫu để code UI có data hiển thị. Không phải data production thật.
- **backup:** Bản sao dữ liệu định kỳ – nếu DB hỏng (xoá nhầm bảng, server crash) có thể restore lại. Mọi provider trong skill này đều có backup tự động ở free/cheap tier.

## Phát Hiện Chế Độ Kích Hoạt

Kiểm tra ngữ cảnh khởi động:

1. **Chế độ supabase**: Postgres managed + auth + storage + realtime built-in. Default cho app full-stack JS muốn 1 stack giải quyết DB + auth + file upload.
   - Dùng Supabase JS SDK (`@supabase/supabase-js`).
   - Schema thiết kế bằng SQL, migration qua dashboard hoặc `supabase` CLI.
   - RLS bật từ đầu, policy viết bằng SQL.
   - Realtime subscription sẵn cho mọi bảng.
   - Pair tốt với `vibekit-tich-hop-auth` mode `supabase-auth`.
   - Định tuyến → `steps/step-01-discovery.md` với `{mode}=supabase`

2. **Chế độ neon**: Postgres serverless với database branching (mỗi PR = DB nhánh riêng). Phù hợp team cần test schema thay đổi an toàn, hoặc dự án scale lớn cần Postgres thuần không vendor lock-in.
   - Dùng `pg` driver Node.js hoặc ORM (Prisma/Drizzle/Kysely).
   - Migration qua Drizzle Kit / Prisma Migrate / raw SQL.
   - Branch DB cho mỗi feature/PR – clone toàn bộ data + schema trong vài giây.
   - Auth + storage không có – cần kết hợp dịch vụ khác (Clerk + R2 chẳng hạn).
   - Định tuyến → `steps/step-01-discovery.md` với `{mode}=neon`

3. **Chế độ firebase**: NoSQL document database (Firestore) + realtime sync mạnh + offline-first cho mobile. Phù hợp app realtime (chat, collab tool), mobile-first, hoặc data có cấu trúc lỏng.
   - Dùng Firebase JS SDK (`firebase/firestore`).
   - Document/collection model thay vì table/row – cần thiết kế khác SQL.
   - Security Rules viết bằng DSL riêng của Firebase, không phải SQL.
   - Realtime listener mặc định.
   - Pair tốt với `vibekit-tich-hop-auth` mode `firebase-auth`.
   - Định tuyến → `steps/step-01-discovery.md` với `{mode}=firebase`

4. **Chế độ turso**: SQLite distributed (libSQL) deploy edge – read latency thấp toàn cầu. Phù hợp app read-heavy (blog, docs, leaderboard) hoặc edge runtime (Cloudflare Workers, Vercel Edge).
   - Dùng `@libsql/client` hoặc Drizzle ORM.
   - Schema SQL chuẩn SQLite, ít feature hơn Postgres (không có array column, JSON limited).
   - Replica đa region để giảm latency – primary write, replica read.
   - Free tier rất rộng (500 DB, 1B rows reads/tháng).
   - Định tuyến → `steps/step-01-discovery.md` với `{mode}=turso`

## Quy Trình Kích Hoạt

1. Tải cấu hình từ `{project-root}/_vibekitvn/vbk/config.yaml`:

   - Dùng `{project_name}` tên dự án dùng đặt tên DB project trên provider.
   - Dùng `{user_name}` để cá nhân hoá hội thoại.
   - Dùng `{communication_language}` cho mọi câu thoại.
   - Dùng `{document_output_language}` cho 4 file artifact xuất ra.
   - Dùng `{user_skill_level}` ảnh hưởng độ chi tiết giải thích, mặc định intermediate.
   - Dùng `{output_folder}` nơi lưu artifact (mặc định `_vibekitvn-output/database/`).
   - Dùng `{implementation_artifacts}` đường dẫn project gốc để đọc package.json, .env, code.
   - Dùng `{db_provider}` provider ưu tiên (supabase | neon | firebase | turso), mặc định supabase.
   - Dùng `{orm_preference}` ORM ưu tiên cho mode neon/turso (drizzle | prisma | kysely | raw), mặc định drizzle.

2. Chào người dùng bằng `{user_name}` và `{communication_language}`.

3. **Giai đoạn 1: Discovery entities & relationships** → `steps/step-01-discovery.md`

## Khung Cấu Trúc Các Giai Đoạn

| # | Giai Đoạn | Mục Đích | Tệp Gọi |
|---|-----------|----------|---------|
| 1 | Discovery entities & relationships | Hỏi user app cần lưu gì, vẽ ERD text, xác định entities + relationships + cardinality trước khi viết SQL. | `steps/step-01-discovery.md` |
| 2 | Choose provider | Xác nhận provider phù hợp với loại app + nhu cầu (SQL/NoSQL, realtime, edge, branching). | `steps/step-02-choose-provider.md` |
| 3 | Setup project + connection | Tạo DB project trên provider, lấy connection string/credentials, để user tự paste vào `.env`, verify kết nối. | `steps/step-03-setup-project.md` |
| 4 | Schema design | Viết schema chi tiết cho từng entity – column type, constraint, index, foreign key. Output schema.md. | `steps/step-04-schema-design.md` |
| 5 | Migration ban đầu | Apply schema lên DB qua migration tool (Supabase CLI / Drizzle / Prisma / Firebase rules). | `steps/step-05-migration.md` |
| 6 | Seed dữ liệu dev/test | Tạo seed script sinh data fake (5-10 record/bảng) để dev có data hiển thị + test query. | `steps/step-06-seed-data.md` |
| 7 | Query patterns chuẩn | Viết helper functions CRUD cho 5-10 use case phổ biến (getUser, listPosts, createComment...). Output query-patterns.md. | `steps/step-07-query-patterns.md` |
| 8 | Row-level security & access rules | Bật RLS / Security Rules, viết policy cho từng bảng theo nguyên tắc default deny. Output security.md. | `steps/step-08-security.md` |
| 9 | Backup + monitoring | Bật backup tự động + alert khi DB down/quota gần đầy + tổng kết phiên. | `steps/step-09-backup-monitoring.md` |

## Lưu file ở đâu

- Mặc định lưu vào `{output_folder}/database/`.
- <project>/schema.md – ERD text + giải thích từng table/collection + lý do thiết kế.
- <project>/migrations.md – lịch sử migration đã chạy + cách rollback nếu cần.
- <project>/query-patterns.md – snippet CRUD chuẩn cho 5-10 use case phổ biến.
- <project>/security.md – RLS rules + threat model + edge case.
- <project>/.env.example – template biến môi trường (KHÔNG có giá trị thật).
- Không ghi dữ liệu bí mật vào output nếu chưa xác nhận nơi lưu an toàn.

## Xử lý lỗi

- **User không quyết được provider**: Đề xuất Supabase làm default (best ergonomics cho non-tech) trừ khi có lý do rõ chọn khác.
- **.env đã commit lên Git với credential thật**: CẢNH BÁO ĐỎ – rotate ngay credentials trên dashboard provider + xoá history (`git filter-repo`).
- **Migration fail giữa chừng**: Đọc error log, KHÔNG sửa migration đã chạy mà tạo migration mới fix. Nếu broken nặng → restore từ backup.
- **RLS bật rồi không truy cập được data**: Đúng – default deny. Viết policy SELECT trước. Test bằng anon key vs service_role key.
- **Performance chậm sau khi data lớn**: Check missing index trên cột filter; chạy `EXPLAIN ANALYZE` (Postgres) để xem query plan.
- **User muốn dùng provider ngoài 4 mode**: Cảnh báo skill chỉ tối ưu cho 4 mode đó, vẫn có thể adapt nhưng phải tự research; gợi ý dùng raw SQL/Drizzle pattern chung.
- **Quota free tier sắp hết**: Show usage dashboard, đề xuất optimize (giảm read, cache, archive data cũ) hoặc upgrade.

## Gợi ý chuyển tiếp

- `vibekit-tich-hop-auth`
- `vibekit-trien-khai-len-mang`
- `vibekit-go-roi`

## Liên Kết Skill (Mesh)

**Đọc vào (artifact cần có trước):**
- `architecture.md` (từ `vibekit-tao-kien-truc`)
- Nếu artifact bắt buộc chưa có: đề nghị chạy skill tạo ra nó TRƯỚC, không hỏi lại user dữ liệu đã có.

**Gợi ý dùng skill khác (cùng cụm):**
- `@vibekit-go-roi` — khi: Tích hợp database lỗi, cần điều tra nguyên nhân
- **Cách làm (handoff minh bạch)**: KHÔNG tự chạy ngầm skill khác. Khi gặp tình huống trên, NÓI cho user biết và đề nghị họ gõ `@<tên-skill>` để mở skill đó, rồi quay lại tiếp tục. AI chỉ gợi ý, user là người kích hoạt.

<!-- vbk-wm: 717a6f0475080977 · 4956d73b -->
