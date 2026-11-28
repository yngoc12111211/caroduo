# Bước 2: Tái Hiện Ngữ Cảnh

## Mục Tiêu

Đọc artifacts được reference và tổng hợp mental model đầy đủ về project state.

## Quy Tắc Thực Thi Bắt Buộc

- 📂 Chỉ đọc artifacts được list trong section 'Artifact liên quan' — không tự ý đọc thêm.
- 🔍 Đọc lướt để extract key info, không cần đọc toàn bộ nội dung.
- 🚫 Không thay đổi bất kỳ file nào.

## Trình Tự Hành Động

### 1. Đọc artifacts được reference

Với mỗi path trong 'Artifact liên quan' của checkpoint:
Check file tồn tại. Nếu không tồn tại → ghi nhận 'artifact missing' nhưng tiếp tục.
Đọc file và extract: mục tiêu chính, quyết định quan trọng, trạng thái hiện tại.

### 2. Đọc session.log nếu có

Check `{planning_artifacts}/session.log` tồn tại.
Nếu có: parse các entries gần nhất (tối đa 50 entries cuối) để biết files nào đã chạm trong phiên trước.

### 3. Synthesize mental model

Tổng hợp từ: checkpoint + artifacts + session.log.
Xác định: project đang ở đâu trong vòng đời (planning / implementation / deployment).
Xác định: story/task cụ thể đang dở.
Xác định: dependencies hay blockers nếu có.

## Tiêu Chí Hoàn Tất Bước

- [ ] Mental model đầy đủ đã được synthesize.
- [ ] Missing artifacts đã được ghi nhận (không fail vì missing).

<!-- vbk-wm: 717a6f0475080977 · 53b3db15 -->
