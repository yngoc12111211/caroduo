/**
 * POST /api/rooms/[code]/hint — status code phải KHỚP với các route ads khác.
 *
 * ── Lỗi (sửa 2026-12-08) ────────────────────────────────────────────────────
 * Route này map MỌI lỗi của `HintResult` sang 409, kể cả `not_a_player`. Trong
 * khi `/api/ads/session`, `/api/ads/reward` và `/api/rooms/[code]/rematch` đều
 * trả 403 cho CÙNG khái niệm "bạn không phải người chơi trong ván này".
 *
 * Hai status khác nhau cho cùng một sự thật là lỗi hợp đồng: client (và log)
 * không phân biệt được "bạn không có quyền" với "trạng thái ván không phù hợp".
 * `not_a_player` là lỗi QUYỀN, nên phải 403.
 *
 * 404 `not_found` và 409 `not_finished`/`no_move`/`corrupt_log` giữ nguyên —
 * chúng nói về trạng thái VÁN, không phải về người gọi.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'

const adsProviderFromEnv = vi.fn()
const hintForFinishedGame = vi.fn()
const consumeReward = vi.fn()

vi.mock('../../src/server/ads/config', () => ({
  adsProviderFromEnv: (...args: unknown[]) => adsProviderFromEnv(...args),
}))
vi.mock('../../src/server/db/pool', () => ({ getDb: () => ({ marker: 'mock-db' }) }))
vi.mock('../../src/server/repo/ad-hints', () => ({
  hintForFinishedGame: (...args: unknown[]) => hintForFinishedGame(...args),
}))
vi.mock('../../src/server/repo/ad-rewards', () => ({
  consumeReward: (...args: unknown[]) => consumeReward(...args),
}))

import { POST } from '../../src/app/api/rooms/[code]/hint/route'

const PLAYER = '8f14e45f-ea1b-4c3d-9f2a-1b6c4d8e0a11'
const CODE = '123456'

function request(body: unknown = { token: 'tok' }, code = CODE) {
  return new NextRequest(new URL(`/api/rooms/${code}/hint`, 'https://caroduo.com'), {
    method: 'POST',
    headers: { 'x-caroduo-player': PLAYER, 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
}

const context = (code = CODE) => ({ params: Promise.resolve({ code }) })

beforeEach(() => {
  vi.clearAllMocks()
  adsProviderFromEnv.mockReturnValue('demo')
  consumeReward.mockResolvedValue(true)
})

describe('POST /hint — phân loại status', () => {
  it('ads tắt ⇒ 403 ads_disabled', async () => {
    adsProviderFromEnv.mockReturnValue('none')
    const res = await POST(request(), context())
    expect(res.status).toBe(403)
    expect(((await res.json()) as { error: string }).error).toBe('ads_disabled')
  })

  it('không phải người chơi ⇒ 403 (KHÔNG phải 409)', async () => {
    hintForFinishedGame.mockResolvedValue({
      gameId: 'g1',
      result: { ok: false, error: 'not_a_player' },
    })
    const res = await POST(request(), context())
    expect(res.status).toBe(403)
    expect(((await res.json()) as { error: string }).error).toBe('not_a_player')
    // Không tiêu token của người khác.
    expect(consumeReward).not.toHaveBeenCalled()
  })

  it('ván chưa kết thúc ⇒ 409', async () => {
    hintForFinishedGame.mockResolvedValue({
      gameId: 'g1',
      result: { ok: false, error: 'not_finished' },
    })
    const res = await POST(request(), context())
    expect(res.status).toBe(409)
  })

  it('log hỏng ⇒ 409', async () => {
    hintForFinishedGame.mockResolvedValue({
      gameId: 'g1',
      result: { ok: false, error: 'corrupt_log' },
    })
    const res = await POST(request(), context())
    expect(res.status).toBe(409)
  })

  it('không có nước để gợi ý ⇒ 409', async () => {
    hintForFinishedGame.mockResolvedValue({
      gameId: 'g1',
      result: { ok: false, error: 'no_move' },
    })
    const res = await POST(request(), context())
    expect(res.status).toBe(409)
  })

  it('mã phòng không tồn tại ⇒ 404', async () => {
    hintForFinishedGame.mockResolvedValue(null)
    const res = await POST(request(), context())
    expect(res.status).toBe(404)
  })

  it('ok ⇒ 200 + hint, tiêu token đúng gameId', async () => {
    hintForFinishedGame.mockResolvedValue({
      gameId: 'g1',
      result: { ok: true, hint: { col: 'H', row: 8, notation: 'H08' } },
    })
    const res = await POST(request(), context())
    expect(res.status).toBe(200)
    expect(((await res.json()) as { hint: { notation: string } }).hint.notation).toBe('H08')
    expect(consumeReward).toHaveBeenCalledWith(expect.anything(), PLAYER, 'tok', 'g1')
  })
})
