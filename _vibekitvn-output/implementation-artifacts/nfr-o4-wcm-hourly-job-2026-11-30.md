# NFR-O4 — Job WCM mỗi giờ (2026-11-30)

Trạng thái: **implemented + verified trên PostgreSQL thật**.

## 1. Vấn đề

PRD 9.5 NFR-O4 yêu cầu job chạy mỗi giờ để đếm WCM (số ván hoàn thành trong 7
ngày gần nhất). Trước đó WCM chỉ được ghi inline (`recordWcm`) ngay khi ván kết
thúc. Nếu gateway crash giữa lúc ván xong và lúc ghi WCM thì số liệu bị sót vĩnh
viễn — mà WCM là north-star metric (cảnh báo NFR-O5 cũng phụ thuộc vào nó).

## 2. Giải pháp — RECOMPUTE, không cộng dồn

`src/server/repo/wcm-backfill.ts` (`recomputeWcm`) **tính lại `wcm_daily` từ
bảng `games`** trong cửa sổ nhìn lại (mặc định 14 ngày = 7 gần + 7 trước):

- `AI_EXCLUDED` dùng chung với 6-4/7-1/7-2 ⇒ ván AI KHÔNG vào WCM.
- Chỉ ván `status IN ('black_win','white_win','draw')` có `ended_at`.
- `DELETE` các ngày trong cửa sổ rồi `INSERT ... ON CONFLICT DO UPDATE` —
  idempotent, chạy lại bao nhiêu lần cũng ra một kết quả. Không đụng ngày cũ
  ngoài cửa sổ.
- Toàn bộ nằm trong **1 transaction** (`db.transaction`) ⇒ không có cửa sổ ngắn
  `/metrics` thấy `wcm_daily` rỗng; job crash ⇒ rollback, lần sau tự sửa.

`scripts/wcm-job.mjs` là CLI mỏng: dùng `createPgDb(pool)` (adapter production
thật, có transaction khoá 1 connection) thay vì tự bọc `Db` — chính lỗi này đã bị
bắt khi chạy thật lần đầu (`wcm-job không cần transaction`) và đã sửa.

Đóng gói: service `jobs` trong `docker-compose.yml` dùng chung stage `migrator`
(đã có `pg` + `dist`), profile `tools`, copy script trong `Dockerfile`. Script
pnpm `wcm:job`. Cron trong `docs/deploy.md` mục 7 chạy đầu mỗi giờ.

## 3. Test + verification

- `tests/integration/wcm-backfill.test.ts` — 5 test trên **PGlite + schema
  migration thật**: đếm đúng PvP (loại AI), ghi đè giá trị rác, idempotent ×3,
  không đụng ngày ngoài cửa sổ, sửa ván bị sót, `RangeError` cho lookback xấu.
- `tests/unit/wcm-job.test.ts` — 5 test hợp đồng CLI: shebang, import logic đã
  compile (không copy SQL — I3), exit 0/1/2, đóng pool, script pnpm + compose
  profile + image + cron trong runbook.
- `pnpm verify`: **104 file / 1303 test pass**, coverage engine 100%.
- Chạy thật trong Docker PostgreSQL (`docker compose --profile tools run --rm
  jobs node scripts/wcm-job.mjs`):
  - lần 1: `WCM recomputed 2026-11-17..2026-11-30: 91 trận / 2 ngày.`
  - chạy lại: cùng kết quả (idempotent).
  - `--lookback 30`: `2026-11-01..2026-11-30: 91 trận / 2 ngày.` (không đổi số
    vì dữ liệu chỉ có trong 2 ngày).
  - `--lookback 0`: in lỗi + exit 2 đúng hợp đồng.
- Health 4/4 + alerts exit 0 sau khi job chạy (xác nhận không làm metrics hỏng).

## 4. Ghi chú

- Job chạy riêng, không nằm trong process ws/app ⇒ không tăng RAM/CPU của VPS
  `$5/tháng` ngoài 1 phút mỗi giờ.
- Không migration mới — bảng `wcm_daily` đã có từ `001_init.sql`.
- Cron chưa được cài trên VPS thật (chưa có domain/production); runbook đã sẵn
  sàng,script đã chạy thật trong compose.
