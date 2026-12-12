/**
 * Ghi nhớ lựa chọn nhạc — phải "im lặng khi hỏng".
 *
 * localStorage ném lỗi ngay khi ĐỌC trong Safari riêng tư và khi bị chặn
 * cookie/storage. Nếu lỗi đó lan ra, cả cây React của layout sập — chỉ vì
 * không nhớ được việc bật nhạc.
 */

import { describe, it, expect } from 'vitest'

import {
  MUSIC_PREFERENCE_KEY,
  readMusicPreference,
  writeMusicPreference,
  type PreferenceStorage,
} from '../../src/client/music/preference'

function memoryStorage(initial: Record<string, string> = {}): PreferenceStorage & {
  data: Map<string, string>
} {
  const data = new Map(Object.entries(initial))
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value)
    },
  }
}

describe('music preference', () => {
  it('chưa có lựa chọn ⇒ mặc định tắt', () => {
    expect(readMusicPreference(memoryStorage())).toBe('off')
  })

  it('không có storage (SSR / bị chặn) ⇒ tắt, không throw', () => {
    expect(() => readMusicPreference(null)).not.toThrow()
    expect(readMusicPreference(null)).toBe('off')
    expect(() => writeMusicPreference('on', null)).not.toThrow()
  })

  it('đọc đúng "on"; giá trị lạ ⇒ tắt', () => {
    expect(readMusicPreference(memoryStorage({ [MUSIC_PREFERENCE_KEY]: 'on' }))).toBe('on')
    expect(readMusicPreference(memoryStorage({ [MUSIC_PREFERENCE_KEY]: 'off' }))).toBe('off')
    expect(readMusicPreference(memoryStorage({ [MUSIC_PREFERENCE_KEY]: 'yes' }))).toBe('off')
  })

  it('ghi rồi đọc lại đúng giá trị', () => {
    const store = memoryStorage()
    writeMusicPreference('on', store)
    expect(store.data.get(MUSIC_PREFERENCE_KEY)).toBe('on')
    expect(readMusicPreference(store)).toBe('on')

    writeMusicPreference('off', store)
    expect(readMusicPreference(store)).toBe('off')
  })

  it('storage ném lỗi ⇒ đọc tắt, ghi không throw', () => {
    const hostile: PreferenceStorage = {
      getItem: () => {
        throw new Error('SecurityError')
      },
      setItem: () => {
        throw new Error('QuotaExceededError')
      },
    }
    expect(readMusicPreference(hostile)).toBe('off')
    expect(() => writeMusicPreference('on', hostile)).not.toThrow()
  })

  it('khoá không phải credential: không chứa pid/player/cookie', () => {
    expect(MUSIC_PREFERENCE_KEY).toBe('caroduo_music')
    expect(MUSIC_PREFERENCE_KEY).not.toMatch(/pid|player|cookie|token/i)
  })
})
