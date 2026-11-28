# Bước 3: Output Findings

## Mục Tiêu

Format findings_raw[] thành structured output, phân loại theo severity, và gửi về cho `vibekit-danh-gia-ma-nguon` triage.

## Quy Tắc Thực Thi Bắt Buộc

- 📊 Sort findings theo severity: critical → major → minor → info.
- 📝 Mỗi finding phải có đủ: category + severity + location + description + suggested fix.
- 🎯 Không thêm "có thể" hay "nếu ý định là" — chỉ những gì quan sát được.

## Format Output

```markdown
## Blind Review Findings

**Reviewer:** Blind Hunter (diff-only, no context)
**Diff stats:** [N] files, +[X] -[Y] lines
**Findings:** [total] ([critical] critical, [major] major, [minor] minor, [info] info)

---

### 🔴 Critical

| # | File:Line | Category | Vấn đề | Gợi ý fix |
|---|---|---|---|---|
| 1 | auth.ts:78 | SECURITY | token từ req.body truyền thẳng vào query | Sanitize hoặc dùng parameterized query |

### 🟠 Major

| # | File:Line | Category | Vấn đề | Gợi ý fix |
|---|---|---|---|---|
| 2 | users.ts:156 | PERF | N+1 query trong forEach | Batch query hoặc dùng include/join |

### 🟡 Minor

...

### ℹ️ Info

...

---

**Ghi chú của Blind Hunter:**
[Nếu có pattern đáng chú ý xuyên suốt diff — ví dụ: "nhiều chỗ thiếu null check", "naming inconsistency toàn diff"]
```

## Xử lý không có finding

Nếu diff sạch, không có finding:
```
✅ Blind Review: Không phát hiện issue rõ ràng trong diff.
   (Đây là blind review — không có context để đánh giá business logic sâu hơn)
```

## Tiêu Chí Hoàn Tất Bước

- [ ] findings[] sorted theo severity.
- [ ] Mỗi finding có đủ 5 field.
- [ ] Output đã ghi vào `{implementation_artifacts}/blind-review-findings.md` hoặc in ra chat.
- [ ] Summary stats đã tính (total, critical count, major count).

<!-- vbk-wm: 717a6f0475080977 · 973578f4 -->
