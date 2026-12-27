/**
 * POST /api/rooms — tạo phòng riêng, trả mã 6 số + link chia sẻ (F-03/F-19/F-23).
 *
 * ── server là nguồn quyết định ────────────────────────────────────────────
 * Client disable Renju/Swap2 chỉ để UX. Server vẫn kiểm lại bằng `isImplementedSettings`
 * (D9). Không tin body về creator — lấy `x-caroduo-player` do middleware gán (3-1).
 *
 * ── Rate limit (story 3-6, F-20 AC2) ──────────────────────────────────────
 * Sau validate, TRƯỚC ensurePlayer: > 20 phòng/giờ/ID ⇒ 429 + Retry-After.
 * Request sai định dạng KHÔNG tiêu quota; request bị chặn KHÔNG tạo row players.
 *
 * ── Không có PATCH/PUT ────────────────────────────────────────────────────
 * F-19 AC3: đang chơi không đổi luật. Story này chỉ export POST. Body gửi
 * `roomId` bị bỏ qua hoàn toàn — muốn đổi thì tạo phòng mới.
 */

import { randomInt } from 'node:crypto'
import { NextResponse, type NextRequest } from 'next/server'

import { getDb } from '../../../server/db/pool'
import { LogEvent, logJson } from '../../../server/log'
import { isPlayerDeleted, playerDeletedResponse } from '../../../server/player-deleted'
import { ensurePlayer } from '../../../server/repo/players'
import { withMetrics } from '../../../server/repo/metrics-wrap'
import {
  createRoom,
  MAX_CODE_ATTEMPTS,
  RoomCodeExhaustedError,
} from '../../../server/repo/rooms'
import { roomRateStatus } from '../../../server/repo/room-rate-limit'
import { PLAYER_HEADER } from '../../../server/session'
import {
  ROOM_RATE_WINDOW_SECONDS,
  retryAfterSeconds,
} from '../../../shared/rate-limit'
import { originFromHeaders } from '../../../shared/public-origin'
import {
  DEFAULT_ROOM_SETTINGS,
  isBestOf,
  isImplementedSettings,
  ROOM_MODES,
  ROOM_OPENINGS,
  ROOM_RULESETS,
  roomLabel,
  isTurnSeconds,
  type BestOf,
  type RoomMode,
  type RoomOpeningId,
  type RoomRulesetId,
  type RoomSettings,
  type TurnSeconds,
} from '../../../shared/room-options'
import { BOARD_SIZES, type BoardSize } from '../../../shared/types'

interface CreateRoomBody {
  mode?: unknown
  ruleSet?: unknown
  opening?: unknown
  boardSize?: unknown
  turnSeconds?: unknown
  bestOf?: unknown
  /** Bị bỏ qua — KHÔNG phải cập nhật phòng cũ (D8). */
  roomId?: unknown
}

function isOneOf<T extends string>(value: unknown, ids: ReadonlyArray<{ id: T }>): value is T {
  return typeof value === 'string' && ids.some((option) => option.id === value)
}

function parseSettings(body: CreateRoomBody): RoomSettings | null {
  const mode = body.mode === undefined ? DEFAULT_ROOM_SETTINGS.mode : body.mode
  const ruleSet = body.ruleSet === undefined ? DEFAULT_ROOM_SETTINGS.ruleSet : body.ruleSet
  const opening = body.opening === undefined ? DEFAULT_ROOM_SETTINGS.opening : body.opening
  const boardSize = body.boardSize === undefined ? DEFAULT_ROOM_SETTINGS.boardSize : body.boardSize
  const turnSeconds = body.turnSeconds === undefined ? DEFAULT_ROOM_SETTINGS.turnSeconds : body.turnSeconds
  const bestOf = body.bestOf === undefined ? DEFAULT_ROOM_SETTINGS.bestOf : body.bestOf

  if (!isOneOf<RoomMode>(mode, ROOM_MODES)) return null
  if (!isOneOf<RoomRulesetId>(ruleSet, ROOM_RULESETS)) return null
  if (!isOneOf<RoomOpeningId>(opening, ROOM_OPENINGS)) return null
  if (typeof boardSize !== 'number' || !BOARD_SIZES.includes(boardSize as BoardSize)) return null
  if (!isTurnSeconds(turnSeconds)) return null
  if (!isBestOf(bestOf)) return null

  const settings: RoomSettings = {
    mode,
    ruleSet,
    opening,
    boardSize: boardSize as BoardSize,
    turnSeconds: turnSeconds as TurnSeconds,
    bestOf: bestOf as BestOf,
  }
  return isImplementedSettings(settings) ? settings : null
}

/** Sinh mã 6 số, KHÔNG Math.random (D1). */
function codeGenerator(): number {
  return randomInt(0, 1_000_000)
}

async function createRoomHandler(request: NextRequest) {
  const playerId = request.headers.get(PLAYER_HEADER)
  if (playerId === null) {
    return NextResponse.json({ error: 'missing_player_id' }, { status: 401 })
  }

  let body: CreateRoomBody
  try {
    body = (await request.json()) as CreateRoomBody
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 })
  }

  const settings = parseSettings(body)
  if (settings === null) {
    // Phân biệt "id lạ" và "chưa implement" để client hiện thông báo đúng.
    const rawRuleSet = typeof body.ruleSet === 'string' ? body.ruleSet : ''
    const rawOpening = typeof body.opening === 'string' ? body.opening : ''
    if (rawRuleSet === 'renju' || rawOpening === 'swap2') {
      return NextResponse.json(
        { error: 'not_implemented', note: 'Sắp có ở v1.1' },
        { status: 400 },
      )
    }
    return NextResponse.json({ error: 'invalid_settings' }, { status: 400 })
  }

  // D4: check quota TRƯỚC ensurePlayer — request bị chặn không tạo row players.
  // Nguồn `invite` (mặc định): đây là vector F-20 AC2 thật sự nhắm tới —
  // người chủ động tạo phòng rồi chia sẻ link, có thể làm cạn 900.000 mã phòng.
  const db = getDb()
  const rate = await roomRateStatus(db, playerId, 'invite')
  if (rate.limited) {
    const retry =
      rate.oldestAt === null
        ? ROOM_RATE_WINDOW_SECONDS
        : retryAfterSeconds(rate.oldestAt)
    return NextResponse.json(
      {
        error: 'room_rate_limited',
        note: `Bạn đã tạo tối đa ${rate.limit} phòng trong 1 giờ. Thử lại sau ${retry} giây.`,
        retryAfterSeconds: retry,
        limit: rate.limit,
        windowSeconds: ROOM_RATE_WINDOW_SECONDS,
      },
      { status: 429, headers: { 'Retry-After': String(retry) } },
    )
  }

  try {
    await ensurePlayer(db, playerId)
  } catch (err) {
    // Đã "Xóa dữ liệu của tôi" ⇒ KHÔNG được tạo phòng mới dưới mã cũ.
    if (isPlayerDeleted(err)) return playerDeletedResponse()
    throw err
  }

  try {
    const room = await createRoom(db, {
      ...settings,
      creatorId: playerId,
      source: 'invite',
      codeGenerator,
    })
    logJson('info', LogEvent.ROOM_CREATED, {
      playerId, roomId: room.id, code: room.code, ...settings,
    })
    // KHÔNG dùng `request.nextUrl.origin` — sau Caddy/tunnel nó trả host nội bộ
    // `0.0.0.0:3000` và link mời gửi cho bạn bè sẽ mở không được (bug 2026-12-01).
    const origin = originFromHeaders({
      headers: request.headers,
      requestOrigin: request.nextUrl.origin,
    })
    const url = `${origin}/r/${room.code}`
    // KHÔNG trả `roomId`: đó là UUID nội bộ của phòng và bất biến của dự án là
    // không rò UUID ra client. Client chỉ cần mã phòng + link mời. (Đợt 4 —
    // trước đây trường này lọt ra response dù không nơi nào dùng.)
    return NextResponse.json({
      code: room.code,
      url,
      settings,
      label: roomLabel(settings),
      attemptsMax: MAX_CODE_ATTEMPTS,
    })
  } catch (err) {
    if (err instanceof RoomCodeExhaustedError) {
      // 503: máy chủ tạm quá tải mã, client có thể bấm lại — không phải lỗi người dùng.
      return NextResponse.json({ error: 'room_code_exhausted' }, { status: 503 })
    }
    throw err
  }
}

export const POST = withMetrics('/api/rooms', createRoomHandler)
