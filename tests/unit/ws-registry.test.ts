/** Story 4-1 AC4 — RAM registry: 1 slot/player, broadcast count, không lộ UUID. */

import { describe, it, expect, vi } from 'vitest'
import type { WebSocket } from 'ws'

import { RoomRegistry } from '../../src/server/ws/registry'
import { viewFor, type RoomInfo } from '../../src/server/repo/room-view'

function socket(): WebSocket {
  return { terminate: vi.fn() } as unknown as WebSocket
}

const room: RoomInfo = {
  id: '11111111-2222-4333-8444-555555555555',
  code: '123456',
  mode: 'realtime',
  ruleSet: 'vn',
  openingRule: 'none',
  boardSize: 15,
  status: 'waiting',
  turnSeconds: 0,
  bestOf: 1,
}
const view = viewFor(room, null)

describe('RoomRegistry', () => {
  it('join 2 player ⇒ count=2, findCode đúng', () => {
    const registry = new RoomRegistry()
    const a = socket()
    const b = socket()
    expect(registry.attach('123456', 'player-a', a, view)).toBeNull()
    expect(registry.attach('123456', 'player-b', b, view)).toBeNull()
    expect(registry.count('123456')).toBe(2)
    expect(registry.findCode(a)).toBe('123456')
    expect(registry.findCode(b)).toBe('123456')
  })

  it('cùng playerId join lại ⇒ terminate socket cũ, count vẫn 1', () => {
    const registry = new RoomRegistry()
    const oldSocket = socket()
    const newSocket = socket()
    registry.attach('123456', 'player-a', oldSocket, view)
    const replaced = registry.attach('123456', 'player-a', newSocket, view)
    // Registry CHỈ trả socket cũ — gateway gọi replaced?.terminate() (D4).
    expect(replaced).toBe(oldSocket)
    expect(registry.count('123456')).toBe(1)
    expect(registry.findCode(oldSocket)).toBeNull()
    expect(registry.findCode(newSocket)).toBe('123456')
  })

  it('detach socket cũ (race) ⇒ KHÔNG xóa socket mới', () => {
    const registry = new RoomRegistry()
    const oldSocket = socket()
    const newSocket = socket()
    registry.attach('123456', 'player-a', oldSocket, view)
    registry.attach('123456', 'player-a', newSocket, view)
    expect(registry.detach('123456', 'player-a', oldSocket)).toBe(false)
    expect(registry.count('123456')).toBe(1)
  })

  it('detach socket cuối ⇒ xóa room khỏi registry (simulate restart)', () => {
    const registry = new RoomRegistry()
    const a = socket()
    registry.attach('123456', 'player-a', a, view)
    expect(registry.size).toBe(1)
    expect(registry.detach('123456', 'player-a', a)).toBe(true)
    expect(registry.size).toBe(0)
    expect(registry.get('123456')).toBeUndefined()
  })

  it('view được cập nhật khi hydrate lại từ DB', () => {
    const registry = new RoomRegistry()
    registry.attach('123456', 'player-a', socket(), view)
    const fresh = viewFor({ ...room, status: 'expired' }, null)
    registry.ensure('123456', fresh)
    expect(registry.get('123456')?.view.kind).toBe('expired')
  })
})
