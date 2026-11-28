# Bước V-13: Sinh Validation Report

## Mục Tiêu

Tổng hợp toàn bộ finding từ 11 dimension thành một báo cáo markdown 7 phần có quyết định + recommendation actionable, lưu về `{implementation_artifacts}/prd-validation-<date>.md`, và đề xuất bước tiếp theo phù hợp.

## Quy Tắc Thực Thi Bắt Buộc

- 📄 Report phải có đủ 7 phần theo thứ tự đã quy định – không bỏ, không đổi thứ tự.
- ✅ Mỗi recommendation phải actionable: chỉ rõ file/section + thay đổi cụ thể.
- 🛑 KHÔNG tự quyết định thay user; chỉ đề xuất.

## Ranh Giới Ngữ Cảnh

- Report không sửa PRD gốc – chỉ ghi nhận finding + gợi ý skill tiếp.

## Trình Tự Hành Động

### 1. Sinh report file

Path: `{implementation_artifacts}/prd-validation-<date>.md`.
Frontmatter: type, prd_path, decision, aggregate_score, created.

### 2. Cấu trúc report

1. **Executive Summary** (decision + aggregate score + 3 critical issue).
2. **Scoresheet** (bảng 11 dimension × Đạt/Cần cải thiện/Thiếu).
3. **Findings theo severity** (HIGH / MED / LOW) – mỗi finding kèm location + recommendation.
4. **Risk Register** (top 5-7 risk + mitigation).
5. **Action items trước khi dùng PRD** (HIGH severity).
6. **Polish suggestions** (LOW severity).
7. **Next Steps** (chinh-sua-prd / tao-epics / chấp nhận as-is).

### 3. Đề xuất next

Đạt → `vibekit-tao-epics-va-stories` hoặc `vibekit-kiem-tra-san-sang-trien-khai`.
Cần cải thiện → `vibekit-chinh-sua-prd` xử HIGH issue.
Thiếu → `vibekit-tao-prd` rebuild hoặc major edit.

## Cập Nhật Frontmatter Artifact

- Artifact: `{implementation_artifacts}/prd-validation-<date>.md` created.

## Tiêu Chí Hoàn Tất Bước

- [ ] Report đã lưu với đủ 7 phần theo thứ tự quy định.
- [ ] Decision (Đạt / Cần cải thiện / Thiếu) hiển thị rõ ở executive summary.
- [ ] Mọi HIGH severity issue đã có action item và link sang skill xử lý.
- [ ] Next-step đã đề xuất đúng theo decision rule.

<!-- vbk-wm: 717a6f0475080977 · 258f8446 -->
