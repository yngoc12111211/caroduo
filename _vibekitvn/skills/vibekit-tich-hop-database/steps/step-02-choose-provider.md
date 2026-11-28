# Bước 2: Choose Provider

## Mục Tiêu

Xác nhận provider phù hợp với loại app từ stage 1. Nếu user đã set `{db_provider}`, dùng luôn. Nếu chưa, đề xuất theo đặc điểm app + nhu cầu.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 KHÔNG ép user đổi provider nếu họ đã có account/familiar.
- 🛑 KHÔNG dùng NoSQL cho data có nhiều join (post + comment + like + tag) – sẽ khổ về sau.
- ⚠️ Cảnh báo trade-off rõ ràng – mỗi provider có điểm mạnh/yếu riêng.

## Trình Tự Hành Động

### 1. Decision matrix

**Cần auth + storage built-in + 1 stack?** → Supabase.
**Cần Postgres branching (mỗi PR 1 DB)?** → Neon.
**App realtime/mobile/offline-first?** → Firebase Firestore.
**App read-heavy + cần edge latency thấp?** → Turso.
**Đã chọn Vercel + ít backend logic?** → Supabase hoặc Neon (cùng Postgres).
**Đã chọn Cloudflare Pages + Workers?** → Turso (cùng hệ Cloudflare-friendly).

### 2. Trade-off cảnh báo

**Supabase:** RLS có learning curve; vendor lock-in tương đối với realtime/storage.
**Neon:** Auth + storage tự lo; phù hợp khi đã có Clerk/Auth0/Firebase auth.
**Firebase:** schema lỏng = dễ inconsistency; cost tăng nhanh khi read nhiều; query join hạn chế.
**Turso:** SQLite = thiếu một số feature Postgres (không array, không JSON nâng cao, transaction limit).

### 3. Confirm provider + plan

Show recommendation + lý do.
Hỏi: 'Đồng ý dùng <X>? Hay chọn provider khác? Plan free hay paid?'
DỪNG, đợi confirm.

### 4. Set mode

Set mode tương ứng provider để stage sau dùng đúng pattern.

## Cập Nhật Frontmatter Artifact

- Cập nhật `schema.md` section 'Provider': tên provider, lý do, plan, trade-off đã chấp nhận.

## Tiêu Chí Hoàn Tất Bước

- [ ] Provider đã chọn + user confirm.
- [ ] Mode đã set.
- [ ] Trade-off đã được giải thích.

## Bước Tiếp Theo

Tải `steps/step-03-setup-project.md`.

<!-- vbk-wm: 717a6f0475080977 · 388676cd -->
