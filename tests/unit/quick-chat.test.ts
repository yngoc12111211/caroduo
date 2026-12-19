/**
 * Chat nhanh — dữ liệu dựng sẵn, parser protocol và câu hiển thị theo góc nhìn.
 *
 * Bất biến:
 *   • Chỉ `id` trong danh mục mới qua parser; văn bản tự do KHÔNG được truyền.
 *   • Câu hiển thị nói theo MÀU NGƯỜI XEM: người gửi thấy "Bạn", đối thủ thấy
 *     "Đối thủ", khán giả thấy tên màu ("Đen"/"Trắng").
 *   • id lạ (dữ liệu cũ / giả mạo) ⇒ `null`, không bao giờ hiện chuỗi thô.
 */

import { describe, it, expect } from 'vitest'

import {
  QUICK_CHAT_IDS,
  QUICK_CHAT_MESSAGES,
  isQuickChatId,
  quickChatLine,
  quickChatSenderLabel,
  quickChatText,
} from '../../src/shared/quick-chat'
import { parseClientMessage } from '../../src/server/ws/protocol'

describe('QUICK_CHAT_MESSAGES — danh mục câu', () => {
  it('có 8 câu, id duy nhất, câu ngắn vừa màn 320px', () => {
    expect(QUICK_CHAT_MESSAGES).toHaveLength(8)
    const ids = new Set(QUICK_CHAT_MESSAGES.map((m) => m.id))
    expect(ids.size).toBe(QUICK_CHAT_MESSAGES.length)
    for (const message of QUICK_CHAT_MESSAGES) {
      expect(message.id).toMatch(/^[a-z_]+$/)
      expect(message.text.length).toBeGreaterThan(0)
      expect(message.text.length).toBeLessThanOrEqual(24)
    }
  })

  it('QUICK_CHAT_IDS khớp danh mục', () => {
    expect([...QUICK_CHAT_IDS]).toEqual(QUICK_CHAT_MESSAGES.map((m) => m.id))
  })

  it('isQuickChatId chỉ nhận id có trong danh mục', () => {
    expect(isQuickChatId('nice_move')).toBe(true)
    expect(isQuickChatId('good_game')).toBe(true)
    expect(isQuickChatId('<script>alert(1)</script>')).toBe(false)
    expect(isQuickChatId('')).toBe(false)
    expect(isQuickChatId(null)).toBe(false)
    expect(isQuickChatId(123)).toBe(false)
    expect(isQuickChatId('NICE_MOVE')).toBe(false)
  })

  it('quickChatText trả câu hoặc null', () => {
    expect(quickChatText('hello')).toBe('Chào bạn!')
    expect(quickChatText('khong_co')).toBeNull()
  })
})

describe('câu hiển thị theo góc nhìn người xem', () => {
  it('người gửi thấy "Bạn", đối thủ thấy "Đối thủ"', () => {
    expect(quickChatSenderLabel('black', 'black')).toBe('Bạn')
    expect(quickChatSenderLabel('black', 'white')).toBe('Đối thủ')
    expect(quickChatSenderLabel('white', 'white')).toBe('Bạn')
    expect(quickChatSenderLabel('white', 'black')).toBe('Đối thủ')
  })

  it('khán giả thấy tên màu — không ai là "Bạn" hay "Đối thủ" với họ', () => {
    expect(quickChatSenderLabel('black', null)).toBe('Đen')
    expect(quickChatSenderLabel('white', null)).toBe('Trắng')
  })

  it('quickChatLine ghép nhãn + câu; id lạ ⇒ null', () => {
    expect(quickChatLine('nice_move', 'white', 'black')).toBe('Đối thủ: Nước hay!')
    expect(quickChatLine('nice_move', 'white', 'white')).toBe('Bạn: Nước hay!')
    expect(quickChatLine('nice_move', 'white', null)).toBe('Trắng: Nước hay!')
    expect(quickChatLine('khong_co', 'white', 'black')).toBeNull()
  })
})

describe('protocol — message chat', () => {
  it('id hợp lệ ⇒ message chỉ gồm type + id', () => {
    expect(parseClientMessage('{"type":"chat","id":"nice_move"}')).toEqual({
      ok: true,
      message: { type: 'chat', id: 'nice_move' },
    })
  })

  it('field lạ (text, playerId, code) bị bỏ — không chuyển tiếp văn bản tự do', () => {
    const result = parseClientMessage(
      '{"type":"chat","id":"hello","text":"<img src=x onerror=alert(1)>","playerId":"aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee"}',
    )
    expect(result).toEqual({ ok: true, message: { type: 'chat', id: 'hello' } })
  })

  it.each([
    '{"type":"chat"}',
    '{"type":"chat","id":""}',
    '{"type":"chat","id":"<script>alert(1)</script>"}',
    '{"type":"chat","id":123}',
    '{"type":"chat","id":null}',
    '{"type":"chat","id":["hello"]}',
    '{"type":"chat","text":"hello"}',
  ])('%s ⇒ INVALID_MESSAGE', (raw) => {
    expect(parseClientMessage(raw)).toMatchObject({ ok: false, code: 'INVALID_MESSAGE' })
  })
})
