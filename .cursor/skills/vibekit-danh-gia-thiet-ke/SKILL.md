---
name: vibekit-danh-gia-thiet-ke
description: "Đánh giá artifact thiết kế (mockup, landing, slide, app screen) qua 7 chiều có rubric công khai – Sự Rõ Ràng / Hệ Thống Thị Giác / Sự Cân Bằng / Bản Sắc Thương Hiệu / Thực Thi Chi Tiết / Tính Khả Dụng / Phù Hợp Ngữ Cảnh VN. Output markdown báo cáo có cấu trúc cố định: tóm tắt 1 câu + bảng điểm + quick wins + issues phân loại + strengths to keep. Dùng khi user yêu cầu 'review design', 'đánh giá thiết kế', 'chấm điểm UI'."
category: planning
module: vbk
version: 1.0.0
trigger_keywords:
  - đánh giá thiết kế
  - review design
  - chấm điểm thiết kế
  - chấm điểm ui
  - chấm điểm landing
  - design review
  - critique thiết kế
  - phản biện thiết kế
source_inspiration: structural-only
---

# Đánh Giá Thiết Kế (Design Review)

## Tổng Quan

7 chiều rubric clean-room VN: từ first principles dựa trên Norman (Design of Everyday Things), Rams (10 principles), Tufte (data-ink ratio), Nielsen 10 heuristics, WCAG 2.2 AA, Apple HIG, Material Design.

Mỗi chiều có 4 sub-criterion + thang điểm 0-10 với mô tả 4 mức (10/7/4/0). Tổng /70. Reviewer phải dán evidence (vị trí cụ thể trong artifact, không nhận xét chung chung).

3 mode: `full` (7 chiều, cho design fundraising / launch), `quick` (3 chiều quan trọng nhất – Rõ Ràng / Hệ Thống / Bản Sắc), `comparative` (so 2 design A/B).

## Chế độ giao tiếp

Skill có 2 chế độ, chọn tự động theo biến `{user_skill_level}`:

| `{user_skill_level}` | Chế độ |
|---|---|
| `beginner`, `intermediate`, hoặc trống | **Giải thích kỹ** (mặc định) |
| `expert` | **Đi nhanh** |

### Giải thích kỹ (mặc định — cho người không chuyên)

- Giải thích từng chiều + nguyên tắc trước khi chấm. Cho ví dụ score 7 vs score 4 vs score 10.

### Đi nhanh (cho người đã rành)

- Bỏ giải thích rubric, dump scorecard + evidence + quick wins.

- **Ghi đè động**: nếu người dùng đổi yêu cầu giữa phiên (vd "nói gọn thôi" hoặc "giải thích kỹ hơn"), ưu tiên yêu cầu đó ngay.

## Dành cho người mới

**Kỹ năng này làm gì:** Đánh giá thiết kế qua 7 chiều có rubric công khai – cho điểm + evidence + 3 việc cần sửa ngay (Quick Wins) + issues phân loại theo độ ưu tiên.

**Khi nào dùng:**

- Trước khi launch landing / fundraising deck / app v1.
- Designer freelance giao bài, cần đánh giá khách quan.
- Compare A/B 2 hướng để chọn 1.
- AI tạo design xong, cần human/AI critic chấm.

**Ví dụ đơn giản:**

**Bạn nói:** "Đánh giá landing page tại https://landing-cua-toi.com cho audience nhà đầu tư seed VN"

**Hệ thống sẽ làm:**

1. Hỏi artifact + audience + intent.
2. Capture snapshot (screenshot URL / mở file mockup / xem deck PDF).
3. Chấm 7 chiều, mỗi chiều có evidence cụ thể.
4. Phân loại issues: Critical / Important / Polish.
5. Đề xuất 3 Quick Wins (5 phút làm được).
6. Xuất báo cáo markdown.

**Bạn nhận được:**

- Bảng điểm 7 chiều + tổng /70.
- Top 3 Quick Wins kèm hành động cụ thể.
- Issues phân loại 3 mức ⚠️ Critical / ⚡ Important / 💡 Polish.
- Strengths to keep – tránh fix lan sang chỗ đã tốt.

**Thuật ngữ quan trọng:**

- **rubric:** Bảng tiêu chí có sẵn với điểm số rõ ràng – không cảm tính.
- **evidence:** Vị trí cụ thể trong artifact (vd 'hero CTA dưới fold', 'card sản phẩm row 2 col 3') chứng minh nhận xét, KHÔNG nhận xét chung chung.
- **Quick Win:** Việc sửa 5 phút làm được, tác động cao – ưu tiên cao nhất.
- **AI-slop:** Mẫu số chung của AI training data: gradient tím hung hãn, emoji làm icon, card bo tròn left-border, font Inter làm display – làm mất bản sắc.

## Phát Hiện Chế Độ Kích Hoạt

Kiểm tra ngữ cảnh khởi động:

1. **Chế độ full**: Đủ 7 chiều, cho artifact quan trọng (fundraising deck, launch landing, v1 app).
   - Chấm cả 7 chiều với evidence.
   - Output đầy đủ: scorecard + quick wins + issues + strengths.
   - Định tuyến → `steps/step-01-intake.md` với `{mode}=full`

2. **Chế độ quick**: 3 chiều quan trọng nhất (Rõ Ràng / Hệ Thống / Bản Sắc) – cho artifact iterate nhanh.
   - Bỏ 4 chiều còn lại, chỉ chấm 3 chiều cốt lõi.
   - Output rút gọn: scorecard 3 chiều + 3 Quick Wins, không phân loại issues.
   - Định tuyến → `steps/step-01-intake.md` với `{mode}=quick`

3. **Chế độ comparative**: So sánh 2 design A/B – chấm cả 2 trên cùng rubric, nêu A thắng B ở chiều nào và ngược lại.
   - Chấm song song A và B trên 7 chiều.
   - Output: bảng so sánh side-by-side + verdict + recommend chiều nào của A đem sang B.
   - Định tuyến → `steps/step-01-intake.md` với `{mode}=comparative`

## Quy Trình Kích Hoạt

1. Tải cấu hình từ `{project-root}/_vibekitvn/vbk/config.yaml`:

   - Dùng `{user_name}` thoại.
   - Dùng `{communication_language}` thoại.
   - Dùng `{document_output_language}` tài liệu báo cáo.
   - Dùng `{planning_artifacts}` lưu báo cáo review markdown.
   - Dùng `{design_review_artifact}` artifact cần review (URL, file path, image path, PDF path).
   - Dùng `{design_review_audience}` đối tượng đích của artifact (nhà đầu tư seed / user cuối / khách doanh nghiệp / nội bộ team).
   - Dùng `{design_review_intent}` mục đích artifact (raise vốn / convert mua / giải thích / decision making).

2. Chào người dùng bằng `{user_name}` và `{communication_language}`.

3. **Giai đoạn 1: Intake** → `steps/step-01-intake.md`

## Khung Cấu Trúc Các Giai Đoạn

| # | Giai Đoạn | Mục Đích | Tệp Gọi |
|---|-----------|----------|---------|
| 1 | Intake | Hỏi artifact + audience + intent + brand context, chọn mode. | `steps/step-01-intake.md` |
| 2 | Capture | Snapshot artifact để có evidence reference (screenshot URL / xem file / dán ảnh). | `steps/step-02-capture.md` |
| 3 | Score 7 Dimensions | Chấm từng chiều, mỗi chiều có evidence + score 0-10. | `steps/step-03-score.md` |
| 4 | Issue Triage | Phân loại findings ⚠️ Critical / ⚡ Important / 💡 Polish. | `steps/step-04-triage.md` |
| 5 | Quick Wins | Chọn 3 việc 5 phút làm được, tác động cao. | `steps/step-05-quick-wins.md` |
| 6 | Output Report | Render báo cáo markdown theo template cố định. | `steps/step-06-output.md` |

## Lưu file ở đâu

- Mặc định lưu vào `planning_artifacts/design-review/`.
- {artifact_slug}-{date}.md (báo cáo chính)
- snapshots/{artifact_slug}-{viewport}.png (ảnh chụp artifact để evidence)
- Không ghi dữ liệu bí mật vào output nếu chưa xác nhận nơi lưu an toàn.

## Xử lý lỗi

- **User chỉ đưa URL không cho audience/intent**: Hỏi audience + intent trước. Audience khác → tiêu chí khác (deck nhà đầu tư ≠ landing user).
- **Artifact không truy cập được (URL 404, file không tồn tại)**: Báo lỗi cụ thể, đề nghị user re-upload hoặc cấp quyền.
- **Mode `comparative` chỉ có 1 artifact**: Hỏi artifact thứ 2 trước khi chạy.
- **Score quá tệ (<30/70)**: KHÔNG cho 30 quick win – chỉ cho 3. Đề xuất user xem lại định hướng tổng thể trước (gọi CuongDesign mode `MK` rebuild).

## Gợi ý chuyển tiếp

- `vibekit-agent-thiet-ke-hi-fi`
- `vibekit-tao-thiet-ke-ux`
- `vibekit-tro-giup`

## Liên Kết Skill (Mesh)

**Đọc vào (artifact cần có trước):**
- `mockups.md` (từ `vibekit-thiet-ke-mockup-hi-fi`)
- Nếu artifact bắt buộc chưa có: đề nghị chạy skill tạo ra nó TRƯỚC, không hỏi lại user dữ liệu đã có.

<!-- vbk-wm: 717a6f0475080977 · 6d6150b0 -->
