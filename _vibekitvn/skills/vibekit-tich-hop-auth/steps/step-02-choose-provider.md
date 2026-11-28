# Bước 2: Choose Provider

## Mục Tiêu

Xác nhận provider phù hợp với requirement từ stage 1 + framework + DB hiện có. Nếu user đã set `{auth_provider}`, dùng luôn; nếu chưa, đề xuất theo decision matrix.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 KHÔNG ép user đổi provider nếu họ familiar với 1 cái rồi.
- 🛑 KHÔNG dùng next-auth nếu user là beginner – curve config nhiều.
- ⚠️ Cảnh báo trade-off rõ – mỗi provider có pricing + lock-in khác nhau.

## Trình Tự Hành Động

### 1. Decision matrix

**Đã dùng Supabase DB?** → Supabase Auth (1 stack, RLS dùng `auth.uid()` luôn).
**Cần ship nhanh + UI prebuilt đẹp + organizations B2B?** → Clerk.
**Đã dùng Firebase / cần phone OTP / mobile-first?** → Firebase Auth.
**Cần kiểm soát hoàn toàn + không vendor lock + DB tự host?** → next-auth (Auth.js v5).
**Là Next.js App Router + cần MFA + magic link?** → Clerk hoặc Supabase Auth.
**SaaS B2B đa tenant + invitation?** → Clerk Organizations hoặc next-auth + adapter custom.

### 2. Trade-off cảnh báo

**Supabase Auth:** UI tự build (không có prebuilt component đẹp); auth tightly coupled với Supabase DB.
**Clerk:** Pricing theo MAU – free 10k, sau đó $25/10k. UI customizable nhưng có Clerk branding ở free.
**Firebase Auth:** UI tự build; integration với non-Firebase DB cần webhook hoặc Cloud Function.
**next-auth:** Setup nhiều bước, debug khó, nhưng free + flexible. Cần DB adapter.

### 3. Confirm provider + plan

Show recommendation + lý do.
Hỏi: 'Đồng ý dùng <X>? Free tier hay paid? Có cần Organizations B2B không?'
DỪNG, đợi confirm.

### 4. Set mode

Set mode tương ứng để stage sau dùng đúng SDK pattern.

## Cập Nhật Frontmatter Artifact

- Cập nhật `auth-flow.md` section 'Provider': tên, lý do, plan, trade-off đã chấp nhận.

## Tiêu Chí Hoàn Tất Bước

- [ ] Provider đã chọn + user confirm.
- [ ] Mode đã set.
- [ ] Trade-off đã giải thích.

## Bước Tiếp Theo

Tải `steps/step-03-setup-project.md`.

<!-- vbk-wm: 717a6f0475080977 · 533027d2 -->
