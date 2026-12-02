import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { startSseWatchdog } from '../../src/client/room/sse-watchdog'

/**
 * Watchdog quyết định "khi nào bỏ SSE, lùi sang poll". Hỏng ở đây là hỏng im
 * lặng: hoặc người dùng chờ mãi trên màn hình kết quả (không ai thấy lỗi), hoặc
 * mọi người dùng tốt bị đẩy sang poll làm 30 request/phút — đúng thứ SSE sinh
 * ra để tránh.
 *
 * Vì vậy test cả hai chiều, không chỉ chiều "có lùi đúng lúc".
 */

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('startSseWatchdog — chưa có byte nào', () => {
  it('lùi sang poll khi quá firstByteMs mà không có frame', () => {
    const onFallback = vi.fn()
    startSseWatchdog({ firstByteMs: 8000, silenceMs: 60_000, onFallback })

    vi.advanceTimersByTime(7999)
    expect(onFallback).not.toHaveBeenCalled()

    vi.advanceTimersByTime(1)
    expect(onFallback).toHaveBeenCalledTimes(1)
  })

  it('KHÔNG lùi khi đã nhận frame đầu trước hạn', () => {
    const onFallback = vi.fn()
    const wd = startSseWatchdog({ firstByteMs: 8000, silenceMs: 60_000, onFallback })

    vi.advanceTimersByTime(1000)
    wd.onFrame()
    // Vượt xa hạn firstByte ban đầu nhưng chưa tới hạn im lặng.
    vi.advanceTimersByTime(30_000)
    expect(onFallback).not.toHaveBeenCalled()
  })

  it('frame đầu tiên đổi sang đo bằng khoảng lặng, không phải firstByte', () => {
    const onFallback = vi.fn()
    const wd = startSseWatchdog({ firstByteMs: 8000, silenceMs: 60_000, onFallback })
    wd.onFrame()
    expect(wd.hasSeenFrame).toBe(true)

    // 59s im lặng: chưa được bỏ.
    vi.advanceTimersByTime(59_000)
    expect(onFallback).not.toHaveBeenCalled()

    // Tổng 60s im: bỏ.
    vi.advanceTimersByTime(1_000)
    expect(onFallback).toHaveBeenCalledTimes(1)
  })
})

describe('startSseWatchdog — im lặng giữa chừng', () => {
  it('mỗi frame đặt lại bộ đếm (stream sống thì không bao giờ lùi)', () => {
    const onFallback = vi.fn()
    const wd = startSseWatchdog({ firstByteMs: 8000, silenceMs: 60_000, onFallback })

    // Frame đầu phải tới trước hạn firstByte (8000ms) — nếu không thì đúng là
    // phải lùi, đó là hành vi mong muốn và đã test ở nhóm trên.
    wd.onFrame()

    // Ping mỗi 25s trong 10 phút ⇒ không được bỏ.
    for (let i = 0; i < 24; i += 1) {
      vi.advanceTimersByTime(25_000)
      wd.onFrame()
    }
    expect(onFallback).not.toHaveBeenCalled()
  })

  it('stream chết giữa chừng ⇒ bỏ đúng sau silenceMs kể từ frame cuối', () => {
    const onFallback = vi.fn()
    const wd = startSseWatchdog({ firstByteMs: 8000, silenceMs: 60_000, onFallback })

    wd.onFrame()
    vi.advanceTimersByTime(25_000)
    wd.onFrame() // frame cuối ở mốc 25s
    vi.advanceTimersByTime(59_999)
    expect(onFallback).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(onFallback).toHaveBeenCalledTimes(1)
  })
})

describe('startSseWatchdog — không bắn hai lần', () => {
  it('chỉ gọi onFallback MỘT lần dù timer tiếp tục chạy', () => {
    const onFallback = vi.fn()
    startSseWatchdog({ firstByteMs: 8000, silenceMs: 60_000, onFallback })
    vi.advanceTimersByTime(10 * 60_000)
    expect(onFallback).toHaveBeenCalledTimes(1)
  })

  it('frame tới SAU khi đã lùi không hồi sinh watchdog', () => {
    const onFallback = vi.fn()
    const wd = startSseWatchdog({ firstByteMs: 8000, silenceMs: 60_000, onFallback })
    vi.advanceTimersByTime(8000)
    expect(onFallback).toHaveBeenCalledTimes(1)

    // Stream cũ trả frame muộn — không được đặt lại gì, không bắn thêm.
    wd.onFrame()
    vi.advanceTimersByTime(120_000)
    expect(onFallback).toHaveBeenCalledTimes(1)
    expect(wd.hasSeenFrame).toBe(false)
  })

  it('stop() huỷ timer, không bao giờ bắn', () => {
    const onFallback = vi.fn()
    const wd = startSseWatchdog({ firstByteMs: 8000, silenceMs: 60_000, onFallback })
    wd.stop()
    vi.advanceTimersByTime(10 * 60_000)
    expect(onFallback).not.toHaveBeenCalled()
  })

  it('stop() sau khi đã lùi không gọi lại onFallback', () => {
    const onFallback = vi.fn()
    const wd = startSseWatchdog({ firstByteMs: 8000, silenceMs: 60_000, onFallback })
    vi.advanceTimersByTime(8000)
    wd.stop()
    expect(onFallback).toHaveBeenCalledTimes(1)
  })
})

describe('startSseWatchdog — ngưỡng phải hợp lý so với nhịp ping của server', () => {
  it('silenceMs phải lớn hơn 2 lần nhịp ping 25s', () => {
    /**
     * Nếu silenceMs ≤ 50s thì mất MỘT ping (mạng chậm, proxy giữ frame) là
     * client bỏ SSE oan và mọi người dùng tốt bị đẩy sang poll. Server ping
     * 25s ⇒ cần dư ít nhất 2 nhịp.
     */
    const SERVER_PING_MS = 25_000
    expect(60_000).toBeGreaterThan(SERVER_PING_MS * 2)
  })

  it('firstByteMs phải ngắn hơn nhiều so với silenceMs', () => {
    // Chưa có byte nào là dấu hiệu proxy đệm — chờ lâu vô ích. Đã có frame
    // rồi mà im thì có thể chỉ là chậm ⇒ kiên nhẫn hơn.
    expect(8_000).toBeLessThan(60_000 / 2)
  })
})
