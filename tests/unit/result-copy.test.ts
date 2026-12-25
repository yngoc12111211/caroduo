/**
 * Story 2-4 AC1/AC2/AC4/AC8 — copy kết quả thuần.
 *
 * ── Không test cố định từng chuỗi ─────────────────────────────────────────
 * Test kiểm **tone + từ khoá bắt buộc**, không khớp nguyên câu. Lý do: copy
 * sẽ được A/B test ở story 7-3 — khoá cứng cả câu làm mỗi lần đổi copy đỏ
 * hàng chục test mà không bắt được lỗi thật.
 */

import { describe, it, expect } from 'vitest'

import {
  describeResult,
  nextFirstPlayer,
  resultAnnouncement,
  resultShareText,
} from '../../src/shared/result-copy'
import { GAME_STATUSES, PLAYERS } from '../../src/shared/types'
import type { GameStatus, Player } from '../../src/shared/types'

describe('describeResult — AC1, AC2, AC8', () => {
  describe('status = playing ⇒ không hiện dialog', () => {
    for (const viewer of [null, ...PLAYERS] as ReadonlyArray<Player | null>) {
      it(`viewer = ${viewer ?? 'spectator'} ⇒ null`, () => {
        expect(describeResult('playing', viewer, true, 0)).toBeNull()
      })
    }
  })

  describe('thắng/thua theo góc nhìn', () => {
    const cases: ReadonlyArray<{
      status: GameStatus
      winner: Player
      winnerName: string
    }> = [
      { status: 'black_win', winner: 'black', winnerName: 'Đen' },
      { status: 'white_win', winner: 'white', winnerName: 'Trắng' },
    ]

    for (const { status, winner, winnerName } of cases) {
      it(`${status}, viewer = ${winner} ⇒ win "Bạn thắng"`, () => {
        const copy = describeResult(status, winner, true, 20)
        expect(copy?.tone).toBe('win')
        expect(copy?.title).toBe('Bạn thắng')
        expect(copy?.reason).toContain('5 quân liên tiếp')
        expect(copy?.reason).toContain('20 nước')
      })

      it(`${status}, viewer = đối thủ ⇒ loss "Bạn thua"`, () => {
        const copy = describeResult(status, winner === 'black' ? 'white' : 'black', true, 20)
        expect(copy?.tone).toBe('loss')
        expect(copy?.title).toBe('Bạn thua')
      })

      it(`${status}, spectator ⇒ neutral "${winnerName} thắng", không chữ "Bạn"`, () => {
        const copy = describeResult(status, null, true, 20)
        expect(copy?.tone).toBe('neutral')
        expect(copy?.title).toBe(`${winnerName} thắng`)
        expect(copy?.title).not.toContain('Bạn')
      })
    }
  })

  describe('AC2 — lý do theo nhóm luật', () => {
    it('blocksBothEnds = true (VN) ⇒ nhắc chặn 2 đầu', () => {
      const copy = describeResult('black_win', 'black', true, 1)
      expect(copy?.reason).toContain('hai đầu không bị chặn')
    })

    it('blocksBothEnds = false (Standard/Free-style) ⇒ KHÔNG nhắc chặn 2 đầu', () => {
      const copy = describeResult('black_win', 'black', false, 1)
      expect(copy?.reason).toContain('5 quân liên tiếp')
      expect(copy?.reason).not.toContain('hai đầu')
    })
  })

  describe('hòa — R5 bàn đầy', () => {
    it('có số nước ⇒ reason nhắc bàn đầy', () => {
      const copy = describeResult('draw', 'black', true, 225)
      expect(copy?.tone).toBe('draw')
      expect(copy?.title).toBe('Hòa')
      expect(copy?.reason).toContain('Bàn đầy')
      expect(copy?.reason).toContain('225')
    })

    it('bàn 19 ⇒ 361 nước vẫn đúng, không hard-code 225', () => {
      const copy = describeResult('draw', null, false, 361)
      expect(copy?.reason).toContain('361')
    })

    it('không có số nước ⇒ rơi về câu chung', () => {
      const copy = describeResult('draw', 'black', true, 0)
      expect(copy?.reason).toBe('Không có bên nào thắng')
    })
  })

  describe('abandoned — KHÔNG tự gán thắng cho viewer', () => {
    it('viewer có ⇒ title trung tính, reason "Đối thủ đã rời ván"', () => {
      const copy = describeResult('abandoned', 'black', true, 10)
      expect(copy?.title).not.toContain('Bạn thắng')
      expect(copy?.reason).toBe('Đối thủ đã rời ván')
    })

    it('spectator ⇒ neutral + câu trung tính (không có "Đối thủ" của khán giả)', () => {
      const copy = describeResult('abandoned', null, true, 10)
      expect(copy?.tone).toBe('neutral')
      expect(copy?.reason).toBe('Một bên đã rời ván')
    })
  })

  describe('endReason — lý do thắng phải khớp end_reason', () => {
    it('disconnect + người xem thắng ⇒ "Đối thủ đã rời ván", không nói 5 quân', () => {
      const copy = describeResult('black_win', 'black', true, 8, 'disconnect')
      expect(copy?.title).toBe('Bạn thắng')
      expect(copy?.reason).toContain('Đối thủ đã rời ván')
      expect(copy?.reason).not.toContain('5 quân')
    })

    it('disconnect + người xem THUA ⇒ "Bạn đã rời ván" (không đổ lỗi đối thủ)', () => {
      const copy = describeResult('black_win', 'white', false, 8, 'disconnect')
      expect(copy?.title).toBe('Bạn thua')
      expect(copy?.reason).toContain('Bạn đã rời ván')
    })

    it('disconnect + spectator ⇒ "Một bên đã rời ván"', () => {
      const copy = describeResult('white_win', null, true, 8, 'disconnect')
      expect(copy?.reason).toContain('Một bên đã rời ván')
    })

    it('five / null ⇒ giữ lý do 5 quân quen thuộc', () => {
      expect(describeResult('black_win', 'black', true, 9, 'five')?.reason)
        .toContain('5 quân liên tiếp — hai đầu không bị chặn')
      expect(describeResult('black_win', 'black', true, 9, null)?.reason)
        .toContain('5 quân liên tiếp')
    })

    it('resign + người xem thắng ⇒ "Đối thủ đã xin thua"', () => {
      const copy = describeResult('white_win', 'white', true, 7, 'resign')
      expect(copy?.title).toBe('Bạn thắng')
      expect(copy?.reason).toContain('Đối thủ đã xin thua')
      expect(copy?.reason).not.toContain('5 quân')
    })

    it('resign + người xem thua ⇒ "Bạn đã xin thua"', () => {
      const copy = describeResult('white_win', 'black', true, 7, 'resign')
      expect(copy?.title).toBe('Bạn thua')
      expect(copy?.reason).toContain('Bạn đã xin thua')
    })

    it('resign + khán giả ⇒ "Một bên đã xin thua"', () => {
      const copy = describeResult('black_win', null, true, 7, 'resign')
      expect(copy?.tone).toBe('neutral')
      expect(copy?.reason).toContain('Một bên đã xin thua')
    })

    it('timeout + người xem thắng ⇒ "Đối thủ đã hết giờ", không nói 5 quân', () => {
      const copy = describeResult('white_win', 'white', true, 6, 'timeout')
      expect(copy?.tone).toBe('win')
      expect(copy?.title).toBe('Bạn thắng')
      expect(copy?.reason).toContain('Đối thủ đã hết giờ')
      expect(copy?.reason).not.toContain('5 quân')
      expect(copy?.reason).toContain('6 nước')
    })

    it('timeout + người xem thua ⇒ "Bạn đã hết giờ"', () => {
      const copy = describeResult('white_win', 'black', true, 6, 'timeout')
      expect(copy?.tone).toBe('loss')
      expect(copy?.title).toBe('Bạn thua')
      expect(copy?.reason).toContain('Bạn đã hết giờ')
      expect(copy?.reason).not.toContain('5 quân')
    })

    it('timeout + khán giả ⇒ "Một bên đã hết giờ"', () => {
      const copy = describeResult('black_win', null, false, 5, 'timeout')
      expect(copy?.tone).toBe('neutral')
      expect(copy?.reason).toContain('Một bên đã hết giờ')
    })
  })

  describe('resultAnnouncement — bàn cuối KHÔNG đọc "Đến lượt X"', () => {
    it('có kết quả ⇒ đọc đúng kết quả + lý do', () => {
      const copy = describeResult('black_win', 'black', true, 9, 'five')
      expect(resultAnnouncement(copy)).toContain('Bạn thắng')
      expect(resultAnnouncement(copy)).toContain('5 quân liên tiếp')
      expect(resultAnnouncement(copy)).not.toContain('Đến lượt')
    })

    it('không có copy (status lạ / bàn chưa xong) ⇒ câu trung tính', () => {
      expect(resultAnnouncement(null)).toBe('Ván này đã kết thúc.')
    })

    it('ván abandoned + khán giả ⇒ không có "Đối thủ"', () => {
      const copy = describeResult('abandoned', null, true, 1)
      const line = resultAnnouncement(copy)
      expect(line).toContain('Một bên đã rời ván')
      expect(line).not.toContain('Đối thủ')
    })
  })

  describe('resultShareText — không nói dối người nhận link', () => {
    it('người xem THẮNG ⇒ "Mình vừa thắng"', () => {
      const copy = describeResult('black_win', 'black', true, 9, 'five')
      expect(resultShareText(copy)).toContain('Mình vừa thắng')
    })

    it('người xem THUA ⇒ không có "Mình vừa thắng"', () => {
      const copy = describeResult('black_win', 'white', true, 9, 'five')
      expect(resultShareText(copy)).not.toContain('thắng')
    })

    it('khán giả / hòa / null ⇒ câu trung tính, có tên CaroDuo', () => {
      for (const copy of [
        describeResult('black_win', null, true, 9, 'five'),
        describeResult('draw', 'black', true, 225),
        null,
      ]) {
        const text = resultShareText(copy)
        expect(text).not.toContain('Mình vừa thắng')
        expect(text).toContain('CaroDuo')
      }
    })
  })

  it('mọi status đều trả về một trong 4 tone hợp lệ hoặc null', () => {
    for (const status of GAME_STATUSES) {
      const copy = describeResult(status, 'black', true, 5)
      if (copy === null) {
        expect(status).toBe('playing')
      } else {
        expect(['win', 'loss', 'draw', 'neutral']).toContain(copy.tone)
        expect(copy.title.length).toBeGreaterThan(0)
        expect(copy.reason.length).toBeGreaterThan(0)
      }
    }
  })
})

describe('nextFirstPlayer — AC4', () => {
  it('Đen → Trắng', () => {
    expect(nextFirstPlayer('black')).toBe('white')
  })

  it('Trắng → Đen', () => {
    expect(nextFirstPlayer('white')).toBe('black')
  })

  it('đấu lại 2 lần trở về bên ban đầu', () => {
    expect(nextFirstPlayer(nextFirstPlayer('black'))).toBe('black')
  })
})
