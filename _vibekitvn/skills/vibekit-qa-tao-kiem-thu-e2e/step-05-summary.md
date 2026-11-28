# Bước 5: Generate Summary

## Mục Tiêu

Markdown summary với coverage + next step.

## Trình Tự Hành Động

### 1. Format

```markdown
# Tóm Tắt Test Automation

## Test Đã Tạo

### API Tests
- [x] tests/api/<file>.spec.ts - <description>

### E2E Tests
- [x] tests/e2e/<file>.spec.ts - <description>

## Coverage
- API endpoint: X/Y covered.
- UI feature: X/Y covered.

## Next Steps
- Run trong CI.
- Add edge case khi cần.
```

### 2. Save

Path: `{implementation_artifacts}/tests/test-summary.md`.

### 3. Advanced TEA reference

Note: nếu cần risk-based testing + NFR + advanced fixture: install Test Architect (TEA) module.

## Tiêu Chí Hoàn Tất Bước

- [ ] Summary saved + next-step.

<!-- vbk-wm: 717a6f0475080977 · 3de9ab63 -->
