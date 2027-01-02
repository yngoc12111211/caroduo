/**
 * `TurnClock` — tách đồng hồ lượt khỏi `LiveRoom` để nhịp đếm 1 giây chỉ
 * re-render đúng dòng đồng hồ, không kéo cả cây phòng (banner, chat, bàn…).
 */

import { describe, it, expect } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { TurnClock } from '../../src/client/room/TurnClock'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')

function html(
  props: Partial<Parameters<typeof TurnClock>[0]>,
): string {
  return renderToStaticMarkup(
    createElement(TurnClock, {
      deadlineMs: Date.now() + 20_000,
      initialLeftSec: 20,
      visible: true,
      onExpiredChange: () => undefined,
      ...props,
    }),
  )
}

describe('TurnClock — markup SSR', () => {
  it('còn 20 giây ⇒ câu "Lượt này còn 20 giây" + icon aria-hidden', () => {
    const out = html({})
    expect(out).toContain('Lượt này còn 20 giây')
    expect(out).toContain('aria-hidden="true"')
    expect(out).not.toContain('Hết giờ')
  })

  it('≤ 5 giây ⇒ "Sắp hết giờ — còn N giây"', () => {
    expect(html({ initialLeftSec: 5 })).toContain('Sắp hết giờ — còn 5 giây')
    expect(html({ initialLeftSec: 1 })).toContain('Sắp hết giờ — còn 1 giây')
  })

  it('0 giây ⇒ banner role="alert"', () => {
    const out = html({ initialLeftSec: 0 })
    expect(out).toContain('role="alert"')
    expect(out).toContain('Hết giờ — đang chờ kết quả…')
  })

  it('không bật đồng hồ / ẩn ⇒ chuỗi rỗng', () => {
    expect(html({ deadlineMs: null, initialLeftSec: null })).toBe('')
    expect(html({ visible: false })).toBe('')
  })
})

describe('TurnClock — cô lập nhịp đếm khỏi LiveRoom', () => {
  const liveRoom = readFileSync(
    path.join(repoRoot, 'src/client/room/LiveRoom.tsx'),
    'utf8',
  )
  const clock = readFileSync(
    path.join(repoRoot, 'src/client/room/TurnClock.tsx'),
    'utf8',
  )

  it('LiveRoom render TurnClock với deadline/visible/onExpiredChange', () => {
    expect(liveRoom).toContain("from './TurnClock'")
    expect(liveRoom).toContain('<TurnClock')
    expect(liveRoom).toContain('deadlineMs={turnDeadlineMs}')
    expect(liveRoom).toContain('onExpiredChange={setTurnExpired}')
  })

  it('LiveRoom KHÔNG còn tự đếm ngược mỗi 250ms', () => {
    expect(liveRoom).not.toMatch(/setInterval\(tick/)
    expect(liveRoom).not.toContain('turnLeftSec')
    expect(clock).toMatch(/setInterval\(tick, 250\)/)
  })
})
