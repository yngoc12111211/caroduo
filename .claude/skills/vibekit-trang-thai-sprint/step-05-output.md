# Bước 5: Output Theo Mode

## Mục Tiêu

Trình bày output phù hợp mode.

## Trình Tự Hành Động

### 1. Interactive mode

**📊 Sprint Status:**
- Project + tracking + file.
- Stories: backlog X, ready-for-dev X, in-progress X, review X, done X.
- Epics: backlog X, in-progress X, done X.
- **Đề xuất:** /vibekit:vbk:workflows:{next_workflow_id} ({next_story_id}).
- Risks (nếu có).
- 4 option: 1) Run đề xuất, 2) Show stories grouped, 3) Show file thô, 4) Thoát.

### 2. Data mode

Trả structured output:
  ```yaml
  next_workflow_id: <id>
  next_story_id: <key>
  count_backlog: N
  count_ready: N
  count_in_progress: N
  count_review: N
  count_done: N
  epic_backlog: N
  epic_in_progress: N
  epic_done: N
  risks: [...]
  ```

### 3. Validate mode

**Pass:** `is_valid: true`, message: 'sprint-status.yaml hợp lệ'.
**Fail:** `is_valid: false`, error + suggestion.
Required fields: generated, project, project_key, tracking_system, story_location.
development_status: must exist + non-empty.
Mọi status value valid.

## Tiêu Chí Hoàn Tất Bước

- [ ] Output gửi cho caller hoặc user.

<!-- vbk-wm: 717a6f0475080977 · 2143f9df -->
