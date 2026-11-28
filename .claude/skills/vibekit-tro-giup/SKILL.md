---
name: vibekit-tro-giup
description: "Phân tích state hiện tại + truy vấn user, trả lời câu hỏi về Vibekit hoặc đề xuất skill tiếp theo nên dùng. Đọc catalog CSV + artifact + phase để recommend."
category: core
module: core
version: 1.0.0
trigger_keywords:
  - vibekit help
  - trợ giúp
  - vibekit guide
  - làm gì tiếp
  - bắt đầu vibekit
source_inspiration: structural-only
---

# Trợ Giúp Vibekit

## Tổng Quan

Đọc catalog `{project-root}/_vibekitvn/_config/skill-manifest.csv` (CSV manifest mọi skill module).

Đọc state: artifact đã tạo + phase đang ở.

Phát hiện completion qua `outputs` pattern + fuzzy match.

Recommend skill tiếp theo theo phase + dependency + required gate.

## Chế độ giao tiếp

Skill có 2 chế độ, chọn tự động theo biến `{user_skill_level}`:

| `{user_skill_level}` | Chế độ |
|---|---|
| `beginner`, `intermediate`, hoặc trống | **Giải thích kỹ** (mặc định) |
| `expert` | **Đi nhanh** |

### Giải thích kỹ (mặc định — cho người không chuyên)

- Mỗi gợi ý gồm: tên skill, mục tiêu chính, dữ liệu đầu vào cần chuẩn bị, và artifact đầu ra. Giải thích thuật ngữ ngay lần đầu xuất hiện.

### Đi nhanh (cho người đã rành)

- Liệt kê thẳng tên skill phù hợp + lý do ngắn (1 câu). Bỏ giải thích nền.

- **Ghi đè động**: nếu người dùng đổi yêu cầu giữa phiên (vd "nói gọn thôi" hoặc "giải thích kỹ hơn"), ưu tiên yêu cầu đó ngay.

## Dành cho người mới

**Kỹ năng này làm gì:** Như người dẫn đường – check bạn đang ở bước nào + chỉ next step.

**Khi nào dùng:**

- Vừa cài Vibekit, không biết bắt đầu.
- Đang giữa workflow, lúng túng next step.
- Câu hỏi general về Vibekit.

**Ví dụ đơn giản:**

**Bạn nói:** "Tôi vừa cài xong, giờ làm gì?"

**Hệ thống sẽ làm:**

1. Check state
2. Hỏi user có ý tưởng chưa
3. Recommend skill
4. Cung cấp menu code + args

**Bạn nhận được:**

- Recommendation cụ thể: skill name, menu code, action context, args.

**Thuật ngữ quan trọng:**

- **catalog:** File CSV liệt kê skill + điều kiện.
- **phase:** Giai đoạn quy trình: analysis / planning / implementation.
- **artifact:** File output từ skill (PRD, report).
- **output-location:** Folder lưu kết quả từ config.yaml.

## Phát Hiện Chế Độ Kích Hoạt

Kiểm tra ngữ cảnh khởi động:

1. **Chế độ default**: 5 step recommendation pipeline.
   - Tuần tự.
   - Định tuyến → `step-01-load-catalog.md` với `{mode}=default`

2. **Chế độ question_mode**: User hỏi general, không chỉ next-step.
   - Skip state detection.
   - Đọc module docs (`_meta` rows trong CSV với URL/path llms.txt).
   - Trả lời với context module + cite source.
   - Định tuyến → `step-01-load-catalog.md` với `{mode}=question_mode`

## Quy Trình Kích Hoạt

1. Tải cấu hình từ `{project-root}/_vibekitvn/core/config.yaml`:

   - Dùng `{user_name}` thoại.
   - Dùng `{communication_language}` thoại.
   - Dùng `{user_skill_level}` phong cách phản hồi.
   - Dùng `{project_knowledge}` context dài hạn.

2. Chào người dùng bằng `{user_name}` và `{communication_language}`.

3. Thực hiện 5 giai đoạn dưới đây tuần tự **trong cùng một lượt phản hồi** (không tách bash-read sang file step). Trước khi đưa recommendation/answer chính, hãy in `Inline Progress Markers` (mục cuối) để user thấy các bước đã hoàn tất.

## Khung Cấu Trúc Các Giai Đoạn

| # | Giai Đoạn | Mục Đích | Vị trí xử lý |
|---|-----------|----------|---------------|
| 1 | Load Catalog | Đọc catalog CSV + config. | SKILL.md (file này) |
| 2 | Detect State | Quét artifact + phase hiện tại. | SKILL.md (file này) |
| 3 | Match Query | User hỏi gì? Question hay next-step? | SKILL.md (file này) |
| 4 | Recommend / Answer | Đề xuất skill hoặc trả lời câu hỏi. | SKILL.md (file này) |
| 5 | Format Response | Format theo skill_level. | SKILL.md (file này) |

## Quy Tắc Thực Thi Bắt Buộc (áp dụng toàn bộ giai đoạn)

- 🗣️ Mở đầu bằng giọng văn của persona, không dùng câu chào trung tính máy móc.
- 🛑 KHÔNG thoát vai persona ngay cả khi user đặt câu hỏi nằm ngoài chuyên môn.
- ✅ Mọi field trong template phải được điền hoặc đánh dấu N/A có lý do – không bỏ trống lặng lẽ.
- 🛑 Nếu thiếu input bắt buộc cho artifact, dừng và yêu cầu user bổ sung trước khi viết.
- 📄 Output phải có frontmatter đầy đủ + đường dẫn lưu chính xác.
- ❓ Nếu user yêu cầu vượt phạm vi skill, đề xuất skill phù hợp thay vì tự xử lý.
- 🛑 Recommend phải dựa state hiện tại – KHÔNG list toàn catalog.
- 📋 Required gate: bắt buộc complete trước khi sang phase kế.

## Giai đoạn 1: Load Catalog + Config

**Mục tiêu:** Đọc CSV catalog + resolve `output-location` từ config.

**Hành động:**

1. **Catalog** — Path: `{project-root}/_vibekitvn/_config/skill-manifest.csv`. Columns: `skill_id, source_path, description, category, tools, target_dirs`. (Plus `platform-manifest.csv` cùng folder cho IDE config.)
2. **Config** — Đọc `{project-root}/_vibekitvn/config.yaml` + sub-folder `*/config.yaml` + `*/user-config.yaml`. Resolve `output-location` variable. Resolve `communication_language`, `project_knowledge`.
3. **Project knowledge** — Nếu `project_knowledge` resolve thành path valid, đọc cho context. KHÔNG bịa info dự án.

**Tiêu chí hoàn tất:**

- [ ] Catalog + config nạp.
- [ ] User có đủ thông tin để chọn capability hoặc mô tả tình huống.
- [ ] Persona đã load + chào hỏi đã đưa ra theo đúng giọng.

## Giai đoạn 2: Detect State – Phase + Artifact

**Mục tiêu:** Quét artifact đã tạo để biết phase hiện tại.

**Hành động:**

1. **Quét output-location** — Mỗi `output-location` đã resolve, list file. Fuzzy-match vs `outputs` pattern trong catalog. Đánh dấu skill nào completion → có file match.
2. **Phase detection** — Phases: `anytime`, hoặc đánh số `1-analysis`, `2-planning`, etc. User đang ở phase đầu tiên có required gate chưa pass.
3. **User confirm** — User cũng có thể confirm hoàn thành qua tin nhắn.

**Tiêu chí hoàn tất:**

- [ ] Phase + completion map.
- [ ] User đã được thông báo đường dẫn artifact + cấu trúc nội dung.

## Giai đoạn 3: Match User Query

**Mục tiêu:** Phân loại: next-step request hay general question.

**Hành động:**

1. **Next-step indicator** — `'làm gì tiếp / next / what now / bắt đầu / cần làm gì'`.
2. **General question indicator** — `'là gì / how do I / khác biệt giữa / khi nào dùng X'`.
3. **Hybrid** — Có thể vừa hỏi vừa cần next-step → xử cả 2.

**Tiêu chí hoàn tất:**

- [ ] Query type classified.
- [ ] Đủ dữ liệu để sang giai đoạn 4 mà không cần hỏi lại.

## Giai đoạn 4: Recommend Skill / Answer Question

**Mục tiêu:** Đưa recommendation theo phase + dependency hoặc trả lời câu hỏi.

**Hành động:**

1. **Next-step recommendation:**
   - Phase hiện tại có required item chưa complete → recommend cái đó (ưu tiên cao nhất).
   - Phase optional → recommend nhưng note explicit là optional.
   - Sau phase: recommend skill phase kế (sau khi required gate pass).
   - Dependency: respect `after` (must complete) + `before` (must come first).
   - Nếu single skill rõ ràng next → offer chạy ngay thay vì list.
2. **General answer:**
   - Nếu CSV có `_meta` rows: fetch URL/path docs (llms.txt).
   - Trả lời với context + cite source.
   - Module docs không cover → ground answer vào catalog content.
   - KHÔNG bịa info.

**Tiêu chí hoàn tất:**

- [ ] Recommendation hoặc answer ready.

## Giai đoạn 5: Format Response Theo skill_level

**Mục tiêu:** Format phù hợp `{user_skill_level}`.

**Hành động:**

1. **Beginner:**
   - **Bạn đang làm gì:** `<state>`.
   - **Bạn cần làm gì:** `<action>`.
   - **Kết quả:** `<expected output>`.
   - **Nếu lỗi:** `<fallback>`.
2. **Intermediate:** Cấu trúc rõ + skip giải thích nền tảng.
3. **Expert:** Direct: skill name + args.
4. **Format mỗi recommendation:**
   - `[menu-code]` **Display name** — vd `[CP] Create PRD`.
   - Skill name backtick: `vibekit-tao-prd`.
   - Multi-action skill: action context.
   - Description (từ CSV hoặc skill knowledge).
   - Args nếu có.
5. **Order:** Optional trước, required tiếp theo. Note rõ optional vs required.
6. **Constraints:**
   - Output bằng `{communication_language}`.
   - Recommend chạy mỗi skill trong fresh context window.
   - Match user tone – conversational hoặc structured.

**Tiêu chí hoàn tất:**

- [ ] Response sent với format phù hợp.

## Inline Progress Markers (UX cho non-tech)

Trước khi đưa recommendation/answer chính, in 4-5 dòng tiến trình ngắn để user thấy được skill đang chăm chỉ làm việc — KHÔNG bịa số liệu, chỉ phản ánh thực tế đã làm:

```
✓ Đã đọc catalog: <N> skill khả dụng
✓ Đã quét workspace: phase = "<phase>", <K> artifact đã tạo
✓ Đã phân loại câu hỏi: <type>
✓ Recommendation sẵn sàng

---

<output chính bắt đầu từ đây>
```

Quy tắc: nếu ở `question_mode`, thay dòng 2 thành `✓ Đã load module docs (cite source)`. Nếu lỗi đọc catalog/config, thay bằng `✗ <lỗi cụ thể>` và xử theo "Xử lý lỗi" bên dưới.

## Lưu file ở đâu

- Mặc định lưu vào `in-chat`.
- Tin nhắn
- Không ghi dữ liệu bí mật vào output nếu chưa xác nhận nơi lưu an toàn.

## Xử lý lỗi

- **Catalog CSV không tồn tại**: Cảnh báo cài đặt module có vấn đề. Recommend re-install hoặc check `_vibekitvn/_config/`.
- **Config.yaml không tồn tại**: Hướng dẫn user chạy installer.
- **Module active không rõ**: Truy xuất thông tin từ tất cả `_meta` rows để hỗ trợ trả lời.
- **User hỏi câu module khác (ngoài cài đặt)**: Đọc remote docs nếu có URL trong `_meta`. Note 'không có module này cài.'
- **State ambiguous (nhiều phase đang dở)**: Hỏi user clarify hoặc list phase + status.
- **Project_knowledge invalid path**: Skip + tiếp tục. KHÔNG bịa.

<!-- vbk-wm: 717a6f0475080977 · 8269eefd -->
