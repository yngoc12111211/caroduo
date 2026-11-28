# Bước 3: Ghi Session Checkpoint

## Mục Tiêu

Compose file session-state.md và ghi vào planning_artifacts.

## Quy Tắc Thực Thi Bắt Buộc

- 📝 Dùng format chuẩn — vibekit-bat-dau-lai parse theo format này.
- 🕐 saved_at phải là ISO-8601 UTC timestamp hiện tại.
- ✅ Ghi đủ tất cả sections — section rỗng vẫn phải có header.
- 🛑 Nếu không xác định được planning_artifacts path, fallback về `_vibekitvn-output/planning-artifacts/`.

## Trình Tự Hành Động

### 1. Compose session-state.md

Frontmatter: version, saved_at (ISO UTC), skill: vibekit-ghi-nho.
Section 'Đang làm gì': 1-2 câu mô tả task/story/feature hiện tại.
Section 'Hoàn thành trong phiên này': done_items[] dạng `- [x] item`.
Section 'Đang dở': in_progress[] dạng `- [ ] item — đang ở bước X`.
Section 'Files đang active': active_files[] với ghi chú ngắn.
Section 'Quyết định quan trọng': key_decisions[] với lý do.
Section 'Artifact liên quan': artifact_refs[] với path đầy đủ.
Section 'Bước tiếp theo': next_steps[] đánh số, mục đầu tiên label [Làm ngay].

### 2. Ghi file

Write `{planning_artifacts}/session-state.md`.

### 3. Print confirmation

In thông báo ngắn gọn trong {communication_language}.
Format: '✅ Checkpoint đã lưu tại [path] | Hôm sau: vibekit-bat-dau-lai để tiếp tục'
1 dòng tóm tắt: đang làm gì + bước tiếp theo đầu tiên.

## Tiêu Chí Hoàn Tất Bước

- [ ] session-state.md tồn tại tại đúng path.
- [ ] Frontmatter có saved_at hợp lệ.
- [ ] Tất cả sections có mặt.
- [ ] Confirmation đã in.

<!-- vbk-wm: 717a6f0475080977 · ef982dc8 -->
