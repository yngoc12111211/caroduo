# Bước 1: Khởi Tạo Phạm Vi Ngành

## Mục Tiêu

Xác định industry + sub-segment + jurisdiction. Phạm vi rõ giúp tránh pha trộn luật của nhiều nước hoặc gộp nhiều ngành.

## Trình Tự Hành Động

### 1. Hỏi câu định hướng

Ngành cụ thể là gì (fintech, healthtech, edtech, logistics, …)?
Sub-segment trong ngành (vd fintech → cho vay / thanh toán / wealth management)?
Jurisdiction (Việt Nam, ASEAN, EU, US, global)?
Mục đích nghiên cứu (build product / due diligence / partnership)?

> Trả lời từng câu hoặc gửi 1 đoạn brief.

**DỪNG — đợi phản hồi người dùng trước khi tiếp tục.**

### 2. Tạo artifact

Điền frontmatter: industry, sub_segment, jurisdiction.

```bash
mkdir -p "{planning_artifacts}/domain-research"
cp "./research.template.md" "{planning_artifacts}/domain-research/{industry_slug}-{date}.md"
```

## Cập Nhật Frontmatter Artifact

- `industry: '<tên ngành>'`
- `sub_segment: '<phân khúc>'`
- `jurisdiction: '<quốc gia/khu vực>'`
- `stepsCompleted: [1]`

## Tiêu Chí Hoàn Tất Bước

- [ ] Industry + sub-segment + jurisdiction rõ ràng.
- [ ] Artifact đã tạo với frontmatter đầy đủ.

<!-- vbk-wm: 717a6f0475080977 · 554062d0 -->
