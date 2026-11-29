/**
 * Structured JSON logging — NFR-O1 (architecture: "Cross-Cutting Concerns").
 *
 * ── Tại sao không dùng Pino ────────────────────────────────────────────────
 * Architecture đề xuất Pino, nhưng thêm dependency làm tăng image và bề mặt
 * supply-chain trên VPS $5/tháng. Output ở đây CÙNG FORMAT dòng JSON mà Pino
 * phát ra (`{"level":...,"event":...,"ts":...,...}`) ⇒ sau này đổi sang Pino
 * không phải sửa log pipeline / Caddy / script parse.
 *
 * ── Không log gì ───────────────────────────────────────────────────────────
 * NFR-S1 + architecture: KHÔNG cookie, KHÔNG secret, KHÔNG IP đầy. `playerId`
 * là anonymous UUID đã tách khỏi cookie — gắn để debug rate limit (NFR-O2)
 * nhưng không kèm tên/email (vốn cũng không có). `roomCode` là mã 6 số tạm,
 * không phải định danh người.
 */

export type LogLevel = 'info' | 'warn' | 'error'

/** Các event bắt buộc của NFR-O1. Dùng hằng để không gõ sai tên ở caller. */
export const LogEvent = {
  ROOM_CREATED: 'room.created',
  ROOM_JOINED: 'room.joined',
  GAME_STARTED: 'game.started',
  MOVE_ACCEPTED: 'move.accepted',
  MOVE_REJECTED: 'move.rejected',
  GAME_ENDED: 'game.ended',
  PLAYER_DISCONNECTED: 'player.disconnected',
  ERROR: 'error.*',
} as const

export type KnownLogEvent = typeof LogEvent[keyof typeof LogEvent]

export interface LogFields {
  readonly [key: string]: string | number | boolean | null | undefined
}

export interface LoggerSink {
  (line: string): void
}

/**
 * Ghi một dòng JSON. Injectable `sink` để test không cần spy console; mặc định
 * `console.log`/`console.error` theo level — vẫn ra stdout/stderr của Docker.
 * Không ném khi serialize thất bại (log KHÔNG ĐƯỢC làm hỏng request/game).
 */
export function logJson(
  level: LogLevel,
  event: KnownLogEvent | (string & {}),
  fields: LogFields = {},
  sink?: LoggerSink,
  now: () => Date = () => new Date(),
): void {
  try {
    const record: Record<string, unknown> = {
      level,
      event,
      ts: now().toISOString(),
    }
    // Bỏ field null/undefined — JSON.stringify giữ `null`, làm nhiễu output và
    // có thể lộ giá trị caller tưởng là đã bỏ qua (vd err: null).
    for (const [key, value] of Object.entries(fields)) {
      if (value === undefined || value === null) continue
      record[key] = value
    }
    const line = JSON.stringify(record)
    const write = sink ?? (level === 'error' ? console.error : console.log)
    write(line)
  } catch {
    // NFR: measurement/logging là phụ, không được throw xuyên request.
  }
}

/** Chỉ 2 octet đầu IP — đủ để debug rate limit, không phải PII đầy (architecture). */
export function maskIp(ip: string | undefined): string | undefined {
  if (ip === undefined) return undefined
  const ipv4 = /^(\d{1,3})\.(\d{1,3})\.\d+\.\d+$/.exec(ip)
  if (ipv4 !== null) return `${ipv4[1]}.${ipv4[2]}.x.x`
  // IPv6 / unknown: chỉ giữ prefix /32 để vẫn có tín hiệu mà không lộ đầy.
  return ip.includes(':') ? `${ip.split(':').slice(0, 2).join(':')}:xxxx` : undefined
}
