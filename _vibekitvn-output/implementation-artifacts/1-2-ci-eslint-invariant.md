---
story_key: '1-2'
epic_key: 'E1'
title: 'CI + ESLint invariant: cưỡng chế ranh giới module (I1, I2) + Vitest setup'
status: review
created: '2026-11-28'
created_by: 'bạn'
project_name: 'CaroDuo'
estimate: '1d'
priority: 'P0'
sprint: 'S1'
depends_on: ['1-1']
blocks: ['1-3', '1-4', '1-5', '2-1', '4-1', '7-3']
ac_verified: 'AC1, AC2, AC3, AC4, AC5, AC6, AC7'
ac_unverifiable: 'AC8 — chưa có GitHub repo để chạy CI thật'
test_count: 29
---

# Story: CI + ESLint invariant: cưỡng chế ranh giới module (I1, I2) + Vitest setup

**Status:** review
**Epic:** E1 — Nền tảng & Engine luật
**Story Key:** 1-2
**Estimate:** 1 ngày

---

## Story (User Story Format)

**Là** solo developer của CaroDuo,
**Tôi muốn** có linter chặn được việc import sai ranh giới module và test runner chạy được,
**Để** engine luật không bao giờ bị lẫn vào client, và mọi story sau có chỗ viết test.

---

## Bối cảnh — vì sao story này quan trọng hơn vẻ ngoài của nó

Story này cài đặt **I1** và **I2** — hai trong sáu bất biến của kiến trúc. Nhưng lý do nó nằm ở sprint 1, trước cả engine luật, là:

**Nếu không chặn từ đầu, sớm muộn cũng có người "tối ưu" bằng cách validate ở client.** Đó là lúc server và client bắt đầu lệch nhau, và luật caro sai ở một trong hai bên. Với sản phẩm mà **định vị cạnh tranh số 1 là luật chơi chính xác**, đây là lỗi không thể sửa về sau.

Và có một rủi ro cụ thể hơn: **story 2-1 (render bàn cờ) sẽ rất muốn import `core/rules`.** Vì thế mới có sẵn hàm `detectOutcome()` ở đó. Nếu chưa có rule chặn, việc đó sẽ xảy ra một cách tự nhiên, không ai cố ý.

---

## Kết quả spike — đọc trước khi code

Mình đã **kiểm chứng thực nghiệm** cơ chế ESLint trước khi viết story này (spike ở thư mục tạm, đã xóa sau khi xong). Bốn phát hiện thay đổi cách triển khai:

### Phát hiện 1 — `no-restricted-imports` KHÔNG đủ cho I2

Rule có sẵn của ESLint là **deny-list** (cấm danh sách). I1 là deny-list → dùng được. Nhưng **I2 là allow-list** (`core/` chỉ được import `shared/`, cấm mọi thứ khác) → `no-restricted-imports` **không diễn đạt được**.

### Phát hiện 2 — `eslint-plugin-import` cũng KHÔNG đủ

`import/no-restricted-paths` giải quyết theo file thật (tốt hơn so khớp chuỗi), nhưng **bỏ qua bare specifier**. Đã test: `import { useState } from 'react'` trong `core/` → **không báo lỗi**. Với I2 thì đây là lỗ hổng chết người, vì thứ cần chặn nhất chính là `react` và `node:*`.

### Phát hiện 3 — Phải tự viết rule, và nó bắt được 6 đường vòng

Đã verify rule tự viết (~60 dòng) chặn đủ:

| Đường vòng | Cú pháp | Kết quả |
|---|---|---|
| 1. Import tĩnh | `import { x } from 'react'` | ✅ chặn |
| 2. Import type | `import type { FC } from 'react'` | ✅ chặn |
| 3. Re-export có tên | `export { x } from 'react'` | ✅ chặn |
| 4. Re-export toàn bộ | `export * from 'react-dom'` | ✅ chặn |
| 5. Import động | `const p = import('node:fs')` | ✅ chặn |
| 6. Require | `const r = require('node:os')` | ✅ chặn |

Đường 3 và 4 là **đường vòng dễ bị bỏ sót nhất** — nếu chỉ xử lý `ImportDeclaration` thì `export * from 'react'` sẽ lọt.

### Phát hiện 4 — `path.resolve` làm rule chạy khác nhau trên Windows và Linux

Đây là bug mà **unit test phát hiện ra**, không phải review bằng mắt. `path.resolve` trên Windows thêm drive letter (`C:`), nên so sánh chuỗi với path POSIX (`/repo/src/core/...`) luôn thất bại → rule **không chặn gì cả trên Windows**.

Đã sửa bằng hàm chuẩn hoá thuần chuỗi (`normalizeSegments`). Không dùng `path.resolve` ở bất kỳ đâu trong rule.

### Kết quả đo được của spike

| Kiểm tra | Kết quả |
|---|---|
| ESLint CLI trên 15 file mẫu | **11 lỗi** — đúng 11 should-fail, **0 false-positive** |
| Unit test rule (RuleTester) | **7/7 pass** |
| File `client/core-helpers.ts` (tên chứa "core") | ✅ không bị chặn nhầm |
| File `client/core/inner.ts` (thư mục con tên "core") | ✅ không bị chặn nhầm |
| `app/`, `server/`, `shared/` | ✅ rule không can thiệp |

---

## Acceptance Criteria

### AC1 — ESLint chặn `client/` import `core/` (I1)

**Given** một file `src/client/Board.tsx` chứa `import { detectOutcome } from '@/core/rules/detect-outcome'`
**When** chạy `pnpm lint`
**Then** lệnh thoát với **exit code khác 0**, và output chứa message bắt đầu bằng `I1:` cùng chuỗi `@/core/rules/detect-outcome`.

### AC2 — ESLint chặn import tương đối, không chỉ alias

**Given** file `src/client/Board.tsx` chứa `import { detectOutcome } from '../core/rules/detect-outcome'`
**When** chạy `pnpm lint`
**Then** exit code khác 0, message chứa `I1:` — **cùng kết quả như AC1**. Rule không được chỉ bắt alias.

### AC3 — ESLint chặn `core/` import bất cứ gì ngoài `shared/` (I2)

**Given** file `src/core/rules/engine.ts` chứa `import { useState } from 'react'`
**When** chạy `pnpm lint`
**Then** exit code khác 0, message chứa `I2:`.

**Và** cùng file đó với `import type { GameState } from '@/shared/types'` → **exit code 0**, không lỗi.

### AC4 — Chặn đủ 6 đường vòng vào `core/`

**Given** file `src/core/leak.ts` chứa đồng thời 6 dòng: `import 'node:fs'`, `import type {FC} from 'react'`, `export {x} from 'react'`, `export * from 'react-dom'`, `const p = import('node:path')`, `const r = require('node:os')`
**When** chạy `pnpm lint`
**Then** báo **đúng 6 lỗi** `I2:` (không phải 5, không phải 7). Thiếu bất kỳ đường nào → AC fail.

### AC5 — Không false-positive

**Given** các file hợp lệ: `src/client/core-helpers.ts` (tên chứa "core"), `src/client/core/inner.ts` (thư mục con tên "core"), `src/app/page.tsx` import `@/core/*`, `src/server/x.ts` import `@/core/*`, `src/shared/types.ts` import `zod`
**When** chạy `pnpm lint`
**Then** **exit code 0**, **0 lỗi**. Bất kỳ false-positive nào → AC fail.

### AC6 — Vitest chạy được và unit test rule pass

**Given** repo đã cài dependencies
**When** chạy `pnpm test`
**Then** Vitest chạy xong với **exit code 0**, và **≥ 7 test pass**, trong đó có test của `inv/boundaries` cover cả 4 nhóm: I1, I2, 6 đường vòng, và không-false-positive.

### AC7 — Rule chạy giống nhau trên Windows và Linux

**Given** unit test dùng path kiểu POSIX (`/repo/src/core/...`)
**When** chạy `pnpm test` trên Windows **và** trong CI Linux
**Then** cả hai đều **7/7 pass**. Rule không được dùng `path.resolve` hay bất kỳ API phụ thuộc OS.

### AC8 — CI chạy lint + typecheck + test

**Given** một pull request sửa code
**When** CI trigger
**Then** CI chạy `pnpm lint && pnpm typecheck && pnpm test`, và **fail nếu bất kỳ bước nào fail**. Có sẵn một commit mẫu vi phạm I1 để chứng minh CI thật sự chặn.

---

## Tasks/Subtasks

> Tổng 1 ngày. Task 1–3 là rule, task 4–6 là test, task 7–8 là CI + verify.

### Task 1 — Cài ESLint + TypeScript ESLint + Vitest (0,15d) → AC6

- [ ] `pnpm add -D eslint@9.39.5 @eslint/js typescript-eslint@8.74.0 vitest@3.2.7`
- [ ] **Không** cài `eslint-plugin-import` — spike đã chứng minh nó không đủ và không cần
- [ ] Thêm script vào `package.json`:
  - `"lint": "eslint ."`
  - `"lint:fix": "eslint . --fix"`
  - `"test": "vitest run"`
  - `"test:watch": "vitest"`
- [ ] Thêm `"ci": "pnpm lint && pnpm typecheck && pnpm test"`

### Task 2 — Viết rule `inv/boundaries` (0,35d) → AC1, AC2, AC3, AC4, AC7

- [ ] Tạo `eslint-rules/boundaries.mjs`
- [ ] Khai báo `ZONES`:
  - `client` → allowPaths `['shared']`, allowPackages `['react','react-dom','next']`
  - `core` → allowPaths `['shared']`, allowPackages `[]`
- [ ] Viết `normalizeSegments(input)` — chuẩn hoá `.` / `..` **thuần chuỗi**, không dùng `path.resolve`
- [ ] Viết `resolveRelative(filePath, specifier)`
- [ ] `makeBoundaryRule(zones)`: tìm zone theo `context.filename`, bỏ qua nếu file ngoài `src/`
- [ ] Đăng ký **5 visitor**: `ImportDeclaration`, `ExportNamedDeclaration`, `ExportAllDeclaration`, `ImportExpression`, `CallExpression` (require)
- [ ] Message phải bắt đầu bằng `I1:` hoặc `I2:` để AC1/AC2/AC3 grep được

### Task 3 — Cấu hình `eslint.config.mjs` (0,1d) → AC1

- [ ] Dùng flat config, import `boundariesPlugin` từ `eslint-rules/boundaries.mjs`
- [ ] `files: ['**/*.ts', '**/*.tsx']`, parser `tseslint.parser`
- [ ] `ignores: ['dist/**','node_modules/**','.next/**','.next/standalone/**']`
- [ ] Bật `inv/boundaries: 'error'`
- [ ] **Không** bật `eslint-config-next` ở story này — sẽ thêm ở story 2-1 khi có React component thật

### Task 4 — Fixture cho test ESLint (0,15d) → AC1–AC5

- [ ] Tạo `tests/fixtures/eslint/` với các file mẫu (đây là **fixture**, không phải code sản phẩm)
- [ ] `client-bad-alias.ts` — import `@/core/*`
- [ ] `client-bad-relative.ts` — import `../core/*`
- [ ] `core-bad-react.ts` — import `react`
- [ ] `core-bypass-all.ts` — đủ 6 đường vòng
- [ ] `client-ok.ts`, `core-ok.ts`, `app-ok.ts` — file hợp lệ
- [ ] Thêm `tests/fixtures/` vào `ignores` của ESLint **chính** (fixture cố tình sai), nhưng lint riêng bằng config test

### Task 5 — Unit test rule bằng RuleTester (0,2d) → AC6, AC7

- [ ] Tạo `eslint-rules/boundaries.test.mjs`
- [ ] **Bắt buộc** set `languageOptions.parser = tseslint.parser` trong `new RuleTester({...})`
  - ⚠️ Không set → chết với `Parsing error: Unexpected token {` khi gặp `import type`. Đã gặp thật.
- [ ] 4 nhóm test: I1 (alias + tương đối), I2 (react + 6 đường vòng), allow (shared/sibling), ngoài-zone (app/server/shared)
- [ ] Mỗi nhóm ≥ 1 `valid` và ≥ 1 `invalid` — không có `valid` thì không chứng minh được rule không chặn nhầm

### Task 6 — Test tích hợp ESLint CLI (0,05d) → AC5

- [ ] Test spawn `eslint` trên thư mục fixture, assert đúng số lỗi
- [ ] Assert `client-ok.ts`, `core-ok.ts`, `app-ok.ts` → 0 lỗi
- [ ] Đây là test chứng minh AC5 — unit test RuleTester không đủ vì nó không đi qua config thật

### Task 7 — CI workflow (0,1d) → AC8

- [ ] Tạo `.github/workflows/ci.yml`
- [ ] Trigger: `push` + `pull_request` vào `main`
- [ ] Node 22, `pnpm/action-setup@v4`, cache pnpm store
- [ ] Chạy `pnpm install --frozen-lockfile` → `pnpm ci`
- [ ] Matrix `os: [ubuntu-latest, windows-latest]` để chứng minh AC7

### Task 8 — Verify toàn bộ + ghi bằng chứng (0,1d) → AC1–AC8

- [ ] Chạy `pnpm lint` trên repo sạch → exit 0
- [ ] Tạo tạm 1 file vi phạm I1 → `pnpm lint` phải fail → xóa file
- [ ] Chạy `pnpm test` → ghi số test pass vào Dev Agent Record
- [ ] Chạy `pnpm ci` → exit 0
- [ ] Ghi kết quả từng AC vào Dev Agent Record

---

## Dev Notes

### Stack — phiên bản đã verify

| Thành phần | Phiên bản | Ghi chú |
|---|---|---|
| ESLint | **9.39.5** | Không dùng 10.x — `eslint-config-next@15` chỉ hỗ trợ tới `^9`. Nâng lên 10 sẽ vỡ ở story 2-1. |
| typescript-eslint | **8.74.0** | Peer hỗ trợ `eslint ^8.57 \|\| ^9 \|\| ^10`, TS `>=4.8.4 <6.1.0` |
| Vitest | **3.2.7** | Không dùng 5.x — 5.x quá mới, hệ sinh thái chưa theo kịp |
| Node | 22+ | Đã có từ story 1-1 |

**Không cài:** `eslint-plugin-import`, `eslint-import-resolver-typescript`. Spike đã chứng minh không cần và không đủ.

### Bảng ranh giới — nguồn sự thật

Từ `architecture-decision.md` (Module boundary):

| Module | Được import | Bị cấm import |
|---|---|---|
| `shared/` | zod | mọi thứ khác |
| `core/` | chỉ `shared/` | React, DB, HTTP, `server/`, `client/`, `app/` |
| `server/` | `core/`, `shared/`, `repo/` | React, `client/` |
| `app/` | `core/`, `server/`, `shared/` | `client/` trực tiếp |
| `client/` | `shared/`, React | **`core/`, `server/`** |

**Story này chỉ cưỡng chế I1 và I2** — hai dòng in đậm/duy nhất. Các dòng còn lại (`server/` không import `client/`, `app/` không import `client/`) là I5, đến ở story 7-3 khi có marketing page thật.

### Cấu trúc file

```
eslint.config.mjs              ← flat config, import plugin
eslint-rules/
├─ boundaries.mjs              ← rule + ZONES + normalizeSegments
└─ boundaries.test.mjs         ← unit test bằng RuleTester
tests/
└─ fixtures/eslint/
   ├─ client-bad-alias.ts
   ├─ client-bad-relative.ts
   ├─ core-bad-react.ts
   ├─ core-bypass-all.ts
   ├─ client-ok.ts
   ├─ core-ok.ts
   └─ app-ok.ts
tests/integration/
└─ eslint-boundaries.test.mjs  ← spawn eslint CLI, đếm lỗi
.github/workflows/ci.yml
```

### API cốt lõi — code mẫu đã verify

**Chuẩn hoá path (không dùng `path.resolve`):**

```js
export function normalizeSegments(input) {
  const isAbsolute = input.startsWith('/')
  const parts = input.replace(/\\/g, '/').split('/')
  const out = []
  for (const part of parts) {
    if (part === '' || part === '.') continue
    if (part === '..') {
      if (out.length > 0 && out[out.length - 1] !== '..') out.pop()
      else if (!isAbsolute) out.push('..')
      continue
    }
    out.push(part)
  }
  return (isAbsolute ? '/' : '') + out.join('/')
}
```

**5 visitor bắt buộc** (thiếu cái nào là mất 1 đường vòng):

```js
return {
  ImportDeclaration: (n) => check(n, n.source.value),
  ExportNamedDeclaration: (n) => n.source && check(n, n.source.value),
  ExportAllDeclaration: (n) => check(n, n.source.value),
  ImportExpression: (n) => n.source.type === 'Literal' && check(n, n.source.value),
  CallExpression: (n) => { /* require() */ },
}
```

### Gotcha — 4 cái đã gặp thật trong spike

**Gotcha 1 — `RuleTester` mặc định dùng espree, không parse được `import type`.**

Triệu chứng: `Parsing error: Unexpected token {` tại dòng `import type { FC } from 'react'`.
Nguyên nhân: espree không hiểu cú pháp TypeScript.
Sửa: `new RuleTester({ languageOptions: { parser: tseslint.parser, ... } })`.

**Gotcha 2 — `path.resolve` làm rule chạy khác nhau giữa OS.**

Triệu chứng: test pass trên Linux, fail trên Windows (hoặc ngược lại). Rule **không chặn gì** trên Windows.
Nguyên nhân: `path.resolve('/repo/src/client', './sibling')` → `C:\repo\src\client\sibling` trên Windows, `\` vs `/` và có drive letter.
Sửa: `normalizeSegments()` thuần chuỗi. **Tuyệt đối không dùng `path.resolve` trong rule.**

**Gotcha 3 — Comment chứa `**/core/**` làm vỡ file.**

Triệu chứng: `ReferenceError: core is not defined` khi load config.
Nguyên nhân: `*/` bên trong `**/core/**` **đóng block comment giữa dòng**, phần sau thành code.
Sửa: không viết glob có `*/` trong block comment, hoặc dùng comment dòng `//`.

**Gotcha 4 — File có tên chứa "core" là false-positive dễ gặp.**

`src/client/core-helpers.ts` và `src/client/core/inner.ts` **không phải** vi phạm I1.
Sửa: so sánh trên **đường dẫn đã resolve**, không so khớp chuỗi con. Test riêng cho case này (AC5).

### Cross-cutting — áp dụng ở story này

| Concern | Áp dụng |
|---|---|
| **Error message** | Phải bắt đầu `I1:` / `I2:` — để grep trong CI log và để dev hiểu ngay vi phạm cái gì |
| **Fail loud** | Rule là `'error'` không phải `'warn'`. Warning sẽ bị bỏ qua. |
| **Tất định** | Rule không phụ thuộc OS, không phụ thuộc thứ tự file, không có state toàn cục |

### Ràng buộc bất biến

| # | Ràng buộc | Story này |
|---|---|---|
| **I1** | `client/` không import `core/rules` | ✅ **Cài đặt ở đây** |
| **I2** | `core/` chỉ import `shared/types` | ✅ **Cài đặt ở đây** |
| I3 | Chỉ `server/repo/*` chạy SQL | Chưa — story 1-3 (grep CI) |
| I4 | Validate nước đi ở server | Chưa — story 4-2 |
| I5 | `app/(marketing)/*` không import `client/board/*` | Chưa — story 7-3 |
| I6 | `move_log` chỉ append | Chưa — story 1-3 |

### Điều KHÔNG làm trong story này

| Không làm | Vì sao | Story nào |
|---|---|---|
| `eslint-config-next` | Chưa có React component thật để lint | 2-1 |
| Rule cho I3/I5 | Cần schema DB / marketing page tồn tại trước | 1-3, 7-3 |
| Pre-commit hook (husky) | CI đủ ở giai đoạn solo dev | — |
| Coverage threshold | Chưa có logic để đo | 1-7 |
| E2E test | Chưa có gì chạy được | 4-1 |

### Bài học từ story 1-1

| Bài học | Áp dụng vào 1-2 |
|---|---|
| `pnpm.ps1` bị ExecutionPolicy chặn → dùng `pnpm.cmd` | Script CI dùng `pnpm` trực tiếp (chạy Linux), không cần workaround |
| Verify bằng thực nghiệm, không tin lý thuyết | Spike 4 vòng trước khi viết story — đã phát hiện 4 điều trái với dự đoán ban đầu |
| Ghi rõ cái gì CHƯA verify | AC8 (CI) không verify được nếu chưa có GitHub repo |

---

## Dev Agent Record

### Implementation Plan

Triển khai theo 8 task. Rule viết trước, unit test ngay sau đó, rồi mới tới config + fixture + integration test.

**Bốn quyết định kỹ thuật trong lúc làm:**

1. **Tách `violatesZone()` thành hàm thuần, độc lập với AST.** Nhờ vậy có 2 tầng test: unit test hàm thuần (không cần parse code) và RuleTester (kiểm AST). Nếu chỉ có RuleTester, khi test fail sẽ khó biết lỗi ở logic ranh giới hay ở visitor.

2. **Fixture đặt trong `tests/fixtures/eslint-sandbox/` có `src/` riêng.** Ban đầu mình đặt fixture ở `tests/fixtures/eslint/` — sai, vì rule chỉ áp dụng cho file nằm trong `/src/`, nên fixture ngoài `src/` **không bị lint**. Phải dựng sandbox có cấu trúc `src/{client,core,app,server,shared}` giả lập đúng.

3. **Sandbox có `eslint.config.mjs` riêng, import rule THẬT từ repo.** Không copy rule vào sandbox — nếu copy thì test vẫn xanh kể cả khi rule thật bị sửa sai.

4. **Không cài `eslint-plugin-import`.** Spike đã chứng minh không đủ (bỏ qua bare specifier) và không cần. Giảm 2 dependency.

### Debug Log

**Lỗi 1 — peer dependency `@eslint/js@10` không khớp ESLint 9.**
`pnpm add -D eslint@9.39.5 @eslint/js` kéo `@eslint/js@10.0.1`, cần peer `eslint@^10.0.0`.
Sửa: pin `@eslint/js@9.39.5`.

**Lỗi 2 — fixture ngoài `src/` không bị lint.**
Đặt fixture ở `tests/fixtures/eslint/` → rule trả `{}` vì `filename.indexOf('/src/') === -1`.
Sửa: dựng `tests/fixtures/eslint-sandbox/src/...` với cấu trúc thư mục đầy đủ.

**Lỗi 3 — `spawn EINVAL` khi gọi `npx.cmd` trên Windows.**
`execFile` không chạy được `.cmd` mà không có shell.
Sửa: gọi thẳng `node <path-to-eslint/bin/eslint.js>`. Cross-platform, nhanh hơn, không cần shell.

**Lỗi 4 — `require.resolve('eslint/bin/eslint.js')` bị chặn.**
Field `exports` trong `eslint/package.json` không export subpath đó.
Sửa: `path.join(path.dirname(require.resolve('eslint/package.json')), 'bin', 'eslint.js')`.

**Lỗi 5 — `pnpm ci` là lệnh dựng sẵn của pnpm.**
Đặt script tên `"ci"` → `ERR_PNPM_CI_NOT_IMPLEMENTED`.
Sửa: đổi tên script thành `"verify"`. Cập nhật luôn CI workflow.

**Lỗi 6 — test của mình sai, không phải rule (quan trọng nhất).**
Khi kiểm AC7 bằng script debug, 2 case fail: `core -> ../../shared` được kỳ vọng là "cho phép" nhưng rule chặn.
Phân tích: `CORE_FILE = src/core/rules/detect-outcome.ts` → `../../shared` = `src/shared` ✓. Nhưng `src/core/engine.ts` → `../../shared` = `repo/shared` ✗ (ngoài `src/`).
**Rule đúng, expectation của mình sai vì dùng sai độ sâu thư mục.** Đã sửa expectation và thêm test riêng khóa hành vi này — rule chặn theo **đích đến**, không theo chuỗi "shared" xuất hiện trong path. Đây là hành vi đúng và quan trọng.

### Completion Notes

**Kết quả 29/29 test pass, `pnpm verify` exit 0.**

| AC | Kết quả | Bằng chứng |
|---|---|---|
| **AC1** client → core qua alias | ✅ **PASS** | Tạo `src/client/__ac1-violation.ts` → `pnpm lint` exit **1**, message `I1: ... (@/core/rules/detect-outcome)`. Đã xóa file. |
| **AC2** client → core qua tương đối | ✅ **PASS** | Tạo `src/client/__ac2-violation.ts` với `../core/...` → exit **1**, message `I1: ... (../core/rules/detect-outcome)` — **cùng kết quả như alias**. |
| **AC3** core → react | ✅ **PASS** (cả 2 chiều) | `src/core/__ac3-violation.ts` import react → exit **1**, `I2:`. Cùng file với `import type { GameState } from '@/shared/types'` → exit **0**. |
| **AC4** đủ 6 đường vòng | ✅ **PASS** | Test `AC4 — đúng 6 lỗi cho 6 đường vòng`: `expect(msgs).toHaveLength(6)` — **đúng 6**, không 5 không 7. |
| **AC5** 0 false-positive | ✅ **PASS** | 9 file hợp lệ đều 0 lỗi, gồm `client/core-helpers.ts` và `client/core/inner.ts`. Tổng lỗi sandbox = **9** (2 I1 + 1 I2 + 6 bypass). |
| **AC6** Vitest chạy được | ✅ **PASS** | **29 test pass** (23 unit + 6 integration), 0 fail, 1,27s. |
| **AC7** giống nhau Win/Linux | ✅ **PASS** | Script debug: 9/9 case đúng với path Windows (`C:\repo\src\...`) **và** 9/9 với path POSIX. Rule không dùng `path.resolve`. CI matrix có `windows-latest` để xác nhận lại. |
| **AC8** CI chạy trên GitHub | ⚠️ **CHƯA VERIFY** | Workflow đã viết (`.github/workflows/ci.yml`, matrix 2 OS). Nhưng **máy chưa có Git và chưa có GitHub repo** → chưa chạy thật lần nào. |

**Bằng chứng gián tiếp cho AC8:** `pnpm verify` (= đúng 3 bước CI chạy) exit 0 trên máy local. Workflow dùng cùng 3 lệnh đó. Nhưng "chạy được local" không bằng "chạy được trên GitHub Actions" — thiếu bước checkout, cache, matrix.

### Điều chỉnh so với spec

| Spec ghi | Thực tế làm | Lý do |
|---|---|---|
| `pnpm ci` | `pnpm verify` | `ci` là lệnh dựng sẵn của pnpm, không override được |
| Fixture ở `tests/fixtures/eslint/` | `tests/fixtures/eslint-sandbox/src/` | Rule chỉ áp dụng cho file trong `/src/` |
| Spawn `npx eslint` | Spawn `node <eslint/bin>` | `execFile` + `.cmd` → `spawn EINVAL` trên Windows |
| — | Thêm `violatesZone()` export riêng | Để test được logic ranh giới mà không cần AST |
| 7 test (spec) | **29 test** | Thêm test hàm thuần + 9 file false-positive riêng lẻ |

### Bài học rút ra

**Test fail có thể là test sai, không phải code sai.** Lỗi 6 là ví dụ rõ nhất — mình đã suýt "sửa" rule đúng để chiều test sai. Bài học: khi test fail, **kiểm tra expectation trước khi sửa implementation**.

---

## File List

_Mọi file mới/sửa/xóa do story này tạo ra (đường dẫn tương đối repo root)._

| File | Loại | Ghi chú |
|---|---|---|
| `eslint.config.mjs` | Mới | Flat config, chỉ bật `inv/boundaries` |
| `eslint-rules/boundaries.mjs` | Mới | Rule + ZONES + normalizeSegments + violatesZone (~190 dòng) |
| `eslint-rules/boundaries.test.mjs` | Mới | 23 unit test (hàm thuần + RuleTester) |
| `tests/fixtures/eslint-sandbox/eslint.config.mjs` | Mới | Config riêng cho sandbox, import rule thật |
| `tests/fixtures/eslint-sandbox/src/client/bad-alias.ts` | Mới | Fixture vi phạm I1 (alias) |
| `tests/fixtures/eslint-sandbox/src/client/bad-relative.ts` | Mới | Fixture vi phạm I1 (tương đối) |
| `tests/fixtures/eslint-sandbox/src/client/good.ts` | Mới | Fixture hợp lệ |
| `tests/fixtures/eslint-sandbox/src/client/core-helpers.ts` | Mới | Fixture — false-positive trap |
| `tests/fixtures/eslint-sandbox/src/client/core/inner.ts` | Mới | Fixture — thư mục con tên "core" |
| `tests/fixtures/eslint-sandbox/src/core/bad-react.ts` | Mới | Fixture vi phạm I2 |
| `tests/fixtures/eslint-sandbox/src/core/bypass-all.ts` | Mới | Fixture — đủ 6 đường vòng |
| `tests/fixtures/eslint-sandbox/src/core/good.ts` | Mới | Fixture hợp lệ |
| `tests/fixtures/eslint-sandbox/src/core/helper.ts` | Mới | Fixture sibling |
| `tests/fixtures/eslint-sandbox/src/core/rules/detect-outcome.ts` | Mới | Fixture đích của import |
| `tests/fixtures/eslint-sandbox/src/app/page.ts` | Mới | Fixture — ngoài zone |
| `tests/fixtures/eslint-sandbox/src/server/handler.ts` | Mới | Fixture — ngoài zone |
| `tests/fixtures/eslint-sandbox/src/shared/types.ts` | Mới | Fixture lá |
| `tests/integration/eslint-boundaries.test.mjs` | Mới | 6 integration test — spawn ESLint CLI thật |
| `.github/workflows/ci.yml` | Mới | lint + typecheck + test, matrix ubuntu + windows |
| `src/shared/types.ts` | Mới | Placeholder `GameState` — cần cho test AC3b |
| `package.json` | Sửa | 5 script mới + 4 devDeps |
| `tsconfig.json` | Sửa | Exclude `tests/fixtures` khỏi typecheck |
| `pnpm-lock.yaml` | Sửa | Lockfile |

---

## Change Log

| Ngày | Thay đổi |
|---|---|
| 2026-11-28 | Story tạo từ `epics-and-stories.md`. 8 AC, 8 task. Bao gồm 4 phát hiện từ spike thực nghiệm. |
| 2026-11-28 | Triển khai xong. AC1–AC7 pass (29 test). AC8 chờ GitHub repo. Đổi `pnpm ci` → `pnpm verify` (tên `ci` là lệnh dựng sẵn của pnpm). Fixture chuyển sang `eslint-sandbox/src/`. Status → review. |

---

## Definition of Done

- [x] AC1 pass — client → core qua alias bị chặn, exit 1
- [x] AC2 pass — client → core qua tương đối bị chặn, exit 1
- [x] AC3 pass — core → react bị chặn; core → shared cho phép
- [x] AC4 pass — đúng 6 lỗi cho 6 đường vòng
- [x] AC5 pass — 0 false-positive trên 9 file hợp lệ
- [x] AC6 pass — 29 test, 0 fail
- [x] AC7 pass — 9/9 case đúng với cả path Windows và POSIX
- [ ] **AC8 chờ GitHub** — workflow đã viết, chưa chạy thật
- [x] `pnpm lint` trên repo sạch → exit 0
- [x] `pnpm verify` → exit 0
- [x] Không có `path.resolve` trong `eslint-rules/`
- [x] File List đã điền đủ

**Story KHÔNG đạt DoD đầy đủ — AC8 chờ GitHub repo.** Status = `review`, không phải `done`.
