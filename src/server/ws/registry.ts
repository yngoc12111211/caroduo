/**
 * RAM registry cho phòng WS — story 4-1 D2/D4.
 *
 * CHỈ là cache subscribers + snapshot cuối. DB vẫn là nguồn sự thật: mỗi lần
 * join đều hydrate lại từ DB (Gap G1), nên restart WS không làm treo ván.
 */

import type { WebSocket } from 'ws'

import type { RoomView } from '../repo/room-view'

export interface RoomEntry {
  /** Snapshot cuối gửi cho client — có thể cũ; join luôn hydrate lại từ DB. */
  view: RoomView
  /** playerId (UUID thuần từ cookie) → socket hiện tại. 1 slot/player (D4). */
  readonly players: Map<string, WebSocket>
}

export class RoomRegistry {
  private readonly rooms = new Map<string, RoomEntry>()

  get(code: string): RoomEntry | undefined {
    return this.rooms.get(code)
  }

  /** Tạo entry nếu chưa có; trả entry hiện tại nếu đã có. */
  ensure(code: string, view: RoomView): RoomEntry {
    let entry = this.rooms.get(code)
    if (entry === undefined) {
      entry = { view, players: new Map() }
      this.rooms.set(code, entry)
    } else {
      entry.view = view
    }
    return entry
  }

  /**
   * Gắn socket vào phòng. Nếu cùng playerId đã có socket cũ ⇒ terminate rồi
   * thay thế (D4) — tránh duplicate stream sau reconnect.
   * @returns socket cũ bị thay thế (nếu có).
   */
  attach(code: string, playerId: string, socket: WebSocket, view: RoomView): WebSocket | null {
    const entry = this.ensure(code, view)
    const previous = entry.players.get(playerId) ?? null
    entry.players.set(playerId, socket)
    return previous !== socket ? previous : null
  }

  /** Gỡ socket theo playerId. Chỉ gỡ nếu đúng socket hiện tại (tránh race). */
  detach(code: string, playerId: string, socket: WebSocket): boolean {
    const entry = this.rooms.get(code)
    if (entry === undefined) return false
    if (entry.players.get(playerId) !== socket) return false
    entry.players.delete(playerId)
    if (entry.players.size === 0) this.rooms.delete(code)
    return true
  }

  /** Số người đang trong phòng — gửi cho peer, KHÔNG kèm UUID (D4). */
  count(code: string): number {
    return this.rooms.get(code)?.players.size ?? 0
  }

  /** Tìm mã phòng socket đang join (dùng khi `leave` / close). */
  findCode(socket: WebSocket): string | null {
    for (const [code, entry] of this.rooms) {
      for (const player of entry.players.values()) {
        if (player === socket) return code
      }
    }
    return null
  }

  get size(): number {
    return this.rooms.size
  }
}
