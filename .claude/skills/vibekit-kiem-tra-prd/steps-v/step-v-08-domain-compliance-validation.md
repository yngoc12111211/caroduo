# Bước V-8: Domain Compliance

## Mục Tiêu

Detect domain của PRD từ keyword, sau đó đối chiếu với `data/domain-complexity.csv` để kiểm PRD có đề cập đủ key_concerns + special_sections + required_knowledge cho domain đó hay không.

## Quy Tắc Thực Thi Bắt Buộc

- 📊 Domain detect từ ít nhất 2 keyword trùng `signals` – 1 keyword đơn lẻ không đủ.
- ⚠️ Domain 'high complexity' (healthcare, fintech, govtech, aerospace, automotive) → thiếu special_section là critical, không phải polish.

## Ranh Giới Ngữ Cảnh

- Nguồn sự thật là `data/domain-complexity.csv`; không tự đặt domain ngoài CSV.
- Nếu domain = 'general' → chỉ kiểm các standard concern, không bắt ép special section.

## Trình Tự Hành Động

### 1. Detect domain

Đọc data/domain-complexity.csv.
Match keyword PRD với `signals` cột.
Lấy `key_concerns` + `required_knowledge` + `special_sections`.

### 2. Compliance check

Mỗi key_concern có được PRD đề cập?
Special_section bắt buộc có không?
Required_knowledge nào còn thiếu trong PRD?

### 3. Score

Compliance % cho concern + special section.
Liệt kê thiếu kèm vị trí gợi ý thêm trong PRD.

## Cập Nhật Frontmatter Artifact

- Runtime: detected_domain.
- Runtime: domain_compliance_score (% concern cover được).
- Runtime: missing_concerns = mảng { concern, suggested_section, severity }.

## Tiêu Chí Hoàn Tất Bước

- [ ] Domain đã detect rõ ràng (hoặc mặc định general nếu không trùng).
- [ ] Mọi key_concern đã được đánh dấu cover/không cover.
- [ ] Special section thiếu đều có vị trí đề xuất bổ sung trong PRD.

<!-- vbk-wm: 717a6f0475080977 · 7e53aaff -->
