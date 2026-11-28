# Bước 1: Orientation – Mục Đích & Scope

## Mục Tiêu

Xác định mục đích thay đổi + scope + bối cảnh để user có khung hình dung trước khi đào chi tiết.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 Trình bày toàn output trong 1 message, không chia nhỏ.
- 📋 Mọi code reference dùng format `path:line`.
- 💬 Ngôn ngữ: thoại `{communication_language}`, file output `{document_output_language}`.

## Trình Tự Hành Động

### 1. Phát hiện thay đổi

Source: PR / commit / branch diff / staged. Hỏi user nếu không rõ.
Build diff stat: số file, dòng +/-.

### 2. Phát hiện bối cảnh

Tìm story / spec / PRD liên quan trong `{implementation_artifacts}` + `{planning_artifacts}`.
Tìm sprint-status để biết epic/story key nếu có.
Tìm commit message để rút mục đích.

### 3. Trình bày Orientation

**Mục đích:** 1-2 câu (từ commit message / story / inferred).
**Scope:** số file + nhóm module ảnh hưởng (vd auth, payment, ui-shell).
**Bối cảnh:** story key nếu có + link spec.
**Ràng buộc:** notable constraint (vd 'không break API public', 'phải backward compatible').
**Reviewer focus:** 3-5 điểm cần chú ý nhất (security, performance, edge case).

### 4. Pause point

Hỏi user: 'Có bối cảnh nào tôi đang miss không? Sẵn sàng walkthrough?'

## Cập Nhật Frontmatter Artifact

- Không tạo file – stage 1 chỉ chuẩn bị context in-memory.

## Tiêu Chí Hoàn Tất Bước

- [ ] Mục đích + scope + bối cảnh trình bày.
- [ ] Reviewer focus list 3-5 điểm.
- [ ] User xác nhận đi tiếp.

<!-- vbk-wm: 717a6f0475080977 · bdd3eafc -->
