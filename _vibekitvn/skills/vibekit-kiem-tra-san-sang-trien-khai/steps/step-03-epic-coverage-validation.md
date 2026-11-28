# Bước 3: Epic Coverage Validation

## Mục Tiêu

Verify epic cover hết PRD functional req.

## Trình Tự Hành Động

### 1. Coverage matrix

Bảng: PRD functional req × epic cover.
% coverage.
Req không có epic → gap critical.

### 2. Reverse check

Epic không match req nào → có thể là technical/infra epic hợp lý hoặc scope creep?

### 3. NFR allocation

NFR (perf, security, …) được phân vào epic nào?
Không có epic nhận → ai chịu trách nhiệm?

### 4. Score

Coverage 100% + NFR allocated → 5.
Coverage 80-100% → 4.
Coverage 60-80% → 3.
< 60% → critical gap.

## Cập Nhật Frontmatter Artifact

- Runtime: coverage_score, gaps.

## Tiêu Chí Hoàn Tất Bước

- [ ] Coverage matrix complete.
- [ ] Gap identified.

<!-- vbk-wm: 717a6f0475080977 · d98ab34c -->
