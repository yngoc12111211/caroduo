# Bước 4: Emotional Response

## Mục Tiêu

Map cảm xúc target ở mỗi giai đoạn user journey.

## Quy Tắc Thực Thi Bắt Buộc

- 🎯 Map mã user nhập sang skill duy nhất, không gộp nhiều skill vào một lượt.
- 🛡️ Nếu mã không hợp lệ, hiển thị lại menu thay vì đoán ý user.
- 🔁 Truyền nguyên vẹn context biến runtime cho skill con, không cắt bớt.

## Ranh Giới Ngữ Cảnh

- Step này CHỈ định tuyến – không thực thi nội dung skill con tại đây.
- Không cache lại kết quả skill cũ vào lượt mới – mỗi lần dispatch là phiên độc lập.

## Trình Tự Hành Động

### 1. Emotion map

5 giai đoạn: awareness → onboarding → core action → completion → re-engagement.
Mỗi giai đoạn: cảm xúc target (vd 'tò mò → tự tin → hài lòng → tự hào → mong chờ').

### 2. Trigger cảm xúc

Mỗi cảm xúc cần thiết kế gì để kích hoạt? (vd tự hào → micro-celebration sau khi hoàn thành).

### 3. Cảm xúc cần TRÁNH

Lo lắng (vd hỏi quá nhiều thông tin), bực bội (vd loading lâu không có feedback), bối rối (vd menu rối).
Map vào touch point cụ thể trong sản phẩm.

## Cập Nhật Frontmatter Artifact

- Artifact: `stepsCompleted` thêm `'step-04'`, `emotion_map`.

## Tiêu Chí Hoàn Tất Bước

- [ ] Emotion map 5 giai đoạn đầy đủ.
- [ ] Trigger + emotion-to-avoid xác định.
- [ ] Skill con đã nhận đủ context + persona pointer.
- [ ] User đã được thông báo rõ skill nào sẽ chạy tiếp theo.

<!-- vbk-wm: 717a6f0475080977 · 10e9862a -->
