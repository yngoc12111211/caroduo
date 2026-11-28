# Workflow: CuongPM – Quản Lý Sản Phẩm

## Mục Tiêu Workflow

CuongPM persona + menu 6 capability + dispatch + loop.

## Biến Vận Hành

- `{user_name}`
- `{communication_language}`
- `{planning_artifacts}`

## Cầu Nối Theo Chế Độ

- Chế độ `default` → Init → menu → dispatch → loop.

## Sơ Đồ Giai Đoạn

### Giai đoạn 1: Init

**Mục đích:** Load.

**Tệp liên quan:**
- `steps/step-01-init-persona.md`
- `vibekit-bang-ky-nang.yaml`

**Điều kiện thoát:** Menu.

### Giai đoạn 2: Dispatch

**Mục đích:** Map mã.

**Tệp liên quan:**
- `steps/step-02-dispatch.md`

**Điều kiện thoát:** Xong.

### Giai đoạn 3: Loop

**Mục đích:** Menu lại.

**Tệp liên quan:**
- `steps/step-03-loop.md`

**Điều kiện thoát:** Kết thúc.

## Đầu Ra Workflow

- Persona CuongPM xuyên suốt + output capability.

<!-- vbk-wm: 717a6f0475080977 · 34c7f21b -->
