# Bước 2: Đánh Giá 3 Lớp Song Song

## Mục Tiêu

Spawn 3 sub-agent layer review độc lập, song song. Thu thập kết quả từ các lớp completion.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 Blind Hunter KHÔNG được nhận project context – CHỈ diff.
- 🛑 Edge Case Hunter nhận diff + project read access.
- 🛑 Acceptance Auditor nhận diff + spec + context docs – CHỈ chạy mode `full`.
- 🛑 Tất cả layer chạy cùng model tier với phiên hiện tại.

## Trình Tự Hành Động

### 1. Notice no-spec

Nếu `{review_mode} == no-spec`: thông báo 'Acceptance Auditor bị bỏ qua – không có spec file.'

### 2. Spawn 3 layer song song (sub-agent có sẵn)

**Blind Hunter** – chỉ `{diff_output}`. Không spec, không context, không read access. Gọi qua skill `vibekit-danh-gia-phan-bien-ma-nguon` (sister skill).
  • Prompt: 'Bạn là Blind Hunter. Chỉ thấy diff này. Tìm bug logic, code smell, sai sót cú pháp/style mà không cần biết intent. Output Markdown list, mỗi finding 1-line title + detail + location nếu có.'
**Edge Case Hunter** – `{diff_output}` + read access. Gọi qua `vibekit-san-truong-hop-dac-biet-ma-nguon`.
  • Prompt: 'Bạn là Edge Case Hunter. Diff + quyền đọc project. Tìm boundary condition: null / empty / 0 / negative / overflow / timeout / permission denied / concurrent access / race condition. Output JSON array với location, trigger_condition, guard_snippet, potential_consequence.'
**Acceptance Auditor** (chỉ `full` mode) – `{diff_output}` + `{spec_file}` content + context docs.
  • Prompt: 'Bạn là Acceptance Auditor. Review diff so spec + context docs. Kiểm: vi phạm AC, lệch intent, hành vi spec yêu cầu nhưng code không có, mâu thuẫn ràng buộc spec vs code thực. Output Markdown list, mỗi finding: title 1 dòng, AC/ràng buộc bị vi phạm, evidence từ diff.'

### 3. Spawn 3 layer (degraded mode – không có sub-agent)

Tạo 3 file prompt trong `{implementation_artifacts}/`:
  • `review-prompt-blind-hunter.md`
  • `review-prompt-edge-case-hunter.md`
  • `review-prompt-acceptance-auditor.md` (full mode)
DỪNG. Yêu cầu user chạy mỗi prompt trong phiên riêng (lý tưởng LLM khác), dán kết quả về.
Khi có kết quả → tiếp tục từ điểm này, đi indication 3.

### 4. Xử lý lỗi sub-agent

Sub-agent fail / timeout / kết quả rỗng → append tên layer vào `{failed_layers}` (comma-separated).
Tiếp tục với các layer còn lại – không stop toàn bộ.

### 5. Thu thập kết quả

Gom toàn bộ output từ các layer completed.
Sang step-03-triage.

## Cập Nhật Frontmatter Artifact

- Runtime: `failed_layers` (list), raw outputs từ 3 layer.

## Tiêu Chí Hoàn Tất Bước

- [ ] Đã spawn (hoặc degraded prompt) 2-3 layer tùy mode.
- [ ] Đã thu thập kết quả + log failed_layers.

<!-- vbk-wm: 717a6f0475080977 · b8bfe6c4 -->
