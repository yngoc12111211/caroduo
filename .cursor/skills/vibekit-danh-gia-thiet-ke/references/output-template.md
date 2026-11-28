# Template Báo Cáo Design Review

**Mục đích:** Cấu trúc markdown cố định cho báo cáo cuối. KHÔNG đổi cấu trúc – chỉ điền vào.

Lưu báo cáo tại `{planning_artifacts}/design-review/{artifact_slug}-{date}.md`.

---

## Template (copy từ dòng dưới)

```markdown
# Design Review – {ARTIFACT_NAME}

**Audience**: {AUDIENCE}
**Intent**: {INTENT}
**Mode**: {MODE} (full / quick / comparative)
**Reviewer**: CuongDesign (vibekit-danh-gia-thiet-ke)
**Ngày**: {DATE}
**Snapshot**: {SNAPSHOT_PATH}

---

## Tóm Tắt 1 Câu

> {VERDICT_1_LINE}

---

## Bảng Điểm 7 Chiều — Tổng **{TOTAL}/70**

| # | Chiều | Điểm | Comment |
|---|---|---|---|
| 1 | Sự Rõ Ràng | {S1}/10 | {C1} |
| 2 | Hệ Thống Thị Giác | {S2}/10 | {C2} |
| 3 | Sự Cân Bằng | {S3}/10 | {C3} |
| 4 | Bản Sắc Thương Hiệu | {S4}/10 | {C4} |
| 5 | Thực Thi Chi Tiết | {S5}/10 | {C5} |
| 6 | Tính Khả Dụng | {S6}/10 | {C6} |
| 7 | Phù Hợp Ngữ Cảnh VN | {S7}/10 | {C7} |

---

## Top 3 Quick Wins (≤5 phút mỗi cái)

### 1. {QW1_NAME}
- **Hành động**: {QW1_ACTION}
- **Lift**: {QW1_LIFT}
- **Effort**: {QW1_EFFORT}

### 2. {QW2_NAME}
- **Hành động**: {QW2_ACTION}
- **Lift**: {QW2_LIFT}
- **Effort**: {QW2_EFFORT}

### 3. {QW3_NAME}
- **Hành động**: {QW3_ACTION}
- **Lift**: {QW3_LIFT}
- **Effort**: {QW3_EFFORT}

---

## Issues Phân Loại

### ⚠️ Critical (chặn launch)

- **{C_ITEM_1_TITLE}** — {C_ITEM_1_LOCATION}: {C_ITEM_1_DESC}
- **{C_ITEM_2_TITLE}** — {C_ITEM_2_LOCATION}: {C_ITEM_2_DESC}

### ⚡ Important (sửa trước v1)

- **{I_ITEM_1_TITLE}** — {I_ITEM_1_LOCATION}: {I_ITEM_1_DESC}
- **{I_ITEM_2_TITLE}** — {I_ITEM_2_LOCATION}: {I_ITEM_2_DESC}

### 💡 Polish (nice-to-have)

- **{P_ITEM_1_TITLE}** — {P_ITEM_1_LOCATION}: {P_ITEM_1_DESC}

---

## Strengths to Keep

Tránh fix lan sang các chỗ đã tốt:

- {STRENGTH_1}
- {STRENGTH_2}
- {STRENGTH_3}

---

## Evidence

Mỗi finding có vị trí cụ thể trong artifact:

- **{EVIDENCE_1_LOCATION}**: {EVIDENCE_1_NOTE}
- **{EVIDENCE_2_LOCATION}**: {EVIDENCE_2_NOTE}
- **{EVIDENCE_3_LOCATION}**: {EVIDENCE_3_NOTE}
```

---

## Hướng dẫn điền

- **{ARTIFACT_NAME}**: tên ngắn, vd "Landing VIBEKIT v2", "Pitch deck Series A"
- **{AUDIENCE}**: từ stage 1 intake
- **{INTENT}**: từ stage 1 intake
- **{VERDICT_1_LINE}**: 1 câu súc tích, vd "Hệ thống thị giác mạnh nhưng message chính ẩn dưới fold, cần đẩy CTA lên trên trước launch."
- **{S1-S7}**: từ stage 3 score
- **{C1-C7}**: comment 1 dòng cho mỗi chiều, vd "Hierarchy F-pattern rõ, CTA chìm trong gradient hero."
- **{QW#}**: từ stage 5 quick wins
- **{C/I/P_ITEM}**: từ stage 4 triage
- **{STRENGTH_*}**: 3-5 điểm tốt từ chiều có điểm cao – KHÔNG để designer fix lan sang chỗ ổn

## Verbal summary

Sau khi lưu file, nói cho user 3 dòng:

```
Tổng X/70.
⚠️ N critical, ⚡ M important, 💡 K polish.
Quick Wins lift được +Y điểm trong 15 phút. File: `path/to/report.md`
```

<!-- vbk-wm: 717a6f0475080977 · ccd8fdc7 -->
