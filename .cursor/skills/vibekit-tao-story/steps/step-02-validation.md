# Bước 2: Validation – Prerequisites

## Mục Tiêu

Verify epic + PRD + architecture + UX có đủ để tạo story chất lượng.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 Thiếu prerequisite critical → DỪNG, đề xuất tạo trước.

## Trình Tự Hành Động

### 1. Epic check

Có epic chứa story này không?
Epic có scope rõ + acceptance theo epic level?
Nếu không: đề xuất `vibekit-tao-epics-va-stories`.

### 2. PRD check

PRD có functional requirement match story scope?
Nếu không: đề xuất `vibekit-tao-prd` hoặc `vibekit-chinh-sua-prd`.

### 3. Architecture check

Architecture decision liên quan tech stack story?
Pattern + module boundary đã quyết?
Nếu thiếu: đề xuất `vibekit-tao-kien-truc`.

### 4. UX check (nếu có UI)

UX spec có wireframe / journey cho story?
Nếu thiếu UX cho story UI-heavy: đề xuất `vibekit-tao-thiet-ke-ux`.

### 5. Project-context check

Có project-context.md cho convention?
Nếu không: đề xuất `vibekit-tao-ngu-canh-du-an`.

### 6. Decision

Tất cả critical đã có: tiếp tục.
Có thiếu critical: DỪNG, đề xuất tạo trước.
Có thiếu non-critical (vd UX cho backend story): warn + tiếp tục.

## Cập Nhật Frontmatter Artifact

- Runtime: validation_status, missing_prerequisites.

## Tiêu Chí Hoàn Tất Bước

- [ ] Critical prerequisite có hoặc đã đề xuất tạo trước.
- [ ] User xác nhận đi tiếp.

<!-- vbk-wm: 717a6f0475080977 · 3a2137df -->
