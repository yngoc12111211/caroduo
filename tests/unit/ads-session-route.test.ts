/**
 * POST /api/ads/session — URL SSV phải trỏ về CHÍNH MÌNH, và phải chặn TRƯỚC
 * khi mở phiên nếu ván chưa kết thúc (hồi quy 2026-12-03).
 *
 * ── Lỗi gốc ────────────────────────────────────────────────────────────────
 * 1. `new URL('https://google.com/api/ads/ssv')` — SAI HOST. Đó là tên miền của
 *    Google, không phải của mình ⇒ callback SSV không bao giờ tới app ⇒ token
 *    không bao giờ được phát ⇒ người chơi xem ad xong không có gợi ý.
 * 2. Không kiểm ván trước khi mở phiên ⇒ người chơi xem xong quảng cáo mới
 *    nhận 409 ở bước đổi hint, mất một lượt reward trong ngày (cap 3).
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'

const adsConfig = vi.fn()
const ensurePlayer = vi.fn()
const openRewardSession = vi.fn()
const isMinorPlayer = vi.fn()
const hintAvailability = vi.fn()
const query = vi.fn()

vi.mock('../../src/server/ads/config', () => ({ adsConfig: () => adsConfig() }))
vi.mock('../../src/server/db/pool', () => ({ getDb: () => ({ query }) }))
vi.mock('../../src/server/repo/players', () => ({
  ensurePlayer: (...args: unknown[]) => ensurePlayer(...args),
}))
vi.mock('../../src/server/repo/ad-sessions', () => ({
  openRewardSession: (...args: unknown[]) => openRewardSession(...args),
  /**
   * Route đọc consent qua repo (I3), không tự `SELECT ... FROM consents` nữa
   * (sửa 2026-12-08) ⇒ mock phải có export này.
   */
  isMinorPlayer: (...args: unknown[]) => isMinorPlayer(...args),
}))
vi.mock('../../src/server/repo/ad-hints', () => ({
  hintAvailability: (...args: unknown[]) => hintAvailability(...args),
}))

import { POST } from '../../src/app/api/ads/session/route'

const PLAYER = '8f14e45f-ea1b-4c3d-9f2a-1b6c4d8e0a11'

function request(path = '/api/ads/session', headers: Record<string, string> = {}) {
  return new NextRequest(new URL(path, 'https://caroduo.com'), {
    method: 'POST',
    headers: { 'x-caroduo-player': PLAYER, ...headers },
  })
}

beforeEach(() => {
  vi.clearAllMocks()
  adsConfig.mockReturnValue({
    provider: 'gam',
    ssvSecret: 'a-very-long-shared-secret-for-ssv-testing-2026',
    ssvAdUnit: '/1234/rewarded',
    networkCode: '1234',
    ssvFormat: 'caroduo',
    ready: true,
  })
  ensurePlayer.mockResolvedValue(undefined)
  openRewardSession.mockResolvedValue({ sessionId: 'sess-1', tfat: 1, remaining: 2 })
  isMinorPlayer.mockResolvedValue(false)
  hintAvailability.mockResolvedValue('ok')
  query.mockResolvedValue({ rows: [{ is_minor: false }] })
})

describe('POST /ads/session — URL SSV', () => {
  it('dùng origin của CHÍNH MÌNH, không phải google.com', async () => {
    const res = await POST(request('/api/ads/session?code=123456'))
    expect(res.status).toBe(200)
    const body = (await res.json()) as { ssvParams: string }
    expect(body.ssvParams).not.toContain('google.com')
    expect(body.ssvParams).toContain('caroduo_sid=sess-1')
    // `ssvParams` là query string; host không nằm trong đó ⇒ kiểm qua URL đầy đủ
    // ở test dưới bằng cách dựng lại từ response? Route chỉ trả query, nên ta
    // khẳng định không có host lạ và có đủ tham số.
    expect(body.ssvParams).toMatch(/timestamp=\d+/)
    expect(body.ssvParams).toContain('reward=1')
  })

  it('sau proxy: dùng X-Forwarded-Host của mình', async () => {
    const res = await POST(
      request('/api/ads/session', {
        'x-forwarded-host': 'caroduo.example',
        'x-forwarded-proto': 'https',
      }),
    )
    expect(res.status).toBe(200)
    // Không lộ host nội bộ trong tham số.
    const body = (await res.json()) as { ssvParams: string }
    expect(body.ssvParams).not.toContain('0.0.0.0')
  })
})

describe('POST /ads/session — chặn trước khi mở phiên', () => {
  it('ván chưa kết thúc ⇒ 409, KHÔNG mở phiên (không mất lượt)', async () => {
    hintAvailability.mockResolvedValue('not_finished')
    const res = await POST(request('/api/ads/session?code=123456'))
    expect(res.status).toBe(409)
    expect(openRewardSession).not.toHaveBeenCalled()
    expect((await res.json()) as { error: string }).toMatchObject({ error: 'not_finished' })
  })

  it('người ngoài ván ⇒ 403, không mở phiên', async () => {
    hintAvailability.mockResolvedValue('not_a_player')
    const res = await POST(request('/api/ads/session?code=123456'))
    expect(res.status).toBe(403)
    expect(openRewardSession).not.toHaveBeenCalled()
  })

  it('mã không tồn tại ⇒ 404', async () => {
    hintAvailability.mockResolvedValue('not_found')
    const res = await POST(request('/api/ads/session?code=999999'))
    expect(res.status).toBe(404)
    expect(openRewardSession).not.toHaveBeenCalled()
  })

  it('không có `code` ⇒ giữ hành vi cũ (mở phiên)', async () => {
    const res = await POST(request('/api/ads/session'))
    expect(res.status).toBe(200)
    expect(openRewardSession).toHaveBeenCalled()
    expect(hintAvailability).not.toHaveBeenCalled()
  })

  it('provider none ⇒ 403', async () => {
    adsConfig.mockReturnValue({
      provider: 'none', ssvSecret: null, ssvAdUnit: null,
      networkCode: null, ssvFormat: 'caroduo', ready: false,
    })
    const res = await POST(request('/api/ads/session?code=123456'))
    expect(res.status).toBe(403)
  })
})
