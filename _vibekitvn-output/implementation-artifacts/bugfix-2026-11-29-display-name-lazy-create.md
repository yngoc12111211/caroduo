# Bug fix — đặt tên không tạo player row, restore hint trả 403 (2026-11-29)

**Mức độ: trung bình-cao.** Người dùng mới vào trang, bấm sửa tên hiển thị ⇒
API trả 200 nhưng tên **không được lưu** (`UPDATE players` không có row).
Nếu sau đó xóa cookie, `POST /api/session/restore` trả **403** dù ID còn active.
F-13 AC1/AC2 và F-14 AC5 (tên tuỳ ý, không bắt đăng ký) bị sai.

## Phát hiện thế nào

E2E `scripts/e2e-session.mjs` — luồng thật: session → PATCH tên → xóa cookie
→ restore → xóa dữ liệu → restore lại. 13/15 pass; 2 fail ngay bước restore.

## Chuỗi nhân quả

```
middleware.applySession() → UUID + cookie, KHÔNG INSERT players (lazy create)
  ↓
PATCH /api/player/name → setDisplayName()
  → UPDATE players SET display_name=... WHERE id=$1   ← 0 row, silent no-op ❌
  → vẫn trả 200 { name: '...' }
  ↓
POST /api/session/restore { hint: id }
  → findActivePlayer() → SELECT ... deleted_at IS NULL → null ❌ ⇒ 403
```

Cùng gốc với 3 bug trước trong ngày: mọi chỗ ghi DB với UUID từ cookie đều
phải tự `ensurePlayer`. `setDisplayName` là chỗ cuối cùng sót lại.

## Sửa gì

| File | Thay đổi |
|---|---|
| `src/server/repo/names.ts` | `ensurePlayer(db, playerId)` trước `UPDATE` |
| `tests/integration/leaderboard.test.ts` | +1 test: player chưa có row ⇒ `setDisplayName` tự tạo, `findActivePlayer` thấy |
| `scripts/e2e-session.mjs` (mới) | 15 assertion: cookie flags, middleware chặn header giả, PATCH tên, restore, chặn hint giả, anonymize, restore sau xóa |

Không đổi `findActivePlayer`: đúng设计为 chỉ tin row thật, chưa anonymize.
Không đổi `/api/session/restore`: 403 cho hint chưa từng active là hành vi đúng.

## Ghi chú E2E

Restore response có **2 `set-cookie`**: middleware tạo ID mới (vì request không
có cookie) rồi route ghi đè bằng hint ID. Trình duyệt áp dụng theo thứ tự ⇒
cookie cuối thắng. Script phải lấy `set-cookie` cuối — nếu lấy cái đầu sẽ
xóa nhầm ID tạm, tưởng lỗi anonymize. Đây là hành vi đúng của trình duyệt,
không phải bug sản phẩm.

## Tổng hợp E2E sau phiên

`pnpm e2e:play` 34 + `e2e:realtime` 23 + `e2e:ai-match` 17 + `e2e:disconnect`
10 + `e2e:session` 15 + `e2e:pages` 15 + `e2e:rule-vn` 7 = **121 assertion**.
`pnpm verify`: 86 file / 1160 test.
