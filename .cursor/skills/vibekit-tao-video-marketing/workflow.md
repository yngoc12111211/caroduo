# Workflow: Tạo Marketing Video (HTML Animation 60fps → MP4)

## Mục Tiêu Workflow

Tạo marketing video 6-60s HTML animation 60fps deterministic, capture Playwright PNG sequence, FFmpeg ghép MP4 H.264, 3 tỷ lệ chuẩn social, 4 scene story arc Hook→Tension→Reveal→CTA.

## Biến Vận Hành

- `{video_duration}`
- `{video_ratio}`
- `{video_industry}`
- `{video_cta}`
- `{planning_artifacts}`

## Cầu Nối Theo Chế Độ

- Chế độ `full` → 6 stage 30s 1 ratio.
- Chế độ `multi-ratio` → 6 stage 1 storyboard 3 ratio render.
- Chế độ `short` → 6 stage 6-15s, scene 3 (Hook/Reveal/CTA).

## Sơ Đồ Giai Đoạn

### Giai đoạn 1: Brief

**Mục đích:** 4 câu video marketing.

**Tệp liên quan:**
- `steps/step-01-brief.md`

**Điều kiện thoát:** 4 câu + CTA cụ thể.

### Giai đoạn 2: Storyboard

**Mục đích:** 4 scene timing + overlay.

**Tệp liên quan:**
- `steps/step-02-storyboard.md`
- `references/scene-arc.md`

**Điều kiện thoát:** User duyệt storyboard.

### Giai đoạn 3: Direction

**Mục đích:** 1 direction + ratio lock.

**Tệp liên quan:**
- `steps/step-03-direction.md`

**Điều kiện thoát:** Palette + font + ratio chốt.

### Giai đoạn 4: Render

**Mục đích:** HTML animation 60fps deterministic.

**Tệp liên quan:**
- `steps/step-04-render.md`
- `references/animation-skeleton.md`

**Điều kiện thoát:** HTML preview real-time OK.

### Giai đoạn 5: Capture

**Mục đích:** Playwright + FFmpeg pipeline.

**Tệp liên quan:**
- `steps/step-05-capture.md`
- `references/capture-script-template.md`

**Điều kiện thoát:** Capture script + encode script + README.

### Giai đoạn 6: Export

**Mục đích:** Thumbnail + QC + multi-ratio.

**Tệp liên quan:**
- `steps/step-06-export.md`
- `references/video-qc-checklist.md`

**Điều kiện thoát:** Thumbnail + checklist + multi-ratio (nếu mode).

## Đầu Ra Workflow

- HTML animation + storyboard + capture script + encode script + thumbnail + QC checklist + README + decisions.

<!-- vbk-wm: 717a6f0475080977 · 5c3c2917 -->
