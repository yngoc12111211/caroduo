# Bước 1: Thu Thập Ngữ Cảnh

## Mục Tiêu

Xác định nguồn code cần review (diff / commit / branch) + load spec/story để chuẩn bị 3 lớp review.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 KHÔNG chỉnh sửa file – bước này chỉ đọc.
- 📋 Prompt activate workflow CHÍNH LÀ mục tiêu – không phải gợi ý.
- 🎯 Dùng context hội thoại trước skill activate – không bảng trắng.

## Trình Tự Hành Động

### 1. Chuỗi phân tầng xác định mục tiêu (dừng ngay khi xác định được)

**Tầng 1 – Đối số rõ ràng:** user truyền PR / commit / branch / spec / diff trong tin nhắn?
  • PR → `gh pr view` để phân giải nhánh/SHA.
  • Commit / branch → dùng trực tiếp.
  • Spec file → set `{spec_file}`. Check frontmatter `baseline_commit` để dùng làm baseline.
  • Quét keyword diff-mode: 'staged' / 'uncommitted' / 'branch diff' / 'commit range' / 'this diff'.
  • Nhiều keyword khớp → ưu tiên cụ thể nhất.
**Tầng 2 – Hội thoại gần đây:** vài tin nhắn cuối có lộ ý không? Áp cùng quét.
**Tầng 3 – Sprint status:** quét `*sprint-status*` trong implementation/planning artifacts.
  • 1 story `review` → gợi ý + xác nhận với user (Y/N).
  • Nhiều story → trình bày option đánh số + tùy chọn manual.
**Tầng 4 – Git status:** nếu HEAD không phải `main` → xác nhận 'review branch này so main?'.
**Tầng 5 – Hỏi:** rơi xuống menu chỉ dẫn 2.

### 2. Hỏi user (Tầng 5)

Trình bày 5 option:
  • Thay đổi chưa commit (staged + unstaged).
  • Chỉ staged.
  • Branch diff so base (hỏi base nào).
  • Commit range (hỏi range).
  • Diff hoặc danh sách file user cung cấp.

> Bạn muốn review gì? Chọn 1 trong 5 option trên.

**DỪNG — đợi phản hồi người dùng trước khi tiếp tục.**

### 3. Build {diff_output}

**Staged:** `git diff --cached`.
**Uncommitted:** `git diff HEAD`.
**Branch diff:** verify base tồn tại trước → `git diff <base>...HEAD`. Nếu base lỗi: DỪNG hỏi base hợp lệ.
**Commit range:** verify resolve được. Nếu không: DỪNG hỏi range hợp lệ.
**User-provided diff:** validate non-empty + parse được unified diff. Nếu lỗi: DỪNG hỏi diff hợp lệ.
**File list:** verify mỗi path tồn tại. Build qua `git diff HEAD -- <paths>`. Untracked → `git diff --no-index /dev/null <path>`. Diff rỗng → hỏi review toàn file?
Sau khi build: verify non-empty. Rỗng → DỪNG: 'không có gì để review'.

### 4. Set spec context

Nếu `{spec_file}` đã set (Tầng 1/2): verify exist + readable → set `{review_mode} = full`.
Nếu chưa: hỏi user có spec/story không.
  • Có → set spec_file + verify → `review_mode = full`.
  • Không → `review_mode = no-spec`.

### 5. Load context docs (full mode)

Nếu spec frontmatter có `context: [...]`: load từng tài liệu reference.
Cảnh báo user về tài liệu không tìm thấy.

### 6. Size check

Diff > ~3000 dòng → cảnh báo + đề xuất chia theo nhóm file.
User đồng ý chia: thống nhất nhóm đầu, narrow `{diff_output}`, list các nhóm còn lại để theo dõi.

### 7. Checkpoint

Tóm tắt: thống kê diff (số file, dòng +/-), `{review_mode}`, spec/context docs đã load.

> Tóm tắt như trên. Xác nhận để chạy 3 lớp review (Y/N)?

**DỪNG — đợi phản hồi người dùng trước khi tiếp tục.**

## Cập Nhật Frontmatter Artifact

- Runtime state: `diff_output`, `spec_file`, `review_mode`, `story_key`.

## Tiêu Chí Hoàn Tất Bước

- [ ] Có `diff_output` non-empty.
- [ ] Có `review_mode` xác định.
- [ ] User xác nhận checkpoint.

<!-- vbk-wm: 717a6f0475080977 · e9a9ccee -->
