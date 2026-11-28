# Workflow: Video UGC - Tạo Quảng Cáo Video Tự Động

## Mục Tiêu Workflow

5 bước: phân tích ad mẫu → chọn kịch bản → viết prompt → approve → generate.

## Biến Vận Hành

- `{user_name}`
- `{communication_language}`
- `{arcads_repo_path}`

## Sơ Đồ Giai Đoạn

### Giai đoạn 1: Phân Tích Ad Mẫu

**Mục đích:** Extract blueprint từ ad mẫu thắng.

**Tệp liên quan:**
- `step-01-phan-tich-ad-mau.md`

**Điều kiện thoát:** script_blueprint, setting, character, beat_list, scenario_hint đã xác định.

### Giai đoạn 2: Chọn Kịch Bản

**Mục đích:** User chọn kịch bản, xác nhận asset và env.

**Tệp liên quan:**
- `step-02-chon-kich-ban.md`

**Điều kiện thoát:** scenario, asset_list, arcads_repo_path đã xác nhận.

### Giai đoạn 3: Viết Prompt

**Mục đích:** Compose prompt 100-260 từ tuân thủ luật Arcads.

**Tệp liên quan:**
- `step-03-viet-prompt.md`

**Điều kiện thoát:** prompt hợp lệ, không forbidden words, có disclaimer và closing.

### Giai đoạn 4: Xác Nhận

**Mục đích:** User review và approve prompt trước khi chạy.

**Tệp liên quan:**
- `step-04-xac-nhan.md`

**Điều kiện thoát:** user đã approve bằng keyword.

### Giai đoạn 5: Tạo Video

**Mục đích:** Chạy script, poll kết quả, báo cáo output.

**Tệp liên quan:**
- `step-05-tao-video.md`

**Điều kiện thoát:** video generated hoặc lỗi đã xử lý và báo cáo.

## Đầu Ra Workflow

- {arcads_repo_path}/{scenario}/assets/outputs/{prefix}_vN.mp4

<!-- vbk-wm: 717a6f0475080977 · 8d640ff3 -->
