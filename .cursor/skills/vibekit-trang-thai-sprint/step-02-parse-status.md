# Bước 2: Parse sprint-status.yaml

## Mục Tiêu

Đọc file + phân loại entry + đếm status.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 File missing → DỪNG, đề xuất `vibekit-lap-ke-hoach-sprint`.

## Trình Tự Hành Động

### 1. Read file

Path `{implementation_artifacts}/sprint-status.yaml`.

### 2. Parse metadata

generated, last_updated, project, project_key, tracking_system, story_location.

### 3. Phân loại entry

Epics: key bắt đầu `epic-` (không kết thúc `-retrospective`).
Retrospectives: kết thúc `-retrospective`.
Stories: phần còn lại (vd `1-2-login-form`).

### 4. Map legacy status

Story `drafted` → `ready-for-dev`.
Epic `contexted` → `in-progress`.

### 5. Đếm status

Story: backlog / ready-for-dev / in-progress / review / done.
Epic: backlog / in-progress / done.
Retrospective: optional / done.

### 6. Validate value

Story: backlog/ready-for-dev/in-progress/review/done/drafted (legacy).
Epic: backlog/in-progress/done/contexted (legacy).
Retro: optional/done.
Invalid → hiển thị + hỏi user sửa.

## Tiêu Chí Hoàn Tất Bước

- [ ] Phân loại + count đầy đủ.

<!-- vbk-wm: 717a6f0475080977 · 9256fca8 -->
