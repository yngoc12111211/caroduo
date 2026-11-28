---
title: Checklist Điều Chỉnh Hướng Đi (Sprint Change)
validation_target: Sprint change proposal artifact
validation_criticality: HIGH
required_inputs:
  - Sprint-status.yaml hiện tại
  - Story file của các story bị ảnh hưởng
  - Trigger evidence (issue link, error, message)
---

# 🧭 Checklist Điều Chỉnh Hướng Đi

**Mục đích:** đảm bảo proposal đủ thông tin trước khi commit decision.

## Discovery

- [ ] Trigger có evidence cụ thể (link / log / message).
- [ ] Magnitude xác định (minor / moderate / major / blocker).
- [ ] Stakeholder mapped với mức độ tham gia.
- [ ] Urgency có deadline rõ.

## Impact Analysis

- [ ] Sprint state ghi nhận từ sprint-status.yaml.
- [ ] AC impact identified cho mỗi story bị ảnh hưởng.
- [ ] Risk lens 4 chiều (schedule, quality, team, technical).
- [ ] Dependency chain mapped.

## Option Generation

- [ ] ≥ 3 option phân biệt + khả thi.
- [ ] Mỗi option có effort estimate.
- [ ] Tránh option giả (chỉ để fill số lượng).

## Decision Support

- [ ] Trade-off matrix với ≥ 5 tiêu chí.
- [ ] Recommendation rõ + lý do.
- [ ] Alternative khi condition X.
- [ ] User chọn 1 option.

## Documentation

- [ ] Sprint change proposal file tạo + đủ 7 phần.
- [ ] Sprint-status.yaml updated với deferred / cut / new story.
- [ ] Cross-reference cho story file affected.

## Communication

- [ ] Template cho mỗi audience (exec/team lead/eng/customer).
- [ ] Ack tracker init.
- [ ] Sent timeline rõ.

## Followthrough

- [ ] Action item có owner + due.
- [ ] Revisit date set.
- [ ] Hint cho retrospective.

## Quality Gate

- [ ] Proposal review bởi ≥ 1 stakeholder approve authority.
- [ ] Sprint state thật sự sync (không drift sau update).
- [ ] Communication được sent + ack từ critical stakeholder.

<!-- vbk-wm: 717a6f0475080977 · d3134244 -->
