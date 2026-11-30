/**
 * NFR-O4 — job đếm WCM mỗi giờ.
 *
 * ── Thiết kế: RECOMPUTE, KHÔNG cộng dồn ────────────────────────────────────
 * Gateway gọi `recordWcm` ngay khi ván kết thúc (real-time). Job này không
 * cộng thêm — nó **tính lại `wcm_daily` từ bảng `games`** (nguồn sự thật)
 * trong cửa sổ nhìn lại. Vì vậy:
 *   - chạy lại nhiều lần ⇒ kết quả giống hệt (idempotent), không nhân đôi;
 *   - sửa được trường hợp gateway crash giữa lúc kết thúc ván và lúc ghi WCM;
 *   - vẫn dùng chung `AI_EXCLUDED` ⇒ ván AI KHÔNG vào WCM (F-11 AC2).
 *
 * Chỉ recompute các ngày TRONG cửa sổ. Ngày cũ hơn cửa sổ không bị đụng tới.
 *
 * I3: SQL chỉ ở `server/repo/`. Không import từ client/core.
 */

import type { Db } from '../db/types'
import { AI_EXCLUDED } from './stats'
import { utcDay } from './wcm'

/** Mặc định 14 ngày — đủ để sửa cả tuần trước (NFR-O5 so sánh 7+7 ngày). */
export const DEFAULT_LOOKBACK_DAYS = 14

export interface WcmBackfillResult {
  /** Số ngày có ít nhất 1 ván trong cửa sổ. */
  readonly days: number
  /** Tổng số ván PvP đã kết thúc trong cửa sổ. */
  readonly matches: number
  /** Ngày sớm nhất trong cửa sổ (UTC, `YYYY-MM-DD`). */
  readonly from: string
  /** Ngày muộn nhất trong cửa sổ (UTC). */
  readonly to: string
}

/**
 * Tính lại `wcm_daily` cho các ngày [now-lookback+1 … now] theo UTC.
 * Dùng UPSERT để idempotent. Trả tổng hợp để cron/log kiểm chứng được.
 */
export async function recomputeWcm(
  db: Db,
  now: Date = new Date(),
  lookbackDays: number = DEFAULT_LOOKBACK_DAYS,
): Promise<WcmBackfillResult> {
  if (!Number.isInteger(lookbackDays) || lookbackDays < 1) {
    throw new RangeError('lookbackDays phải là số nguyên >= 1')
  }

  const fromDate = new Date(now.getTime() - (lookbackDays - 1) * 86_400_000)
  const from = utcDay(fromDate)
  const to = utcDay(now)

  // Một transaction duy nhất: đọc + xoá + ghi. Nếu job chết giữa chừng ⇒
  // rollback, lần chạy sau vẫn recompute lại đúng (idempotent). Không có cửa
  // sổ ngắn "/metrics thấy wcm_daily rỗng" trong lúc đang ghi.
  return db.transaction(async (tx) => {
    const { rows } = await tx.query<{ day: string; matches: number }>(
      `SELECT to_char(ended_at AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS day,
              count(*)::int AS matches
         FROM games
        WHERE ${AI_EXCLUDED}
          AND status IN ('black_win', 'white_win', 'draw')
          AND ended_at IS NOT NULL
          AND ended_at >= ($1::date AT TIME ZONE 'UTC')
          AND ended_at <  (($2::date + 1) AT TIME ZONE 'UTC')
        GROUP BY 1`,
      [from, to],
    )

    // Xoá các ngày TRONG CỬA SỔ trước khi ghi — nếu không, một ngày từng có
    // ván rồi bị xoá/đổi status sẽ giữ số cũ (không còn phản ánh games).
    await tx.query('DELETE FROM wcm_daily WHERE day BETWEEN $1 AND $2', [from, to])

    for (const row of rows) {
      await tx.query(
        `INSERT INTO wcm_daily (day, matches) VALUES ($1, $2)
         ON CONFLICT (day) DO UPDATE SET matches = EXCLUDED.matches`,
        [row.day, row.matches],
      )
    }

    return {
      days: rows.length,
      matches: rows.reduce((sum, row) => sum + row.matches, 0),
      from,
      to,
    }
  })
}
