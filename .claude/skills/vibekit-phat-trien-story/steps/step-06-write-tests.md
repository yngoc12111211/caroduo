# Bước 6: Bộ Test Toàn Diện

## Mục Tiêu

Mở rộng test coverage ngoài unit test cơ bản: integration, E2E, edge case.

## Quy Tắc Thực Thi Bắt Buộc

- 🚧 Edge case + happy path nghĩ song song, không vẽ happy path xong mới vá edge case.
- ✅ Mọi tuyên bố 'tests pass' phải có log thực từ runner; không nói khống.
- 🧪 Test phải verify được hành vi quan sát, không chỉ kiểm tra implementation detail.

## Ranh Giới Ngữ Cảnh

- Không skip test đã fail bằng cách comment out – phải fix hoặc note rõ là known-failing.
- Step này không sửa code source – chỉ viết test + chạy.

## Trình Tự Hành Động

### 1. Unit test

Cho mọi business logic + chức năng cốt lõi do task thêm/sửa.

### 2. Integration test

Cho tương tác giữa các component nếu story yêu cầu.

### 3. End-to-end test

Cho luồng người dùng quan trọng nếu story yêu cầu.

### 4. Edge case + error handling

Liệt kê edge case từ Dev Notes – cover hết.
Test xử lý lỗi (timeout, null, permission, …).

## Cập Nhật Frontmatter Artifact

- Chưa cập nhật.

## Tiêu Chí Hoàn Tất Bước

- [ ] Unit + integration + E2E (nếu cần) đầy đủ.
- [ ] Edge case + error path đã cover.
- [ ] Mọi test fail có note rõ là đã fix hay là known-issue có ticket.
- [ ] Mọi test viết ra đã chạy + kết quả pass/fail được ghi nhận chính xác.

<!-- vbk-wm: 717a6f0475080977 · c01b853e -->
