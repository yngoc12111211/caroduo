# Mode Oneshot – Trivial Task

**Mục đích:** flow rút gọn cho task trivial (sửa typo, comment, format) – bỏ qua plan + review chi tiết để tiết kiệm thời gian.
**Khi dùng:** scope < 5 dòng code, không touch logic nghiệp vụ, không cần test mới, không ảnh hưởng public API.
**KHÔNG dùng:** task touch logic / cần test mới / ảnh hưởng > 1 module → chuyển sang full mode hoặc story.

## Điều kiện tiên quyết

User đã mô tả tác vụ rõ ràng (1 câu).
Đã có access vào codebase và test runner.
Đã verify bằng câu hỏi: 'Có logic cần test mới không?' → Nếu có → abort oneshot.

## Quy Trình 4 bước

1. **Clarify ngắn:** xác nhận task thật trivial bằng 1 câu hỏi (vd 'Bạn chỉ muốn sửa typo ở câu X thôi, đúng chứ?').
2. **Implement:** apply change trực tiếp vào file, không tạo branch phụ.
3. **Verify:** chạy test cũ (`npm test` hoặc equivalent) – mục tiêu là không hồi quy gì, không cần test mới.
4. **Present:** 1 dòng tóm tắt thay đổi + commit message gợi ý theo convention của project.

## Quy tắc bắt buộc

Nếu trong quá trình implement phát hiện task không trivial (touch logic, cần test, multi-module) → ABORT oneshot, chuyển sang full mode.
KHÔNG skip test cũ – luôn chạy ít nhất suite liên quan file vừa sửa.
Commit message vẫn phải theo convention (vd `fix:`, `chore:`, `docs:`).
KHÔNG tự ý refactor thêm dù nhìn thấy chỗ 'xấu' – đó là task khác.

## Ví dụ minh hoạ

✅ 'Sửa typo trong README.md từ teh → the' – OK.
✅ 'Thêm comment giải thích dosOnclick phức tạp' – OK.
❌ 'Sửa lỗi validate email không cover được đuôi .vn' – KHÔNG OK, cần test mới.
❌ 'Format cả file index.ts theo prettier' – KHÔNG OK nếu ảnh hưởng > 5 dòng.

<!-- vbk-wm: 717a6f0475080977 · d70a84ef -->
