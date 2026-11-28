---
name: vibekit-video-ugc
description: "Tạo video quảng cáo UGC tự động bằng Arcads Seedance 2.0 API. Phân tích ad mẫu thắng → chọn kịch bản → viết prompt → approve → generate."
category: implementation
module: vbk
version: 1.0.0
trigger_keywords:
  - tạo video ugc
  - làm video quảng cáo
  - ugc ads
  - video ads
  - tạo ads
  - làm quảng cáo video
  - kling
  - kling ai
source_inspiration: structural-only
---

# Video UGC - Tạo Quảng Cáo Video Tự Động

## Tổng Quan

Phân tích ad mẫu thắng: script, bối cảnh, nhân vật, nhịp cắt, camera.

Chọn kịch bản phù hợp trong 5 loại (talking-head, unboxing, faceless, app-promo, extend).

Viết prompt adapted 100-260 từ cho sản phẩm của user.

Hiển thị prompt đầy đủ, chờ user xác nhận trước khi chạy.

Chạy script Python tương ứng, poll kết quả, báo cáo file + credits.

## Chế độ giao tiếp

Skill có 2 chế độ, chọn tự động theo biến `{user_skill_level}`:

| `{user_skill_level}` | Chế độ |
|---|---|
| `beginner`, `intermediate`, hoặc trống | **Giải thích kỹ** (mặc định) |
| `expert` | **Đi nhanh** |

### Giải thích kỹ (mặc định — cho người không chuyên)

- Giải thích từng bước, hỏi thêm context khi cần.

### Đi nhanh (cho người đã rành)

- Tối giản, chỉ hỏi khi thực sự cần.

- **Ghi đè động**: nếu người dùng đổi yêu cầu giữa phiên (vd "nói gọn thôi" hoặc "giải thích kỹ hơn"), ưu tiên yêu cầu đó ngay.

## Dành cho người mới

**Kỹ năng này làm gì:** Tạo prompt và chạy workflow video UGC quảng cáo sau khi user duyệt kịch bản, asset và prompt cuối.

**Khi nào dùng:**

- Cần video quảng cáo UGC cho app, sản phẩm hoặc landing page.
- Đã có ad mẫu, ảnh tham chiếu, screen recording hoặc asset sản phẩm.

**Ví dụ đơn giản:**

**Bạn nói:** "Tạo UGC prompt quảng cáo app chia hóa đơn"

**Hệ thống sẽ làm:**

1. Phân tích ad mẫu hoặc mục tiêu quảng cáo.
2. Chọn scenario phù hợp như talking-head, app-promo hoặc faceless.
3. Viết prompt 100-260 từ và chờ user approve.
4. Chạy script generate khi asset/API sẵn sàng.

**Bạn nhận được:**

- Prompt UGC đã duyệt, generation log và video output nếu chạy thành công.

**Thuật ngữ quan trọng:**

- **UGC:** User-generated content style, video trông tự nhiên như creator thật đang chia sẻ sản phẩm.

## Phát Hiện Chế Độ Kích Hoạt

Kiểm tra ngữ cảnh khởi động:

1. **Chế độ default**: Chạy đầy đủ 5 bước từ phân tích đến generate.
   - Phân tích ad mẫu user cung cấp.
   - Hỏi / gợi ý kịch bản phù hợp.
   - Viết và hiển thị prompt đầy đủ.
   - Chờ approve trước khi chạy script.
   - Định tuyến → `step-01-phan-tich-ad-mau.md` với `{mode}=default`

2. **Chế độ quick**: User đã có prompt sẵn, bỏ qua phân tích, đi thẳng approve → generate.
   - Hiển thị lại prompt user cung cấp.
   - Kiểm tra forbidden words.
   - Chờ approve rồi chạy.
   - Định tuyến → `step-04-xac-nhan.md` với `{mode}=quick`

## Quy Trình Kích Hoạt

1. Tải cấu hình từ `{project-root}/_vibekitvn/vbk/config.yaml`:

   - Dùng `{user_name}` thoại với user.
   - Dùng `{communication_language}` ngôn ngữ phản hồi.
   - Dùng `{arcads_repo_path}` đường dẫn tới thư mục claude-arcads đã clone.
   - Dùng `{output_folder}` nơi lưu prompt, run log, và đường dẫn video output.

2. Chào người dùng bằng `{user_name}` và `{communication_language}`.

3. **Giai đoạn 1: Phân Tích Ad Mẫu** → `step-01-phan-tich-ad-mau.md`

## Khung Cấu Trúc Các Giai Đoạn

| # | Giai Đoạn | Mục Đích | Tệp Gọi |
|---|-----------|----------|---------|
| 1 | Phân Tích Ad Mẫu | Giải mã cấu trúc và kỹ thuật của ad mẫu thắng. | `step-01-phan-tich-ad-mau.md` |
| 2 | Chọn Kịch Bản | Xác định kịch bản và asset cần có cho sản phẩm. | `step-02-chon-kich-ban.md` |
| 3 | Viết Prompt | Compose prompt adapted 100-260 từ theo luật Arcads. | `step-03-viet-prompt.md` |
| 4 | Xác Nhận | Hiển thị prompt đầy đủ, chờ user approve trước khi chạy. | `step-04-xac-nhan.md` |
| 5 | Tạo Video | Chạy script Python, poll kết quả, báo cáo output. | `step-05-tao-video.md` |

## Lưu file ở đâu

- Mặc định lưu vào `{output_folder}/video-ugc/`.
- ugc-prompt.md – prompt cuối cùng đã được user approve.
- generation-log.md – scenario, asset list, script chạy, credits, output path.
- outputs/*.mp4 – video render hoặc stitched output nếu script tạo thành công.
- Không ghi dữ liệu bí mật vào output nếu chưa xác nhận nơi lưu an toàn.

## Xử lý lỗi

- **Thiếu ARCADS_KEY hoặc ARCADS_PRODUCT_ID trong .env**: Dừng, hướng dẫn tạo .env với đúng format.
- **Asset file không tồn tại**: Liệt kê file còn thiếu, chờ user chuẩn bị.
- **Output 0KB hoặc status failed**: Báo lỗi moderation, gợi ý fix cụ thể theo kịch bản.
- **Forbidden words trong prompt**: Tự động phát hiện và thay thế trước khi hiển thị cho user.
- **Prompt vượt 260 từ**: Tự động tóm gọn, đếm lại và xác nhận trước khi show.

## Gợi ý chuyển tiếp

- `vibekit-video-ugc (extend scenario — nối clip thành 30s)`

## Liên Kết Skill (Mesh)

**Ghi ra (artifact tạo ra):**
- `ugc-video-assets.md`
- Sau khi tạo, cập nhật `_vibekitvn/project-state.yaml` (artifacts + completed_skills + decisions).

**Gợi ý dùng skill khác (cùng cụm):**
- `@vibekit-dong-nao` — khi: Bí ý tưởng kịch bản/góc quay UGC
- **Cách làm (handoff minh bạch)**: KHÔNG tự chạy ngầm skill khác. Khi gặp tình huống trên, NÓI cho user biết và đề nghị họ gõ `@<tên-skill>` để mở skill đó, rồi quay lại tiếp tục. AI chỉ gợi ý, user là người kích hoạt.

<!-- vbk-wm: 717a6f0475080977 · 846017ec -->
