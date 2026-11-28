# Bước 2: Technical Overview – Bản Đồ Không Gian Giải Pháp

## Mục Tiêu

Lập bản đồ tổng thể không gian giải pháp: các họ pattern phổ biến, vendor/open-source chính, kiến trúc tham chiếu industry.

## Trình Tự Hành Động

### 1. Phân loại không gian giải pháp

Liệt kê 3-5 họ pattern phổ biến cho bài toán này (vd realtime chat: long-polling / WebSocket / SSE / MQTT / dedicated platform).
Mỗi họ: định nghĩa 1-2 câu, ví dụ representative, độ trưởng thành.

### 2. Reference architecture

Tìm 2-3 case study công ty đã giải bài toán tương tự (kèm tên + link nếu có).
Trích kiến trúc cốt lõi của họ: thành phần chính + công nghệ + scale đạt được.
Lưu ý điểm tương đồng và khác biệt với context của user.

### 3. Sơ đồ component cao tầng

Vẽ ASCII diagram: client → gateway → service → datastore → external.
Đánh dấu chỗ nào là 'commodity' (có nhiều lựa chọn ổn) vs 'critical decision' (cần research kỹ).

### 4. Cập nhật artifact section 1

Điền vào `## 1. Technical Overview`.

## Cập Nhật Frontmatter Artifact

- `stepsCompleted: [1, 2]`
- `solution_families: [<list 3-5 họ pattern>]`
- `reference_architectures: [<list 2-3 case study>]`

## Tiêu Chí Hoàn Tất Bước

- [ ] Có 3-5 họ pattern với mô tả ngắn.
- [ ] Có 2-3 reference architecture với scale + tech.
- [ ] Sơ đồ component cao tầng đã vẽ.

<!-- vbk-wm: 717a6f0475080977 · 6e1d057b -->
