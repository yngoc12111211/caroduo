# NFR-A5 — Phân biệt quân bằng hình dạng (2026-11-30)

Trạng thái: **implemented + verified** · Tuân thủ WCAG 2.1 AA (không dùng màu làm tín hiệu duy nhất).

## 1. Vấn đề

PRD 9.3 NFR-A5 yêu cầu quân Đen/Trắng khác **hình dạng**, không chỉ màu. Trước
đây `drawBoard` vẽ cả hai là đường tròn giống hệt, khác nhau ở `fillStyle`
(đen `#1f1b16` / trắng `#ffffff`) và quân Trắng có thêm viền. Người mù màu hoặc
xem ở chế độ grayscale không phân biệt được hai bên.

## 2. Giải pháp

- Quân **Đen**: thêm chấm vuông ở tâm, màu kem `#f0e6d2` (`BOARD_THEME.blackMark`).
- Quân **Trắng**: giữ nguyên (trơn + viền `whiteEdge`) — như vậy hai bên khác
  rõ ràng: **có chấm / không có chấm**.
- Kích thước chấm `max(2, radius * 0.5)` — đủ nhìn trên mobile 15×15 lẫn 19×19.
- Vẽ bằng `fillRect`, KHÔNG thêm lệnh `arc`/`stroke` ⇒ các test AC3/AC4 về số
  lệnh vẽ và màu vẫn đúng; bundle không đổi, hiệu năng đo 0.233ms/lần vẽ bàn đầy.
- Áp dụng đồng bộ ở **3 nơi**:
  1. `src/client/board/draw.ts` — bàn thật (live + replay + daily + readonly).
  2. `src/client/board/draw-preview.ts` — quân mờ lúc chờ double-tap
     (`previewBlackMark`) để chấm không "hiện ra" sau khi xác nhận nước.
  3. `src/app/rules/page.tsx` — ô minh hoạ trong bảng luật (SSR tĩnh); chấm là
     `<span>` vuông `background:#f0e6d2`, không dùng `border-radius` để test
     đếm vòng tròn của AC2 vẫn đúng.

## 3. Test

- `tests/unit/board-draw.test.ts`: +3 test NFR-A5 — quân Đen có đúng 1 chấm
  tại tâm / quân Trắng không có; bàn 15×15 đầy 113 chấm cho 113 quân Đen;
  preview Đen có chấm, preview Trắng không.
- `tests/unit/rules-page.test.ts`: +1 test — số chấm bằng số ký tự `X` trong
  patterns của bảng luật.
- 2 test cũ cập nhật cho đúng chuỗi lệnh mới (chấm là `fillRect` cuối của preview).
- Phát hiện và sửa lỗi trong lúc test: ban đầu đặt `blackMark = #fdf8ec`
  (trùng màu giấy) ⇒ vô hình; đổi sang `#f0e6d2` để phân biệt được với nền.

## 4. Verification

- `$env:COOKIE_HMAC_SECRET=…; pnpm.cmd verify` ⇒ **102 file / 1293 test pass**,
  coverage core rules **100%**, typecheck sạch (1 warning lint cũ không chặn).
- Rebuild Docker `app` + `ws` xong.
- E2E hồi quy qua Caddy: pages **30/30**, daily **12/12**, AI+matchmaking
  **17/17**, rematch **13/13**, health **4/4**, alerts exit 0.

## 5. Ghi chú

- `role="grid"` + `aria-label` (NFR-A3), focus bàn phím (A2), reduced-motion (A4)
  và screen reader (A6) đã có từ trước; NFR-A5 là mảnh còn thiếu để đạt mục
  tiêu "WCAG 2.1 AA một phần" như PRD đã cam kết.
- Không dùng SVG/image — nhất quán với nguyên tắc "CSS/canvas thuần, không
  dependency, không asset" của dự án.
