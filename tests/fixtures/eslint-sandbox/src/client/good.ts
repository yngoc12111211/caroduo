// FIXTURE (sandbox) — HỢP LỆ. Phải 0 lỗi.
import type { GameState } from '@/shared/types'
import { useState } from 'react'

export const ok = (): GameState | null => {
  const [v] = useState<GameState | null>(null)
  return v
}
