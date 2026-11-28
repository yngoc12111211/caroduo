---
name: vibekit-nghien-cuu-thi-truong
description: "Nghiên cứu và phân tích thị trường toàn diện gồm hành vi khách hàng, pain point, hành trình ra quyết định và bối cảnh cạnh tranh. Dùng khi người dùng yêu cầu 'nghiên cứu thị trường' hoặc 'phân tích đối thủ'."
category: analysis
module: vbk
version: 1.0.0
trigger_keywords:
  - nghiên cứu thị trường
  - market research
  - phân tích đối thủ
  - competitive analysis
  - phân tích khách hàng
source_inspiration: structural-only
---

# Nghiên Cứu Thị Trường

## Tổng Quan

Skill này thu thập và phân tích thông tin về thị trường mục tiêu — ai là khách hàng tiềm năng, họ cần gì, đang dùng giải pháp nào, và có khoảng trống nào để khai thác. Giống như làm bài nghiên cứu trước khi mở cửa hàng.

Đầu ra là báo cáo nghiên cứu thị trường ~150-200 dòng gồm: tổng quan thị trường, 3-5 customer persona, ma trận đối thủ, SWOT, cơ hội và rủi ro, đề xuất chiến lược.

**Nguyên tắc:** ưu tiên data có nguồn cụ thể hơn cảm tính. Mọi nhận định về quy mô thị trường, thị phần đối thủ, hành vi khách hàng phải có ít nhất 1 nguồn tham chiếu — không bịa số.

## Chế độ giao tiếp

Skill có 2 chế độ, chọn tự động theo biến `{user_skill_level}`:

| `{user_skill_level}` | Chế độ |
|---|---|
| `beginner`, `intermediate`, hoặc trống | **Giải thích kỹ** (mặc định) |
| `expert` | **Đi nhanh** |

### Giải thích kỹ (mặc định — cho người không chuyên)

- Giải thích thuật ngữ TAM/SAM/SOM, persona, SWOT trước khi dùng. Dùng case study đơn giản trước khi đào sâu.

### Đi nhanh (cho người đã rành)

- Dùng khung phân tích nâng cao (Porter's Five Forces, Jobs-To-Be-Done, Strategy Canvas) ngay từ đầu nếu phù hợp.

- **Ghi đè động**: nếu người dùng đổi yêu cầu giữa phiên (vd "nói gọn thôi" hoặc "giải thích kỹ hơn"), ưu tiên yêu cầu đó ngay.

## Dành cho người mới

**Kỹ năng này làm gì:** Thu thập và phân tích thông tin về thị trường bạn muốn tham gia – ai là khách hàng tiềm năng, họ cần gì, đang dùng sản phẩm nào, và bạn cạnh tranh thế nào.

**Khi nào dùng:**

- Chuẩn bị khởi động sản phẩm mới và cần hiểu thị trường.
- Muốn tìm khoảng trống thị trường để khai thác.
- Cần dữ liệu để thuyết phục nhà đầu tư hoặc đối tác.
- Phân tích đối thủ để tìm lợi thế cạnh tranh.

**Ví dụ đơn giản:**

**Bạn nói:** "Nghiên cứu thị trường app học tiếng Anh tại Việt Nam"

**Hệ thống sẽ làm:**

1. Xác định phạm vi và goals (target product, geo, segment).
2. Phân tích hành vi khách hàng (demographic + psychographic).
3. Đào sâu pain point và friction người dùng đang gặp.
4. Phân tích quá trình ra quyết định mua – touchpoint, trigger, objection.
5. Lập bản đồ đối thủ – top 5 cạnh tranh trực tiếp + thay thế.
6. Tổng hợp thành báo cáo + executive summary.

**Bạn nhận được:**

- Báo cáo nghiên cứu thị trường markdown ~150-200 dòng.
- Customer persona chi tiết (3-5 cái).
- Ma trận đối thủ + SWOT.
- Danh sách cơ hội + rủi ro + đề xuất chiến lược.

**Thuật ngữ quan trọng:**

- **pain point (điểm đau):** Vấn đề khách hàng đang gặp và cần giải pháp.
- **customer persona:** Mô tả chi tiết khách hàng mẫu: demographic, hành vi, nhu cầu, mục tiêu.
- **TAM/SAM/SOM:** Tổng thị trường khả dụng / Phục vụ được / Có thể chiếm.
- **SWOT:** Strengths, Weaknesses, Opportunities, Threats.
- **customer journey:** Hành trình từ nhận biết nhu cầu đến quyết định mua.

## Phát Hiện Chế Độ Kích Hoạt

Kiểm tra ngữ cảnh khởi động:

1. **Chế độ guided**: Mặc định. Đi tuần tự 6 stage, dừng tương tác mỗi điểm chuyển để xác nhận hướng.
   - Cập nhật artifact dần qua các stage.
   - Hỏi xác nhận khi phát hiện gap dữ liệu lớn.
   - Định tuyến → `steps/step-01-init.md` với `{mode}=guided`

2. **Chế độ fast** (cờ `--fast`): Chạy nhanh tới executive summary, bỏ qua các vòng phản biện chi tiết.
   - Cắt phần khảo sát persona xuống 2 thay vì 5.
   - Bỏ vòng phản biện đối thủ – chỉ liệt kê + scoring.
   - Định tuyến → `steps/step-01-init.md` với `{mode}=fast`

## Quy Trình Kích Hoạt

1. Tải cấu hình từ `{project-root}/_vibekitvn/vbk/config.yaml`:

   - Dùng `{user_name}` để cá nhân hoá hội thoại.
   - Dùng `{communication_language}` cho mọi câu thoại.
   - Dùng `{document_output_language}` cho artifact báo cáo.
   - Dùng `{planning_artifacts}` lưu artifact phân tích.
   - Dùng `{project_knowledge}` lưu báo cáo nghiên cứu dài hạn.

2. Chào người dùng bằng `{user_name}` và `{communication_language}`.

3. **Giai đoạn 1: Khởi Tạo & Phạm Vi** → `steps/step-01-init.md`

## Khung Cấu Trúc Các Giai Đoạn

| # | Giai Đoạn | Mục Đích | Tệp Gọi |
|---|-----------|----------|---------|
| 1 | Khởi Tạo & Phạm Vi | Xác định target product, research goals, geography, segment. | `steps/step-01-init.md` |
| 2 | Hành Vi Khách Hàng | Demographic + psychographic + use case khách hàng mục tiêu. | `steps/step-02-customer-behavior.md` |
| 3 | Pain Points & Friction | Đào sâu vấn đề và rào cản trải nghiệm hiện tại. | `steps/step-03-customer-pain-points.md` |
| 4 | Quyết Định Mua | Customer journey, touchpoint, trigger, objection. | `steps/step-04-customer-decisions.md` |
| 5 | Bối Cảnh Cạnh Tranh | Bản đồ đối thủ trực tiếp + thay thế + ma trận positioning. | `steps/step-05-competitive-analysis.md` |
| 6 | Tổng Hợp & Hoàn Tất | Executive summary + SWOT + cơ hội + rủi ro + đề xuất. | `steps/step-06-research-completion.md` |

## Lưu file ở đâu

- Mặc định lưu vào `{planning_artifacts}/market-research`.
- Báo cáo: `<target>-<YYYY-MM-DD>.md`
- Không ghi dữ liệu bí mật vào output nếu chưa xác nhận nơi lưu an toàn.

## Xử lý lỗi

- **Phạm vi thị trường quá rộng**: Đề xuất thu hẹp theo geography, segment hoặc tier ngân sách.
- **Thiếu data về đối thủ**: Dùng web research, đọc review trên Trustpilot/G2/Capterra, phân tích public social presence.
- **Không xác định được pain point cụ thể**: Đề xuất khảo sát mini với 10-20 người tiềm năng, hoặc phân tích Reddit/Quora thread liên quan.
- **Báo cáo quá dài**: Tách executive summary 2-3 trang, đẩy detail xuống phụ lục.
- **Data lỗi thời**: Ghi rõ thời điểm research, đề xuất chu kỳ cập nhật 3-6 tháng.

## Gợi ý chuyển tiếp

- `vibekit-tom-tat-san-pham`
- `vibekit-prfaq`
- `vibekit-nghien-cuu-linh-vuc`
- `vibekit-tao-prd`

## Liên Kết Skill (Mesh)

**Ghi ra (artifact tạo ra):**
- `market-research.md`
- Sau khi tạo, cập nhật `_vibekitvn/project-state.yaml` (artifacts + completed_skills + decisions).

<!-- vbk-wm: 717a6f0475080977 · 9c1a3391 -->
