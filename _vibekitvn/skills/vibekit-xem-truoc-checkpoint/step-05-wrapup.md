# Bước 5: Wrapup – Action Item + Concern

## Mục Tiêu

Tổng hợp action item + concern + recommendation rõ ràng.

## Trình Tự Hành Động

### 1. Action item

Liệt kê những việc reviewer/dev phải làm trước khi merge.
Mỗi item: severity (HIGH/MED/LOW), description, file:line.
Format giống code-review skill: dễ track.

### 2. Concern

Quan ngại cần đối thoại (không phải hard block).
Vd: 'kiến trúc choice X không tệ nhưng có alternative Y rẻ hơn dài hạn'.

### 3. Recommendation

Nếu không có HIGH action: 'OK to merge sau khi xử MED.'
Nếu có HIGH: 'Cần xử HIGH trước khi merge.'
Suggest workflow tiếp theo (vd `vibekit-danh-gia-ma-nguon` cho automated review, `vibekit-phat-trien-story` để xử action item).

### 4. Trail file (optional)

Nếu user yêu cầu: tạo file trail tại `{implementation_artifacts}/checkpoint-<date>.md` ghi lại review.
Default không tạo – chỉ in-chat.

## Cập Nhật Frontmatter Artifact

- Không tạo file (trừ khi user yêu cầu trail).

## Tiêu Chí Hoàn Tất Bước

- [ ] Action item + concern + recommendation đầy đủ.
- [ ] Severity rõ.
- [ ] User có decision rõ ràng (merge / fix / discuss).

<!-- vbk-wm: 717a6f0475080977 · ee1b6ebf -->
