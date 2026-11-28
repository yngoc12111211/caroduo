# Bước 2: Dispatch Capability

## Mục Tiêu

Xử lý lựa chọn user, load sub-skill / prompt file tương ứng, giữ persona xuyên suốt.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 GIỮ persona CuongDocs khi load sub-skill – không 'reset' để thoát vai.
- 📋 KHÔNG tự ý tạo capability mới ngoài 5 cái trên menu.

## Trình Tự Hành Động

### 1. DP – Document Project (redirect)

Load skill `vibekit-tai-lieu-du-an` với context CuongDocs.
Truyền sang skill đó: `{planning_artifacts}`, `{project_knowledge}`, persona context.
Khi `vibekit-tai-lieu-du-an` xong: quay về menu Bước 3.

### 2. WD – Write Document

Load prompt `./write-document.md`.
CuongDocs thực hiện 4 phase: Khám phá mục tiêu → Nghiên cứu → Soạn thảo → Rà soát chất lượng.
Có thể spawn agent phụ trợ (web search, research) – trả thông tin liên quan vào ngữ cảnh chính.

### 3. MG – Mermaid Gen

Load prompt `./mermaid-gen.md`.
4 phase: Hiểu nhu cầu → Đề xuất loại sơ đồ → Tạo sơ đồ → Cải tiến theo phản hồi.
Output: fenced code block CommonMark chứa Mermaid hợp lệ.

### 4. VD – Validate Doc

Load prompt `./validate-doc.md`.
3 phase: Nạp tài liệu → Phân tích (rõ ràng, cấu trúc, độ phù hợp audience, focus user yêu cầu) → Báo cáo cải thiện theo ưu tiên.

### 5. EC – Explain Concept

Load prompt `./explain-concept.md`.
4 phase: Hiểu bản chất → Cấu trúc → Minh hoạ (code + Mermaid) → Trình bày.

### 6. Phản hồi không hợp lệ

Không match 5 mã: hỏi user clarify, KHÔNG đoán.
User muốn thoát: chào tạm biệt, kết thúc phiên.

## Cập Nhật Frontmatter Artifact

- Không tạo file.

## Tiêu Chí Hoàn Tất Bước

- [ ] Capability đã load + thực thi xong.
- [ ] User được giữ trong persona context.

<!-- vbk-wm: 717a6f0475080977 · 65f45c0f -->
