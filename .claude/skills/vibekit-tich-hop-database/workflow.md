# Workflow: Tích Hợp Database – Setup Lưu Trữ Dữ Liệu Production-Ready

## Mục Tiêu Workflow

Đưa non-tech vibe coder từ trạng thái "chưa có DB" về "DB production-ready với schema + migration + seed + RLS + backup", trong 60-90 phút, với 4 provider option theo nhu cầu app.

## Biến Vận Hành

- `{project_name}`
- `{user_name}`
- `{communication_language}`
- `{document_output_language}`
- `{user_skill_level}`
- `{output_folder}`
- `{implementation_artifacts}`
- `{db_provider}`
- `{orm_preference}`

## Cầu Nối Theo Chế Độ

- Chế độ `supabase` → Postgres + RLS + Realtime + JS SDK
- Chế độ `neon` → Postgres branching + Drizzle/Prisma ORM + app-level access control
- Chế độ `firebase` → Firestore NoSQL + Security Rules + realtime listener
- Chế độ `turso` → SQLite edge + libSQL + Drizzle ORM + read-replica

## Sơ Đồ Giai Đoạn

### Giai đoạn 1: Discovery entities & relationships

**Mục đích:** ERD + edge case.

**Tệp liên quan:**
- `steps/step-01-discovery.md`

**Điều kiện thoát:** ERD đã confirm.

### Giai đoạn 2: Choose provider

**Mục đích:** Provider + plan + trade-off.

**Tệp liên quan:**
- `steps/step-02-choose-provider.md`

**Điều kiện thoát:** Provider chọn + mode set.

### Giai đoạn 3: Setup project + connection

**Mục đích:** Tạo DB cloud + .env + SDK install.

**Tệp liên quan:**
- `steps/step-03-setup-project.md`

**Điều kiện thoát:** Ping test pass.

### Giai đoạn 4: Schema design

**Mục đích:** SQL/collection definition đầy đủ + index.

**Tệp liên quan:**
- `steps/step-04-schema-design.md`

**Điều kiện thoát:** schema.md đã đủ.

### Giai đoạn 5: Migration ban đầu

**Mục đích:** Apply schema lên DB cloud.

**Tệp liên quan:**
- `steps/step-05-migration.md`

**Điều kiện thoát:** Bảng đã có trên dashboard.

### Giai đoạn 6: Seed dữ liệu dev/test

**Mục đích:** Faker data 5-10 record/bảng.

**Tệp liên quan:**
- `steps/step-06-seed-data.md`

**Điều kiện thoát:** DB có data hiển thị.

### Giai đoạn 7: Query patterns chuẩn

**Mục đích:** 5-10 helper CRUD type-safe.

**Tệp liên quan:**
- `steps/step-07-query-patterns.md`

**Điều kiện thoát:** query-patterns.md + smoke test pass.

### Giai đoạn 8: Row-level security & access rules

**Mục đích:** RLS + policy + test 2 user.

**Tệp liên quan:**
- `steps/step-08-security.md`

**Điều kiện thoát:** security.md đầy đủ + test pass.

### Giai đoạn 9: Backup + monitoring

**Mục đích:** Backup tự động + alert + restore test.

**Tệp liên quan:**
- `steps/step-09-backup-monitoring.md`

**Điều kiện thoát:** Backup verify + tổng kết.

## Xử Lý Lỗi Trong Workflow

- **Migration fail** → Tạo migration fix mới, không sửa migration cũ.
- **RLS deny tất cả** → Đúng default; viết policy SELECT trước.
- **.env leak Git** → Rotate ngay + xoá history.
- **Quota sắp hết** → Optimize query/cache hoặc upgrade plan.

## Đầu Ra Workflow

- {output_folder}/database/<project>/schema.md
- {output_folder}/database/<project>/migrations.md
- {output_folder}/database/<project>/query-patterns.md
- {output_folder}/database/<project>/security.md
- .env.example ở project root
- DB cloud active + RLS + backup

<!-- vbk-wm: 717a6f0475080977 · 7644fedd -->
