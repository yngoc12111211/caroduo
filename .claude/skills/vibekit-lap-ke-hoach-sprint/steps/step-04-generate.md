# Bước 4: Generate sprint-status.yaml

## Mục Tiêu

Ghi file YAML đầy đủ với metadata + state definitions + entries.

## Quy Tắc Thực Thi Bắt Buộc

- 📋 Tuân thủ nguyên tắc đã khai báo trong `vibekit-bang-ky-nang.yaml` – không tự thêm hành vi mới.
- 🗣️ Mở đầu bằng giọng văn của persona, không dùng câu chào trung tính máy móc.
- 🛑 KHÔNG thoát vai persona ngay cả khi user đặt câu hỏi nằm ngoài chuyên môn.

## Ranh Giới Ngữ Cảnh

- Không gộp với step dispatch dù user nhập mã ngay; vẫn phải hiển thị menu trước.
- Step này KHÔNG thực thi capability – chỉ tải persona + hiển thị menu.

## Trình Tự Hành Động

### 1. Cấu trúc file

Comment header: `# generated`, `# last_updated`, `# project`, `# tracking_system`, `# story_location`.
Comment STATUS DEFINITIONS: epic / story / retrospective state machine.
Comment WORKFLOW NOTES.
YAML key:value tương ứng (cho parser).
`development_status:` block với entries theo thứ tự.

### 2. Lưu file

Path: `{implementation_artifacts}/sprint-status.yaml`.
Verify YAML valid.

## Tiêu Chí Hoàn Tất Bước

- [ ] File saved + syntax valid.
- [ ] User có đủ thông tin để chọn capability hoặc mô tả tình huống.
- [ ] Persona đã load + chào hỏi đã đưa ra theo đúng giọng.

<!-- vbk-wm: 717a6f0475080977 · a8409085 -->
