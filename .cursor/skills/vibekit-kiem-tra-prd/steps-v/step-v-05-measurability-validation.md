# Bước V-5: Measurability

## Mục Tiêu

Kiểm tra mỗi Acceptance Criteria có metric (số, %, thời gian) hoặc state cụ thể để có thể verify lúc dev/QA, loại bỏ các AC mơ hồ kiểu 'user happy / fast / good UX'.

## Quy Tắc Thực Thi Bắt Buộc

- ✅ 1 AC = 1 câu verify được bằng test hoặc quan sát. Không được chung chung.
- 🚫 AC có từ 'happy / fast / good / easy / smooth / nice' không kèm metric → fail tự động.

## Ranh Giới Ngữ Cảnh

- Chỉ kiểm AC của Functional Requirements, không đung NFR ở stage này.

## Trình Tự Hành Động

### 1. Quét AC

Mỗi feature trong Functional Requirements có ≥ 3 AC?
Mỗi AC có metric (số, %, thời gian) hoặc state cụ thể?

### 2. Anti-pattern detection

AC có 'user happy' / 'fast response' / 'good UX' / 'easy to use' → fail measurability.
AC có 'as expected' / 'normal behavior' → fail (vague).

### 3. Score

% AC pass measurability.
Liệt kê AC fail kèm vị trí + recommendation cụ thể.

## Cập Nhật Frontmatter Artifact

- Runtime: measurability_score (% AC pass).
- Runtime: fail_acs = mảng { feature, ac_text, location, suggestion }.

## Tiêu Chí Hoàn Tất Bước

- [ ] Mỗi feature đã được quét toàn bộ AC.
- [ ] Mỗi AC fail đã có câu gợi ý viết lại đúng chuẩn measurable.
- [ ] % AC pass đã tính + so với ngưỡng 80% để đánh giá đạt/không.

<!-- vbk-wm: 717a6f0475080977 · ab306fc1 -->
