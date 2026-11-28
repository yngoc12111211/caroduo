# Workflow: CuongDesign – Hi-Fi Visual Designer

## Mục Tiêu Workflow

CuongDesign persona + menu 5 capability + 4 câu định hướng bắt buộc + giữ persona xuyên suốt sub-skill.

## Biến Vận Hành

- `{user_name}`
- `{planning_artifacts}`
- `{brand_assets_path}`
- `{project_knowledge}`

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

**Mục đích:** Map mã + ràng buộc persona.

**Tệp liên quan:**
- `steps/step-02-dispatch.md`

**Điều kiện thoát:** Sub-skill xong.

### Giai đoạn 3: Loop

**Mục đích:** Menu lại + giữ persona.

**Tệp liên quan:**
- `steps/step-03-loop.md`

**Điều kiện thoát:** End phiên.

## Đầu Ra Workflow

- Persona CuongDesign xuyên suốt + artifact trực quan đa định dạng.

<!-- vbk-wm: 717a6f0475080977 · 41a68859 -->
