/**
 * P0 "Chơi ngay" — state machine của launcher socket.
 *
 * Điểm cần bảo vệ KHÔNG phải là HTML, mà là: socket sau `matched` phải được
 * GIỮ LẠI cho LiveRoom. Nếu launcher đóng socket, gateway markDisconnected ⇒
 * đối thủ thấy banner "mất kết nối" dù người chơi vừa vào phòng.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

type Handler = (...args: unknown[]) => void

class FakeSocket {
  static OPEN = 1
  static instances: FakeSocket[] = []
  readonly sent: string[] = []
  readyState = 0
  closed = false
  private readonly listeners = new Map<string, Set<Handler>>()

  constructor(_url: string) {
    FakeSocket.instances.push(this)
  }

  addEventListener(type: string, handler: Handler, _options?: unknown): void {
    const set = this.listeners.get(type) ?? new Set<Handler>()
    set.add(handler)
    this.listeners.set(type, set)
  }

  removeEventListener(type: string, handler: Handler): void {
    this.listeners.get(type)?.delete(handler)
  }

  emit(type: string, ...args: unknown[]): void {
    for (const handler of [...(this.listeners.get(type) ?? [])]) handler(...args)
  }

  send(payload: string): void {
    /**
     * Browser THẬT ném `InvalidStateError` khi `send()` lúc CONNECTING (còn
     * CLOSING/CLOSED thì lặng lẽ bỏ qua). Fake cũ nhận mọi lúc nên che mất lỗi
     * "socket chưa mở ⇒ send ném ⇒ nuốt luôn reject" (xem quick-play.ts).
     */
    if (this.readyState === 0) {
      throw new Error("InvalidStateError: Failed to execute 'send' on 'WebSocket': Still in CONNECTING state.")
    }
    this.sent.push(payload)
  }

  close(): void {
    this.closed = true
    this.readyState = 3
    this.emit('close')
  }

  open(): void {
    this.readyState = FakeSocket.OPEN
    this.emit('open')
  }

  message(payload: unknown): void {
    this.emit('message', { data: JSON.stringify(payload) } as MessageEvent<string>)
  }

  listenerCount(type: string): number {
    return this.listeners.get(type)?.size ?? 0
  }
}

type QuickPlayModule = typeof import('../../src/client/room/quick-play')

let qp: QuickPlayModule

beforeEach(async () => {
  vi.resetModules()
  FakeSocket.instances = []
  vi.stubGlobal('WebSocket', FakeSocket)
  vi.stubGlobal('window', { location: { protocol: 'http:' } })
  qp = await import('../../src/client/room/quick-play')
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('quickPlay', () => {
  it('play_ai: gửi đúng message, matched ⇒ resolve + GIỮ socket cho LiveRoom', async () => {
    const promise = qp.quickPlay('ai')
    const socket = FakeSocket.instances[0]
    expect(socket).toBeDefined()
    socket?.open()
    expect(JSON.parse(socket?.sent[0] ?? '{}')).toEqual({
      type: 'play_ai', ruleSet: 'vn', boardSize: 15,
    })

    socket?.message({ type: 'matched', code: '123456', color: 'black' })
    await expect(promise).resolves.toEqual({ code: '123456', color: 'black' })
    expect(socket?.closed).toBe(false)
    // Listener của launcher đã gỡ — LiveRoom sẽ gán onmessage riêng.
    expect(socket?.listenerCount('message')).toBe(0)
    expect(qp.takeQuickPlaySocket('123456')).toBe(socket)
    // Chỉ trả 1 lần.
    expect(qp.takeQuickPlaySocket('123456')).toBeNull()
  })

  it('match: gửi đúng message, matched màu trắng', async () => {
    const promise = qp.quickPlay('match')
    const socket = FakeSocket.instances[0]
    socket?.open()
    expect(JSON.parse(socket?.sent[0] ?? '{}')).toEqual({
      type: 'match', ruleSet: 'vn', boardSize: 15,
    })
    socket?.message({ type: 'matched', code: '654321', color: 'white' })
    await expect(promise).resolves.toEqual({ code: '654321', color: 'white' })
    expect(qp.takeQuickPlaySocket('654321')).toBe(socket)
  })

  it('takeQuickPlaySocket KHÔNG trả socket cho mã khác', async () => {
    const promise = qp.quickPlay('ai')
    const socket = FakeSocket.instances[0]
    socket?.open()
    socket?.message({ type: 'matched', code: '111111', color: 'black' })
    await promise
    expect(qp.takeQuickPlaySocket('222222')).toBeNull()
    // Vẫn giữ cho đúng mã — cancelQuickPlay mới là nơi đóng.
    expect(qp.takeQuickPlaySocket('111111')).toBe(socket)
  })

  it('server error ⇒ reject + đóng socket, KHÔNG handoff', async () => {
    const promise = qp.quickPlay('ai')
    const socket = FakeSocket.instances[0]
    socket?.open()
    socket?.message({ type: 'error', code: 'INVALID_MESSAGE', message: 'Thử lại nhé.' })
    await expect(promise).rejects.toThrow('Thử lại nhé.')
    expect(socket?.closed).toBe(true)
    expect(qp.takeQuickPlaySocket('123456')).toBeNull()
  })

  it('mất kết nối trước matched ⇒ reject', async () => {
    const promise = qp.quickPlay('match')
    const socket = FakeSocket.instances[0]
    socket?.open()
    socket?.close()
    await expect(promise).rejects.toThrow('Mất kết nối')
  })

  it('bấm nút khác ⇒ hủy phiên trước (socket cũ đóng)', async () => {
    const first = qp.quickPlay('match')
    const socketA = FakeSocket.instances[0]
    socketA?.open()
    const second = qp.quickPlay('ai')
    // reject xảy ra ngay trong lúc gọi quickPlay thứ 2 — phải đợi ngay để
    // Vitest không báo unhandled rejection.
    await expect(first).rejects.toThrow('Đã hủy')
    const socketB = FakeSocket.instances[1]
    socketB?.open()
    socketB?.message({ type: 'matched', code: '333333', color: 'black' })
    await expect(second).resolves.toEqual({ code: '333333', color: 'black' })
    expect(socketA?.closed).toBe(true)
    expect(socketB?.closed).toBe(false)
  })

  it('cancelQuickPlay đóng CẢ socket đã matched chưa ai lấy', async () => {
    const promise = qp.quickPlay('ai')
    const socket = FakeSocket.instances[0]
    socket?.open()
    socket?.message({ type: 'matched', code: '444444', color: 'black' })
    await promise
    qp.cancelQuickPlay()
    expect(socket?.closed).toBe(true)
    expect(qp.takeQuickPlaySocket('444444')).toBeNull()
  })

  /**
   * ── LỖI 4 (sửa 2026-12-02) ───────────────────────────────────────────────
   * Server bắn `match_timeout` ở 15s (F-10 AC3) rồi GỠ người chơi khỏi queue.
   * Launcher trên trang chủ chỉ xử lý `matched` và `error`, nên `match_timeout`
   * bị bỏ qua ⇒ nó chờ tiếp tới timer riêng 20s mới reject.
   *
   * Hai hệ quả, cả hai đều người dùng thấy:
   *  1. Chờ thêm 5s vô ích, trong khi server đã nói rõ là hết người.
   *  2. Mất lựa chọn "Tiếp tục chờ" mà F-10 AC3 yêu cầu — người chơi chỉ nhận
   *     một câu lỗi, phải tự bấm lại từ đầu.
   *
   * Đây là đường vào chính (nút "Ghép người thật" trên trang chủ), nên với 200
   * người chơi thì đây là lỗ ai cũng gặp.
   */
  it('server match_timeout ⇒ reject NGAY (không chờ timer 20s)', async () => {
    vi.useFakeTimers()
    const promise = qp.quickPlay('match')
    const socket = FakeSocket.instances[0]
    socket?.open()
    socket?.message({ type: 'match_timeout' })

    await expect(promise).rejects.toBeInstanceOf(qp.MatchTimeoutError)
    // Không đợi timer nào cả — promise đã settle ngay.
    expect(socket?.closed).toBe(true)
    // Server đã gỡ khỏi queue rồi, không được gửi match_cancel thừa.
    expect(socket?.sent.some((raw) => JSON.parse(raw).type === 'match_cancel')).toBe(false)
    vi.useRealTimers()
  })

  /**
   * ── Timer 20s không cứu được đúng lúc cần nhất (sửa 2026-12-13) ───────────
   * Timer trong launcher là đường thoát cuối khi server im lặng. Nó chỉ hữu
   * ích khi socket CHƯA mở (proxy không nâng cấp `/ws`, `ws` container chết,
   * tường lửa chặn): browser ném `InvalidStateError` ở `send()` lúc CONNECTING,
   * exception đó nuốt luôn `reject()` ⇒ nút kẹt "Đang tìm đối thủ…" vĩnh viễn,
   * đã thấy thật trong trình duyệt.
   */
  it('socket kẹt CONNECTING ⇒ timer 20s vẫn reject + đóng, KHÔNG ném', async () => {
    vi.useFakeTimers()
    const promise = qp.quickPlay('match')
    // Cố tình KHÔNG gọi socket.open(): giống proxy không nâng cấp được.
    const socket = FakeSocket.instances[0]
    const assertion = expect(promise).rejects.toThrow('Không tìm thấy đối thủ')
    // Trước khi sửa: ném ra khỏi callback ⇒ `assertion` treo tới timeout test.
    vi.advanceTimersByTime(20_000)
    await assertion
    expect(socket?.closed).toBe(true)
    expect(socket?.sent).toEqual([])
    vi.useRealTimers()
  })

  it('MatchTimeoutError phân biệt được với lỗi mất kết nối', async () => {
    const promise = qp.quickPlay('match')
    const socket = FakeSocket.instances[0]
    socket?.open()
    socket?.message({ type: 'match_timeout' })
    await expect(promise).rejects.toBeInstanceOf(qp.MatchTimeoutError)
  })

  /**
   * ── Rò rỉ socket khi handoff thất bại (sửa 2026-12-08) ────────────────────
   * `matched` tới ⇒ handoff. Nếu LiveRoom gọi `takeQuickPlaySocket` lúc socket
   * đã CLOSING/CLOSED (mạng rớt đúng lúc chuyển trang), bản cũ xoá `handedOff`
   * rồi trả `null` mà không `close()`. Không ai còn giữ tham chiếu ⇒ socket chỉ
   * chết khi server idle-timeout 5 phút. Test khoá: socket chết phải được đóng.
   */
  it('takeQuickPlaySocket gặp socket đã đóng ⇒ trả null VÀ đóng nốt', async () => {
    const promise = qp.quickPlay('ai')
    const socket = FakeSocket.instances[0]
    socket?.open()
    socket?.message({ type: 'matched', code: '555555', color: 'black' })
    await promise

    // Giả lập mạng rớt SAU matched nhưng TRƯỚC khi LiveRoom lấy socket.
    // readyState ≠ OPEN mà không phát 'close' — đúng kiểu đứt ngầm.
    if (socket !== undefined) socket.readyState = 2 // CLOSING
    let closed = false
    if (socket !== undefined) {
      const originalClose = socket.close.bind(socket)
      socket.close = () => {
        closed = true
        originalClose()
      }
    }

    expect(qp.takeQuickPlaySocket('555555')).toBeNull()
    expect(closed).toBe(true)
    expect(socket?.closed).toBe(true)
  })
})
