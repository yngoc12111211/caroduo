/**
 * Máy trạng thái đặt quân — toán thuần, không React, không timer, không DOM.
 *
 * ── Hợp đồng ──────────────────────────────────────────────────────────────
 * Nhận một sự kiện + mốc thời gian **do bên ngoài truyền vào**, trả state mới
 * và (có thể) một lệnh `place`. Không tự gọi `performance.now()`, không tự
 * `setTimeout`. Vì vậy test được bằng những con số cố định — không cần fake
 * timer, không có hiệu ứng phụ, chạy trong vài micro-giây.
 *
 * ── Hai đường ─────────────────────────────────────────────────────────────
 *   touch  : chạm 1 → preview, chạm 2 cùng ô trong 1,5s → đặt.
 *   mouse/pen : một lần là đặt.
 *
 * Dùng `pointerType` chứ không đoán thiết bị: laptop cảm ứng có cả chuột lẫn
 * touch, điện thoại có thể cắm chuột.
 */

import type { Player } from '../../shared/types'

/** Ngưỡng double-tap. Bằng đúng 1500ms vẫn tính là hợp lệ. */
export const DOUBLE_TAP_MS = 1500

export interface PlacementState {
  /** Ô đang chờ chạm lần hai. `null` = không có gì đang chờ. */
  readonly pending: { readonly row: number; readonly col: number; readonly at: number } | null
  /** Ô đang hiện quân mờ để người chơi thấy mình sắp đi ở đâu. */
  readonly preview: { readonly row: number; readonly col: number } | null
}

export type PointerType = 'mouse' | 'pen' | 'touch'

export type PlacementEvent =
  | {
      readonly type: 'tap'
      /** `null` = chạm ngoài bàn hoặc ô đó đã có quân. */
      readonly cell: { readonly row: number; readonly col: number } | null
      readonly pointerType: PointerType
      /** Mốc thời gian, ms — từ `performance.now()` ở tầng hook. */
      readonly now: number
    }
  | { readonly type: 'expire'; readonly now: number }
  | { readonly type: 'reset' }

export interface PlacementTransition {
  readonly state: PlacementState
  /** Có lệnh đặt quân trong bước này không. */
  readonly place: { readonly row: number; readonly col: number } | null
}

export const INITIAL_PLACEMENT: PlacementState = { pending: null, preview: null }

function sameCell(
  a: { readonly row: number; readonly col: number },
  b: { readonly row: number; readonly col: number },
): boolean {
  return a.row === b.row && a.col === b.col
}

/**
 * Chuyển trạng thái. Hàm thuần — cùng input cho cùng output.
 *
 * `now` âm (đồng hồ chỉnh lùi) được coi như lần chạm mới: không so sánh với
 * mốc cũ. `performance.now()` đơn điệu nên thực tế không xảy ra, nhưng đầu vào
 * của hàm là số do bên ngoài truyền vào nên phải xử lý.
 */
export function placementReducer(
  state: PlacementState,
  event: PlacementEvent,
): PlacementTransition {
  switch (event.type) {
    case 'reset':
      return { state: INITIAL_PLACEMENT, place: null }

    case 'expire': {
      const pending = state.pending
      if (!pending) return { state, place: null }

      // `<=` : đúng 1500ms vẫn hợp lệ. Xoá CẢ pending lẫn preview — nếu chỉ
      // xoá pending thì quân mờ vẫn hiện, người chơi chạm vào và không hiểu
      // tại sao không đặt (D3).
      if (event.now - pending.at <= DOUBLE_TAP_MS) return { state, place: null }
      return { state: INITIAL_PLACEMENT, place: null }
    }

    case 'tap': {
      const { cell, pointerType, now } = event

      // Ngoài bàn hoặc ô đã có quân ⇒ bỏ qua HOÀN TOÀN: không dời preview
      // đang có, không huỷ chờ (D5).
      if (cell === null) return { state, place: null }

      if (pointerType !== 'touch') {
        // Chuột / bút: một lần là đặt.
        return { state: INITIAL_PLACEMENT, place: cell }
      }

      const pending = state.pending

      if (pending && sameCell(pending, cell)) {
        const elapsed = now - pending.at
        if (elapsed >= 0 && elapsed <= DOUBLE_TAP_MS) {
          return { state: INITIAL_PLACEMENT, place: cell }
        }
        // Quá ngưỡng nhưng vẫn cùng ô: coi như lần chạm MỚI, bắt đầu đếm lại.
        return {
          state: { pending: { ...cell, at: now }, preview: cell },
          place: null,
        }
      }

      // Chạm ô khác (hoặc chưa có chờ): dời preview, khởi động lại bộ đếm (D4).
      return {
        state: { pending: { ...cell, at: now }, preview: cell },
        place: null,
      }
    }
  }
}

/** Có cần đặt lại timer 1,5s sau bước chuyển này không. */
export function needsRearm(transition: PlacementTransition): boolean {
  return transition.state.pending !== null
}
