/**
 * Health probe — story 7-6 D3. SELECT-only, I3.
 *
 * ── Vì sao phải query DB, không chỉ trả 200 ───────────────────────────────
 * App sống mà DB chết thì người chơi vẫn không tạo được phòng, không đi được
 * nước. Một `/health` chỉ `return 200` sẽ báo "ok" đúng lúc hệ thống hỏng nặng
 * nhất, và UptimeRobot không bao giờ bắn cảnh báo.
 *
 * Dùng `SELECT 1` thay vì đếm bảng: probe phải rẻ, chạy mỗi phút, và không
 * được phụ thuộc schema (migration đang chạy dở vẫn phải phân biệt được
 * "DB sống" với "DB chết").
 */

import type { Db } from '../db/types'

export type DbHealth = 'ok' | 'error'

export async function dbHealthy(db: Db): Promise<DbHealth> {
  try {
    await db.query('SELECT 1')
    return 'ok'
  } catch {
    return 'error'
  }
}
