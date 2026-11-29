# F-12 AC2 — Sweep 3 profile người (2026-11-29)

**Kết luận: giữ nguyên `AI_CALIBRATION.blunderRate = 0.32`.** Phát hiện này
làm rõ giới hạn của proxy 53.8%, không thay thế đo người thật.

## Làm gì

Thêm chế độ `node scripts/benchmark-ai.mjs --profiles` — quét cùng lúc 3 mức
"người mô phỏng" (`averagePolicy` với `winAwareness`/`blockAwareness` khác
nhau), 80 ván/ô, đổi màu 50/50, seed cố định.

## Kết quả (tỷ lệ AI thắng)

| blunderRate | người yếu | người trung bình | người khá |
|---|---|---|---|
| 0.25 | 68.8% | 60.0% | 51.2% |
| 0.30 | 63.7% | 48.8% | 50.0% |
| **0.32 (hiện tại)** | **62.5%** | **53.8%** | **46.3%** |
| 0.35 | 63.7% | 53.8% | 38.8% |
| 0.40 | 56.3% | 50.0% | 42.5% |

## Ý nghĩa

- AC2 nói "thắng 40–60% trước **người trung bình**" — profile trung bình
  (0.95/0.85) đang **53.8%, nằm giữa dải**. Đúng spec.
- AI thắng **62.5% trước người yếu** — ngoài dải, nhưng AC2 KHÔNG yêu cầu
  đạt 40–60% ở mức yếu. Đổi calibration để "đẹp" ở mức yếu (0.40 cho 56.3%)
  sẽ đẩy AI về 42.5% trước người khá — gần ranh giới dưới, dễ vượt khi đổi
  seed. Không có cơ sở để ưu tiên mức yếu hơn mức trung bình.
- Dải kết quả 46.3%–62.5% cho thấy **proxy mô phỏng có độ nhạy cao với định
  nghĩa "người"**. Đây chính là lý do F-12 AC2 vẫn cần người thật xác nhận
  sau launch; scrimmage chỉ là tín hiệu sàng lọc.

## Không thay đổi

- `src/core/ai/calibration.ts` giữ nguyên (0.32).
- Gateway/AI flow giữ nguyên.
- Chỉ `scripts/benchmark-ai.mjs` thêm flag `--profiles` (không ảnh hưởng CI,
  chế độ mặc định in bảng cũ y hệt).
