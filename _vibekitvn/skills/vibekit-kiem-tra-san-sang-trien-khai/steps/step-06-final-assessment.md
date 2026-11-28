# Bước 6: Final Assessment + Report

## Mục Tiêu

Tổng hợp scores + risk + decision + report.

## Trình Tự Hành Động

### 1. Aggregate score

5 dimension: PRD completeness, PRD clarity, Coverage, UX alignment, Epic quality.
Aggregate: average hoặc weighted (PRD 30%, coverage 25%, ux 15%, epic 30%).
Decision rule:
  • ≥ 4.0: GO.
  • 3.0-4.0: GO with caveats (xử HIGH risk trước).
  • < 3.0: NEED FIX trước khi sprint.

### 2. Risk register

Liệt kê issue từ stage 2-5, severity (HIGH/MED/LOW).
Mỗi risk: description, location, recommendation.

### 3. Recommendation

HIGH issue → action item phải xử trước sprint.
MED → có thể chấp nhận với mitigation.
LOW → polish trong sprint.

### 4. Tạo report file

Path: `{implementation_artifacts}/readiness-report-<date>.md`.
Render từ template.

### 5. Đề xuất next

GO → bắt đầu `vibekit-tao-story` cho story đầu.
GO with caveats → xử HIGH trước, dùng `vibekit-chinh-sua-prd` / `vibekit-dieu-chinh-huong-di`.
NEED FIX → đề xuất skill cụ thể (chinh-sua-prd, tao-thiet-ke-ux, tao-kien-truc, …).

## Cập Nhật Frontmatter Artifact

- readiness-report-<date>.md created.

## Tiêu Chí Hoàn Tất Bước

- [ ] Aggregate score + decision.
- [ ] Risk register.
- [ ] Report saved + next-skill suggestion.

<!-- vbk-wm: 717a6f0475080977 · 918ca533 -->
