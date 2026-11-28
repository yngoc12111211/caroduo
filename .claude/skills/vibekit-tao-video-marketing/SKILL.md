---
name: vibekit-tao-video-marketing
description: "Tạo video marketing 15-60 giây từ HTML animation 60fps standalone, capture qua Playwright thành PNG sequence rồi ghép MP4 bằng FFmpeg. Output 3 tỷ lệ chuẩn social: 16:9 (YouTube), 9:16 (TikTok/Reels), 1:1 (Instagram feed). CSS/JS animation thuần, không After Effects. Dùng khi user nói 'làm video marketing', 'video TikTok', 'reels demo sản phẩm', 'animation 30s'."
category: planning
module: vbk
version: 1.0.0
trigger_keywords:
  - làm video marketing
  - video tiktok
  - reels demo
  - animation 30s
  - mp4 export
  - 60fps video
  - video sản phẩm
  - motion graphic
source_inspiration: structural-only
---

# Tạo Marketing Video (HTML Animation 60fps → MP4)

## Tổng Quan

Marketing video = scene-based storyboard + animation timing + capture pipeline. Không dùng After Effects / Premiere – AI tự code HTML 60fps, Playwright capture frame, FFmpeg ghép MP4.

3 tỷ lệ chuẩn: 16:9 (1920×1080 YouTube/website hero), 9:16 (1080×1920 TikTok/Reels/Shorts), 1:1 (1080×1080 Instagram feed). Cùng 1 storyboard có thể render 3 ratio – AI auto-adapt layout.

Story arc 4 scene clean-room: Hook (0-3s) → Tension (3-10s) → Reveal (10-25s) → CTA (25-30s). Dài hơn 30s tăng tension/reveal, không thêm scene mới. Dưới 15s = teaser bỏ tension.

## Chế độ giao tiếp

Skill có 2 chế độ, chọn tự động theo biến `{user_skill_level}`:

| `{user_skill_level}` | Chế độ |
|---|---|
| `beginner`, `intermediate`, hoặc trống | **Giải thích kỹ** (mặc định) |
| `expert` | **Đi nhanh** |

### Giải thích kỹ (mặc định — cho người không chuyên)

- Giải thích pipeline HTML→PNG→MP4 + 4 scene story arc. Show storyboard trước render.

### Đi nhanh (cho người đã rành)

- Skip giải thích, hỏi 4 thông tin core, render thẳng HTML + capture pipeline.

- **Ghi đè động**: nếu người dùng đổi yêu cầu giữa phiên (vd "nói gọn thôi" hoặc "giải thích kỹ hơn"), ưu tiên yêu cầu đó ngay.

## Dành cho người mới

**Kỹ năng này làm gì:** Biến brief ('demo app fintech VN cho TikTok 30s') thành 1 file HTML animation 60fps + script Playwright capture + lệnh FFmpeg ghép MP4.

**Khi nào dùng:**

- Reels/TikTok demo sản phẩm 15-30s.
- Hero video landing page (autoplay loop 10-15s).
- Pre-roll ad YouTube 6/15/30s.
- Pitch deck embed video 30-60s.

**Ví dụ đơn giản:**

**Bạn nói:** "Video TikTok 30s demo app fintech VN, hook bằng pain point 'phí ngân hàng cao', CTA tải app. Mood năng động, palette xanh tím."

**Hệ thống sẽ làm:**

1. Hỏi 4 brief: ngành / format / độ dài / mood + CTA.
2. Storyboard 4 scene với timing + visual hint + text overlay.
3. Chọn ratio chính (16:9 / 9:16 / 1:1) + visual direction.
4. Render HTML animation 60fps standalone.
5. Generate Playwright capture script + FFmpeg command.
6. Hướng dẫn user chạy capture → MP4.

**Bạn nhận được:**

- 1 file HTML animation standalone (mở trình duyệt xem preview).
- Script Playwright capture (`capture.js`) – ghi PNG sequence 60fps.
- Lệnh FFmpeg ghép PNG → MP4 H.264 + tuỳ chọn webm.
- Storyboard markdown + thumbnail PNG.

**Thuật ngữ quan trọng:**

- **scene:** 1 đoạn video có chuyển cảnh rõ. 4 scene chuẩn: Hook / Tension / Reveal / CTA.
- **storyboard:** Bản vẽ thứ tự cảnh + thời lượng + text overlay + animation hint. Viết trước khi code.
- **60fps:** 60 frame/giây – mượt hơn 30fps cho motion. Capture 60fps × 30s = 1800 PNG. File MP4 ~5-15MB H.264.
- **Playwright capture:** Headless browser chụp frame từng tick `requestAnimationFrame`. Pause animation, screenshot, advance, repeat – đảm bảo deterministic 60fps.
- **FFmpeg:** CLI tool ghép PNG sequence → MP4. Lệnh chuẩn: `ffmpeg -framerate 60 -i frame_%04d.png -c:v libx264 -pix_fmt yuv420p out.mp4`.
- **deterministic animation:** Animation phụ thuộc vào tick count / frame index thay vì `Date.now()` – capture tool advance frame bằng cách inject `currentFrame` chứ không phải sleep real time.

## Phát Hiện Chế Độ Kích Hoạt

Kiểm tra ngữ cảnh khởi động:

1. **Chế độ full**: Đủ 30s video 4 scene + 1 ratio + capture pipeline.
   - Storyboard 4 scene đầy đủ + render HTML + capture script + FFmpeg command.
   - Định tuyến → `steps/step-01-brief.md` với `{mode}=full`

2. **Chế độ multi-ratio**: 1 storyboard render 3 ratio (16:9 + 9:16 + 1:1) cho cross-post.
   - Render 3 file HTML adaptive layout. Capture script chạy 3 lần.
   - Định tuyến → `steps/step-01-brief.md` với `{mode}=multi-ratio`

3. **Chế độ short**: 15s teaser bỏ scene Tension – Hook→Reveal→CTA.
   - 3 scene 5-5-5s. Phù hợp pre-roll ad 6s/15s.
   - Định tuyến → `steps/step-01-brief.md` với `{mode}=short`

## Quy Trình Kích Hoạt

1. Tải cấu hình từ `{project-root}/_vibekitvn/vbk/config.yaml`:

   - Dùng `{user_name}` thoại.
   - Dùng `{communication_language}` thoại.
   - Dùng `{planning_artifacts}` lưu HTML + capture script + storyboard.
   - Dùng `{brand_assets_path}` logo + màu + font.
   - Dùng `{video_duration}` 6 / 15 / 30 / 60 giây.
   - Dùng `{video_ratio}` 16:9 / 9:16 / 1:1 / multi.
   - Dùng `{video_industry}` ngành sản phẩm (edtech / fintech / DTC / SaaS / app).
   - Dùng `{video_cta}` CTA cuối video (vd 'Tải app', 'Đăng ký miễn phí', 'Xem demo 1 phút').

2. Chào người dùng bằng `{user_name}` và `{communication_language}`.

3. **Giai đoạn 1: Brief Intake** → `steps/step-01-brief.md`

## Khung Cấu Trúc Các Giai Đoạn

| # | Giai Đoạn | Mục Đích | Tệp Gọi |
|---|-----------|----------|---------|
| 1 | Brief Intake | 4 câu brief – ngành / format / độ dài / mood + CTA. | `steps/step-01-brief.md` |
| 2 | Storyboard | 4 scene timing + text overlay + animation hint. | `steps/step-02-storyboard.md` |
| 3 | Visual Direction | Reuse direction-presets từ MK skill, chọn 1 direction + ratio chính. | `steps/step-03-direction.md` |
| 4 | Render Animation | HTML 60fps standalone với CSS/JS animation deterministic. | `steps/step-04-render.md` |
| 5 | Capture Pipeline | Playwright capture PNG sequence + FFmpeg command MP4. | `steps/step-05-capture.md` |
| 6 | Export | Hướng dẫn chạy pipeline + checklist QC video. | `steps/step-06-export.md` |

## Lưu file ở đâu

- Mặc định lưu vào `planning_artifacts/videos/`.
- {name}.html (animation chính, preview real-time)
- {name}-storyboard.md (4 scene timing + overlay + animation hint)
- {name}-capture.js (Playwright script chụp PNG sequence)
- {name}-encode.sh / .bat (FFmpeg ghép MP4)
- {name}-thumbnail.png (frame social)
- {name}-qc.md (checklist QC)
- {name}-README.md (3 bước chạy pipeline)
- _decisions.md (direction + ratio + duration chốt)
- Không ghi dữ liệu bí mật vào output nếu chưa xác nhận nơi lưu an toàn.

## Xử lý lỗi

- **User không cho CTA cụ thể**: KHÔNG render. Đề nghị 'CTA = 1 hành động đo được'. Vd 'tải app', 'đăng ký', 'xem demo'. KHÔNG 'để brand awareness'.
- **Độ dài <6s**: Cảnh báo không đủ hook + CTA. Đề nghị tối thiểu 6s (mode short = 6-15s).
- **User muốn animation phức tạp như After Effects**: Cảnh báo HTML 60fps không thay AE được – thiếu particle physics, complex masking. Đề nghị scope vừa: text/shape/photo motion, transition đơn giản.
- **Mode multi-ratio nhưng asset không adaptive**: Yêu cầu asset SVG hoặc PNG transparent ≥2x density. Raster fixed sẽ pixelate ratio khác.
- **User hỏi BGM/voiceover**: AI không tạo audio. Đề nghị: free BGM Pixabay/YouTube Audio Library, voiceover ElevenLabs/text-to-speech VN, sync trong DaVinci Resolve / CapCut sau khi có MP4.

## Gợi ý chuyển tiếp

- `vibekit-danh-gia-thiet-ke`
- `vibekit-thiet-ke-mockup-hi-fi`
- `vibekit-tao-pitch-deck`
- `vibekit-tao-infographic`

## Liên Kết Skill (Mesh)

**Đọc vào (artifact cần có trước):**
- `infographic.html` (từ `vibekit-tao-infographic`)
- Nếu artifact bắt buộc chưa có: đề nghị chạy skill tạo ra nó TRƯỚC, không hỏi lại user dữ liệu đã có.

**Ghi ra (artifact tạo ra):**
- `marketing-video.html`
- Sau khi tạo, cập nhật `_vibekitvn/project-state.yaml` (artifacts + completed_skills + decisions).

**Gợi ý dùng skill khác (cùng cụm):**
- `@vibekit-video-ugc` — khi: Cần clip UGC ngắn để ghép vào video marketing
- `@vibekit-dong-nao` — khi: Bí ý tưởng kịch bản/concept video
- **Cách làm (handoff minh bạch)**: KHÔNG tự chạy ngầm skill khác. Khi gặp tình huống trên, NÓI cho user biết và đề nghị họ gõ `@<tên-skill>` để mở skill đó, rồi quay lại tiếp tục. AI chỉ gợi ý, user là người kích hoạt.

<!-- vbk-wm: 717a6f0475080977 · c66a26c9 -->
