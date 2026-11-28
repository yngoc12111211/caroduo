/**
 * Story 7-6 AC2 — `/health` phải phản ánh DB, không chỉ "process còn sống".
 *
 * App sống + DB chết = người chơi không làm được gì. Nếu `/health` trả 200 lúc
 * đó thì monitoring im lặng đúng lúc cần báo động nhất.
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { migrate } from '../../src/server/db/migrate'
import { dbHealthy } from '../../src/server/repo/health'
import { freshDb, type TestDb } from '../helpers/pglite'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const MIGRATIONS_DIR = path.join(repoRoot, 'db/migrations')

let ctx: TestDb

beforeEach(async () => {
  ctx = await freshDb()
})

afterEach(async () => {
  await ctx.close()
  vi.unstubAllEnvs()
  vi.resetModules()
})

describe('dbHealthy', () => {
  it('DB sống ⇒ ok', async () => {
    expect(await dbHealthy(ctx.db)).toBe('ok')
  })

  it('DB lỗi ⇒ error, KHÔNG ném ra ngoài', async () => {
    const broken = {
      query: async () => {
        throw new Error('connection refused')
      },
    }
    await expect(dbHealthy(broken as never)).resolves.toBe('error')
  })
})

describe('GET /health', () => {
  it('chưa cấu hình DATABASE_URL ⇒ 200 + db:skipped (app tĩnh vẫn phục vụ)', async () => {
    vi.stubEnv('DATABASE_URL', '')
    const { GET } = await import('../../src/app/health/route')
    const response = await GET()
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ status: 'ok', db: 'skipped' })
  })

  it('DB sống ⇒ 200 + db:ok', async () => {
    await migrate(ctx.db, MIGRATIONS_DIR)
    vi.stubEnv('DATABASE_URL', 'postgresql://test')
    // Inject DB: getDb() đọc env, nên thay module pool bằng stub.
    vi.doMock('../../src/server/db/pool', () => ({ getDb: () => ctx.db }))
    vi.resetModules()
    const mod = await import('../../src/app/health/route')
    const response = await mod.GET()
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ status: 'ok', db: 'ok' })
  })

  it('DB lỗi ⇒ 503 + db:error', async () => {
    vi.stubEnv('DATABASE_URL', 'postgresql://test')
    vi.doMock('../../src/server/db/pool', () => ({
      getDb: () => ({ query: async () => { throw new Error('down') } }),
    }))
    vi.resetModules()
    const { GET } = await import('../../src/app/health/route')
    const response = await GET()
    expect(response.status).toBe(503)
    expect(await response.json()).toEqual({ status: 'degraded', db: 'error' })
  })

  it('không lộ version / hostname / connection string', async () => {
    vi.stubEnv('DATABASE_URL', '')
    vi.resetModules()
    const { GET } = await import('../../src/app/health/route')
    const body = await (await GET()).text()
    expect(body).not.toContain('postgresql://')
    expect(body.toLowerCase()).not.toContain('hostname')
    expect(body.toLowerCase()).not.toContain('version')
  })

  it('response có cache-control no-store (không cache health)', async () => {
    vi.stubEnv('DATABASE_URL', '')
    vi.resetModules()
    const { GET } = await import('../../src/app/health/route')
    expect((await GET()).headers.get('cache-control')).toBe('no-store')
  })
})
