---
name: vibekit-nghien-cuu-linh-vuc
description: "Khảo sát chuyên sâu một lĩnh vực ngành nghề: thuật ngữ chuyên môn, các tác nhân chính, quy tắc nghiệp vụ, regulatory landscape, xu hướng công nghệ, và bối cảnh cạnh tranh ở cấp ngành. Dùng khi cần xây sản phẩm cho lĩnh vực mới hoặc khi thiếu kiến thức nền về một industry cụ thể."
category: analysis
module: vbk
version: 1.0.0
trigger_keywords:
  - nghiên cứu lĩnh vực
  - domain research
  - industry research
  - regulatory landscape
  - khảo sát ngành
source_inspiration: structural-only
---

# Nghiên Cứu Lĩnh Vực (Domain Research)

## Tổng Quan

Khác với `vibekit-nghien-cuu-thi-truong` (tập trung vào khách hàng và đối thủ), skill này tập trung vào **lĩnh vực ngành** – các quy tắc, vai trò, luật chơi, từ vựng đặc thù mà người ngoài ngành dễ bỏ sót.

Đầu ra là báo cáo domain knowledge ~120-180 dòng gồm: từ điển thuật ngữ chuyên ngành, sơ đồ stakeholder, regulatory map, technical trends, và các rủi ro/cơ hội đặc thù ngành.

**Nguyên tắc:** đặc biệt thận trọng với regulatory – ghi rõ jurisdiction và ngày hiệu lực, không tổng quát hóa luật của nước này sang nước khác.

## Chế độ giao tiếp

Skill có 2 chế độ, chọn tự động theo biến `{user_skill_level}`:

| `{user_skill_level}` | Chế độ |
|---|---|
| `beginner`, `intermediate`, hoặc trống | **Giải thích kỹ** (mặc định) |
| `expert` | **Đi nhanh** |

### Giải thích kỹ (mặc định — cho người không chuyên)

- Giải thích regulatory framework cơ bản trước khi đào sâu (vd luật là gì, ai ban hành, cập nhật ra sao).

### Đi nhanh (cho người đã rành)

- Có thể đi thẳng vào edge case và regulatory tension giữa nhiều jurisdiction.

- **Ghi đè động**: nếu người dùng đổi yêu cầu giữa phiên (vd "nói gọn thôi" hoặc "giải thích kỹ hơn"), ưu tiên yêu cầu đó ngay.

## Dành cho người mới

**Kỹ năng này làm gì:** Khảo sát một ngành nghề mới: ngành đó hoạt động ra sao, ai là tay chơi chính, có luật pháp nào ràng buộc, công nghệ nào đang lên/xuống.

**Khi nào dùng:**

- Bạn xây sản phẩm cho ngành chưa quen (vd fintech, healthtech, edtech).
- Cần hiểu regulatory landscape trước khi launch.
- Muốn biết ai là tay chơi lớn để partner hoặc tránh đối đầu.

**Ví dụ đơn giản:**

**Bạn nói:** "Nghiên cứu lĩnh vực fintech – mảng cho vay tiêu dùng tại Việt Nam"

**Hệ thống sẽ làm:**

1. Phác thảo phạm vi ngành + sub-segment.
2. Lập từ điển thuật ngữ + stakeholder map.
3. Phân tích regulatory landscape + giấy phép cần có.
4. Khảo sát technical trends (công nghệ mới, hệ thống legacy).
5. Tổng hợp insight + rủi ro.

**Bạn nhận được:**

- Báo cáo domain knowledge ~120-180 dòng.
- Sơ đồ stakeholder và data flow.
- Bảng regulatory + giấy phép cần có.
- Trends report + technology adoption curve.

**Thuật ngữ quan trọng:**

- **stakeholder:** Mọi tác nhân tham gia vào ngành: khách hàng, đối thủ, cơ quan quản lý, đối tác cung ứng, nhà đầu tư.
- **regulatory landscape:** Bức tranh pháp lý: luật nào áp dụng, cơ quan nào quản lý, giấy phép nào cần có.
- **technical trends:** Công nghệ đang được áp dụng/loại bỏ trong ngành; điểm uốn (S-curve).

## Phát Hiện Chế Độ Kích Hoạt

Kiểm tra ngữ cảnh khởi động:

1. **Chế độ guided**: Mặc định. Tuần tự 6 stage, dừng xác nhận giữa các stage lớn.
   - Hỏi xác nhận sau khi xây xong stakeholder map.
   - Cảnh báo khi phát hiện regulatory rủi ro cao.
   - Định tuyến → `domain-steps/step-01-init.md` với `{mode}=guided`

2. **Chế độ fast** (cờ `--fast`): Bỏ technical trends nâng cao, tập trung regulatory + stakeholder.
   - Cắt stage 5 xuống bullet point.
   - Định tuyến → `domain-steps/step-01-init.md` với `{mode}=fast`

## Quy Trình Kích Hoạt

1. Tải cấu hình từ `{project-root}/_vibekitvn/vbk/config.yaml`:

   - Dùng `{user_name}` để cá nhân hoá hội thoại.
   - Dùng `{communication_language}` cho mọi câu thoại.
   - Dùng `{document_output_language}` cho artifact báo cáo.
   - Dùng `{planning_artifacts}` lưu artifact phân tích.
   - Dùng `{project_knowledge}` lưu domain knowledge dài hạn.

2. Chào người dùng bằng `{user_name}` và `{communication_language}`.

3. **Giai đoạn 1: Khởi Tạo & Phạm Vi Ngành** → `domain-steps/step-01-init.md`

## Khung Cấu Trúc Các Giai Đoạn

| # | Giai Đoạn | Mục Đích | Tệp Gọi |
|---|-----------|----------|---------|
| 1 | Khởi Tạo & Phạm Vi Ngành | Xác định industry + sub-segment + jurisdiction. | `domain-steps/step-01-init.md` |
| 2 | Phân Tích Lĩnh Vực | Từ điển thuật ngữ, stakeholder map, value chain. | `domain-steps/step-02-domain-analysis.md` |
| 3 | Bối Cảnh Cạnh Tranh Ngành | Top 7-10 tay chơi, market share, ecosystem. | `domain-steps/step-03-competitive-landscape.md` |
| 4 | Regulatory Focus | Luật + giấy phép + cơ quan quản lý. | `domain-steps/step-04-regulatory-focus.md` |
| 5 | Technical Trends | Công nghệ đang dùng + đang lên + S-curve. | `domain-steps/step-05-technical-trends.md` |
| 6 | Tổng Hợp & Insight | Bài học, cơ hội, rủi ro đặc thù ngành. | `domain-steps/step-06-research-synthesis.md` |

## Lưu file ở đâu

- Mặc định lưu vào `{planning_artifacts}/domain-research`.
- Báo cáo: `<industry>-<YYYY-MM-DD>.md`
- Không ghi dữ liệu bí mật vào output nếu chưa xác nhận nơi lưu an toàn.

## Xử lý lỗi

- **Jurisdiction mơ hồ ('toàn cầu')**: Yêu cầu chọn 1 jurisdiction primary, các jurisdiction khác làm phụ với note 'cross-border consideration'.
- **Tuyên bố pháp lý không có nguồn**: Đánh dấu là giả định, đề xuất verify với luật sư hoặc nguồn chính thức trước khi tin.
- **Ngành quá rộng (vd 'tech')**: Yêu cầu thu hẹp xuống sub-segment cụ thể.
- **Thiếu data về market share**: Dùng proxy: revenue ước lượng, headcount, brand mention frequency, SimilarWeb traffic ranking.

## Gợi ý chuyển tiếp

- `vibekit-nghien-cuu-thi-truong`
- `vibekit-nghien-cuu-ky-thuat`
- `vibekit-tom-tat-san-pham`
- `vibekit-prfaq`

## Liên Kết Skill (Mesh)

**Ghi ra (artifact tạo ra):**
- `domain-research.md`
- Sau khi tạo, cập nhật `_vibekitvn/project-state.yaml` (artifacts + completed_skills + decisions).

<!-- vbk-wm: 717a6f0475080977 · adce9544 -->
