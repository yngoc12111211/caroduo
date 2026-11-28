// FIXTURE (sandbox) — HỢP LỆ. core/ chỉ import shared/ + sibling.
import type { GameState } from '@/shared/types'
import { helper } from './helper'

export const ok: GameState | null = null
export const alsoOk = helper
