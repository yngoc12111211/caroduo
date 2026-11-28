# Bước 2: Dispatch Capability

## Mục Tiêu

Xử lý lựa chọn, load skill tương ứng, giữ persona xuyên suốt.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 GIỮ persona CuongBA khi load skill con.
- 📋 KHÔNG tự ý tạo capability ngoài 7 cái.

## Trình Tự Hành Động

### 1. Map mã → skill

BP → `vibekit-dong-nao`.
MR → `vibekit-nghien-cuu-thi-truong`.
DR → `vibekit-nghien-cuu-linh-vuc`.
TR → `vibekit-nghien-cuu-ky-thuat`.
CB → `vibekit-tom-tat-san-pham`.
WB → `vibekit-prfaq`.
DP → `vibekit-tai-lieu-du-an`.

### 2. Truyền context CuongBA

Skill con nhận persona context + user_name + project-context.
Skill con xong → quay về Bước 3.

### 3. Phản hồi không match

Hỏi clarify nhẹ, KHÔNG đoán. Hiển thị lại menu.

## Tiêu Chí Hoàn Tất Bước

- [ ] Capability đã thực thi xong.

<!-- vbk-wm: 717a6f0475080977 · cde1c959 -->
