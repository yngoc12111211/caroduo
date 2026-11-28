# Bước 1: Discovery Yêu Cầu Auth

## Mục Tiêu

Hiểu app cần auth thế nào TRƯỚC KHI chọn provider. Hỏi user 5 câu nghiệp vụ, đọc code hiện có để gợi ý, vẽ flow diagram bằng text. Sai stage này = chọn nhầm provider, đập đi làm lại.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 KHÔNG chọn provider khi chưa hiểu requirement.
- 🛑 KHÔNG copy auth flow từ tutorial – mỗi app có user persona khác nhau.
- 📂 Đọc code FE (header, sidebar, route file) để biết app đã có placeholder login chưa.

## Trình Tự Hành Động

### 1. Hỏi 5 câu nghiệp vụ

1. Ai sẽ login? (end-user public / nội bộ team / cả hai / B2B với organizations)
2. Login bằng gì? (email+password / Google / GitHub / Apple / Magic link / Phone OTP / SSO)
3. Có cần verify email trước khi dùng app không?
4. Có cần MFA không? Nếu có, cho mọi user hay chỉ admin?
5. Có role/permission không? (vd admin/editor/user) – nếu có, kể tên role + quyền.

### 2. Đọc code FE để gợi ý

Quét `src/app/layout.tsx` (Next App Router) hoặc `src/App.tsx` (SPA) tìm placeholder header/sidebar.
Quét route file – tìm route nào nên public, route nào nên protected.
Tìm component `<UserButton>`, `<LoginForm>`, `<SignOut>` đã có chưa.
Đọc `package.json` xem có cài sẵn auth lib nào (clerk, firebase, supabase, next-auth).

### 3. Vẽ auth flow text

Vẽ flow đăng ký + đăng nhập + đăng xuất bằng text:

```text
Sign-up flow:
  User → /sign-up → nhập email + password → submit
  → provider create user → gửi email verify
  → user click link → /verify-email → mark verified
  → redirect /onboarding → setup profile (name, avatar)
  → redirect /dashboard

Sign-in flow:
  User → /sign-in → nhập email+password HOẶC click 'Login Google'
  → provider verify → set session cookie
  → redirect /dashboard (hoặc redirectTo nếu có)

Sign-out flow:
  User → click logout → POST /api/sign-out
  → provider revoke session → clear cookie
  → redirect /
```

### 4. Confirm với user

Show flow diagram, hỏi: 'Đúng nhu cầu chưa? Cần thêm flow nào (forgot password, change email, delete account)?'
DỪNG, đợi user confirm.

### 5. Note edge case

Account linking (1 user có cả Google + email/password)?
Multi-tenant (1 user thuộc nhiều organization)?
Soft-delete user (giữ data sau khi xoá tài khoản)?
GDPR export + delete data?
Anonymous/guest user (cho thử trước khi đăng ký)?

## Cập Nhật Frontmatter Artifact

- Tạo `{output_folder}/auth/<project>/auth-flow.md` với section 'Discovery': danh sách requirement, flow diagram, edge case.

## Tiêu Chí Hoàn Tất Bước

- [ ] 5 câu nghiệp vụ đã được trả lời.
- [ ] Flow diagram đã vẽ + user confirm.
- [ ] Edge case đã ghi vào auth-flow.md.

## Bước Tiếp Theo

Tải `steps/step-02-choose-provider.md`.

<!-- vbk-wm: 717a6f0475080977 · 710d6781 -->
