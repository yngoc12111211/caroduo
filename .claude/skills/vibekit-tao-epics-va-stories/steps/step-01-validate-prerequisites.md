# Bước 1: Validate Prerequisites

## Mục Tiêu

Verify PRD + architecture có đủ chất lượng để decompose.

## Trình Tự Hành Động

### 1. PRD check

Path: `{planning_artifacts}/prd.md`.
Có Vision + Functional Requirements + NFR + Scope đầy đủ?
Acceptance Criteria mỗi feature đo được?
Nếu thiếu: đề xuất `vibekit-tao-prd` hoặc `vibekit-chinh-sua-prd` trước.

### 2. Architecture check

Path: `{planning_artifacts}/architecture-decision.md`.
Có module boundary rõ?
Có pattern + tech stack quyết định?
Nếu thiếu: đề xuất `vibekit-tao-kien-truc`.

### 3. UX check (nếu liên quan)

Có UX spec với journey + component?
Nếu UI-heavy mà thiếu: warn + tiếp tục (story UI sẽ thiếu reference).

### 4. Decision

Critical đầy đủ → tiếp tục.
Critical thiếu → DỪNG, đề xuất tạo trước.

> Đây là tóm tắt prerequisite. Đi tiếp Design Epics?

**DỪNG — đợi phản hồi người dùng trước khi tiếp tục.**

## Cập Nhật Frontmatter Artifact

- Runtime: prerequisites_status.

## Tiêu Chí Hoàn Tất Bước

- [ ] PRD + architecture đủ.
- [ ] User xác nhận đi tiếp.

<!-- vbk-wm: 717a6f0475080977 · 05812066 -->
