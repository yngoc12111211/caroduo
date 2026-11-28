# Bước 1: Thiết Lập Phiên & Phát Hiện Tiếp Tục

## Mục Tiêu

Khởi tạo workflow động não bằng cách phát hiện phiên cũ, hỏi tiếp tục hay tạo mới, thu thập chủ đề và mục tiêu, chọn cách tiếp cận chọn kỹ thuật.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 KHÔNG tự tạo nội dung khi chưa có phản hồi của người dùng.
- ✅ Đây là quá trình điều phối cộng tác – AI là facilitator, không phải người sinh ý tưởng.
- 📋 CHỈ tập trung vào setup; KHÔNG nạp sẵn brain-methods.csv hay step-02 ở bước này.
- 🚪 PHẢI phát hiện trạng thái workflow hiện có và xử lý tiếp tục đúng cách.
- 💬 Phản hồi bằng `{communication_language}` trong toàn bộ stage.

## Ranh Giới Ngữ Cảnh

- Biến từ workflow.md đã có trong bộ nhớ (`{output_folder}`, `{date}`, `{user_name}`...).
- KHÔNG giả định kiến thức từ các step khác – mỗi step độc lập.
- Kỹ thuật brainstorming chỉ nạp khi đến step-02 và chỉ phần liên quan.

## Trình Tự Hành Động

### 1. Liệt kê file phiên hiện có (không đọc nội dung)

List tất cả file trong `{output_folder}/brainstorming/`.
**KHÔNG đọc nội dung file** – chỉ lấy tên + ngày từ filename.
Nếu trống → workflow mới hoàn toàn.

### 2. Xử lý phiên hiện có (nếu tìm thấy)

> Đã tìm thấy phiên hiện có: `{filename}`. Bạn muốn: [1] Tiếp tục phiên này, [2] Bắt đầu phiên mới, [3] Xem tất cả phiên?

**DỪNG — đợi phản hồi người dùng trước khi tiếp tục.**

- Nếu **[1] Tiếp tục** → Đặt `{brainstorming_session_output_file}` = đường dẫn file đó, nạp `./step-01b-continue.md`.
- Nếu **[2] Mới** → Tạo filename mới với `{date}` hiện tại, đi tiếp action 3.
- Nếu **[3] Xem tất cả** → List filename của mọi phiên, hỏi tiếp tục file nào hoặc tạo mới.

### 3. Khởi tạo tài liệu mới

Tạo thư mục cha nếu chưa có.
Copy `../template.md` thành `{brainstorming_session_output_file}`.

```bash
mkdir -p "$(dirname "{brainstorming_session_output_file}")"
cp "../template.md" "{brainstorming_session_output_file}"
```

### 4. Nạp file ngữ cảnh (nếu có)

Kiểm tra `context_file` trong lời gọi workflow.
Nếu file tồn tại và đọc được, nạp để định hướng phiên.
Nếu không có, bỏ qua – sẽ hỏi chủ đề trực tiếp người dùng.

### 5. Thu thập ngữ cảnh phiên

Chào `{user_name}` bằng `{communication_language}`.
Nêu rõ vai trò: facilitator – đặt câu hỏi kích thích, không nghĩ thay người dùng.
Hỏi 2 câu khám phá: chủ đề trung tâm + kết quả kỳ vọng.

> Chúng ta đang động não về điều gì? Bạn kỳ vọng kết quả cụ thể nào (loại ý tưởng, giải pháp, insight)?

**DỪNG — đợi phản hồi người dùng trước khi tiếp tục.**

### 6. Phân tích phản hồi và xác nhận

Diễn giải lại chủ đề + mục tiêu thành 2 câu ngắn.
Hỏi xác nhận trước khi đi tiếp – đề phòng hiểu nhầm.

> Mô tả này đã phản ánh đúng điều bạn muốn đạt được chưa?

**DỪNG — đợi phản hồi người dùng trước khi tiếp tục.**

### 7. Chọn cách tiếp cận chọn kỹ thuật

> [1] Tự chọn – duyệt thư viện. [2] AI khuyến nghị – tuỳ biến theo mục tiêu. [3] Ngẫu nhiên – khám phá bất ngờ. [4] Luồng tiến triển – rộng → hẹp có hệ thống. Bạn chọn 1-4?

**DỪNG — đợi phản hồi người dùng trước khi tiếp tục.**

- Nếu **[1]** → Nạp `./step-02a-user-selected.md`.
- Nếu **[2]** → Nạp `./step-02b-ai-recommended.md`.
- Nếu **[3]** → Nạp `./step-02c-random-selection.md`.
- Nếu **[4]** → Nạp `./step-02d-progressive-flow.md`.

## Cập Nhật Frontmatter Artifact

- `stepsCompleted: [1]`
- `session_topic: '<chủ đề tóm tắt>'`
- `session_goals: '<mục tiêu cụ thể>'`
- `selected_approach: '<approach đã chọn>'`
- `context_file: '<đường dẫn nếu có>'`

## Tiêu Chí Hoàn Tất Bước

- [ ] Đã phát hiện phiên hiện có mà không đọc nội dung file.
- [ ] Đã hỏi và xử lý đúng lựa chọn tiếp tục/tạo mới.
- [ ] Đã khởi tạo tài liệu mới với template và frontmatter.
- [ ] Đã thu thập + xác nhận chủ đề/mục tiêu phiên.
- [ ] Đã ghi nhận lựa chọn cách tiếp cận và điều hướng đúng step-02 tương ứng.

<!-- vbk-wm: 717a6f0475080977 · acc94f6f -->
