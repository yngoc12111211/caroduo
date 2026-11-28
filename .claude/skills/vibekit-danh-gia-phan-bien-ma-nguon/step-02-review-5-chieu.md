# Bước 2: Review 5 Chiều Từ Diff

## Mục Tiêu

Phân tích diff theo 5 chiều độc lập. Mọi nhận xét phải dựa hoàn toàn vào những gì thấy trong diff — không suy đoán ý định, không giả định context.

## Quy Tắc Thực Thi Bắt Buộc

- 🔍 **Nguyên tắc Blind**: Nếu diff không giải thích được tại sao, đó là finding tiềm năng.
- 📝 Ghi finding cụ thể: file + line number + mô tả vấn đề + severity.
- 🚫 Không viết "có thể ý định là..." — chỉ nhận xét code thực tế.
- ⚖️ Severity: `critical` / `major` / `minor` / `info`.

## 5 Chiều Review

### Chiều 1: Logic Correctness

Kiểm tra các dòng `+` (code mới thêm):

- **Conditional logic**: Điều kiện `if/else/switch` có cover đủ case không? Có `else` bị thiếu không?
- **Return paths**: Function mới có return value ở tất cả code path không?
- **Loop bounds**: `for/while` có điều kiện dừng hợp lệ không? Có nguy cơ infinite loop không?
- **Null/undefined access**: Code truy cập `.property` trên giá trị có thể null không mà không check?
- **Off-by-one**: Index trong array/string có đúng không? (`< len` vs `<= len`)
- **Async/await**: Promise có được `await` đúng không? `.catch()` có bị thiếu không?

Format finding:
```
[LOGIC] file.ts:42 — if (user.role === 'admin') thiếu else branch, function không return gì khi role khác
```

### Chiều 2: Security

Kiểm tra các dòng thêm cho security smell:

- **Input không được sanitize**: User input trực tiếp vào SQL query, shell command, file path?
- **Hardcoded credentials**: API key, password, secret trong code?
- **Insecure random**: `Math.random()` dùng cho security context (token, OTP)?
- **Path traversal**: File path từ user input không được validate?
- **Eval/exec**: `eval()`, `exec()`, `Function()` constructor với dynamic input?
- **Sensitive data in log**: Password, token, PII bị log ra?
- **CORS/auth bypass**: Route mới không có middleware auth?

Format finding:
```
[SECURITY][critical] auth.ts:78 — token = req.body.token truyền thẳng vào query, không sanitize
```

### Chiều 3: Performance

Kiểm tra các dòng thêm cho performance issue:

- **N+1 query**: Loop có chứa database call không?
- **Unindexed lookup**: Query không có WHERE clause hoặc JOIN không có index hint?
- **Sync trong async context**: `fs.readFileSync` trong async function?
- **Regex catastrophic backtracking**: Regex phức tạp với nested quantifier?
- **Large payload**: JSON.stringify/parse trên object potentially large không có size limit?
- **Missing cache**: Expensive computation trong hot path không có memoization?

Format finding:
```
[PERF][major] users.ts:156 — getUserById() được gọi trong forEach loop, N+1 database query
```

### Chiều 4: Code Naming & Readability

- **Misleading names**: Function tên `getUser` nhưng code tạo user? Variable `isActive` nhưng chứa số?
- **Magic numbers**: `if (status === 3)` — 3 là gì? Không có constant hay comment.
- **Inconsistent naming**: Cùng một khái niệm dùng nhiều tên khác nhau trong diff (userId vs user_id vs uid)?
- **Function quá dài**: Function mới > 50 dòng mà không có comment giải thích cấu trúc?
- **Dead code**: Dòng bị comment out trong code mới thêm?

Format finding:
```
[NAMING][minor] order.ts:34 — magic number 86400, nên dùng constant SECONDS_PER_DAY
```

### Chiều 5: Edge Cases Từ Diff

Từ diff, xác định edge case **rõ ràng nhìn thấy**:

- Input validation thiếu: function nhận string nhưng không check empty string?
- Array operations không check length trước?
- Division không check denominator = 0?
- Date/time không handle timezone?

*Lưu ý: Edge case phức tạp hơn là việc của `vibekit-san-truong-hop-dac-biet-ma-nguon`. Bước này chỉ ghi những gì thấy ngay trong diff.*

## Tiêu Chí Hoàn Tất Bước

- [ ] Cả 5 chiều đã review.
- [ ] Mỗi finding có: chiều + severity + file:line + mô tả cụ thể.
- [ ] findings_raw[] đã tổng hợp, sẵn sàng cho bước 3.

<!-- vbk-wm: 717a6f0475080977 · 84aaef67 -->
