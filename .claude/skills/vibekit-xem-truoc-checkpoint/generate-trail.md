# Helper: Generate Checkpoint Trail File

**Mục đích:** ghi lại nội dung checkpoint review thành file markdown để team truy vết sau, đặc biệt hữu ích khi review nhiều phiên / nhiều ngày liên tiếp.
**Khi gọi:** user yêu cầu 'save trail' / 'lưu checkpoint này' hoặc khi reviewer muốn handover phiên cho người khác.

## Điều kiện tiên quyết

Đã chạy xong tối thiểu 4/5 stage (Orientation, Walkthrough, Detail Pass, Testing) – không lưu trail rỗng.
User đã chốt decision (merge / hold / reject) hoặc đánh dấu là decision tạm hoãn.

## Quy Trình 5 bước

1. **Đặt path** chuẩn: `{implementation_artifacts}/checkpoint-<date>-<short-desc>.md` – `<short-desc>` là kebab-case 2-4 từ mô tả PR/commit.
2. **Sinh frontmatter** YAML đầy đủ (xem block bên dưới).
3. **Ghi body** gồm 5 stage output gọn: Orientation tổng quan; Walkthrough flow chính; Detail Pass critical files; Test plan & coverage; Action item & concern.
4. **Action item** ghi dạng checkbox `[ ]` kèm owner gợi ý + deadline soft – để dev sau tick được.
5. **Lưu file + thông báo path** + 1 dòng tóm tắt decision cho user.

## Frontmatter mẫu

```yaml
type: checkpoint-trail
date: '{date}'
change_source: '{PR url / commit sha / branch name}'
reviewer: '{user_name}'
decision: 'merge | hold | reject'
decision_rationale: '{1-2 câu lý do}'
follow_ups: ['action-1', 'action-2']
```

## Quy tắc viết trail

Mỗi stage chỉ tóm 3-7 bullet, không sao chép nguyên review chat.
Bullet bắt đầu bằng động từ (vd 'Verify', 'Question', 'Suggest') để dễ scan.
Mọi concern HIGH severity phải kèm action item rõ owner.
Nếu reviewer thấy decision phụ thuộc bên thứ ba (vd cần security audit), note rõ ràng để theo dõi.

## Edge case

User reject trail (không muốn lưu) → vẫn output in-chat đầy đủ, KHÔNG ép ghi file.
Decision = 'hold' và lý do là chờ thêm thông tin → ghi rõ thông tin cần và ai sẽ cung cấp.
Có nhiều checkpoint trail trong cùng ngày → suffix path bằng `-1`, `-2` để tránh ghi đè.

<!-- vbk-wm: 717a6f0475080977 · 383f2dab -->
