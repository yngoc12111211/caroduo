/**
 * Đấu loạt Bo3/Bo5 — markup + dây nối UI:
 *  1. Form `/new-room`: fieldset "Thể thức" 1 ván / Bo3 / Bo5, mặc định 1 ván,
 *     khoá khi chọn "Đánh theo lượt", reset về 1 trong cùng setSettings.
 *  2. Panel phòng đã tạo + `settingsLine` trang phòng: có "· Bo3"/"· Bo5".
 *  3. `LiveRoom`: dòng tiến độ loạt theo góc nhìn người chơi (từ `initialSeries`).
 *  4. Màn kết quả: giữa loạt dùng "Ván tiếp theo", hết loạt dùng "Đấu lại".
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
import { RematchButton } from '../../src/client/room/RematchButton'
import { DEFAULT_ROOM_SETTINGS } from '../../src/shared/room-options'
import type { SeriesInfo } from '../../src/shared/series'
import type { GameState } from '../../src/shared/types'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const pageSource = readFileSync(path.join(repoRoot, 'src/app/r/[code]/page.tsx'), 'utf8')
const formSource = readFileSync(path.join(repoRoot, 'src/app/new-room/new-room-form.tsx'), 'utf8')

const STATE: GameState = {
  boardSize: 15,
  board: Array.from({ length: 15 }, () => Array.from({ length: 15 }, () => null)),
  moves: [],
  turn: 'black',
  status: 'playing',
}

function series(overrides: Partial<SeriesInfo> = {}): SeriesInfo {
  return {
    bestOf: 3,
    winsNeeded: 2,
    seriesNo: 1,
    gameNumber: 2,
    gamesPlayed: 1,
    blackWins: 1,
    whiteWins: 0,
    complete: false,
    winner: null,
    ...overrides,
  }
}

describe('NewRoomForm — fieldset "Thể thức"', () => {
  const html = renderToStaticMarkup(createElement(NewRoomForm))

  it('có fieldset + 3 radio name="bestOf" giá trị 1/3/5, mặc định 1 ván được chọn', () => {
    expect(html).toContain('Thể thức')
    const tags = [...html.matchAll(/<input[^>]*name="bestOf"[^>]*>/g)].map((m) => m[0])
    const values = tags.map((tag) => Number(/\bvalue="(\d+)"/.exec(tag)?.[1]))
    expect(values).toEqual([1, 3, 5])
    const one = tags.find((tag) => /\bvalue="1"/.test(tag))
    expect(one).toMatch(/\bchecked=""/)
    expect(html).toContain('1 ván')
    expect(html).toContain('Bo3')
    expect(html).toContain('Bo5')
  })

  it('realtime ⇒ radio không bị khoá, ghi chú nói đổi bên mỗi ván', () => {
    const tags = [...html.matchAll(/<input[^>]*name="bestOf"[^>]*>/g)].map((m) => m[0])
    for (const tag of tags) expect(tag).not.toMatch(/\bdisabled=""/)
    expect(html).toContain('mỗi ván đổi bên đi trước')
  })

  it('đổi sang đánh theo lượt ⇒ reset bestOf về 1 trong cùng setSettings', () => {
    expect(formSource).toContain('next.bestOf = 1')
    expect(formSource).toContain("const disabled = settings.mode !== 'realtime'")
    expect(formSource).toContain('đánh theo lượt là 1 ván')
  })

  it('dòng "Luật hiện tại" dùng seriesLimitLabel (không hiện khi 1 ván)', () => {
    expect(formSource).toContain('seriesLimitLabel(settings)')
  })
})

describe('CreatedRoomPanel — nhãn loạt', () => {
  function render(overrides: Partial<typeof DEFAULT_ROOM_SETTINGS> = {}): string {
    return renderToStaticMarkup(
      createElement(CreatedRoomPanel, {
        created: {
          code: '123456',
          url: 'https://caroduo.example/r/123456',
          settings: { ...DEFAULT_ROOM_SETTINGS, ...overrides },
          label: 'Caro Việt Nam · Bình thường',
        },
        message: '',
        onCopy: () => {},
      }),
    )
  }

  it('realtime Bo3/Bo5 ⇒ hiện "· Bo3"/"· Bo5"', () => {
    expect(render({ bestOf: 3 })).toContain('· Bo3')
    expect(render({ bestOf: 5 })).toContain('· Bo5')
  })

  it('1 ván hoặc correspondence ⇒ không hiện nhãn loạt', () => {
    expect(render({ bestOf: 1 })).not.toContain('Bo3')
    expect(render({ mode: 'correspondence', bestOf: 3 })).not.toContain('Bo3')
  })
})

describe('LiveRoom SSR — dòng tiến độ loạt', () => {
  function renderRoom(opts: {
    initialSeries?: SeriesInfo | null
    playerColor?: 'black' | 'white' | null
  }): string {
    return renderToStaticMarkup(
      createElement(LiveRoom, {
        code: '123456',
        initialState: STATE,
        playerColor: opts.playerColor === undefined ? 'black' : opts.playerColor,
        ...(opts.initialSeries === undefined ? {} : { initialSeries: opts.initialSeries }),
      }),
    )
  }

  it('Bo3 ván 2, người xem Đen: "Bo3 · Ván 2/3 · Bạn 1 – 0 Đối thủ"', () => {
    const html = renderRoom({ initialSeries: series(), playerColor: 'black' })
    expect(html).toContain('Bo3 · Ván 2/3 · Bạn 1 – 0 Đối thủ')
  })

  it('người xem Trắng: số của mình đứng trước', () => {
    const html = renderRoom({ initialSeries: series(), playerColor: 'white' })
    expect(html).toContain('Bo3 · Ván 2/3 · Bạn 0 – 1 Đối thủ')
  })

  it('khán giả: "Đen 1 – 0 Trắng"', () => {
    const html = renderRoom({ initialSeries: series(), playerColor: null })
    expect(html).toContain('Bo3 · Ván 2/3 · Đen 1 – 0 Trắng')
  })

  it('không có loạt (ván đơn) ⇒ không hiện dòng loạt', () => {
    expect(renderRoom({ initialSeries: null })).not.toContain('Ván 2/3')
    expect(renderRoom({})).not.toContain('Loạt')
  })
})

describe('RematchButton — nhãn giữa loạt vs hết loạt', () => {
  it('giữa loạt (nextGame) ⇒ "Ván tiếp theo (đổi bên)"', () => {
    const html = renderToStaticMarkup(
      createElement(RematchButton, { code: '123456', nextGame: true }),
    )
    expect(html).toContain('Ván tiếp theo (đổi bên)')
    expect(html).not.toContain('Đấu lại (đổi bên)')
  })

  it('hết loạt / ván đơn ⇒ "Đấu lại (đổi bên)"', () => {
    const html = renderToStaticMarkup(createElement(RematchButton, { code: '123456' }))
    expect(html).toContain('Đấu lại (đổi bên)')
    expect(html).not.toContain('Ván tiếp theo')
  })

  it('ván AI giữ nguyên "Đấu lại với AI"', () => {
    const html = renderToStaticMarkup(
      createElement(RematchButton, { code: '123456', ai: true }),
    )
    expect(html).toContain('Đấu lại với AI')
  })

  it('vùng chạm ≥ 44px', () => {
    const html = renderToStaticMarkup(
      createElement(RematchButton, { code: '123456', nextGame: true }),
    )
    expect(html).toMatch(/min-height:44px/)
  })
})

describe('dây nối trang phòng /r/[code]', () => {
  it('settingsLine thêm seriesLimitLabel', () => {
    expect(pageSource).toContain('seriesLimitLabel(')
    expect(pageSource).toContain('bestOf: room.bestOf')
  })

  it('truyền initialSeries và nextGame={midSeries} xuống client', () => {
    expect(pageSource).toContain('initialSeries={view.series}')
    expect(pageSource).toContain('nextGame={midSeries}')
    expect(pageSource).toContain("Bấm “Ván tiếp theo” để chơi ván kế tiếp.")
    expect(pageSource).toContain("Bấm “Đấu lại” để chơi loạt mới ngay")
  })

  it('banner giữa loạt dùng seriesContinueLine; hết loạt dùng describeSeriesOutcome', () => {
    expect(pageSource).toContain('seriesContinueLine(series, viewerColor)')
    expect(pageSource).toContain('describeSeriesOutcome(series, viewerColor)')
    expect(pageSource).toContain('const midSeries = series !== null && !series.complete')
  })
})
