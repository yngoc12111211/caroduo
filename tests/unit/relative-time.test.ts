/** Story 5-4 AC4 — format thời gian tương đối tiếng Việt (hàm thuần). */

import { describe, it, expect } from 'vitest'

import {
  formatAbsoluteVi,
  moveTimeLabel,
  relativeTimeOrEmpty,
  relativeTimeVi,
} from '../../src/shared/relative-time'

const NOW = 1_800_000_000_000

describe('AC4 — relativeTimeVi', () => {
  it('tương lai hoặc ngay lập tức ⇒ "vừa xong"', () => {
    expect(relativeTimeVi(NOW, NOW)).toBe('vừa xong')
    expect(relativeTimeVi(NOW + 5_000, NOW)).toBe('vừa xong')
    expect(relativeTimeVi(NOW - 59_999, NOW)).toBe('vừa xong')
  })

  it('phút', () => {
    expect(relativeTimeVi(NOW - 60_000, NOW)).toBe('1 phút trước')
    expect(relativeTimeVi(NOW - 59 * 60_000, NOW)).toBe('59 phút trước')
  })

  it('giờ', () => {
    expect(relativeTimeVi(NOW - 60 * 60_000, NOW)).toBe('1 giờ trước')
    expect(relativeTimeVi(NOW - 14 * 60 * 60_000, NOW)).toBe('14 giờ trước')
    expect(relativeTimeVi(NOW - 23 * 60 * 60_000, NOW)).toBe('23 giờ trước')
  })

  it('ngày', () => {
    expect(relativeTimeVi(NOW - 24 * 60 * 60_000, NOW)).toBe('1 ngày trước')
    expect(relativeTimeVi(NOW - 7 * 24 * 60 * 60_000, NOW)).toBe('7 ngày trước')
  })

  it('mốc không hợp lệ ⇒ chuỗi rỗng', () => {
    expect(relativeTimeVi(Number.NaN, NOW)).toBe('')
    expect(relativeTimeVi(NOW, Number.POSITIVE_INFINITY)).toBe('')
  })

  it('relativeTimeOrEmpty: null ⇒ rỗng, còn lại delegate', () => {
    expect(relativeTimeOrEmpty(null, NOW)).toBe('')
    expect(relativeTimeOrEmpty(NOW - 2 * 60 * 60_000, NOW)).toBe('2 giờ trước')
  })
})

// ---------------------------------------------------------------------------
// 5-6 AC1 — nhãn phân biệt người đi nước cuối
// ---------------------------------------------------------------------------

describe('AC1 — moveTimeLabel', () => {
  it('người xem chính là người đi cuối ⇒ "Bạn đã đi"', () => {
    expect(moveTimeLabel('black', 'black', NOW - 14 * 60 * 60_000, NOW))
      .toBe('Bạn đã đi 14 giờ trước.')
    expect(moveTimeLabel('white', 'white', NOW - 3 * 60_000, NOW))
      .toBe('Bạn đã đi 3 phút trước.')
  })

  it('người xem là đối thủ ⇒ "Đối thủ đã đi"', () => {
    expect(moveTimeLabel('black', 'white', NOW - 14 * 60 * 60_000, NOW))
      .toBe('Đối thủ đã đi 14 giờ trước.')
    expect(moveTimeLabel('white', 'black', NOW - 2 * 60 * 60_000, NOW))
      .toBe('Đối thủ đã đi 2 giờ trước.')
  })

  it('khán giả (viewer=null) ⇒ đọc TÊN MÀU, không có "Đối thủ" (khán giả không chơi)', () => {
    expect(moveTimeLabel('black', null, NOW - 60_000, NOW))
      .toBe('Đen đã đi 1 phút trước.')
    expect(moveTimeLabel('white', null, NOW - 60_000, NOW))
      .toBe('Trắng đã đi 1 phút trước.')
    // Không lộ tên/UUID, chỉ màu — quy ước cũ vẫn giữ.
    expect(moveTimeLabel('black', null, NOW - 60_000, NOW)).not.toMatch(/[0-9a-f]{8}-/i)
  })

  it('chưa có nước ⇒ "Chưa có nước đi nào." — không kể cả spectator', () => {
    expect(moveTimeLabel(undefined, 'black', null, NOW)).toBe('Chưa có nước đi nào.')
    expect(moveTimeLabel('black', null, null, NOW)).toBe('Chưa có nước đi nào.')
  })

  it('mốc không hợp lệ ⇒ rỗng (không render câu sai)', () => {
    expect(moveTimeLabel('black', 'white', Number.NaN, NOW)).toBe('')
  })

  it('KHÔNG nhận/hiện UUID — chỉ màu', () => {
    const label = moveTimeLabel('black', 'white', NOW - 5_000, NOW)
    expect(label).not.toMatch(/[0-9a-f]{8}-/i)
    expect(label).toContain('Đối thủ')
  })
})

// ---------------------------------------------------------------------------
// 5-6 AC2 — mốc tuyệt đối theo timezone (Intl, injectable)
// ---------------------------------------------------------------------------

describe('AC2 — formatAbsoluteVi', () => {
  const EPOCH = Date.UTC(2026, 6, 1, 12, 0, 0) // 2026-07-01 12:00Z

  it('cùng epoch, khác timezone ⇒ giờ hiển thị khác 14h (VN vs LA)', () => {
    const vn = formatAbsoluteVi(EPOCH, 'Asia/Ho_Chi_Minh')
    const la = formatAbsoluteVi(EPOCH, 'America/Los_Angeles')
    // Định dạng vi-VN: "19:00 1 thg 7, 2026" / "05:00 1 thg 7, 2026"
    expect(vn).toContain('19:00')
    expect(la).toContain('05:00')
    expect(vn).not.toBe(la)
  })

  it('không tự cộng giờ: UTC vẫn là UTC', () => {
    expect(formatAbsoluteVi(EPOCH, 'UTC')).toContain('12:00')
  })

  it('timezone không hợp lệ ⇒ fallback timezone hệ thống, KHÔNG crash', () => {
    expect(() => formatAbsoluteVi(EPOCH, 'Not/AZone')).not.toThrow()
    expect(formatAbsoluteVi(EPOCH, 'Not/AZone')).not.toBe('')
  })

  it('mốc không hợp lệ ⇒ rỗng', () => {
    expect(formatAbsoluteVi(Number.NaN, 'UTC')).toBe('')
  })
})
