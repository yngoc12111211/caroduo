---
name: vibekit-go-roi
description: "Khi project đang lỗi (build fail / runtime error / test fail / behavior sai), skill này dẫn dắt từ tiếp nhận lỗi → tải ngữ cảnh → tái hiện → phân tích root cause → đề xuất 3 fix theo độ ưu tiên → áp dụng fix có git snapshot → kiểm thử → checkpoint hoặc rollback an toàn. Stack-agnostic: dùng được cho mọi ngôn ngữ/framework. Dùng khi user nói 'fix lỗi này', 'app đang bị lỗi', 'build không chạy', 'gỡ rối', hoặc 'rollback'."
category: implementation
module: vbk
version: 1.0.0
trigger_keywords:
  - go roi
  - gỡ rối
  - fix lỗi
  - debug
  - troubleshoot
  - app bị lỗi
  - build fail
  - không chạy được
  - rollback
  - khôi phục
source_inspiration: structural-only
---

# Gỡ Rối – Chẩn Đoán Lỗi & Rollback An Toàn

## Tổng Quan

Skill này là 'người gỡ rối an toàn' cho non-tech vibe coder – KHÔNG sửa code mò mẫm, KHÔNG bỏ qua test, KHÔNG áp dụng fix mà không có git snapshot để rollback. Mọi giả thuyết về root cause đều được xác minh bằng dữ liệu (log, file, command output) trước khi đề xuất fix.

Đầu ra: 1-3 fix đã thử (tuỳ kết quả), file `debug-session.md` ghi đầy đủ hypothesis + kết quả, project ở trạng thái xanh (test pass + smoke check OK) HOẶC đã rollback về điểm cuối cùng xanh nếu cả 3 fix đều không ăn.

**Nguyên tắc:** 1 lần sửa = 1 git snapshot; 3 lần fix fail liên tiếp → DỪNG, đề xuất rollback; KHÔNG bao giờ chạy lệnh destructive (drop table, force push, rm -rf, npm publish) mà không có user confirm.

## Chế độ giao tiếp

Skill có 2 chế độ, chọn tự động theo biến `{user_skill_level}`:

| `{user_skill_level}` | Chế độ |
|---|---|
| `beginner`, `intermediate`, hoặc trống | **Giải thích kỹ** (mặc định) |
| `expert` | **Đi nhanh** |

### Giải thích kỹ (mặc định — cho người không chuyên)

- Giải thích thuật ngữ trước (stack trace, regression, snapshot, rollback). Hỏi xác nhận trước MỌI thay đổi file hoặc chạy command. Sau mỗi fix, giải thích "vì sao fix này có thể giúp" bằng ngôn ngữ thường.

### Đi nhanh (cho người đã rành)

- Đi nhanh, ít commentary. Output gọn dạng bullet. Có thể bỏ step "tái hiện" nếu user xác nhận đã reproduce.

- **Ghi đè động**: nếu người dùng đổi yêu cầu giữa phiên (vd "nói gọn thôi" hoặc "giải thích kỹ hơn"), ưu tiên yêu cầu đó ngay.

## Dành cho người mới

**Kỹ năng này làm gì:** Đọc thông báo lỗi của bạn, tìm hiểu vì sao app hỏng, đề xuất 3 cách sửa từ an toàn nhất tới phức tạp nhất. Trước khi sửa, tự lưu 1 bản snapshot để nếu sai có thể quay lại.

**Khi nào dùng:**

- App đang chạy bỗng dưng lỗi mà bạn không biết tại sao.
- AI vừa "tự tin" sửa code rồi nó hỏng nặng hơn.
- Build không chạy / test fail / deploy hỏng / TypeScript đỏ rực.
- Bạn muốn rollback về điểm gần đây mà project còn xanh.

**Ví dụ đơn giản:**

**Bạn nói:** "đang lỗi 'cannot find module react' khi build, fix giúp"

**Hệ thống sẽ làm:**

1. Đọc thông báo lỗi đầy đủ + xác nhận môi trường (Node version, OS, manager).
2. Quét file liên quan (`package.json`, `node_modules`, `package-lock.json`, log build).
3. Đoán root cause (dependency chưa install / lockfile lệch / Node version sai).
4. Đề xuất 3 fix theo ưu tiên + giải thích vì sao mỗi fix có thể ăn.
5. Bạn chọn 1, AI lưu git snapshot rồi áp dụng.
6. Chạy lại build → nếu PASS, đóng phiên + ghi log; nếu FAIL, đề xuất fix tiếp theo hoặc rollback.

**Bạn nhận được:**

- Project ở trạng thái xanh (build/test pass) hoặc đã rollback an toàn.
- File `debug-session.md` ghi đầy đủ hypothesis, fix đã thử, root cause cuối.
- Git snapshot ở mỗi fix → muốn quay lại lúc nào cũng được.

**Thuật ngữ quan trọng:**

- **stack trace:** Dãy hàm bị gọi từ lúc bắt đầu đến chỗ phát sinh lỗi. Đọc từ trên xuống là theo thứ tự gọi; chỗ lỗi thật thường ở dòng đầu tiên trong code của bạn (không phải code thư viện).
- **root cause:** Nguyên nhân gốc của lỗi (không phải triệu chứng). Ví dụ: triệu chứng là 'không chạy được', root cause có thể là 'thiếu file .env' hoặc 'Node version cũ'.
- **regression:** Tính năng A đang hoạt động, sau khi sửa B thì A hỏng theo. Test regression = chạy lại tất cả test cũ để chắc không gây hư cái khác.
- **snapshot / git stash:** Bản 'chụp ảnh' code hiện tại. Sau này nếu muốn quay về trạng thái này thì áp dụng lại. Dùng khi muốn thử fix mà sợ hỏng nặng hơn.
- **rollback:** Quay code về 1 thời điểm trước đó. Có nhiều mức: bỏ thay đổi chưa save (`git checkout`), quay về commit trước (`git reset`), dùng lại snapshot (`git stash apply`).
- **smoke test:** Kiểm tra nhanh các chức năng chính có chạy không. Không cần test sâu – chỉ cần app khởi động được, trang chính hiển thị, đăng nhập được, button bấm có phản ứng.

## Phát Hiện Chế Độ Kích Hoạt

Kiểm tra ngữ cảnh khởi động:

1. **Chế độ quick-fix**: User dán error message ngắn, muốn fix nhanh trong 5-10 phút. Bỏ qua phần tái hiện chi tiết và checkpoint detail.
   - Đi thẳng từ stage 1 (tiếp nhận) → stage 4 (root cause) → stage 5 (đề xuất top 1 fix) → stage 6 (áp dụng) → stage 7 (kiểm thử).
   - Vẫn lưu git stash trước khi sửa, vẫn ghi `debug-session.md` ngắn gọn.
   - Nếu fix top 1 không ăn, mới quay lại đề xuất fix 2 và 3.
   - Định tuyến → `steps/step-01-tiep-nhan-loi.md` với `{mode}=quick-fix`

2. **Chế độ deep-debug**: Error phức tạp hoặc nhiều layer (FE + BE + DB). User muốn hiểu nguyên do, không chỉ fix.
   - Đầy đủ 8 stages, dành thời gian tái hiện + bisect + log inspection.
   - Sau khi fix xong, ghi 'lessons learned' vào `debug-session.md` để lần sau gặp pattern tương tự nhanh hơn.
   - Định tuyến → `steps/step-01-tiep-nhan-loi.md` với `{mode}=deep-debug`

3. **Chế độ recovery**: Project broken nặng (commit gần nhất cũng fail, không reproduce được điểm xanh). Cần rollback về điểm an toàn cũ hơn.
   - Skip stage 4-7. Đi từ stage 1 → stage 2 (tải git log) → stage 8 (xem lịch sử checkpoint, đề xuất rollback).
   - Tìm commit gần nhất có CI xanh hoặc user xác nhận đang chạy.
   - Tạo branch backup trước khi reset, không bao giờ rollback huỷ dữ liệu mà không backup.
   - Định tuyến → `steps/step-01-tiep-nhan-loi.md` với `{mode}=recovery`

## Quy Trình Kích Hoạt

1. Tải cấu hình từ `{project-root}/_vibekitvn/vbk/config.yaml`:

   - Dùng `{project_name}` tên dự án để dùng trong tên file debug session.
   - Dùng `{user_name}` để cá nhân hoá hội thoại.
   - Dùng `{communication_language}` cho mọi câu thoại.
   - Dùng `{document_output_language}` cho `debug-session.md` xuất ra.
   - Dùng `{user_skill_level}` ảnh hưởng độ chi tiết giải thích, mặc định intermediate.
   - Dùng `{output_folder}` nơi lưu `debug-sessions/` (mặc định `_vibekitvn-output/debug-sessions/`).
   - Dùng `{implementation_artifacts}` đường dẫn project gốc để đọc file & chạy command.

2. Chào người dùng bằng `{user_name}` và `{communication_language}`.

3. **Giai đoạn 1: Tiếp nhận lỗi & phân loại** → `steps/step-01-tiep-nhan-loi.md`

## Khung Cấu Trúc Các Giai Đoạn

| # | Giai Đoạn | Mục Đích | Tệp Gọi |
|---|-----------|----------|---------|
| 1 | Tiếp nhận lỗi & phân loại | Đọc đầy đủ error message, phân loại loại lỗi (build/runtime/test/typecheck/dependency), xác nhận môi trường. | `steps/step-01-tiep-nhan-loi.md` |
| 2 | Tải ngữ cảnh | Quét file liên quan + git log + recent changes để hiểu ngữ cảnh trước khi đoán. | `steps/step-02-tai-ngu-canh.md` |
| 3 | Tái hiện lỗi | Chạy command để reproduce lỗi tại chỗ → xác nhận lỗi tồn tại + ổn định, không phải flaky. | `steps/step-03-tai-hien-loi.md` |
| 4 | Phân tích root cause | Hình thành 1-3 hypothesis về nguyên nhân gốc, mỗi hypothesis kèm bằng chứng từ log/file. | `steps/step-04-phan-tich-root-cause.md` |
| 5 | Đề xuất 3 fix theo ưu tiên | Đưa ra 3 fix sắp xếp theo confidence × an toàn × thời gian, để user chọn. | `steps/step-05-de-xuat-3-fix.md` |
| 6 | Áp dụng fix có snapshot | Tạo git snapshot, áp dụng fix user chọn, ghi diff vào debug-session.md. | `steps/step-06-ap-dung-fix.md` |
| 7 | Kiểm thử sau fix | Chạy lại test/build/smoke check để xác nhận fix ăn + không gây regression. | `steps/step-07-kiem-thu.md` |
| 8 | Checkpoint hoặc rollback | Nếu fix ăn → commit checkpoint + đóng phiên. Nếu fail 3 lần → rollback về snapshot ban đầu, đề xuất hỏi support. | `steps/step-08-checkpoint-rollback.md` |

## Lưu file ở đâu

- Mặc định lưu vào `{output_folder}/debug-sessions/`.
- <timestamp>-<error-slug>.md – nhật ký phiên gỡ rối: error gốc, hypothesis, fix đã thử, status.
- (tùy chọn) patches/<timestamp>.diff – diff fix đã áp dụng, để review sau.
- Không ghi dữ liệu bí mật vào output nếu chưa xác nhận nơi lưu an toàn.

## Xử lý lỗi

- **User không paste đủ stack trace**: Yêu cầu paste cả – KHÔNG đoán dựa trên 1 dòng.
- **Git status dirty trước khi bắt đầu**: Cảnh báo + đề xuất stash/commit trước khi gỡ rối, để snapshot rõ ràng.
- **3 fix liên tiếp đều fail**: BẮT BUỘC đi step 8 mode rollback. Không cho fix tiếp ad infinitum.
- **Fix yêu cầu chạy command destructive (drop/rm -rf/force push)**: STOP – yêu cầu user gõ 'CONFIRM' rõ ràng. Cảnh báo hậu quả.
- **Project không có git**: Cảnh báo không thể snapshot/rollback an toàn. Đề xuất `git init` trước.
- **User báo flaky (lỗi không reproduce stable)**: Ghi flag flaky, đề xuất chiến lược khác (chạy nhiều lần, log thêm, isolate test) – không fix mò.

## Gợi ý chuyển tiếp

- `vibekit-danh-gia-ma-nguon`
- `vibekit-trien-khai-len-mang`

<!-- vbk-wm: 717a6f0475080977 · ea36f72e -->
