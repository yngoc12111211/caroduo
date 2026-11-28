# Bước 3: Thực Thi Kỹ Thuật & Sinh Ý Tưởng

## Mục Tiêu

Chạy kỹ thuật đã chọn, áp dụng giao thức chống thiên kiến phân cụm, sinh ≥ 50 ý tưởng (mục tiêu 100+) trước khi chuyển stage.

## Quy Tắc Thực Thi Bắt Buộc

- 🎯 Mục tiêu số lượng: ≥ 50 ý tưởng, lý tưởng 100+.
- 🔄 Giao thức chống thiên kiến: cứ 10 ý tưởng phải chuyển miền sáng tạo.
- 🛑 KHÔNG đánh giá ý tưởng trong giai đoạn này – chỉ ghi và đặt câu hỏi tiếp.
- 💾 Append ý tưởng vào artifact ngay khi tạo, không gom batch.

## Trình Tự Hành Động

### 1. Khởi động kỹ thuật

Đọc kỹ thuật trong frontmatter `techniques_used`.
Trình bày 1 đoạn ngắn về cách kỹ thuật vận hành.
Đặt câu hỏi mở đầu khớp với kỹ thuật (vd SCAMPER → 'Bạn có thể thay thế cái gì trong giải pháp hiện tại?').

### 2. Vòng lặp sinh ý tưởng

Sau mỗi 5 ý tưởng người dùng đưa ra, AI nối thêm 5 ý tưởng kích thích từ kỹ thuật.
Append từng ý tưởng vào file artifact với format `- [<id>] <ý tưởng>`.
Đếm liên tục, hiển thị tiến độ cho người dùng (vd 'Đã có 23 ý tưởng – đi tiếp!').

### 3. Áp dụng giao thức chống thiên kiến

Cứ 10 ý tưởng, dừng và chuyển miền: từ kỹ thuật → trải nghiệm → kinh doanh → ca biên.
Thông báo cho người dùng: 'Chúng ta đang tập trung vào X, giờ chuyển sang Y'.
Nếu kỹ thuật bắt đầu tạo ý tưởng trùng lặp, đề xuất chuyển kỹ thuật khác.

> **Nếu bạn mới bắt đầu (chế độ Giải thích kỹ):**
> - Thiên kiến phân cụm = xu hướng nghĩ mãi quanh một kiểu ý tưởng giống nhau. Ví dụ: cứ nghĩ tính năng app mà quên cách kiếm tiền hay trải nghiệm người dùng.
> - 'Chuyển miền' nghĩa là cố ý đổi góc nhìn để bật ra ý mới: từ tính năng → cách dùng thực tế → cách kiếm tiền → tình huống hiếm gặp.
> - Đừng lo nếu ý tưởng nghe lạ — giai đoạn này càng nhiều và càng đa dạng càng tốt, lọc để sau.

### 4. Đánh dấu mốc 50/100

> Đã có 50 ý tưởng. Tiếp tục đến 100, hay chuyển sang tổ chức?

**DỪNG — đợi phản hồi người dùng trước khi tiếp tục.**

- Nếu **Tiếp 100** → Tiếp vòng lặp.
- Nếu **Chuyển tổ chức** → Nạp `step-04-idea-organization.md`.

### 5. Cập nhật frontmatter

`ideas_generated`: list ngắn gọn các ý tưởng (chỉ tên/ID, không full body).
`stepsCompleted: [1, 2, 3]` khi xong stage này.

## Cập Nhật Frontmatter Artifact

- `stepsCompleted: [1, 2, 3]`
- `ideas_generated: [<list ID>]`

## Tiêu Chí Hoàn Tất Bước

- [ ] ≥ 50 ý tưởng đã được ghi vào artifact.
- [ ] Đã áp dụng giao thức chống thiên kiến ít nhất 4 lần (mỗi 10 ý tưởng).
- [ ] Người dùng đã xác nhận chuyển sang tổ chức.

<!-- vbk-wm: 717a6f0475080977 · 1977bdf8 -->
