/**
 * Khoá bất biến: MỌI mã lỗi tới được client phải có câu tiếng Việt RIÊNG.
 *
 * ── Lỗi bắt được 2026-12-10 ────────────────────────────────────────────────
 * `LiveRoom` và `CorrespondenceRoom` đẩy MỌI `code` server gửi vào `noticeFor`.
 * Nhưng `noticeFor` chỉ có nhánh cho 6 mã của `MoveError`. Mọi mã khác rơi vào
 * câu cuối: "Không ghi được nước. Thử lại."
 *
 * Hai hệ quả thật:
 *   - `ROOM_NOT_FOUND`: vào phòng đã hết hạn ⇒ màn hình bảo "Không ghi được
 *     nước" (dù người chơi chưa đi nước nào) và khuyên "Thử lại" — thử lại
 *     mãi cũng không thành công.
 *   - `wrong_mode`: REST `/moves` gọi vào phòng realtime ⇒ cùng câu đó.
 *
 * Câu "Thử lại." chỉ đúng khi thao tác CÓ THỂ thành công ở lần sau.
 *
 * ── Vì sao test quét SOURCE thay vì liệt kê tay ───────────────────────────
 * Danh sách viết tay là đúng cái đã sai: `ErrorCode` được thêm mã mới
 * (`PLAYER_DELETED`) mà không ai nhớ thêm nhánh hiển thị. Quét union type
 * trong `protocol.ts` + literal `error:` trong 2 route đổ vào `noticeFor` thì
 * mã THÊM SAU tự động bị bắt.
 */

import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { noticeFor } from '../../src/client/room/optimistic-board'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')

/** Câu cuối của `noticeFor` — chỉ dành cho mã KHÔNG xác định. */
const GENERIC = 'Không ghi được nước. Thử lại.'

function read(relative: string): string {
  return readFileSync(path.join(repoRoot, relative), 'utf8')
}

/**
 * Trích các literal trong union `ErrorCode` của `protocol.ts`.
 *
 * Cắt từ `export type ErrorCode =` tới `MoveErrorCode` (nhánh cuối) là đủ:
 * các mã của `MoveErrorCode` được khai riêng ở `repo/moves.ts`.
 */
function errorCodesFromProtocol(): string[] {
  const source = read('src/server/ws/protocol.ts')
  const start = source.indexOf('export type ErrorCode =')
  expect(start).toBeGreaterThan(-1)
  const end = source.indexOf('MoveErrorCode', start)
  expect(end).toBeGreaterThan(start)
  const block = source.slice(start, end)
  return [...block.matchAll(/'([A-Z][A-Z0-9_]+)'/g)].map((m) => m[1] as string)
}

/** Trích `ErrorCode` của `repo/moves.ts` (nhánh `MoveErrorCode`). */
function errorCodesFromMoves(): string[] {
  const source = read('src/server/repo/moves.ts')
  const start = source.indexOf('export type MoveErrorCode =')
  expect(start).toBeGreaterThan(-1)
  const end = source.indexOf('\n\n', start)
  const block = source.slice(start, end)
  return [...block.matchAll(/'([A-Z][A-Z0-9_]+)'/g)].map((m) => m[1] as string)
}

/**
 * Mã lỗi REST của các route CÓ đổ vào `noticeFor`:
 *   - `moves` — `CorrespondenceRoom` gửi `body.error` vào `dispatch({type:'reject'})`
 *   - `state` — cùng đường (poll lỗi ⇒ reject)
 *   - `resign` — cùng đường (xin thua thất bại ⇒ reject)
 *
 * Các route khác (seat/rematch/hint/ads) hiển thị `body.message` riêng, không
 * đi qua `noticeFor` — nên không nằm trong phạm vi test này.
 */
function restCodesThatReachNotice(): string[] {
  const files = [
    'src/app/api/rooms/[code]/moves/route.ts',
    'src/app/api/rooms/[code]/state/route.ts',
    'src/app/api/rooms/[code]/resign/route.ts',
  ]
  const codes = new Set<string>()
  for (const file of files) {
    for (const match of read(file).matchAll(/error:\s*'([a-z][a-z0-9_]*)'/g)) {
      codes.add(match[1] as string)
    }
  }
  return [...codes].sort()
}

describe('noticeFor — mọi mã lỗi client nhận được đều có câu riêng', () => {
  const wsCodes = errorCodesFromProtocol()
  const moveCodes = errorCodesFromMoves()
  const restCodes = restCodesThatReachNotice()

  it('trích được mã thật (test không xanh rỗng)', () => {
    // Chặn trường hợp regex hỏng ⇒ mảng rỗng ⇒ vòng lặp dưới luôn pass.
    expect(wsCodes.length).toBeGreaterThanOrEqual(8)
    expect(moveCodes.length).toBeGreaterThanOrEqual(6)
    expect(restCodes.length).toBeGreaterThanOrEqual(5)
    expect(wsCodes).toContain('ROOM_NOT_FOUND')
    expect(restCodes).toContain('wrong_mode')
  })

  it.each([...new Set([...errorCodesFromProtocol(), ...errorCodesFromMoves()])])(
    'WebSocket %s ⇒ có câu riêng, không rơi vào câu generic',
    (code) => {
      const notice = noticeFor(code)
      expect(notice).not.toBe(GENERIC)
      expect(notice.length).toBeGreaterThan(0)
      expect(notice).not.toContain('undefined')
    },
  )

  it.each(restCodesThatReachNotice())(
    'REST %s ⇒ có câu riêng, không rơi vào câu generic',
    (code) => {
      const notice = noticeFor(code)
      expect(notice).not.toBe(GENERIC)
      expect(notice.length).toBeGreaterThan(0)
    },
  )

  it('mã hoàn toàn lạ ⇒ vẫn có câu an toàn (không throw, không rỗng)', () => {
    expect(noticeFor('SOMETHING_NOBODY_DEFINED')).toBe(GENERIC)
  })

  it('câu "Thử lại" chỉ xuất hiện ở nhóm thao tác có thể thành công lại', () => {
    // `ROOM_NOT_FOUND` / `wrong_mode` KHÔNG được khuyên thử lại: cả hai đòi
    // người chơi đổi hành động (tạo phòng mới / tải lại trang), không phải bấm lại.
    expect(noticeFor('ROOM_NOT_FOUND')).not.toContain('Thử lại')
    expect(noticeFor('wrong_mode')).not.toContain('Thử lại')
    expect(noticeFor('view_unavailable')).not.toContain('Thử lại')
  })

  it('không câu nào lộ UUID hay mã nội bộ thô', () => {
    const all = [...new Set([...wsCodes, ...moveCodes, ...restCodes])]
    for (const code of all) {
      const notice = noticeFor(code)
      expect(notice).not.toMatch(/[0-9a-f]{8}-[0-9a-f]{4}-/)
      // Mã snake_case không được xuất hiện nguyên văn trong câu cho người chơi.
      expect(notice).not.toContain(code)
    }
  })
})
