/**
 * Hồi quy 2026-12-03 — `end_reason` của ván kết thúc.
 *
 * Lỗi gốc: `commitMove`/`commitAiMove` chỉ UPDATE `status`, cột `end_reason`
 * ở lại NULL. DB cho phép NULL nên không có lỗi nổi lên, nhưng
 * `flagSuspiciousWinStreak` (F-20 AC4) lọc `end_reason = 'five'` ⇒ luôn trả
 * `[]`, và mọi báo cáo lý do kết thúc ván đều rỗng.
 *
 * Test này khoá hợp đồng của hàm ánh xạ mà hai repo dùng chung.
 */

import { describe, it, expect } from 'vitest'

import { endReasonForStatus } from '../../src/server/repo/end-reason'

describe('endReasonForStatus', () => {
  it.each(['black_win', 'white_win'])('%s ⇒ five', (status) => {
    expect(endReasonForStatus(status)).toBe('five')
  })

  it('draw ⇒ draw', () => {
    expect(endReasonForStatus('draw')).toBe('draw')
  })

  it.each(['playing', 'abandoned', '', 'không-phải-status'])(
    '%s ⇒ null (không đụng cột end_reason)',
    (status) => {
      expect(endReasonForStatus(status)).toBeNull()
    },
  )

  it('trả đúng tập giá trị CHECK của cột end_reason', () => {
    // 001_init.sql + 016_resign_end_reason: CHECK (end_reason IS NULL OR end_reason IN (...))
    // Hai giá trị do hàm này sinh ra phải nằm trong tập đó.
    const allowed = new Set(['five', 'draw', 'timeout', 'disconnect', 'resign'])
    for (const status of ['black_win', 'white_win', 'draw', 'playing']) {
      const reason = endReasonForStatus(status)
      if (reason !== null) expect(allowed.has(reason)).toBe(true)
    }
  })
})
