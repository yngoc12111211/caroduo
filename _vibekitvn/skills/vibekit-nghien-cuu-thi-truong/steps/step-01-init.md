# Bước 1: Khởi Tạo & Phạm Vi Nghiên Cứu

## Mục Tiêu

Xác định target product, research goals, geography, segment để định hướng các stage sau. Phạm vi rõ giúp tránh quét lan man.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 KHÔNG bắt đầu thu thập data trước khi phạm vi rõ.
- 📋 Hỏi 4-5 câu định hướng tối thiểu trước khi nạp template.
- 💾 Tạo artifact từ research.template.md với placeholder điền dần qua các stage.

## Trình Tự Hành Động

### 1. Hỏi câu hỏi định hướng

Bạn nghiên cứu thị trường cho sản phẩm/dịch vụ gì cụ thể?
Phạm vi địa lý (toàn cầu / khu vực / quốc gia / thành phố)?
Phân khúc khách hàng quan tâm (B2C / B2B / niche cụ thể)?
Mục tiêu nghiên cứu chính (validation ý tưởng / chuẩn bị launch / cập nhật chiến lược)?
Có dữ liệu nội bộ / nghiên cứu trước nào để bổ trợ không?

> Trả lời từng câu hoặc gửi 1 đoạn brief – tôi sẽ trích thông tin.

**DỪNG — đợi phản hồi người dùng trước khi tiếp tục.**

### 2. Xác định research goals

Trích 3-5 research goals cụ thể từ phản hồi (vd 'hiểu pain point của freelancer', 'xác định 5 đối thủ chính').
Mỗi goal có thể đo được – tránh goal mơ hồ kiểu 'hiểu thị trường'.

> Đây là 5 goal tôi rút ra. Bạn duyệt qua hoặc thêm/bớt?

**DỪNG — đợi phản hồi người dùng trước khi tiếp tục.**

### 3. Tạo artifact từ template

Điền frontmatter: target_product, research_goals (list), date.
Cập nhật `stage: scoping` trong frontmatter.

```bash
mkdir -p "{planning_artifacts}/market-research"
cp "./research.template.md" "{planning_artifacts}/market-research/{target_product_slug}-{date}.md"
```

## Cập Nhật Frontmatter Artifact

- `target_product: '<tên sản phẩm/dịch vụ>'`
- `research_goals: [<list 3-5 goal>]`
- `stepsCompleted: [1]`

## Tiêu Chí Hoàn Tất Bước

- [ ] Đã có target product + scope (geo, segment) rõ ràng.
- [ ] Đã trích 3-5 research goals đo được.
- [ ] Đã tạo artifact với frontmatter + placeholder các section.

<!-- vbk-wm: 717a6f0475080977 · 80d0b318 -->
