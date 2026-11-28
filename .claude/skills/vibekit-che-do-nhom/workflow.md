# Workflow: Chế Độ Nhóm – Party Mode

## Mục Tiêu Workflow

Party mode multi-agent với 2 mode (subagent default / solo fallback).

## Biến Vận Hành

- `{user_name}`
- `{communication_language}`
- `{model_flag}`
- `{solo_flag}`

## Cầu Nối Theo Chế Độ

- Chế độ `subagent` → Spawn từng agent độc lập.
- Chế độ `solo` → 1 LLM nhập vai tất cả.

## Sơ Đồ Giai Đoạn

### Giai đoạn 1: Init

**Mục đích:** Parse + manifest + chào.

**Tệp liên quan:**
- `step-01-init.md`

**Điều kiện thoát:** Manifest + user input.

### Giai đoạn 2: Main Loop

**Mục đích:** Per-turn: chọn → spawn → trình bày.

**Tệp liên quan:**
- `step-02-main-loop.md`

**Điều kiện thoát:** User end signal.

### Giai đoạn 3: Wrap-up

**Mục đích:** Tóm tắt + next-step.

**Tệp liên quan:**
- `step-03-wrap-up.md`

**Điều kiện thoát:** Tóm tắt.

## Đầu Ra Workflow

- Multi-perspective discussion in-chat + tóm tắt.

<!-- vbk-wm: 717a6f0475080977 · d558047c -->
