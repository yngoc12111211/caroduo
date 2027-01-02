import { describe, it, expect } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

import { AccessibleGrid } from '../../src/client/board/AccessibleGrid'
import { coordinateLabel } from '../../src/shared/notation-lite'
import type { Board, Cell } from '../../src/shared/types'

function emptyRows(): Cell[][] {
  return Array.from({ length: 15 }, () => Array.from({ length: 15 }, (): Cell => null))
}

describe('AccessibleGrid - markup & aria-label', () => {
  it('render đủ 225 gridcell, đúng tabIndex, nhãn nước vừa đi / quân mờ / live region', () => {
    const rows = emptyRows()
    rows[7]![7] = 'black'
    const board: Board = rows
    const html = renderToStaticMarkup(
      createElement(AccessibleGrid, {
        board,
        lastMove: { row: 7, col: 7 },
        preview: { row: 8, col: 8 },
        previewPlayer: 'white',
        focusedCell: { row: 0, col: 0 },
        onFocusCell: () => undefined,
        onTap: () => undefined,
        interactive: true,
        label: 'Bàn thử',
        announcement: 'Đến lượt Trắng',
      }),
    )

    expect(html.match(/role="gridcell"/g)).toHaveLength(225)
    expect(html.match(/tabindex="0"/g)).toHaveLength(1)
    expect(html).toContain('aria-label="Bàn thử"')
    expect(html).toContain('Đến lượt Trắng')

    const lastLabel = `${coordinateLabel(7, 7, 15)}`
    expect(html).toContain(`ô ${lastLabel}, quân đen, nước vừa đi`)
    const previewLabel = `${coordinateLabel(8, 8, 15)}`
    expect(html).toContain(
      `ô ${previewLabel}, trống, quân trắng mờ, chạm lần nữa để đặt`,
    )
    const focusLabel = `${coordinateLabel(0, 0, 15)}`
    expect(html).toContain(`aria-label="ô ${focusLabel}, trống"`)
  })
})
