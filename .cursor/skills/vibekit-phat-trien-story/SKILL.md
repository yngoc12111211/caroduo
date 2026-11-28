---
name: vibekit-phat-trien-story
description: "Triển khai một story (user story) đã có spec đầy đủ ngữ cảnh: đọc story file, bám sát task/subtask, viết test theo chu kỳ red-green-refactor, cập nhật Dev Agent Record + File List + Change Log, đánh dấu story sang trạng thái review khi DoD pass. Dùng khi user nói 'dev story này' hoặc 'implement story tiếp theo trong sprint'."
category: implementation
module: vbk
version: 1.0.0
trigger_keywords:
  - dev story
  - implement story
  - phát triển story
  - triển khai story
  - dev sprint
source_inspiration: structural-only
---

# Phát Triển Story – Triển Khai Story Theo Spec

## Tổng Quan

Skill này là 'developer agent' triển khai story – KHÔNG tự nghĩ ra tính năng mới, chỉ làm chính xác những gì story spec yêu cầu. Mọi quyết định kỹ thuật phải bám sát Dev Notes của story.

Đầu ra: code + test mới, story file đã update (checkbox tick, File List, Dev Agent Record, Change Log, Status=review), sprint-status.yaml cập nhật trạng thái story.

**Nguyên tắc:** không bao giờ đánh dấu task hoàn thành nếu test chưa PASS thật; không tự thêm dependency ngoài spec; không tự nghỉ giữa chừng – chỉ dừng khi gặp HALT condition rõ ràng hoặc user yêu cầu.

## Chế độ giao tiếp

Skill có 2 chế độ, chọn tự động theo biến `{user_skill_level}`:

| `{user_skill_level}` | Chế độ |
|---|---|
| `beginner`, `intermediate`, hoặc trống | **Giải thích kỹ** (mặc định) |
| `expert` | **Đi nhanh** |

### Giải thích kỹ (mặc định — cho người không chuyên)

- Giải nghĩa red-green-refactor + DoD trước khi vào step 5, bằng lời thường.
- Lưu ý: chế độ này CHỈ đổi cách giải thích/thoại, KHÔNG làm code dễ dãi hơn — chất lượng code và test giữ nguyên.
- Trước mỗi bước nói rõ "đang làm gì và vì sao" trước khi chạy.

### Đi nhanh (cho người đã rành)

- Đi vào ngay flow phát triển, ít commentary.
- Vẫn dừng (HALT) khi gặp điều kiện bắt buộc xác nhận.
- Tập trung vào code + test, bỏ giải thích căn bản.

- **Ghi đè động**: nếu người dùng đổi yêu cầu giữa phiên (vd "nói gọn thôi" hoặc "giải thích kỹ hơn"), ưu tiên yêu cầu đó ngay.

## Dành cho người mới

**Kỹ năng này làm gì:** Đọc 1 story đã có spec đầy đủ và triển khai code + test theo từng task/subtask, không vẽ rộng ra ngoài phạm vi.

**Khi nào dùng:**

- Có story file đã được tạo bởi `vibekit-tao-prd` + `vibekit-tao-kien-truc` và đã ở trạng thái `ready-for-dev`.
- Cần dev agent triển khai chặt chẽ, không tự sáng tạo ngoài phạm vi.
- Cần workflow chuẩn red-green-refactor + DoD.

**Ví dụ đơn giản:**

**Bạn nói:** "dev story 1-2-user-authentication trong sprint hiện tại"

**Hệ thống sẽ làm:**

1. Tìm story trong `sprint-status.yaml` hoặc đường dẫn user cung cấp.
2. Tải project-context + Dev Notes của story.
3. Phát hiện đã có review trước chưa (review_continuation).
4. Đánh dấu story `in-progress`.
5. Triển khai từng task theo red-green-refactor.
6. Viết test toàn diện + chạy regression.
7. Validate DoD checklist + đánh dấu task `[x]`.
8. Cập nhật story → status=review + sprint-status.yaml.
9. Tóm tắt cho user, đề xuất next step.

**Bạn nhận được:**

- Code + test mới.
- Story file đã đóng đầy đủ (Status=review).
- Sprint-status.yaml đồng bộ.
- DoD checklist PASS đầy đủ.

**Thuật ngữ quan trọng:**

- **story:** Đơn vị dev nhỏ nhất – mô tả 1 tính năng từ góc nhìn user.
- **Dev Notes:** Phần story chứa hướng dẫn kiến trúc, đặc tả kỹ thuật, bài học từ story trước.
- **DoD (Definition of Done):** Checklist xác nhận story đã 'thực sự xong' – không gian dối.
- **red-green-refactor:** Test thất bại trước (red) → code tối thiểu pass (green) → cải thiện cấu trúc (refactor).
- **review_continuation:** Story đã được senior reviewer duyệt và có hành động cần làm lại.

## Phát Hiện Chế Độ Kích Hoạt

Kiểm tra ngữ cảnh khởi động:

1. **Chế độ full_dev**: Mặc định. Triển khai từ đầu đến khi story=review.
   - Bám sát task/subtask theo thứ tự.
   - Không dừng giữa chừng vì 'milestone'.
   - Định tuyến → `steps/step-01-find-story.md` với `{mode}=full_dev`

2. **Chế độ review_continuation**: Story đã có Senior Developer Review (AI) – ưu tiên xử lý action item [AI-Review] trước.
   - Xếp action item theo severity High → Med → Low.
   - Đánh dấu cả action item trong section review khi xử lý xong.
   - Định tuyến → `steps/step-01-find-story.md` với `{mode}=review_continuation`

3. **Chế độ manual_path**: User cung cấp `story_path` trực tiếp – bỏ qua sprint discovery.
   - Dùng path đã cho, trích story_key từ tên file.
   - Định tuyến → `steps/step-01-find-story.md` với `{mode}=manual_path`

## Quy Trình Kích Hoạt

1. Tải cấu hình từ `{project-root}/_vibekitvn/vbk/config.yaml`:

   - Dùng `{project_name}` tên dự án để dùng trong commit message và communication.
   - Dùng `{user_name}` để cá nhân hoá hội thoại.
   - Dùng `{communication_language}` cho mọi câu thoại.
   - Dùng `{document_output_language}` cho story file + tài liệu kèm.
   - Dùng `{user_skill_level}` CHỈ ảnh hưởng phong cách thoại, KHÔNG ảnh hưởng code.
   - Dùng `{implementation_artifacts}` thư mục chứa story file + sprint-status.yaml.

2. Chào người dùng bằng `{user_name}` và `{communication_language}`.

3. **Giai đoạn 1: Tìm story sẵn sàng** → `steps/step-01-find-story.md`

## Khung Cấu Trúc Các Giai Đoạn

| # | Giai Đoạn | Mục Đích | Tệp Gọi |
|---|-----------|----------|---------|
| 1 | Tìm story sẵn sàng | Xác định story_path + story_key qua sprint-status hoặc input user. | `steps/step-01-find-story.md` |
| 2 | Tải project context & story | Đọc project-context.md + Dev Notes đầy đủ. | `steps/step-02-load-context.md` |
| 3 | Phát hiện review continuation | Có 'Senior Developer Review (AI)' không? Trích action item. | `steps/step-03-detect-review.md` |
| 4 | Đánh dấu in-progress | Cập nhật sprint-status.yaml: ready-for-dev → in-progress. | `steps/step-04-mark-in-progress.md` |
| 5 | Triển khai task (red-green-refactor) | Thực thi task/subtask theo TDD, lặp đến khi hết task. | `steps/step-05-implement-task.md` |
| 6 | Viết test toàn diện | Unit + integration + E2E + edge case. | `steps/step-06-write-tests.md` |
| 7 | Chạy validation | Full test suite + lint + AC verification. | `steps/step-07-run-validation.md` |
| 8 | Đóng task | Đánh dấu [x] task khi MỌI gate pass. | `steps/step-08-close-task.md` |
| 9 | Hoàn tất story | DoD checklist + Status=review + sprint sync. | `steps/step-09-complete-story.md` |
| 10 | Bàn giao & hỗ trợ user | Tóm tắt + giải thích + gợi ý next step (vd code-review). | `steps/step-10-handoff.md` |

## Lưu file ở đâu

- Mặc định lưu vào `{implementation_artifacts}`.
- Story file: `{story_key}.md`
- Sprint state: `sprint-status.yaml`
- Code + test (xem File List trong story)
- Không ghi dữ liệu bí mật vào output nếu chưa xác nhận nơi lưu an toàn.

## Xử lý lỗi

- **Không tìm thấy story ready-for-dev**: Hiển thị menu 4 (sprint) hoặc 3 (no-sprint) lựa chọn: create-story / validate-create-story / nhập path / xem trạng thái.
- **Story file không truy cập được**: DỪNG: 'Không thể phát triển story nếu không truy cập được file story'.
- **Yêu cầu task mơ hồ**: HỎI user làm rõ hoặc DỪNG.
- **Cần dependency mới ngoài story**: DỪNG: 'Phụ thuộc bổ sung cần user phê duyệt'.
- **3 lần triển khai liên tiếp fail**: DỪNG, yêu cầu hướng dẫn từ user.
- **Thiếu config cần thiết**: DỪNG: 'Không thể tiếp tục nếu thiếu file cấu hình cần thiết'.
- **Regression test fail**: DỪNG, xác định thay đổi gây vỡ + sửa NGAY trước khi tiếp tục.
- **story_key không có trong sprint-status**: Cảnh báo 'sprint-status có thể không đồng bộ', nhưng KHÔNG fail – story file đã được cập nhật.

## Gợi ý chuyển tiếp

- `vibekit-danh-gia-ma-nguon`
- `vibekit-tao-prd`
- `vibekit-tao-kien-truc`

## Liên Kết Skill (Mesh)

**Đọc vào (artifact cần có trước):**
- `architecture.md` (từ `vibekit-tao-kien-truc`) — **bắt buộc**
- `prd.md` (từ `vibekit-tao-prd`)
- Nếu artifact bắt buộc chưa có: đề nghị chạy skill tạo ra nó TRƯỚC, không hỏi lại user dữ liệu đã có.

**Ghi ra (artifact tạo ra):**
- `story-{id}.md`
- Sau khi tạo, cập nhật `_vibekitvn/project-state.yaml` (artifacts + completed_skills + decisions).

**Gợi ý dùng skill khác (cùng cụm):**
- `@vibekit-go-roi` — khi: Test fail 3 lần liên tiếp hoặc gặp lỗi không rõ nguyên nhân
- `@vibekit-danh-gia-ma-nguon` — khi: Sau khi code xong 1 story, muốn review chất lượng trước khi đóng
- **Cách làm (handoff minh bạch)**: KHÔNG tự chạy ngầm skill khác. Khi gặp tình huống trên, NÓI cho user biết và đề nghị họ gõ `@<tên-skill>` để mở skill đó, rồi quay lại tiếp tục. AI chỉ gợi ý, user là người kích hoạt.

<!-- vbk-wm: 717a6f0475080977 · f979a090 -->
