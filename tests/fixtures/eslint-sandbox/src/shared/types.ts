// FIXTURE (sandbox) — HỢP LỆ. shared/ là lá của cây phụ thuộc.
import { z } from 'zod'

export type GameState = { id: string }
export const schema = z.object({ id: z.string() })
