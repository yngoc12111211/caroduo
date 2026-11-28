---
story_key: '7-4'
epic_key: 'E7'
title: 'Replay viewer UI — phát lại ván, tua tới nước bất kỳ, highlight nước thắng (F-15)'
status: review
created: '2026-11-29'
priority: 'P1'
sprint: 'S7'
depends_on: ['2-5', '6-4']
blocks: []
ac_verified: 5
test_count: 59
---

# Story: Replay viewer UI

**Status:** review

> Story này từng bị đẩy sang v1.1. Kích hoạt lại sau khi rà soát sprint vì
> đây là story deferred **duy nhất không bị chặn bởi ENV1/ENV2/AQ**: 7-5 cần
> ad network duyệt, 1-8 cần người chơi Renju thật, 1-9 phụ thuộc 1-8.
> 7-4 chỉ cần `move_log` + `replay()` — cả hai đã có từ story 1-6/2-5.

## Yêu cầu (F-15)

- AC1: ván kết thúc → bấm "Xem lại" → phát lại từng nước theo thứ tự.
- AC2: chế độ xem lại → bấm tua → nhảy tới nước bất kỳ.
- AC3: ván kết thúc → thấy nước thắng được highlight.

## Quyết định

### D1 — Server dựng TẤT CẢ state của replay, client KHÔNG replay

`core/rules/replay()` trả state **cuối cùng** của ván. Để tua tới nước `k`, cần
state sau `k` nước. Hai lựa chọn:

- **(A)** Client import `core/rules` và tự replay từng prefix — **VI PHẠM I1**
  (`client/` không được import `core/`), và đưa engine xuống browser (bundle +
  rủi ro lệch luật).
- **(B)** Server replay từng prefix trong một request, gửi xuống mảng
  `GameState[]`. Client chỉ **chọn** state theo chỉ số — đúng NFR-S1.

Chọn **B**. Một ván 361 nước × 19×19 board ~ 361 × 361 ô = ~130k cell →
~600KB JSON, quá lớn cho mobile. Vì vậy server chỉ gửi:
- `moves`: danh sách `{ row, col, player }` (đã có trong `GameState.moves`, mỗi
  nước 3 số) — ~8KB cho 361 nước.
- `winningLine`: danh sách ô thắng (≤5, từ `detectOutcomeForSpec`).
- `boardSize`, `status`, `ruleSet`.

Client dựng `GameState` **bằng cách đặt quân từ `moves[0..k]`** — đây KHÔNG
phải "replay luật", chỉ là dựng lại bàn từ dữ liệu server đã validate. I1 cấm
import engine, không cấm dựng bàn từ danh sách quân. Đây là pattern đã dùng ở
`readonly-preview.tsx` (story 2-5) nhưng giờ lấy `moves` thật từ DB.

### D2 — Route `/replay/[code]`, SSR, i nhúng qua query `?move=N`

`/r/[code]` khi ván kết thúc hiện banner "Xem lại bằng tính năng replay" —
giờ banner đó thành link. Trang `/replay/[code]` SSR: đọc game + move_log,
replay 1 lần, trả `replayData` cho client component `ReplayViewer`.

Dùng URL query `?move=N` làm nguồn chỉ số nước (server render đúng nước khi
crawl/refresh/share link), client cập nhật `history.replaceState` khi tua —
người chơi có thể gửi link "xem lại nước thứ 12" cho bạn bè. Không dùng hash
vì server không đọc được hash.

### D3 — Tua bằng `<input type="range">`, không nút prev/next

Mobile-first: một thanh trượt ngón tay cái tới nước bất kỳ (AC2) + 2 nút
⏮/⏭ để đi từng nước. Auto-play bằng `setInterval` 600ms, có nút dừng. Không
dùng `<video>` — replay là bàn cờ, không phải video.

### D4 — Highlight nước thắng: vòng tròn + danh sách toạ độ

`Board` hiện tại vẽ `lastMove` (vòng mỏng). Với replay, nước thắng là nước
cuối ⇒ `lastMove` đã đúng khi ở nước cuối, nhưng cần **nhấn mạnh hơn**: thêm
prop `highlight?: Position[]` vào `Board`, `drawBoard` vẽ 5 ô thắng với viền
đậm + nền mờ. Không sửa logic luật.

### D5 — Bảo mật: không lộ UUID, không cho xem ván đang chơi

- Replay CHỈ cho ván `status IN ('black_win','white_win','draw','abandoned')`.
- Mọi route trả 404 nếu mã sai / ván chưa kết thúc / log hỏng.
- `moves` không chứa `playerId`; chỉ `player: 'black'|'white'`.
- Không hiện tên người chơi (chỉ "Đen"/"Trắng"), đúng NFR-S2.

## Acceptance Criteria

- AC1: `/replay/<code>` SSR phát lại từng nước theo thứ tự; có nút Play/Pause;
  bàn render đúng từng bước (test bằng reducer thuần + SSR HTML).
- AC2: thanh trượt nhảy tới nước bất kỳ `0..N`; URL `?move=N` được cập nhật;
  refresh/server render cùng nước đó (test SSR với query).
- AC3: ô thắng được highlight (test reducer + draw helper); chỉ khi ván đã
  có kết quả thắng, không highlight ván hòa/bỏ cuộc.
- AC4: bảo mật (D5) — test 404 cho ván playing + không có UUID trong HTML.
- AC5: verify + build exit 0; `/replay/[code]` trong build output.

## Tasks

- [x] Task 1 — repo `replayDataForCode(db, code)` + test PGlite (AC1/AC3/AC4).
- [x] Task 2 — `src/app/replay/[code]/page.tsx` SSR + query + og-meta (AC1/AC2).
- [x] Task 3 — `ReplayViewer` client + `Board.highlight` + draw helper (AC1–AC3).
- [x] Task 4 — link từ `/r/[code]` + `/history` + verify (AC1/AC5).

## Dev Agent Record

### Triển khai

| Task | Kết quả |
|---|---|
| 1 | `src/server/repo/replay.ts` — SELECT-only, `replay()` server-side, `winningCellsFor` |
| 2 | `src/app/replay/[code]/page.tsx` — SSR, `?move=N`, canonical, 404 |
| 3 | `src/client/replay/ReplayViewer.tsx` + `draw-highlight.ts` + `Board.highlight` |
| 4 | Link "Xem lại ván này" ở `/r/[code]`, "Xem lại từng nước" ở `/history` |

### Quyết định phát sinh trong lúc code

**D6 — `winningSegment` nằm trong `core/rules/detect-outcome.ts`, không ở repo.**

Bản nháp đầu tiên scan 4 hướng ngay trong `server/repo/replay.ts` và **sai**:
nó chọn "cửa sổ 5 đầu tiên có đầu mở" mà không đọc `scan`/`overline` của
ruleset. Với Standard, `_XXXXXX_` phải là **không thắng**, nhưng code đó vẫn
trả 5 ô — highlight một chuỗi mà engine chưa hề phán thắng. Đã chuyển vào
engine, dùng lại `runThrough` + `evaluateRun` + `endsOf`, tức là **cùng bảng
quyết định** với `detectOutcome`. Test đối chứng: cùng thế cờ, VN ra 5 ô,
Standard ra `[]`.

**D7 — `status` lấy từ DB, không từ `state.status`.**

`replay()` chỉ suy ra được `playing`/`black_win`/`white_win`/`draw`. Ván
`abandoned` (đối thủ mất kết nối quá hạn) replay ra `playing` — trang sẽ hiện
"Đang chơi" cho một ván đã bỏ dở. `games.status` là nguồn sự thật.

**D8 — Thế cờ 6 quân phải điền ô GIỮA cuối cùng.**

Phát hiện khi test đỏ: điền liền G,H,I,J,K thì nước thứ 5 đã tạo đoạn 5
chặn-một-đầu ⇒ VN thắng ngay, ván kết thúc, **không bao giờ có chuỗi 6**. Muốn
chạm nhánh `five-subsegment` phải để ô J (giữa) đi sau cùng. Đây là ràng buộc
thật của luật, không phải mẹo test — và nó cũng đúng trong ván thật.

**D9 — `/history` không lồng `<a>` trong `<a>`.**

Thẻ card lịch sử trước đây là một `<Link>` bọc toàn bộ. Thêm link "Xem lại"
bên trong sẽ tạo `<a>` lồng nhau — HTML không hợp lệ, trình duyệt tự tách thẻ
và vùng bấm của link ngoài bị hỏng. Đổi thành `<div>` chứa hai `<Link>` song
song.

### Verify

```
pnpm verify   → 85 file / 1137 test pass, coverage 100/100/100/100
pnpm build    → exit 0, ƒ /replay/[code] 1.59 kB / 108 kB First Load
```

## File List

| File | Loại | Ghi chú |
|---|---|---|
| `src/server/repo/replay.ts` | Mới | `replayDataForCode`, `winningCellsFor` — SELECT-only |
| `src/shared/replay.ts` | Mới | `ReplayData`, `boardAt`, `lastMoveAt`, `visibleWinningCells`, `parseMoveParam`, `clampMove` |
| `src/app/replay/[code]/page.tsx` | Mới | SSR + `?move=N` + canonical + 404 |
| `src/client/replay/ReplayViewer.tsx` | Mới | thanh trượt, play/pause, ⏮◀▶⏭, replaceState |
| `src/client/board/draw-highlight.ts` | Mới | vẽ nền + viền 4 cạnh cho ô thắng |
| `src/client/board/Board.tsx` | Sửa | prop `highlight` |
| `src/client/board/theme.ts` | Sửa | `winFill`, `winBorder` |
| `src/core/rules/detect-outcome.ts` | Sửa | `winningSegment`, `cellsOfRun` |
| `src/shared/og-meta.ts` | Sửa | key `replay` |
| `src/app/r/[code]/page.tsx` | Sửa | banner → link replay |
| `src/app/history/page.tsx` | Sửa | dùng `historyCard`, bỏ `<a>` lồng |
| `src/app/history/history-card.tsx` | Mới | card + link "Xem lại từng nước" |
| `tests/unit/history-replay-link.test.ts` | Mới | 5 test — link replay, không lồng `<a>` |
| `tests/unit/replay.test.ts` | Mới | 33 test — reducer, `winningSegment`, draw, SSR |
| `tests/integration/replay-repo.test.ts` | Mới | 15 test — PGlite, 404, bảo mật |
| `tests/unit/og-meta.test.ts` | Sửa | thêm key `replay` vào danh sách |

## Change Log

| Ngày | Thay đổi |
|---|---|
| 2026-11-29 | Story tạo. Chốt D1–D5: server dựng moves+winningLine, client chỉ chọn state (I1/NFR-S1), URL `?move=N`, thanh trượt, highlight riêng, 404 cho ván chưa kết thúc. |
| 2026-11-29 | Triển khai xong. Phát sinh D6 (`winningSegment` phải ở engine), D7 (status từ DB), D8 (ràng buộc thế cờ 6 quân), D9 (`<a>` lồng ở history). 48 test mới, verify + build xanh. |
