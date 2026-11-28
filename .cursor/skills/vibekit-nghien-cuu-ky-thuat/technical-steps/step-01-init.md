# Bước 1: Khởi Tạo Phạm Vi & NFR

## Mục Tiêu

Xác định bài toán kỹ thuật cụ thể + ràng buộc + non-functional requirement (NFR). NFR rõ giúp tránh over-engineering hoặc thiếu sót.

## Trình Tự Hành Động

### 1. Hỏi câu định hướng

Bài toán kỹ thuật chính (vd 'realtime chat 100k user', 'pipeline ETL TB/ngày', 'mobile app offline-first')?
Ràng buộc cứng (ngân sách, thời gian, team size, ngôn ngữ team đã quen)?
Non-functional requirement (latency target, throughput, availability, data residency)?
Có hệ thống legacy phải tích hợp không?
Bạn cần research để quyết định build vs buy, hay đã quyết build và cần chọn stack?

> Trả lời từng câu hoặc gửi kèm 1 đoạn brief kỹ thuật.

**DỪNG — đợi phản hồi người dùng trước khi tiếp tục.**

### 2. Tạo artifact

Điền frontmatter: topic, nfrs (list), constraints, integration_targets.

```bash
mkdir -p "{planning_artifacts}/tech-research"
cp "./research.template.md" "{planning_artifacts}/tech-research/{topic_slug}-{date}.md"
```

## Cập Nhật Frontmatter Artifact

- `topic: '<bài toán kỹ thuật>'`
- `nfrs: [<list NFR>]`
- `constraints: [<list ràng buộc>]`
- `integration_targets: [<list hệ thống cần tích hợp>]`
- `stepsCompleted: [1]`

## Tiêu Chí Hoàn Tất Bước

- [ ] Bài toán kỹ thuật rõ ràng (1-2 câu).
- [ ] Ít nhất 3 NFR có giá trị mục tiêu cụ thể (vd 'p95 latency < 200ms').
- [ ] Constraint cứng đã ghi nhận.
- [ ] Artifact đã tạo với frontmatter đầy đủ.

<!-- vbk-wm: 717a6f0475080977 · c77868ee -->
