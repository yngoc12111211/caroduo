---
proposal_id: 'SC-2026-11-28-01'
date: '2026-11-28'
project: 'CaroDuo'
type: 'scope-shift'
magnitude: 'major'
status: 'implemented'
raised_by: 'bạn (user)'
decision: 'Option B — 2 trục kiểu dữ liệu, ship VN + Free-style + Standard ở v1; Renju + Swap2 ở v1.1'
decided_at: '2026-11-28'
decided_by: 'bạn'
also_resolved: 'Blocker B1 — R2 = THẮNG (chặn 1 đầu), R4 = KHÔNG thắng (phải đúng 5, overline 6+ không thắng)'
trigger: 'Yêu cầu bổ sung nhiều biến thể luật (VN / Gomoku Standard / Free-style / Renju / Swap2) làm tùy chọn cho người dùng'
affects: ['prd.md', 'architecture-decision.md', 'epics-and-stories.md', 'story 1-3', 'story 1-4', 'story 1-5', 'story 1-7', 'story 3-2', 'story 7-3', 'DB schema']
sprint_impact: '+4.5 dev-days trong S1, +6 dev-days toàn dự án'
---

# Sprint Change Proposal — Biến thể luật chơi

**Ngày:** 2026-11-28
**Người đề xuất:** bạn
**Trạng thái:** ⏳ **Chờ bạn quyết định**

---

## 1. Trigger

Bạn yêu cầu: ngoài luật caro Việt Nam, bổ sung các biến thể quốc tế (Gomoku Standard/Free-style, Renju, Swap2) **làm tùy chọn cho người dùng**.

Đây là **thay đổi scope thật**, không phải chi tiết kỹ thuật — nó chạm rule sheet, engine, schema DB, và 3 story trong sprint hiện tại.

**Thời điểm phát hiện:** giữa S1, ngay trước story 1-3 (DB schema). Đây là thời điểm **tốt nhất có thể** — schema chưa viết, nên không phải migrate.

---

## 2. Ba phát hiện — PRD hiện tại đang SAI

Mình đối chiếu PRD với 5 nguồn độc lập (Wikipedia Renju, RenjuNet RIF rules, gomokuparty.com, gomokuplay.com, vogclub.com). Kết quả:

### ❌ Phát hiện 1 — "Gomoku" trong PRD thực chất là **Free-style**, không phải Standard

PRD dòng 515 ghi:

> **Gomoku** | 5 quân liên tiếp thắng kể cả chặn 2 đầu; **overline được tính thắng**

Nhưng theo định nghĩa chuẩn quốc tế, "Gomoku" mặc định = **Standard**: **overline (6+) KHÔNG thắng**, phải đúng 5. Còn "overline được tính thắng" là **Free-style**.

| Tên | Overline (6+) | Chặn 2 đầu |
|---|---|---|
| **Free-style** | ✅ **THẮNG** | ✅ vẫn thắng |
| **Standard** | ❌ **KHÔNG thắng** | ✅ vẫn thắng |

**Hệ quả:** nếu ship như PRD hiện tại, người chơi quốc tế chọn "Gomoku" sẽ chơi **sai luật họ biết**. Với sản phẩm lấy "luật chính xác" làm định vị số 1, đây là lỗi tự phá định vị.

### ❌ Phát hiện 2 — Renju trong PRD thiếu **bất đối xứng Đen/Trắng**

PRD dòng 516 ghi:

> **Renju** | Như Gomoku + cấm Đen tạo 3-3, 4-4, overline

Đúng phần cấm Đen, nhưng **thiếu điều quan trọng nhất**:

| | Đen (Black) | Trắng (White) |
|---|---|---|
| Thắng bằng | **đúng 5** | **5 trở lên** (overline hợp lệ) |
| Overline (6+) | ❌ **cấm — thua ngay** | ✅ **thắng** |
| 3-3, 4-4 | ❌ **cấm — thua ngay** | ✅ hợp lệ |

Renju **không đối xứng**. PRD viết "như Gomoku" cho cả hai bên là sai bản chất — engine làm theo sẽ cho Đen thắng bằng overline, trong khi luật Renju quy định Đen đi nước đó là **thua ngay**.

### ❌ Phát hiện 3 — Swap2 không phải "một luật", nó là **trục thứ hai**

Swap2 là **giao thức khai cuộc**, không phải điều kiện thắng. Nó **kết hợp được** với bất kỳ ruleset nào.

Nếu mô hình hóa thành một enum phẳng (`'vn' | 'gomoku' | 'renju' | 'swap2'`) thì **không diễn đạt được** "Swap2 + Renju". Đây là lỗi kiến trúc sẽ phải đập đi làm lại.

**Mô hình đúng — 2 trục độc lập:**

```
Trục A (điều kiện thắng + nước cấm):  vn | freestyle | standard | renju
Trục B (giao thức khai cuộc):          none | swap2
```

---

## 3. Bảng luật đầy đủ — nguồn sự thật mới

| | **VN (Caro)** | **Free-style** | **Standard** | **Renju** |
|---|---|---|---|---|
| **Đen thắng bằng** | đúng 5, không bị chặn 2 đầu | 5 trở lên | đúng 5 | đúng 5 |
| **Trắng thắng bằng** | như Đen (đối xứng) | 5 trở lên | đúng 5 | 5 trở lên |
| **Overline 6+** | ❌ không thắng | ✅ thắng | ❌ không thắng | ❌ Đen **thua ngay** / ✅ Trắng thắng |
| **5 bị chặn 2 đầu** | ❌ **không thắng** | ✅ thắng | ✅ thắng | ✅ thắng |
| **5 bị chặn 1 đầu** | ✅ thắng | ✅ thắng | ✅ thắng | ✅ thắng |
| **Cấm 3-3 / 4-4** | — | — | — | ❌ **chỉ Đen**, thua ngay |
| **Đối xứng 2 bên** | ✅ | ✅ | ✅ | ❌ |

**Swap2 (trục B) — giao thức khai cuộc:**

1. Người A đặt 3 quân: **Đen, Trắng, Đen** (vị trí tùy ý)
2. Người B chọn 1 trong 3:
   - Nhận **Đen**
   - Nhận **Trắng**
   - Đặt thêm **2 quân** (Trắng, Đen) → quyền chọn màu về lại A
3. Màu chốt xong → **Trắng đi nước tiếp theo**

> Nguồn: RenjuNet (gomoku.renju.net/rule/7), gomokuparty.com/swap2, Wikipedia Pente.

---

## 4. Impact analysis

### 4.1 Sprint S1 hiện tại

| Story | Hiện tại | Sau thay đổi | Δ | Lý do |
|---|---|---|---|---|
| 1-1 | 2d | 2d | — | Đã xong (review) |
| 1-2 | 1d | 1d | — | Đã xong (review) |
| 1-3 | 1.5d | 1.5d | — | Chỉ thêm 1 cột `opening_rule` |
| **1-4** | 1.5d | **2.5d** | **+1d** | 2 trục kiểu + 4 ruleset khai báo |
| **1-5** | 2d | **4d** | **+2d** | VN exact-5, Standard, Free-style, Renju + phát hiện nước cấm |
| 1-6 | 0.5d | 0.5d | — | `applyMove` không đổi interface |
| **1-7** | 1.5d | **3d** | **+1.5d** | 4 ruleset × 8 case = 32+ case thay vì 8 |
| **S1 tổng** | **10d** | **14.5d** | **+4.5d** | |

### 4.2 Ngoài S1

| Story | Δ | Lý do |
|---|---|---|
| 3-2 (tạo phòng) | +0.5d | Thêm UI chọn trục B (opening) |
| 7-3 (trang luật SEO) | +1d | Document 4 ruleset + Swap2 thay vì 1 |
| **Tổng dự án** | **52d → 58d** | **12–13 tuần → 14–15 tuần** |

### 4.3 Schema DB

```sql
-- rooms: tách 1 cột thành 2
rule_set      text NOT NULL DEFAULT 'vn'      -- trục A: vn|freestyle|standard|renju
opening_rule  text NOT NULL DEFAULT 'none'    -- trục B: none|swap2
```

Thay đổi nhỏ, nhưng **phải làm ngay ở story 1-3** — nếu không, phải migrate sau.

### 4.4 Rủi ro kỹ thuật mới — **Renju 3-3 detection**

Đây là phần **khó nhất của toàn bộ engine**, và cần nói rõ:

**Double-three detection trong Renju có đệ quy.** Định nghĩa "three" không chỉ là "3 quân có thể thành 4". Nó là "3 quân có thể thành **straight four**" — và một three **không được tính** nếu cách duy nhất để thành straight four lại tạo ra một double-three khác (nước cấm).

Trích RenjuNet RIF rules:

> *"Not more than one of the three's can be made to a straight four when adding another stone in just any intersection, without at the same time at least two three's meet in this intersection and make a forbidden double-three."*

Đây là **phân tích đệ quy** — mỗi nước đi phải mô phỏng các nước tiếp theo và kiểm tra tính hợp lệ của chúng. Không phải bài toán 1 giờ.

| Phần | Độ khó | Est |
|---|---|---|
| Overline detection | Dễ | 0.5d |
| Double-four detection | Trung bình | 1d |
| **Double-three detection (đệ quy)** | **Khó** | **2–3d** |
| Test suite cho nước cấm | Trung bình | 1d |

**Tổng riêng Renju: 4.5–5.5 dev-days** — chưa tính tích hợp.

**Rủi ro:** nếu làm ẩu, engine báo sai nước cấm → người chơi Renju phản đối → **tệ hơn là không có Renju**. Renju community là cộng đồng nhỏ nhưng cực kỳ khó tính về luật.

### 4.5 Mâu thuẫn với quyết định cũ

PRD dòng 97 ghi rõ:

> | Engine cờ chuyên nghiệp cho cao thủ | Nhóm này đã có Renju/LittleGolem. **Tập trung casual.** |

Renju là ruleset của **cao thủ chuyên nghiệp**, không phải casual. Yêu cầu mới **đi ngược** quyết định này. Không nhất thiết sai — nhưng cần biết mình đang đổi hướng.

---

## 5. Bốn option

### Option A — Làm đủ ngay trong v1

4 ruleset + Swap2 + Renju forbidden moves, tất cả trong v1.

| Tiêu chí | Đánh giá |
|---|---|
| Chi phí | **+10–11 dev-days** |
| Timeline | 12–13 tuần → **16–17 tuần** |
| Rủi ro | **Cao** — Renju 3-3 đệ quy, dễ sai |
| Giá trị | Đầy đủ tính năng ngay |
| Vi phạm | Chính quyết định "tập trung casual" của PRD |

### Option B — Mô hình 2 trục ngay, ship 3 ruleset, Renju+Swap2 ở v1.1 ⭐

- **v1:** VN + Free-style + Standard (cả 3 đều chỉ là biến thể điều kiện thắng, **không cần logic nước cấm**)
- **Kiểu dữ liệu:** khai báo đủ 2 trục từ đầu → không phải sửa schema/type sau
- **v1.1:** Renju + Swap2, có thời gian làm đúng

| Tiêu chí | Đánh giá |
|---|---|
| Chi phí | **+2.5 dev-days** |
| Timeline | 12–13 tuần → **13–14 tuần** |
| Rủi ro | **Thấp** — không có logic đệ quy nào |
| Giá trị | 3/4 ruleset + nền kiến trúc đúng |
| Vi phạm | Không |

### Option C — Chỉ 3 ruleset đơn giản, bỏ Renju hẳn

VN + Free-style + Standard. Không bao giờ làm Renju.

| Tiêu chí | Đánh giá |
|---|---|
| Chi phí | **+2 dev-days** |
| Timeline | **13 tuần** |
| Rủi ro | **Rất thấp** |
| Giá trị | Đủ cho thị trường casual quốc tế |
| Vi phạm | Bỏ yêu cầu của bạn về Renju |

### Option D — Giữ nguyên VN only

| Tiêu chí | Đánh giá |
|---|---|
| Chi phí | **0** |
| Timeline | **12–13 tuần** |
| Rủi ro | Thấp |
| Giá trị | Bỏ toàn bộ yêu cầu mới |

---

## 6. Trade-off matrix

| | A (đủ ngay) | **B (2 trục + 3 ruleset)** ⭐ | C (3 ruleset) | D (không đổi) |
|---|---|---|---|---|
| Chi phí | +10.5d | **+2.5d** | +2d | 0 |
| Timeline | 16–17 tuần | **13–14 tuần** | 13 tuần | 12–13 tuần |
| Rủi ro kỹ thuật | 🔴 Cao | 🟢 Thấp | 🟢 Thấp | 🟢 Thấp |
| Renju | ✅ | ⏭ v1.1 | ❌ | ❌ |
| Swap2 | ✅ | ⏭ v1.1 | ❌ | ❌ |
| Kiến trúc đúng | ✅ | ✅ | ✅ | ❌ (nếu thêm sau phải sửa) |
| Không phải migrate sau | ✅ | ✅ | ✅ | ❌ |
| Giữ định vị "luật chính xác" | ⚠️ (rủi ro sai) | ✅ | ✅ | ✅ |

---

## 7. Khuyến nghị — **Option B**

**Lý do:**

1. **Kiểu dữ liệu 2 trục làm ngay bây giờ gần như miễn phí.** Khi đã có `ruleset: 'vn'|'freestyle'|'standard'|'renju'` + `opening: 'none'|'swap2'` trong type, thêm Renju ở v1.1 chỉ là **thêm 1 file implement**, không sửa gì khác. Nếu bỏ qua bước này, v1.1 phải sửa type + schema + mọi chỗ dùng → **tốn hơn nhiều**.

2. **3 ruleset đầu chỉ là biến thể điều kiện thắng.** Không có logic nước cấm, không đệ quy. Code dùng chung một hàm `detectOutcome` với tham số cấu hình. Chi phí thật rất thấp.

3. **Renju cần thời gian làm đúng.** 4.5–5.5 ngày cho riêng phần nước cấm. Nhét vào S1 (đang 10 ngày cho 7 story) là **chắc chắn trễ sprint** và **chắc chắn làm ẩu**.

4. **Giữ đúng định vị.** Renju làm sai = người chơi phản đối = mất uy tín "luật chính xác". Làm đúng ở v1.1 tốt hơn làm ẩu ở v1.

5. **Không vi phạm quyết định "tập trung casual".** 3 ruleset casual ship sớm; Renju (cao thủ) đến sau, đúng thứ tự ưu tiên.

**Đánh đổi phải chấp nhận:** Renju + Swap2 **không có trong v1**. Nếu bạn cần chúng lúc launch, chọn Option A và chấp nhận 16–17 tuần.

---

## 8. Nếu chọn B — thay đổi cụ thể

| File | Thay đổi |
|---|---|
| `prd.md` §8.0 | Sửa bảng ruleset: tách Standard/Free-style, sửa Renju thành bất đối xứng, thêm bảng Swap2 |
| `prd.md` F-19 | 3 lựa chọn → 2 trục: 4 ruleset × 2 opening |
| `prd.md` F-00 AC3 | "Gomoku/Renju" → "mọi ruleset đã khai báo" |
| `architecture-decision.md` | Thêm mục mô hình 2 trục; `rooms.rule_set` + `rooms.opening_rule` |
| `epics-and-stories.md` | 1-4: 1.5→2.5d, 1-5: 2→4d, 1-7: 1.5→3d; thêm 2 story v1.1 |
| `sprint-status.yaml` | Cập nhật estimate + thêm `deferred-v1.1` cho Renju/Swap2 |
| Story 1-3 | Thêm cột `opening_rule` vào `rooms` |

---

## 9. Câu hỏi cần bạn trả lời

1. **Chọn option nào?** (khuyến nghị **B**)
2. **Renju + Swap2 có cần lúc launch không?** Nếu có → Option A.
3. **Xác nhận bảng luật ở mục 3** — đặc biệt 2 dòng:
   - Renju: Đen đúng 5, Trắng 5+ (bất đối xứng) ✔?
   - VN: 5 bị chặn 2 đầu **không** thắng ✔?

---

## 10. Ghi chú — blocker B1 ĐÃ GIẢI QUYẾT

Bạn đã chốt ngày 2026-11-28:

- **R2:** 5 quân, **một đầu bị chặn** → **THẮNG** ✅
- **R4:** **6 quân trở lên** → **KHÔNG thắng** (phải đúng 5) ✅

B1 chuyển sang `resolved`. Story 1-4, 1-5, 1-7, 7-3 **không còn bị chặn**.

Bảng luật quốc tế ở mục 3 củng cố quyết định này: **Standard Gomoku và Renju đều dùng "đúng 5"**. Tức là "overline không thắng" là quy ước phổ biến quốc tế, không phải biến thể lạ. Và **mọi** ruleset quốc tế đều thắng khi bị chặn 1 đầu — chỉ R3 (chặn 2 đầu) mới là đặc trưng Việt Nam.

---

## 11. Trạng thái triển khai của proposal này

| Việc | Trạng thái |
|---|---|
| Proposal viết | ✅ |
| User chọn Option B | ✅ 2026-11-28 |
| User chốt R2/R4 (B1) | ✅ 2026-11-28 |
| `prd.md` §8.0 — bảng luật 2 trục + Swap2 | ✅ Đã sửa |
| `prd.md` F-19 — 4 AC mới (2 trục) | ✅ Đã sửa |
| `prd.md` F-00 AC3 — mọi ruleset | ✅ Đã sửa |
| `prd.md` F-03 AC3 — 2 trục | ✅ Đã sửa |
| `prd.md` A7 — 14–15 tuần | ✅ Đã sửa |
| `architecture-decision.md` — `opening_rule` + quyết định #6 | ✅ Đã sửa |
| `architecture-decision.md` — I1/I2 dùng `inv/boundaries` | ✅ Đã sửa |
| `epics-and-stories.md` — estimate 1-4/1-5/1-7/3-2/7-3 | ✅ Đã sửa |
| `epics-and-stories.md` — lịch 7 sprint, 58 ngày | ✅ Đã sửa |
| `epics-and-stories.md` — 1-8/1-9 vào v1.1 | ✅ Đã sửa |
| `sprint-status.yaml` — 1-4/1-5 bỏ blocked, B1 resolved | ✅ Đã sửa |
| `project-state.yaml` — decisions + backlog | ✅ Đã sửa |
| Kiểm chứng: YAML parse, toán sprint, thứ tự phụ thuộc | ✅ Pass |
| Regression `pnpm verify` | ✅ 29/29 pass |

**Còn lại:** story 1-3 phải thêm cột `opening_rule` — sẽ làm khi viết story đó.
