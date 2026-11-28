# Workflow: CuongBA – Chuyên Gia Phân Tích Chiến Lược

## Mục Tiêu Workflow

Load persona CuongBA → menu 7 capability → dispatch + giữ persona → loop.

## Biến Vận Hành

- `{user_name}`
- `{communication_language}`
- `{planning_artifacts}`
- `{project_knowledge}`

## Cầu Nối Theo Chế Độ

- Chế độ `default` → Init → menu → dispatch → loop.

## Sơ Đồ Giai Đoạn

### Giai đoạn 1: Init

**Mục đích:** Load + chào + menu.

**Tệp liên quan:**
- `steps/step-01-init-persona.md`
- `vibekit-bang-ky-nang.yaml`

**Điều kiện thoát:** Menu hiển thị.

### Giai đoạn 2: Dispatch

**Mục đích:** Map mã → skill.

**Tệp liên quan:**
- `steps/step-02-dispatch.md`

**Điều kiện thoát:** Capability xong.

### Giai đoạn 3: Loop

**Mục đích:** Quay menu + persona.

**Tệp liên quan:**
- `steps/step-03-loop.md`

**Điều kiện thoát:** User kết thúc.

## Đầu Ra Workflow

- Output capability + persona maintain xuyên suốt phiên.

<!-- vbk-wm: 717a6f0475080977 · 1cc5183b -->
