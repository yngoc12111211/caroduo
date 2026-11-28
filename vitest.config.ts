import { defineConfig } from 'vitest/config'

/**
 * Cấu hình Vitest — chủ yếu để CƯỠNG CHẾ coverage trên engine luật.
 *
 * ── Vì sao 100% branch chỉ cho `src/core/rules/**` ────────────────────────
 * 100% coverage nói chung là mục tiêu xấu: nó khuyến khích viết test cho dòng
 * `default:` không bao giờ chạy, và đo "dòng nào được thực thi" chứ không đo
 * "hành vi có đúng không".
 *
 * Nhưng `core/rules` là ngoại lệ, vì ba lý do cụ thể:
 *
 *   1. Đây là differentiator #1 của sản phẩm (D2). Luật sai thì sản phẩm mất
 *      lý do tồn tại — không có "sửa sau".
 *   2. Code là logic thuần: không I/O, không async, không phụ thuộc thời gian.
 *      Mọi nhánh đều test được bằng cách dựng một thế cờ. Không có nhánh nào
 *      "không test được vì phụ thuộc môi trường".
 *   3. Bề mặt nhỏ — 4 file, ~900 dòng. 100% ở đây không đòi hỏi nỗ lực phi lý.
 *
 * Ở `server/` và `client/` thì KHÔNG đặt ngưỡng này — sẽ phản tác dụng: test
 * UI và test DB có chi phí cao hơn nhiều so với giá trị của 100%.
 */
export default defineConfig({
  // Trang `.tsx` dùng JSX; esbuild mặc định của vitest biên dịch sang
  // `React.createElement` (classic runtime) mà không import React ⇒
  // `ReferenceError: React is not defined` khi test SSR bằng
  // `renderToStaticMarkup`. Bật automatic runtime để test được HTML thật của
  // trang (7-3 cần kiểm SEO trên markup, không chỉ metadata).
  esbuild: { jsx: 'automatic' },
  test: {
    include: ['tests/**/*.test.ts', 'tests/**/*.test.mjs'],
    // Test DB (PGlite) chạy chậm hơn nhiều — timeout riêng cho chúng.
    // Migration 007 (thêm cột last_move_at) làm mỗi freshDb()+migrate() trên
    // máy dev chậm hơn; 60s để hook không flaky dưới tải (verify chạy song song).
    testTimeout: 60_000,
    hookTimeout: 60_000,

    coverage: {
      provider: 'v8',
      reporter: ['text', 'json-summary'],

      // Chỉ đo engine luật. Đây là quyết định có ý thức: đo toàn repo sẽ cho
      // con số thấp vì UI/DB chưa viết, và ngưỡng sẽ phải hạ xuống — lúc đó
      // ngưỡng không còn bảo vệ gì.
      include: ['src/core/rules/**/*.ts'],

      // `types.ts` chỉ chứa `type`/`interface` — sau compile không còn code.
      // v8 báo 0% vì không có gì để đếm, KHÔNG phải vì thiếu test. Đưa vào
      // ngưỡng sẽ làm CI đỏ vĩnh viễn mà không chỉ ra lỗi thật.
      exclude: ['src/core/rules/types.ts'],

      // Ngưỡng 100% ở cả bốn chiều. `pnpm verify` chạy coverage, nên thêm một
      // nhánh chưa test là CI đỏ ngay — không phải chờ ai đó để ý con số.
      thresholds: {
        statements: 100,
        branches: 100,
        functions: 100,
        lines: 100,
      },
    },
  },
})
