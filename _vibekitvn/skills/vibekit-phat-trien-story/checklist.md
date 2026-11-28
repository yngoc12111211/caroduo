---
title: Checklist Definition of Done – Story Dev
validation_target: Story markdown ({{story_path}})
validation_criticality: HIGHEST
required_inputs:
  - File markdown story với Dev Notes đầy đủ ngữ cảnh
  - Tasks/Subtasks đã tick `[x]` toàn bộ
  - File List đã cập nhật mọi file thay đổi
  - Dev Agent Record đã ghi Implementation Notes
optional_inputs:
  - Kết quả test
  - Log CI
  - Báo cáo lint
validation_rules:
  - 'Chỉ sửa: Tasks/Subtasks, Dev Agent Record, File List, Change Log, Status'
  - Mọi yêu cầu kỹ thuật trong Dev Notes phải được đáp ứng
  - Checklist này phải PASS hoàn toàn
  - Story context phải đủ để dev không cần đoán
---

# 🎯 Checklist Definition of Done

**Xác thực quan trọng:** Story chỉ thực sự sẵn sàng review khi MỌI mục đều đáp ứng.

## 📋 Ngữ Cảnh & Yêu Cầu

- [ ] **Dev Notes đầy đủ:** chứa yêu cầu kỹ thuật + pattern + hướng dẫn cần thiết.
- [ ] **Tuân kiến trúc:** code follow yêu cầu kiến trúc trong Dev Notes.
- [ ] **Đặc tả kỹ thuật:** thư viện + framework + version đúng theo Dev Notes.
- [ ] **Bài học story trước:** đã tích hợp insight nếu áp dụng.

## ✅ Hoàn Thành Triển Khai

- [ ] **Mọi task tick:** tất cả task + subtask `[x]`.
- [ ] **AC đáp ứng:** triển khai thoả mọi Acceptance Criterion.
- [ ] **Không mơ hồ:** triển khai rõ ràng, đáp ứng đúng yêu cầu.
- [ ] **Edge case:** điều kiện lỗi + edge case xử lý đầy đủ.
- [ ] **Dependency trong phạm vi:** chỉ dùng dep có trong story hoặc project-context.

## 🧪 Test & QA

- [ ] **Unit test:** cho mọi chức năng cốt lõi.
- [ ] **Integration test:** cho tương tác component (nếu cần).
- [ ] **E2E test:** cho luồng quan trọng (nếu story yêu cầu).
- [ ] **Coverage AC + edge case:** từ Dev Notes.
- [ ] **Không hồi quy:** mọi test cũ vẫn PASS.
- [ ] **Lint + static:** PASS nếu có config.
- [ ] **Tuân framework test:** đúng pattern + framework dự án từ Dev Notes.

## 📝 Tài Liệu & Theo Dõi

- [ ] **File List đủ:** mọi file mới/sửa/xóa, đường dẫn tương đối repo root.
- [ ] **Dev Agent Record cập nhật:** chứa Implementation Notes / Debug Log.
- [ ] **Change Log cập nhật:** tóm tắt thay đổi + lý do.
- [ ] **Review Follow-ups:** mọi `[AI-Review]` đã hoàn tất + action item review tương ứng đã tick (nếu áp dụng).
- [ ] **Tuân cấu trúc story:** chỉ sửa các phần được phép.

## 🔚 Trạng Thái Cuối

- [ ] **Story Status = review.**
- [ ] **Sprint Status sync:** sprint-status.yaml = review (nếu có sprint tracking).
- [ ] **Quality gate PASS:** mọi kiểm tra hoàn tất thành công.
- [ ] **Không HALT:** không còn vấn đề chặn.
- [ ] **Sẵn sàng giao tiếp:** tóm tắt sẵn cho user review.

## 🎯 Đầu Ra Xác Thực

```
Definition of Done: {{PASS|FAIL}}

✅ Story Ready for Review: {{story_key}}
📊 Completion Score: {{completed}}/{{total}} mục pass
🔍 Quality Gates: {{quality_gates_status}}
📋 Test Result: {{test_results_summary}}
📝 Documentation: {{documentation_status}}
```
**FAIL:** liệt kê cụ thể lỗi + hành động phải làm trước khi đánh dấu Ready for Review.
**PASS:** story sẵn sàng cho code review + cân nhắc release.

<!-- vbk-wm: 717a6f0475080977 · 1931ab86 -->
