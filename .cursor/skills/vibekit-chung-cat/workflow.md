# Workflow: Chưng Cất – Lossless Document Distillation

## Mục Tiêu Workflow

4 stage: analyze → compress → verify+output → (optional) round-trip validate.

## Biến Vận Hành

- `{user_skill_level}`
- `{communication_language}`
- `{source_documents}`
- `{downstream_consumer}`
- `{token_budget}`
- `{output_path}`
- `{validate_flag}`
- `{routing}`
- `{groups}`

## Cầu Nối Theo Chế Độ

- Chế độ `single` → Stage 2 spawn 1 compressor.
- Chế độ `fan_out` → Stage 2 spawn N compressor + 1 merge.
- Chế độ `validate` → Sau Stage 3 → Stage 4 reconstruct + diff.

## Sơ Đồ Giai Đoạn

### Giai đoạn 1: Analyze

**Mục đích:** Validate inputs + chạy analyze_sources.py + routing decision.

**Tệp liên quan:**
- `stages/stage-1-analyze.md`
- `scripts/analyze_sources.py`

**Điều kiện thoát:** Có routing + groups + source_total_tokens.

### Giai đoạn 2: Compress

**Mục đích:** Spawn compressor (single hoặc fan-out + merge).

**Tệp liên quan:**
- `stages/stage-2-compress.md`
- `agents/distillate-compressor.md`
- `resources/compression-rules.md`
- `resources/distillate-format-reference.md`
- `resources/splitting-strategy.md`

**Điều kiện thoát:** Có structured JSON với distillate_content + headings + entities + token_estimate.

### Giai đoạn 3: Verify & Output

**Mục đích:** Completeness + format check + save.

**Tệp liên quan:**
- `stages/stage-3-verify-output.md`

**Điều kiện thoát:** File saved + JSON result returned.

### Giai đoạn 4: Round-Trip Validate

**Mục đích:** Reconstruct + semantic diff + report.

**Tệp liên quan:**
- `stages/stage-4-validate.md`
- `agents/round-trip-reconstructor.md`

**Điều kiện thoát:** Validation report saved (chỉ khi --validate).

## Đầu Ra Workflow

- Distillate (single hoặc split).
- (--validate) validation report.

<!-- vbk-wm: 717a6f0475080977 · 7054dab5 -->
