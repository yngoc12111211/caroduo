/**
 * Story 6-4 AC1/AC2 — stats.ts là nguồn sự thật loại AI (F-11 AC2/AC3).
 * Chạy trên PGlite: 1 ván người + 1 ván AI cho cùng player.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { migrate } from '../../src/server/db/migrate'
import { ensurePlayer } from '../../src/server/repo/players'
import { createRoom } from '../../src/server/repo/rooms'
import { createAiGame } from '../../src/server/repo/ai-games'
import { replayDataForCode } from '../../src/server/repo/replay'
import {
  AI_EXCLUDED,
  finishedGames,
  playerRecord,
} from '../../src/server/repo/stats'
import { freshDb, type TestDb } from '../helpers/pglite'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const MIGRATIONS_DIR = path.join(repoRoot, 'db/migrations')
const ME = '8f14e45f-ea1b-4c3d-9f2a-1b6c4d8e0a11'
const OTHER = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee'

let ctx: TestDb
let seq = 0

async function createHumanGame(status: string): Promise<{ code: string; id: string }> {
  const room = await createRoom(ctx.db, {
    mode: 'realtime',
    ruleSet: 'vn',
    opening: 'none',
    boardSize: 15,
    creatorId: ME,
    codeGenerator: () => ++seq % 1_000_000,
  })
  const { rows } = await ctx.db.query<{ id: string }>(
    `INSERT INTO games (room_id, black_player, white_player, rule_set, board_size, status, started_at, ended_at, is_ai)
     VALUES ($1, $2, $3, 'vn', 15, $4, now(),
             CASE WHEN $4 IN ('black_win','white_win','draw') THEN now() ELSE NULL END, false)
     RETURNING id`,
    [room.id, ME, OTHER, status],
  )
  const id = rows[0]?.id
  if (id === undefined) throw new Error('no game id')
  return { code: room.code, id }
}

async function createAiWin(): Promise<{ code: string; id: string }> {
  const game = await createAiGame(ctx.db, {
    humanId: ME,
    ruleSet: 'vn',
    boardSize: 15,
  })
  // AI (Trắng) thắng — nếu stats quên loại is_ai, wins của ME sẽ tăng nhầm.
  await ctx.db.query(
    `UPDATE games SET status = 'white_win', ended_at = now(), move_log = 'H08J08A08I08B08J08C08K08'
      WHERE id = $1`,
    [game.gameId],
  )
  return { code: game.code, id: game.gameId }
}

beforeEach(async () => {
  ctx = await freshDb()
  await migrate(ctx.db, MIGRATIONS_DIR)
  await ensurePlayer(ctx.db, ME)
  await ensurePlayer(ctx.db, OTHER)
})

afterEach(async () => {
  await ctx.close()
})

describe('D1 — AI_EXCLUDED', () => {
  it('là mệnh đề WHERE cố định, không cho phép ván AI lọt qua', () => {
    expect(AI_EXCLUDED).toBe('is_ai = false')
  })
})

describe('AC1 — playerRecord KHÔNG đếm ván AI', () => {
  it('thắng 1 ván người + thắng 1 ván AI (đen) ⇒ wins vẫn = 1', async () => {
    await createHumanGame('black_win')
    await createAiWin()
    const record = await playerRecord(ctx.db, ME)
    expect(record).toEqual({ wins: 1, losses: 0, draws: 0 })
  })

  it('chỉ có ván AI ⇒ record = 0/0/0', async () => {
    await createAiWin()
    expect(await playerRecord(ctx.db, ME)).toEqual({ wins: 0, losses: 0, draws: 0 })
  })

  it('ván hòa người + thua người ⇒ đúng 1 hòa 1 thua, AI không ảnh hưởng', async () => {
    await createHumanGame('draw')
    await createHumanGame('white_win') // ME là đen ⇒ thua
    await createAiWin()
    expect(await playerRecord(ctx.db, ME)).toEqual({ wins: 0, losses: 1, draws: 1 })
  })
})

describe('AC2 — finishedGames trả cả ván người + AI, gắn isAi đúng', () => {
  it('2 ván ⇒ 2 row, isAi đúng, result đúng góc nhìn người', async () => {
    await createHumanGame('black_win')
    await createAiWin()
    const games = await finishedGames(ctx.db, ME)
    expect(games).toHaveLength(2)
    const byId = new Map(games.map((g) => [g.id, g]))

    expect(byId.size).toBe(2)
    expect(games.filter((g) => g.isAi)).toHaveLength(1)
    expect(games.filter((g) => !g.isAi)).toHaveLength(1)

    const aiGame = games.find((g) => g.isAi)
    expect(aiGame?.result).toBe('loss') // AI (trắng) thắng, ME là đen
    expect(aiGame?.yourColor).toBe('black')
    expect(aiGame?.href).toMatch(/^\/r\/\d{6}$/)
    expect(aiGame?.finishedAtMs).toBeTypeOf('number')

    const humanGame = games.find((g) => !g.isAi)
    expect(humanGame?.result).toBe('win')
    expect(humanGame?.yourColor).toBe('black')
  })

  it('không lộ UUID của player/đối thủ', async () => {
    /**
     * Bản cũ của test này chỉ có `expect(true).toBe(true)` — một test RỖNG mang
     * tên "không lộ UUID", tạo cảm giác an toàn giả. Thay bằng kiểm thật: dựng
     * cả ván người lẫn ván AI, rồi soi TỪNG trường của object trả về.
     *
     * Bất biến của dự án: `gameId` (UUID ván) được phép, `roomId`/UUID player
     * bị cấm. Ở đây `id` là UUID VÁN (dùng làm React key, không render), còn
     * `black_player`/`white_player` là UUID NGƯỜI nên KHÔNG được xuất hiện.
     */
    await createHumanGame('black_win')
    await createAiWin()
    const games = await finishedGames(ctx.db, ME)
    expect(games).toHaveLength(2)

    const allowedKeys = [
      'id', 'code', 'href', 'replayHref', 'isAi',
      'yourColor', 'result', 'ruleSet', 'boardSize', 'finishedAtMs',
    ]
    const uuid = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i

    for (const game of games) {
      // Không có trường lạ nào lọt ra (chặn cả trường hợp thêm cột vào SELECT).
      expect(Object.keys(game).sort()).toEqual([...allowedKeys].sort())
      // Không trường nào mang UUID người chơi (ME/OTHER/AI).
      const json = JSON.stringify(game)
      expect(json).not.toContain(ME)
      expect(json).not.toContain(OTHER)
      // `code` là 6 chữ số, `href`/`replayHref` chỉ chứa mã phòng — không UUID.
      expect(game.href).toMatch(/^\/r\/\d{6}$/)
      expect(game.replayHref).toMatch(/^\/replay\/\d{6}\?g=\d+$/)
      expect(game.code).toMatch(/^\d{6}$/)
      expect(uuid.test(game.code)).toBe(false)
    }
  })

  it('ván đang chơi KHÔNG xuất hiện trong lịch sử', async () => {
    await createHumanGame('playing')
    expect(await finishedGames(ctx.db, ME)).toHaveLength(0)
  })

  it('limit được tôn trọng', async () => {
    for (let i = 0; i < 5; i += 1) await createHumanGame('draw')
    expect(await finishedGames(ctx.db, ME, 2)).toHaveLength(2)
  })
})

describe('2026-12-03 — ván bỏ dở và nhiều ván trong cùng phòng', () => {
  /**
   * Bối cảnh: "Đấu lại" (F-18 AC2) tạo ván MỚI **trong cùng phòng, cùng mã**.
   * Lịch sử trước đây chỉ link `/replay/<code>`, mà route đó chọn ván MỚI NHẤT
   * ⇒ mọi dòng lịch sử của các ván trước đều mở ván cuối. Kèm theo: ván
   * `abandoned` rơi vào nhánh `return 'draw'` và hiện "Hòa".
   */
  it('ván abandoned ⇒ result "abandoned", KHÔNG phải "draw"', async () => {
    await createHumanGame('abandoned')
    const [row] = await finishedGames(ctx.db, ME)
    expect(row?.result).toBe('abandoned')
  })

  it('3 ván trong 1 phòng ⇒ replayHref phân biệt từng ván', async () => {
    const room = await createRoom(ctx.db, {
      mode: 'realtime', ruleSet: 'vn', opening: 'none', boardSize: 15,
      creatorId: ME, codeGenerator: () => 654_321,
    })
    // 3 ván kết thúc lần lượt trong CÙNG phòng (mô phỏng 2 lần "Đấu lại").
    for (const [i, status] of (['black_win', 'white_win', 'draw'] as const).entries()) {
      await ctx.db.query(
        `INSERT INTO games (room_id, black_player, white_player, rule_set, board_size,
                            status, started_at, ended_at, is_ai)
         VALUES ($1, $2, $3, 'vn', 15, $4,
                 now() - interval '${3 - i} hours',
                 now() - interval '${3 - i} hours' + interval '5 minutes', false)`,
        [room.id, ME, OTHER, status],
      )
    }

    const rows = await finishedGames(ctx.db, ME)
    expect(rows).toHaveLength(3)
    // Mới nhất trước.
    expect(rows.map((r) => r.result)).toEqual(['draw', 'loss', 'win'])
    // MỌI dòng phải chỉ định `?g=`: route mặc định mở ván mới nhất, nên link
    // trần ở ván 1 sẽ mở nhầm ván 3.
    const hrefs = rows.map((r) => r.replayHref)
    expect(hrefs).toEqual([
      '/replay/654321?g=3',
      '/replay/654321?g=2',
      '/replay/654321?g=1',
    ])
  })

  it('đánh số ván tính CẢ ván của người khác trong phòng', async () => {
    // Phòng có 2 ván: ván 1 giữa OTHER+C, ván 2 giữa ME+OTHER. Nếu đánh số chỉ
    // trên tập ván của ME thì `?g=1` sẽ trỏ ván 2 — sai ván.
    const room = await createRoom(ctx.db, {
      mode: 'realtime', ruleSet: 'vn', opening: 'none', boardSize: 15,
      creatorId: OTHER, codeGenerator: () => 777_777,
    })
    const C = 'cccccccc-dddd-4eee-8fff-111111111111'
    await ensurePlayer(ctx.db, C)
    await ctx.db.query(
      `INSERT INTO games (room_id, black_player, white_player, rule_set, board_size,
                          status, started_at, ended_at, is_ai)
       VALUES ($1, $2, $3, 'vn', 15, 'black_win',
               now() - interval '2 hours', now() - interval '110 minutes', false)`,
      [room.id, OTHER, C],
    )
    await ctx.db.query(
      `INSERT INTO games (room_id, black_player, white_player, rule_set, board_size,
                          status, started_at, ended_at, is_ai)
       VALUES ($1, $2, $3, 'vn', 15, 'white_win',
               now() - interval '1 hour', now() - interval '50 minutes', false)`,
      [room.id, ME, OTHER],
    )

    const [mine] = await finishedGames(ctx.db, ME)
    expect(mine?.replayHref).toBe('/replay/777777?g=2')
    // `?g=2` phải mở đúng ván của ME, không phải ván của người khác.
    const replay = await replayDataForCode(ctx.db, room.code, 2)
    expect(replay?.status).toBe('white_win')
  })

  it('cùng một mã nhưng ván không tồn tại ⇒ ?g= quá lớn trả null', async () => {
    const { code } = await createHumanGame('black_win')
    expect(await replayDataForCode(ctx.db, code, 2)).toBeNull()
    expect(await replayDataForCode(ctx.db, code, 1)).not.toBeNull()
  })
})
