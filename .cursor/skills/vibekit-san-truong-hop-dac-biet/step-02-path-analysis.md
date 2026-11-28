# Bước 2: Exhaustive Path Analysis

## Mục Tiêu

Walk mechanically mọi branch + boundary trong scope.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 Mechanical walk – KHÔNG dựa intuition.
- 📋 Report CHỈ unhandled paths – discard handled silently.

## Trình Tự Hành Động

### 1. Walk control flow

Conditional: missing else / default.
Loop: off-by-one (start/end), empty iterable, infinite.
Early return: missing handler post-return.
Error handler: catch nuốt error, không log/propagate.

### 2. Walk boundary

Numeric: 0, negative, overflow/underflow, NaN, Infinity.
String: empty, oversize, unicode, special chars, injection.
Collection: empty, single, max size.
Async: race condition, timeout, retry exhaustion, ordering.
I/O: missing file, permission denied, disk full, network fail.
Auth: token expired, permission insufficient, session lost.
Type: null/undefined, implicit coercion, type narrowing miss.

### 3. Apply also_consider

Nếu có – incorporate vào analysis.

### 4. Per path

Determine: content có HANDLE path này không?
Handled silently → discard.
Unhandled → add finding.

## Tiêu Chí Hoàn Tất Bước

- [ ] Mọi path walked + finding list.

<!-- vbk-wm: 717a6f0475080977 · 745d82a2 -->
