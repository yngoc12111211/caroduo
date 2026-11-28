# Bước 6: QC Checklist + Multi-ratio (nếu có)

## Mục Tiêu

Checklist QC video + render thêm ratio nếu mode multi.

## Quy Tắc Thực Thi Bắt Buộc

- ✅ Checklist QC text đọc rõ trên mobile? CTA cuối ≥3s? Brand logo xuất hiện ≥1 lần? Audio cue note? File <25MB?
- 🔁 Mode multi-ratio render lại HTML với class `.ratio-9-16`, `.ratio-1-1` – dùng CSS variable adaptive.
- 📱 Test thumbnail – frame đầu tiên = thumbnail social. Phải attractive, không phải đen/blank.

## Trình Tự Hành Động

### 1. Generate thumbnail

Capture frame 0 hoặc frame 30 (1s) lưu `videos/{name}-thumbnail.png` 1920×1080 hoặc 1080×1920.

### 2. QC checklist

Đọc `references/video-qc-checklist.md`.
Save `videos/{name}-qc.md` cho user check off sau khi xem MP4.

### 3. Multi-ratio render (nếu có)

Nếu mode multi, render thêm 2 file HTML với canvas size khác + capture lại.

## Tiêu Chí Hoàn Tất Bước

- [ ] Thumbnail PNG có sẵn.
- [ ] QC checklist file.
- [ ] Multi-ratio render xong (nếu mode).

<!-- vbk-wm: 717a6f0475080977 · 2d202b23 -->
