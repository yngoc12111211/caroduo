/**
 * NFR-A2 — vùng chạm ≥ 44px, kiểm ở tầng dây nối.
 *
 * ── Vì sao test này tồn tại ────────────────────────────────────────────────
 * Đo bằng trình duyệt thật (2026-12-15) trên 10 trang: các "link chữ" chỉ cao
 * 18–21px (`← Trang chủ`, `Xem lại từng nước →`, `Tạo phòng →`, nút xoá dữ
 * liệu), 5 nút `/replay` cao 40px, ô nhập tên và ô chọn bàn 43px. Trên điện
 * thoại ngón tay không chạm trúng mục tiêu 20px — người chơi bấm trượt rồi
 * tưởng nút hỏng. Lỗi lặp ở 10 file vì mỗi trang tự khai style riêng.
 *
 * Test này KHÔNG đo được pixel (không có layout engine trong vitest) nên nó
 * giữ đúng phần nó giữ được: hằng số 44px và "mọi chỗ đã nối vào một nguồn".
 * Phần pixel được kiểm bằng trình duyệt thật; ghi lại trong
 * `docs/TODO-outside-code.md`.
 */

import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { TAP_MIN_PX, tapButton, tapLink } from '../../src/client/ui/tap'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')

function source(rel: string): string {
  return readFileSync(path.join(repoRoot, rel), 'utf8')
}

describe('NFR-A2 — hằng số vùng chạm', () => {
  it('ngưỡng là 44px và cả hai style đều dùng nó', () => {
    expect(TAP_MIN_PX).toBe(44)
    expect(tapLink.minHeight).toBe(TAP_MIN_PX)
    expect(tapButton.minHeight).toBe(TAP_MIN_PX)
  })

  it('căn giữa chữ theo chiều dọc (nếu không, chữ dính đỉnh hộp 44px)', () => {
    expect(tapLink.display).toBe('inline-flex')
    expect(tapLink.alignItems).toBe('center')
    expect(tapButton.justifyContent).toBe('center')
  })
})

describe('NFR-A2 — các trang đã nối vào nguồn chung', () => {
  /**
   * Mỗi file từng có ít nhất một mục tiêu chạm < 44px (đo thật). Nếu ai xoá
   * `...tapLink`/`...tapButton` khỏi file, link quay lại chiều cao chữ (20px)
   * mà không test nào khác thấy — nên khoá ở đây.
   */
  const wired: ReadonlyArray<readonly [string, RegExp]> = [
    ['src/app/page.tsx', /\.\.\.tapLink/],
    ['src/app/history/page.tsx', /\.\.\.tapLink/],
    ['src/app/history/history-card.tsx', /\.\.\.tapLink/],
    ['src/app/leaderboard/page.tsx', /\.\.\.tapLink/],
    ['src/app/privacy/page.tsx', /\.\.\.tapLink/],
    ['src/app/how-to-play/page.tsx', /\.\.\.tapLink/],
    ['src/app/rules/page.tsx', /\.\.\.tapLink/],
    ['src/app/board/page.tsx', /\.\.\.tapLink/],
    ['src/app/board/interactive-preview.tsx', /\.\.\.tapButton/],
    ['src/app/board/readonly-preview.tsx', /\.\.\.tapButton/],
    ['src/client/room/RematchButton.tsx', /\.\.\.tapButton/],
    ['src/app/r/[code]/page.tsx', /\.\.\.tapLink/],
    ['src/app/r/[code]/not-found.tsx', /\.\.\.tapLink/],
    ['src/client/session/DeleteDataButton.tsx', /\.\.\.tapLink/],
    ['src/client/replay/ReplayViewer.tsx', /\.\.\.tapButton/],
    ['src/client/player/DisplayNameForm.tsx', /\.\.\.tapButton/],
    ['src/client/room/QuickPlay.tsx', /\.\.\.tapButton/],
    ['src/client/room/LiveRoom.tsx', /\.\.\.tapButton/],
    ['src/client/room/QuickChat.tsx', /\.\.\.tapButton/],
    ['src/client/music/SfxToggle.tsx', /\.\.\.tapButton/],
    ['src/client/ads/RewardedHint.tsx', /\.\.\.tapButton/],
  ]

  for (const [file, pattern] of wired) {
    it(`${file} dùng style chạm chung`, () => {
      const text = source(file)
      expect(text).toMatch(pattern)
      expect(text).toMatch(/from '.*ui\/tap'/)
    })
  }

  it('ô nhập liệu cũng đủ 44px (43px là chiều cao thật của padding 10px + 15px chữ)', () => {
    // Ba ô này là input/select thật, không phải link ⇒ dùng `minHeight` trực
    // tiếp thay vì `tapLink` (chúng cần `width: 100%`, không phải inline-flex).
    expect(source('src/client/player/DisplayNameForm.tsx')).toContain('minHeight: 44')
    expect(source('src/app/new-room/new-room-form.tsx')).toContain('minHeight: 44')
    // Ô link mời (readOnly) — người chơi phải chạm để bôi đen khi clipboard bị chặn.
    expect(source('src/client/room/ShareLink.tsx')).toContain('minHeight: 44')
  })

  it('không còn link điều hướng nào tự khai style chỉ có màu + font', () => {
    // Dạng cũ: style={{ color: '#1f7a3d', font: ... }} trên một <Link> — cao
    // đúng bằng dòng chữ. Bắt ở các trang đã sửa để không quay lại.
    for (const file of [
      'src/app/page.tsx',
      'src/app/rules/page.tsx',
      'src/app/history/history-card.tsx',
      'src/app/board/page.tsx',
      'src/app/r/[code]/page.tsx',
    ]) {
      const text = source(file)
      expect(text).not.toMatch(/style=\{\{\s*color: '#1f7a3d', font:/)
    }
  })

  it('nút sau match_timeout của QuickPlay cũng ≥ 44px (trước là 40px)', () => {
    // Chỉ render sau 15s không có đối thủ ⇒ quét trang tĩnh không bắt được.
    // Đo bằng trình duyệt thật 2026-12-18: "Tiếp tục chờ" và "Chơi với AI"
    // cao đúng 40px. Khoá ở nguồn: dùng TAP_MIN_PX, không quay lại số 40.
    const text = source('src/client/room/QuickPlay.tsx')
    expect(text).toContain('minHeight: TAP_MIN_PX')
    expect(text).not.toMatch(/minHeight:\s*40\b/)
  })

  it('nút trong banner LiveRoom (timeout / đối thủ rớt) cũng ≥ 44px', () => {
    // Trước đây 4 nút dùng chung `bannerStyle` với div ⇒ cao ~40px. Chỉ lộ
    // khi match_timeout hoặc peerGone nên quét trang tĩnh không thấy.
    const text = source('src/client/room/LiveRoom.tsx')
    expect(text).toContain('bannerButtonStyle')
    expect(text.match(/style=\{bannerButtonStyle\}/g) ?? []).toHaveLength(4)
  })

  it('nút xem quảng cáo lấy gợi ý dùng rewardButtonStyle (≥ 44px)', () => {
    // Ẩn khi ADS_PROVIDER=none; không style ⇒ nút mặc định ~21px, dưới chuẩn.
    const text = source('src/client/ads/RewardedHint.tsx')
    expect(text).toContain('style={rewardButtonStyle}')
    expect(text).not.toContain('onClick={() => void redeem()}>')
  })

  it('thanh tua replay có hộp chạm 44px (thumb mặc định chỉ 16px)', () => {
    const text = source('src/client/replay/ReplayViewer.tsx')
    expect(text).toMatch(/type="range"[\s\S]{0,320}minHeight: 44/)
  })
})
