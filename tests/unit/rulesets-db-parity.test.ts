/**
 * Unit test — chống DRIFT giữa kiểu dữ liệu engine và schema DB (AC5).
 *
 * ── Vì sao test này quan trọng hơn vẻ ngoài của nó ─────────────────────────
 * Engine và DB là hai nơi cùng khai báo "tập giá trị hợp lệ" cho `rule_set`,
 * `opening_rule`, `status`, `board_size`. Chúng **không** chia sẻ nguồn sự thật
 * (DB là SQL, engine là TypeScript). Nếu lệch, lỗi chỉ lộ ra ở production:
 * engine trả `'black_win'`, DB CHECK không nhận, ván đấu không lưu được.
 *
 * Test này đọc THẲNG file SQL và so với hằng số trong code. Không có bước
 * trung gian nào có thể "đồng bộ hộ" — nên không thể lệch mà test vẫn xanh.
 */
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { RULESET_IDS, OPENING_IDS } from '../../src/core/rules/rulesets'
import { GAME_STATUSES, BOARD_SIZES } from '../../src/shared/types'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const SQL_PATH = path.join(repoRoot, 'db/migrations/001_init.sql')
const SQL = readFileSync(SQL_PATH, 'utf8')

/**
 * Cắt riêng block `CREATE TABLE <name> ( ... );`.
 *
 * Không dùng regex một dòng vì DDL trải nhiều dòng và có ngoặc lồng
 * (`CHECK (x IN (...))`). Cách an toàn: tìm `CREATE TABLE <name> (` rồi tìm
 * dấu `);` ở đầu dòng kế tiếp — đúng cách file SQL này được định dạng.
 */
function tableBlock(name: string): string {
  const marker = `CREATE TABLE ${name} (`
  const start = SQL.indexOf(marker)
  if (start === -1) throw new Error(`Không tìm thấy "${marker}" trong ${SQL_PATH}`)

  const end = SQL.indexOf('\n);', start)
  if (end === -1) throw new Error(`Không tìm thấy kết thúc block của bảng "${name}"`)

  return SQL.slice(start, end)
}

/**
 * Lấy danh sách giá trị trong `CHECK (<col> IN (...))` của một block.
 *
 * Trả về chuỗi đã bỏ nháy cho giá trị text, hoặc số cho giá trị số — để so
 * được với cả `RULESET_IDS` (chuỗi) và `BOARD_SIZES` (số).
 */
function checkValues(block: string, column: string): ReadonlyArray<string | number> {
  const re = new RegExp(`${column}\\s+IN\\s*\\(([^)]*)\\)`)
  const match = re.exec(block)
  if (!match?.[1]) {
    throw new Error(`Không tìm thấy CHECK (${column} IN (...)) trong block:\n${block}`)
  }

  return match[1]
    .split(',')
    .map((raw) => raw.trim())
    .filter((raw) => raw.length > 0)
    .map((raw) => {
      const quoted = /^'([^']*)'$/.exec(raw)
      if (quoted?.[1] !== undefined) return quoted[1]

      const num = Number(raw)
      if (Number.isNaN(num)) throw new Error(`Giá trị không hiểu được trong CHECK: "${raw}"`)
      return num
    })
}

const GAMES = tableBlock('games')
const ROOMS = tableBlock('rooms')

describe('AC5 — type của engine khớp CHECK của DB', () => {
  it('đọc được file migration', () => {
    expect(SQL.length).toBeGreaterThan(1000)
    expect(GAMES).toContain('CREATE TABLE games')
    expect(ROOMS).toContain('CREATE TABLE rooms')
  })

  it('RULESET_IDS khớp games.rule_set', () => {
    expect([...RULESET_IDS]).toEqual(checkValues(GAMES, 'rule_set'))
  })

  it('OPENING_IDS khớp games.opening_rule', () => {
    expect([...OPENING_IDS]).toEqual(checkValues(GAMES, 'opening_rule'))
  })

  it('GAME_STATUSES khớp games.status', () => {
    expect([...GAME_STATUSES]).toEqual(checkValues(GAMES, 'status'))
  })

  it('BOARD_SIZES khớp games.board_size', () => {
    expect([...BOARD_SIZES]).toEqual(checkValues(GAMES, 'board_size'))
  })

  // -------------------------------------------------------------------------
  // rooms và games phải dùng CÙNG tập giá trị cho 4 cột này. Nếu một bảng
  // được mở rộng mà bảng kia không, đó là bug — ván tạo được từ phòng nhưng
  // không lưu được vào games.
  // -------------------------------------------------------------------------
  describe('rooms và games nhất quán với nhau', () => {
    for (const column of ['rule_set', 'opening_rule', 'board_size']) {
      it(`${column}: rooms === games`, () => {
        expect(checkValues(ROOMS, column)).toEqual(checkValues(GAMES, column))
      })
    }
  })

  // -------------------------------------------------------------------------
  // Chống lỗi khái niệm: `waiting` là trạng thái của PHÒNG, không phải của VÁN.
  // Nếu ai đó thêm 'waiting' vào GAME_STATUSES, test này đỏ.
  // -------------------------------------------------------------------------
  it('GAME_STATUSES không chứa "waiting" (đó là status của rooms)', () => {
    expect(GAME_STATUSES).not.toContain('waiting')
    expect(checkValues(ROOMS, 'status')).toContain('waiting')
    expect(checkValues(GAMES, 'status')).not.toContain('waiting')
  })

  it('không có cột `winner` trong games (suy ra từ status + hai cột player)', () => {
    // Bài học story 1-3: cột `winner` xung đột với NFR-S6 (xóa player).
    expect(GAMES).not.toMatch(/^\s*winner\s/m)
  })
})
