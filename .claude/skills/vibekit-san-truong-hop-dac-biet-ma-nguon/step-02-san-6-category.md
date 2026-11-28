# Bước 2: Săn 6 Category Edge Case

## Mục Tiêu

Dùng context đã đọc để tìm những gì code mới **chưa handle** trong 6 category edge case kinh điển.

## Quy Tắc Thực Thi Bắt Buộc

- 🎯 Với mỗi category, tự hỏi: "Điều gì xảy ra nếu...?"
- 📝 Mỗi edge case phải có: reproduce scenario cụ thể (không chỉ mô tả mơ hồ).
- ⚖️ Severity: `critical` (data loss/security), `major` (crash/wrong result), `minor` (unexpected behavior), `info`.
- 🚫 Không repeat những gì Blind Hunter đã tìm — tập trung vào những gì cần context để phát hiện.

## 6 Category Edge Case

### Category 1: Null / Empty / Missing

Với mỗi parameter và variable trong code mới:

| Câu hỏi | Kịch bản test |
|---|---|
| Nếu null? | `func(null)` |
| Nếu undefined? | `func(undefined)` |
| Nếu empty string? | `func("")` |
| Nếu empty array? | `func([])` |
| Nếu empty object? | `func({})` |
| Nếu key không tồn tại? | `obj.missingKey` |
| Nếu DB trả về null? | `await db.find()` → null |

Kiểm tra: Code có `?? fallback`, `|| default`, optional chaining `?.`, hoặc explicit null check không?

### Category 2: Concurrency & Race Condition

Với code async hoặc shared state:

| Câu hỏi | Kịch bản test |
|---|---|
| 2 request cùng lúc modify cùng record? | Gọi 2 request song song |
| Check-then-act không atomic? | `if (exists) then create` — window giữa 2 operation |
| Cache invalidation race? | Read từ cache trong khi write đang xảy ra |
| Retry logic có idempotent không? | Gọi lại request đã thành công |
| Transaction rollback có handle không? | Simulate DB error giữa chừng |

### Category 3: Boundary Value

Với numeric input, array index, date, string length:

| Câu hỏi | Kịch bản |
|---|---|
| Value = 0? | `count = 0`, `amount = 0` |
| Value âm? | `index = -1`, `amount = -100` |
| MAX_INT / MAX_SAFE_INTEGER? | Overflow |
| Empty string vs whitespace-only? | `" "` vs `""` |
| Array index = 0? Index = length - 1? | First/last element |
| Date = epoch? Date trong tương lai xa? | 1970-01-01, 9999-12-31 |
| Exactly at limit? Just over limit? | Pagination: page_size = limit |

### Category 4: Error Path

Với mỗi external call (DB, API, file system):

| Câu hỏi | Kịch bản |
|---|---|
| External service timeout? | DB query timeout sau 30s |
| Network error giữa chừng? | Connection reset |
| Partial success? | 3/5 records saved trước khi lỗi |
| Retry exhausted? | Tất cả retry đều fail |
| Error message expose sensitive info? | Stack trace, DB connection string |
| Cleanup có chạy khi error? | File handle, DB connection bị leak |

### Category 5: Type Coercion & Data Shape

Với dynamic typing (JS/Python) hoặc external data:

| Câu hỏi | Kịch bản |
|---|---|
| String "123" vs number 123? | JSON parse từ API |
| `0` falsy nhưng valid value? | `if (count)` bỏ qua count = 0 |
| Array vs single item? | API đôi khi trả [] đôi khi trả object |
| Date string format khác nhau? | "2024-01-01" vs "01/01/2024" |
| Unicode, emoji trong string? | `str.length` vs `[...str].length` |
| Nested object missing key? | `user.address?.city` |

### Category 6: State Mutation

Với mutable state (object, array, class field):

| Câu hỏi | Kịch bản |
|---|---|
| Function mutate input thay vì copy? | `arr.push()` thay vì `[...arr, item]` |
| Shared reference bị modify? | 2 caller cùng dùng 1 object reference |
| State sau error có consistent không? | Partial update rồi throw |
| Cleanup sau test có reset state không? | Jest: state leak giữa test cases |

## Tiêu Chí Hoàn Tất Bước

- [ ] Cả 6 category đã kiểm tra.
- [ ] Mỗi edge case tìm được có: category + reproduce scenario + file:line liên quan + severity.
- [ ] edge_cases_raw[] đã tổng hợp.

<!-- vbk-wm: 717a6f0475080977 · 70c6f7b9 -->
