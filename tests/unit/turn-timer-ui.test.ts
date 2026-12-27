/**
 * Turn timer 15/30/60 giây — markup thật ở 3 chỗ người chơi thấy:
 *  1. Form `/new-room`: fieldset "Thời gian mỗi lượt" với 4 radio + mặc định Tắt.
 *  2. Panel phòng đã tạo: dòng luật có "· Mỗi lượt N giây" khi bật.
 *  3. `LiveRoom` SSR: đồng hồ đếm từ `initialTurnRemainingMs` (tương đối, do
 *     server tính) — chữ + icon `aria-hidden`, không chỉ màu (NFR-A5); hết giờ
 *     ⇒ banner `role="alert"` + khoá bàn + khoá "Xin thua".
 */

import { describe, it, expect } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { NewRoomForm } from '../../src/app/new-room/new-room-form'
import { CreatedRoomPanel } from '../../src/app/new-room/created-room-panel'
import { LiveRoom } from '../../src/client/room/LiveRoom'
import { DEFAULT_ROOM_SETTINGS, ROOM_TURN_SECONDS } from '../../src/shared/room-options'
import type { GameState } from '../../src/shared/types'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')

const STATE: GameState = {
  boardSize: 15,
  board: Array.from({ length: 15 }, () => Array.from({ length: 15 }, () => null)),
  moves: [],
  turn: 'black',
  status: 'playing',
}

function renderRoom(initialTurnRemainingMs?: number | null): string {
  return renderToStaticMarkup(
    createElement(LiveRoom, {
      code: '123456',
      initialState: STATE,
      playerColor: 'black',
      ...(initialTurnRemainingMs === undefined ? {} : { initialTurnRemainingMs }),
    }),
  )
}

describe('NewRoomForm — fieldset "Thời gian mỗi lượt"', () => {
  const html = renderToStaticMarkup(createElement(NewRoomForm))

  it('có fieldset + 4 radio 0/15/30/60, mặc định Tắt được chọn', () => {
    expect(html).toContain('Thời gian mỗi lượt')
    const values = [...html.matchAll(/<input[^>]*name="turnSeconds"[^>]*>/g)].map((m) =>
      Number(/\bvalue="(\d+)"/.exec(m[0])?.[1]),
    )
    expect(values.sort((a, b) => a - b)).toEqual([...ROOM_TURN_SECONDS].sort((a, b) => a - b))
    const inputs = [...html.matchAll(/<input[^>]*name="turnSeconds"[^>]*>/g)].map((m) => m[0])
    const off = inputs.find((tag) => /\bvalue="0"/.test(tag))
    expect(off).toBeDefined()
    expect(off).toMatch(/\bchecked=""/)
    expect(html).toContain('Tắt')
    expect(html).toContain('15 giây')
    expect(html).toContain('30 giây')
    expect(html).toContain('60 giây')
  })

  it('realtime + tắt ⇒ ghi chú nói áp dụng khi đánh với người thật, dòng luật KHÔNG có "Mỗi lượt"', () => {
    expect(html).toContain('Chỉ áp dụng khi đánh với người thật.')
    expect(html).not.toContain('Mỗi lượt')
  })

  it('đổi sang đánh theo lượt ⇒ reset turnSeconds về 0 trong cùng setSettings', () => {
    const source = readFileSync(path.join(repoRoot, 'src/app/new-room/new-room-form.tsx'), 'utf8')
    expect(source).toContain("if (key === 'mode' && value !== 'realtime') {")
    expect(source).toContain('next.turnSeconds = 0')
    expect(source).toContain("settings.mode !== 'realtime'")
  })

  it('vùng chạm nhãn radio ≥ 44px (NFR-A2)', () => {
    const minHeights = [...html.matchAll(/min-height:(\d+)px/g)].map((m) => Number(m[1]))
    expect(minHeights.length).toBeGreaterThan(0)
    expect(Math.min(...minHeights)).toBeGreaterThanOrEqual(44)
  })
})

describe('CreatedRoomPanel — dòng luật hiện "Mỗi lượt N giây"', () => {
  function render(turnSeconds: 0 | 15 | 30 | 60): string {
    return renderToStaticMarkup(
      createElement(CreatedRoomPanel, {
        created: {
          code: '123456',
          url: 'https://caroduo.example/r/123456',
          settings: { ...DEFAULT_ROOM_SETTINGS, turnSeconds },
          label: 'Caro Việt Nam · Bình thường',
        },
        message: '',
        onCopy: () => {},
      }),
    )
  }

  it('bật 30 giây ⇒ "· Mỗi lượt 30 giây"', () => {
    expect(render(30)).toContain('· Mỗi lượt 30 giây')
  })

  it('tắt (0) ⇒ không hiện "Mỗi lượt"', () => {
    expect(render(0)).not.toContain('Mỗi lượt')
  })
})

describe('LiveRoom SSR — đồng hồ lượt', () => {
  it('còn 20 giây ⇒ "Lượt này còn 20 giây" + icon aria-hidden', () => {
    const html = renderRoom(20_000)
    expect(html).toContain('Lượt này còn 20 giây')
    expect(html).toContain('aria-hidden="true"')
    expect(html).not.toContain('Hết giờ')
  })

  it('còn ≤ 5 giây ⇒ "Sắp hết giờ — còn N giây"', () => {
    expect(renderRoom(5_000)).toContain('Sắp hết giờ — còn 5 giây')
    expect(renderRoom(4_001)).toContain('Sắp hết giờ — còn 5 giây')
  })

  it('0 ms ⇒ banner role="alert" "Hết giờ — đang chờ kết quả…"', () => {
    const html = renderRoom(0)
    expect(html).toContain('role="alert"')
    expect(html).toContain('Hết giờ — đang chờ kết quả…')
  })

  it('không bật (null / vắng) ⇒ không có chữ đồng hồ', () => {
    expect(renderRoom(null)).not.toContain('Lượt này còn')
    expect(renderRoom(undefined)).not.toContain('Lượt này còn')
    expect(renderRoom(null)).not.toContain('Sắp hết giờ')
  })

  it('hết giờ ⇒ nút "Xin thua" bị khoá (disabled)', () => {
    const expired = renderRoom(0)
    const resign = expired.match(/<button[^>]*>[^<]*Xin thua[^<]*<\/button>/)
    expect(resign?.[0]).toContain('disabled')
  })
})

describe('dây nối trang phòng /r/[code]', () => {
  const source = readFileSync(path.join(repoRoot, 'src/app/r/[code]/page.tsx'), 'utf8')

  it('truyền initialTurnRemainingMs từ view.turnRemainingMs', () => {
    expect(source).toContain('initialTurnRemainingMs={view.turnRemainingMs}')
  })

  it('settingsLine có turnLimitLabel khi bật đồng hồ', () => {
    expect(source).toContain('turnLimitLabel')
  })
})
