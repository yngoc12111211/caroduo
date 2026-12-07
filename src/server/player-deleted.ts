/**
 * Người chơi đã "Xóa dữ liệu của tôi" mà vẫn dùng lại cookie cũ.
 *
 * ── Vì sao phải NÉM thay vì lặng lẽ bỏ qua (sửa 2026-12-07) ────────────────
 * Cookie là HMAC stateless: chữ ký không mang thông tin "đã xoá", nên mọi
 * request sau khi anonymize vẫn qua được middleware với ĐÚNG playerId cũ.
 * Bản cũ chỉ chặn `deleted_at` ở vài chỗ (`issueReward`, `solveForDay`), còn
 * `setDisplayName`, `createRoom`, `joinRoomSeat`, `createAiGame`,
 * `createMatchRoom` thì gọi `ensurePlayer` rồi ghi tiếp.
 *
 * Đo trên DB production: người chơi bấm "Xóa dữ liệu của tôi", rồi PATCH
 * `/api/player/name` — `players.deleted_at` ĐÃ set nhưng `display_name` được
 * ghi lại thành "SauKhiXoa". Đúng thứ F-13 AC5/NFR-S6 hứa là đã xoá.
 *
 * Ném ở đây biến "quên kiểm" thành lỗi ồn ào thay vì ghi dữ liệu cá nhân trở
 * lại. Caller nào chưa xử lý sẽ 500 — vẫn fail-closed, không âm thầm ghi.
 */

import { NextResponse } from 'next/server'

import { PlayerDeletedError } from './repo/players'
import { EXPIRED_COOKIE } from './session'

export function isPlayerDeleted(err: unknown): err is PlayerDeletedError {
  return err instanceof PlayerDeletedError
}

/**
 * 401 + XOÁ cookie. Lần điều hướng kế tiếp middleware thấy không có cookie ⇒
 * sinh ID mới. Nhờ vậy người chơi không bị kẹt vĩnh viễn với một mã đã chết,
 * và không có dữ liệu cá nhân nào được ghi lại dưới mã cũ.
 */
export function playerDeletedResponse(): NextResponse {
  const response = NextResponse.json(
    {
      error: 'player_deleted',
      note: 'Mã ẩn danh này đã được xoá. Tải lại trang để nhận mã mới.',
    },
    { status: 401 },
  )
  response.headers.set('set-cookie', EXPIRED_COOKIE)
  return response
}
