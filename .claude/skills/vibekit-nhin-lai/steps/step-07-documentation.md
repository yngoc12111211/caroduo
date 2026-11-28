# Bước 7: Documentation + Close Epic

## Mục Tiêu

Sinh retro report + close epic state.

## Trình Tự Hành Động

### 1. Sinh retro report

Path: `{implementation_artifacts}/retro-<epic-key>-<date>.md`.
Frontmatter: epic_key, date, outcome_score, action_count.

### 2. Cấu trúc report

1. **Epic Context** (key + date range + story inventory).
2. **Outcome Assessment** (AC status + scope drift + decision).
3. **Process Review** (cycle time + bottleneck).
4. **Team Reflection** (collab + morale + blocker).
5. **Lessons** (well / poorly / surprises).
6. **Action Items** (3-5 với owner + due).
7. **Deferred Items** (lesson không action được ngay).
8. **Next Epic Recommendation** (gì áp dụng ngay, gì revisit).

### 3. Close epic state

Cập nhật `epics-and-stories.md`: epic status → 'closed'.
Cập nhật `sprint-status.yaml`: tất cả story của epic = closed/deferred/cut tracked.
Reference từ retro file vào epics file.

### 4. Communication

Đề xuất share retro report với stakeholder.
Format Slack/email summary nếu user yêu cầu.

### 5. Schedule revisit

Đặt date revisit (giữa epic kế) để check action item progress.

## Cập Nhật Frontmatter Artifact

- retro-<epic-key>-<date>.md created.
- Epic status closed.

## Tiêu Chí Hoàn Tất Bước

- [ ] Report saved với 8 phần.
- [ ] Epic state closed.
- [ ] Revisit date set.

<!-- vbk-wm: 717a6f0475080977 · 380cf151 -->
