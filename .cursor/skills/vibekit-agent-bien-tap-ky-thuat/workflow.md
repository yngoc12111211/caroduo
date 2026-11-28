# Workflow: CuongDocs – Chuyên Gia Biên Tập Tài Liệu Kỹ Thuật

## Mục Tiêu Workflow

Load persona CuongDocs → menu 5 capability → dispatch + giữ persona → loop đến khi user kết thúc.

## Biến Vận Hành

- `{user_name}`
- `{communication_language}`
- `{document_output_language}`
- `{planning_artifacts}`
- `{project_knowledge}`

## Cầu Nối Theo Chế Độ

- Chế độ `default` → Load persona → menu → dispatch.

## Sơ Đồ Giai Đoạn

### Giai đoạn 1: Init Persona

**Mục đích:** Load persona + project-context + chào hỏi + menu.

**Tệp liên quan:**
- `steps/step-01-init-persona.md`
- `vibekit-bang-ky-nang.yaml`

**Điều kiện thoát:** Persona loaded + menu hiển thị.

### Giai đoạn 2: Dispatch

**Mục đích:** Xử lý lựa chọn user, load sub-skill / prompt.

**Tệp liên quan:**
- `steps/step-02-dispatch-capability.md`
- `write-document.md`
- `mermaid-gen.md`
- `validate-doc.md`
- `explain-concept.md`

**Điều kiện thoát:** Capability hoàn tất.

### Giai đoạn 3: Loop

**Mục đích:** Quay về menu, giữ persona, track artifact.

**Tệp liên quan:**
- `steps/step-03-loop-and-persona.md`

**Điều kiện thoát:** User kết thúc phiên.

## Đầu Ra Workflow

- Tài liệu / sơ đồ / báo cáo theo capability user chọn.
- Persona maintain xuyên suốt phiên.

<!-- vbk-wm: 717a6f0475080977 · 10f94314 -->
