# Bước 4: Run Tests

## Mục Tiêu

Thực thi test bằng lệnh dự án + sửa nếu fail.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 Test fail → SỬA NGAY trước khi tiếp.
- 🧪 Test phải verify được hành vi quan sát, không chỉ kiểm tra implementation detail.

## Ranh Giới Ngữ Cảnh

- Không skip test đã fail bằng cách comment out – phải fix hoặc note rõ là known-failing.
- Step này không sửa code source – chỉ viết test + chạy.

## Trình Tự Hành Động

### 1. Detect command

`npm test` / `pnpm test` / `yarn test` / `pytest` / `go test ./...`.

### 2. Run + capture

Chạy + capture output.
Fail → debug + sửa.
3 attempt fail → DỪNG, hỏi user.

## Tiêu Chí Hoàn Tất Bước

- [ ] Test pass.
- [ ] Mọi test fail có note rõ là đã fix hay là known-issue có ticket.
- [ ] Mọi test viết ra đã chạy + kết quả pass/fail được ghi nhận chính xác.

<!-- vbk-wm: 717a6f0475080977 · 981685a8 -->
