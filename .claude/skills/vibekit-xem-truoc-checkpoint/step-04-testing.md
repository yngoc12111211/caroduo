# Bước 4: Testing – Verify + Manual Test

## Mục Tiêu

Đánh giá test coverage + suggest manual test cho điểm risk cao.

## Trình Tự Hành Động

### 1. Test inventory

File test mới được thêm (path + count).
File test sửa (path + count).
Coverage area mới được cover.
Coverage area còn thiếu.

### 2. Test quality check

Test có cover edge case dev đã liệt kê ở Bước 3?
Test có integration / E2E hay chỉ unit?
Mock strategy hợp lý? Mock quá ít → test giả; mock quá nhiều → test thiếu giá trị.

### 3. Manual test plan

3-5 scenario manual để verify trước khi merge.
Mỗi scenario: setup, action, expected, where to look.
Đặc biệt: scenario ở edge case dev không cover được trong unit test.

### 4. Performance / security check

Có change ảnh hưởng perf? Cần benchmark?
Có change touch security boundary? Cần audit?

### 5. Pause point

Hỏi user: 'Test plan đủ chưa? Có scenario nào tôi miss?'

## Cập Nhật Frontmatter Artifact

- Không tạo file.

## Tiêu Chí Hoàn Tất Bước

- [ ] Test inventory rõ.
- [ ] Test quality assessment.
- [ ] Manual test plan 3-5 scenario.

<!-- vbk-wm: 717a6f0475080977 · c8a89e88 -->
