# Workflow: Trạng Thái Sprint

## Mục Tiêu Workflow

5 step: routing → parse → detect risk → recommend → output theo mode.

## Biến Vận Hành

- `{user_name}`
- `{implementation_artifacts}`
- `{mode}`

## Cầu Nối Theo Chế Độ

- Chế độ `interactive` → Display + 4 option.
- Chế độ `data` → Structured return.
- Chế độ `validate` → is_valid + error.

## Sơ Đồ Giai Đoạn

### Giai đoạn 1: Routing

**Mục đích:** Mode.

**Tệp liên quan:**
- `step-01-mode-routing.md`

**Điều kiện thoát:** Mode set.

### Giai đoạn 2: Parse

**Mục đích:** Đếm.

**Tệp liên quan:**
- `step-02-parse-status.md`

**Điều kiện thoát:** Count đầy đủ.

### Giai đoạn 3: Detect Risk

**Mục đích:** Pattern risk.

**Tệp liên quan:**
- `step-03-detect-risk.md`

**Điều kiện thoát:** Risk list.

### Giai đoạn 4: Recommend

**Mục đích:** Next workflow.

**Tệp liên quan:**
- `step-04-recommend.md`

**Điều kiện thoát:** Recommendation.

### Giai đoạn 5: Output

**Mục đích:** Tuỳ mode.

**Tệp liên quan:**
- `step-05-output.md`

**Điều kiện thoát:** Output sent.

## Đầu Ra Workflow

- Sprint summary (interactive) / structured data / validation result.

<!-- vbk-wm: 717a6f0475080977 · df54c34c -->
