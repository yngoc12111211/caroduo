# Bước 3: Output Edge Cases

## Mục Tiêu

Format edge_cases_raw[] thành structured output với reproduce scenario và suggested test, gửi về cho `vibekit-danh-gia-ma-nguon`.

## Quy Tắc Thực Thi Bắt Buộc

- 📊 Sort theo severity: critical → major → minor → info.
- 🧪 Mỗi edge case phải có **reproduce scenario cụ thể** — đủ để developer viết test ngay.
- 💡 Suggested test phải là code skeleton thực tế, không chỉ mô tả.

## Format Output

```markdown
## Edge Case Findings

**Reviewer:** Edge Case Hunter (diff + context aware)
**Files reviewed:** [list context files đã đọc]
**Edge cases found:** [total] ([critical], [major], [minor], [info])

---

### 🔴 Critical

#### EC-01: [Tên edge case ngắn gọn]
- **Category:** Concurrency / Null / Boundary / Error / Type / State
- **File:Line:** `service.ts:89`
- **Scenario:** Khi 2 request gọi `createOrder()` đồng thời với cùng `userId`, cả 2 đều pass check `if (!existingOrder)` trước khi insert → duplicate order.
- **Suggested test:**
  ```typescript
  it('should not create duplicate order under concurrent requests', async () => {
    const [r1, r2] = await Promise.all([
      createOrder(userId, item),
      createOrder(userId, item),
    ]);
    const orders = await db.orders.findAll({ where: { userId } });
    expect(orders).toHaveLength(1);
  });
  ```

---

### 🟠 Major

#### EC-02: [Tên]
...

### 🟡 Minor

...

### ℹ️ Info

...

---

**Ghi chú của Edge Case Hunter:**
[Pattern đáng chú ý: "Code thiếu null check nhất quán toàn diff", "Không có transaction wrapping cho multi-step operation", v.v.]
```

## Xử lý không có edge case

Nếu không tìm được edge case:
```
✅ Edge Case Hunt: Không phát hiện edge case rõ ràng chưa được handle.
   Context reviewed: [list files]
```

## Tiêu Chí Hoàn Tất Bước

- [ ] edge_cases[] sorted theo severity.
- [ ] Mỗi edge case có category + file:line + scenario + suggested test.
- [ ] Output đã ghi vào `{implementation_artifacts}/edge-case-findings.md` hoặc in ra chat.

<!-- vbk-wm: 717a6f0475080977 · c41ba96c -->
