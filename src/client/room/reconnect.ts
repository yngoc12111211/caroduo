/**
 * Reconnect + resync — story 5-1. HÀM THUẦN, không React/DOM/timer.
 *
 * ── Vì sao tách khỏi component ────────────────────────────────────────────
 * Backoff và máy trạng thái kết nối là logic có thể sai lặng lẽ (dồn dập gọi
 * lại server, hoặc bỏ cuộc quá sớm). Test thuần 1ms, không jsdom, không
 * `vi.useFakeTimers` phức tạp.
 *
 * ── NFR-P7 (< 3s) ─────────────────────────────────────────────────────────
 * `base=250`, jitter full (±50%) ⇒ kỳ vọng 250+500+1000 = 1750ms cho 3 lần thử.
 * `max=4000` chặn trần để người chơi không phải chờ lâu sau khi mạng ổn.
 */

export const RECONNECT_BASE_MS = 250
export const RECONNECT_MAX_MS = 4_000
export const MAX_RECONNECT_ATTEMPTS = 8

export interface BackoffOptions {
  readonly baseMs?: number
  readonly maxMs?: number
}

/**
 * Độ trễ trước lần thử `attempt` (0-based). Full jitter: `d/2 + rnd*d/2`
 * ⇒ luôn ≥ nửa độ trễ danh nghĩa (không thử lại tức thì) và ≤ độ trễ đó.
 */
export function backoffDelay(
  attempt: number,
  random: () => number = Math.random,
  options: BackoffOptions = {},
): number {
  const baseMs = options.baseMs ?? RECONNECT_BASE_MS
  const maxMs = options.maxMs ?? RECONNECT_MAX_MS
  const safeAttempt = Math.max(0, Math.floor(attempt))
  const nominal = Math.min(maxMs, baseMs * 2 ** safeAttempt)
  const half = nominal / 2
  return Math.round(half + random() * half)
}

export type ConnectionPhase = 'connecting' | 'online' | 'reconnecting' | 'offline'

export interface ConnectionState {
  readonly phase: ConnectionPhase
  /** Số lần thử lại liên tiếp đã thất bại. */
  readonly attempt: number
  /** Số nước đã đồng bộ lần cuối — dùng đếm nước bị lỡ khi resync. */
  readonly lastSyncedMoves: number
  /** Câu thông báo "đã đồng bộ lại N nước" sau khi resync; '' khi không có. */
  readonly resyncNotice: string
  /** Đã từng mất kết nối và vừa nối lại — snapshot kế tiếp là resync. */
  readonly awaitingResync: boolean
}

export type ConnectionAction =
  | { readonly type: 'open' }
  | { readonly type: 'closed' }
  | { readonly type: 'snapshot'; readonly moves: number }
  | { readonly type: 'give_up' }
  | { readonly type: 'reset' }

export function createConnectionState(): ConnectionState {
  return {
    phase: 'connecting',
    attempt: 0,
    lastSyncedMoves: 0,
    resyncNotice: '',
    awaitingResync: false,
  }
}

export function connectionReducer(
  state: ConnectionState,
  action: ConnectionAction,
): ConnectionState {
  switch (action.type) {
    case 'open':
      // `attempt > 0` ⇒ đây là lần nối LẠI, snapshot kế tiếp cần báo nước bị lỡ.
      return {
        ...state,
        phase: 'online',
        attempt: 0,
        awaitingResync: state.attempt > 0,
      }
    case 'closed': {
      if (state.attempt + 1 >= MAX_RECONNECT_ATTEMPTS) {
        return { ...state, phase: 'offline', attempt: state.attempt + 1 }
      }
      return { ...state, phase: 'reconnecting', attempt: state.attempt + 1 }
    }
    case 'give_up':
      return { ...state, phase: 'offline' }
    case 'snapshot': {
      // Chỉ báo "nước bị lỡ" khi vừa nối lại sau khi mất kết nối — lần mở
      // trang đầu tiên (awaitingResync = false) không có gì để bù.
      const missed = action.moves - state.lastSyncedMoves
      const resyncNotice = state.awaitingResync && missed > 0
        ? `Đã đồng bộ lại ${missed} nước bị lỡ.`
        : ''
      return {
        ...state,
        lastSyncedMoves: action.moves,
        resyncNotice,
        awaitingResync: false,
      }
    }
    case 'reset':
      return createConnectionState()
  }
}

/** Số nước bị lỡ khi snapshot mới có nhiều hơn lần đồng bộ trước. */
export function missedMoves(previous: number, next: number): number {
  return Math.max(0, next - previous)
}
