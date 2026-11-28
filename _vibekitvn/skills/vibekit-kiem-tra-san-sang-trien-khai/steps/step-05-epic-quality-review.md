# Bước 5: Epic Quality Review

## Mục Tiêu

INVEST + dependency + sprint-fit của epics-and-stories.

## Trình Tự Hành Động

### 1. INVEST per story

Sample 3-5 story random / epic, kiểm INVEST.
Independent / Negotiable / Valuable / Estimable / Small / Testable.
Pass rate %.

### 2. Dependency graph

Có circular dep không?
Critical path rõ?
Dep cross-epic được note?

### 3. Sprint-fit

Epic đầu tiên fit 1-2 sprint?
Có epic > 3 sprint → đề xuất split.
Có story > 5 day → đề xuất split.

### 4. Architecture alignment

Epic phù hợp module boundary trong architecture?
Tech stack story dùng match architecture decision?

### 5. Score

INVEST ≥ 90% + dep clean + sprint-fit + arch align → 5.
Minor issue → 4.
Major issue → 3.

## Cập Nhật Frontmatter Artifact

- Runtime: epic_quality_score.

## Tiêu Chí Hoàn Tất Bước

- [ ] Score 4 sub-dimension.
- [ ] Issue list.

<!-- vbk-wm: 717a6f0475080977 · e2434969 -->
