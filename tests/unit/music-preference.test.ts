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
  MUSIC_STYLE_KEY,
  SFX_PREFERENCE_KEY,
  readMusicPreference,
  readMusicStyle,
  readSfxPreference,
  writeMusicPreference,
  writeMusicStyle,
  writeSfxPreference,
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

describe('sfx preference — hiệu ứng mặc định BẬT, tách khỏi nhạc nền', () => {
  it('chưa có lựa chọn ⇒ bật (kể cả không có storage)', () => {
    expect(readSfxPreference(memoryStorage())).toBe(true)
    expect(readSfxPreference(null)).toBe(true)
  })

  it('chỉ đúng "off" mới tắt; giá trị lạ vẫn bật', () => {
    expect(readSfxPreference(memoryStorage({ [SFX_PREFERENCE_KEY]: 'off' }))).toBe(false)
    expect(readSfxPreference(memoryStorage({ [SFX_PREFERENCE_KEY]: 'on' }))).toBe(true)
    expect(readSfxPreference(memoryStorage({ [SFX_PREFERENCE_KEY]: 'maybe' }))).toBe(true)
  })

  it('ghi rồi đọc lại đúng; storage hỏng không throw', () => {
    const store = memoryStorage()
    writeSfxPreference(false, store)
    expect(store.data.get(SFX_PREFERENCE_KEY)).toBe('off')
    expect(readSfxPreference(store)).toBe(false)
    writeSfxPreference(true, store)
    expect(readSfxPreference(store)).toBe(true)

    const hostile: PreferenceStorage = {
      getItem: () => {
        throw new Error('SecurityError')
      },
      setItem: () => {
        throw new Error('QuotaExceededError')
      },
    }
    expect(readSfxPreference(hostile)).toBe(true)
    expect(() => writeSfxPreference(false, hostile)).not.toThrow()
    expect(() => writeSfxPreference(false, null)).not.toThrow()
  })

  it('khoá riêng, không phải credential', () => {
    expect(SFX_PREFERENCE_KEY).toBe('caroduo_sfx')
    expect(SFX_PREFERENCE_KEY).not.toBe(MUSIC_PREFERENCE_KEY)
    expect(SFX_PREFERENCE_KEY).not.toMatch(/pid|player|cookie|token/i)
  })
})

describe('music style preference', () => {
  it('chưa có lựa chọn ⇒ mặc định Ballad', () => {
    expect(readMusicStyle(memoryStorage())).toBe('ballad')
    expect(readMusicStyle(null)).toBe('ballad')
  })

  it('đọc đúng "ballad"/"lofi"/"chill"/"valse"; giá trị lạ ⇒ Ballad', () => {
    expect(readMusicStyle(memoryStorage({ [MUSIC_STYLE_KEY]: 'ballad' }))).toBe('ballad')
    expect(readMusicStyle(memoryStorage({ [MUSIC_STYLE_KEY]: 'lofi' }))).toBe('lofi')
    expect(readMusicStyle(memoryStorage({ [MUSIC_STYLE_KEY]: 'chill' }))).toBe('chill')
    expect(readMusicStyle(memoryStorage({ [MUSIC_STYLE_KEY]: 'valse' }))).toBe('valse')
    expect(readMusicStyle(memoryStorage({ [MUSIC_STYLE_KEY]: 'jazz' }))).toBe('ballad')
    // Rác JSON hay chuỗi rỗng cũng không được làm engine nhận style lạ.
    expect(readMusicStyle(memoryStorage({ [MUSIC_STYLE_KEY]: '' }))).toBe('ballad')
  })

  it('ghi rồi đọc lại đúng kiểu (kể cả Ballad/Valse); storage hỏng thì im lặng', () => {
    const store = memoryStorage()
    writeMusicStyle('lofi', store)
    expect(store.data.get(MUSIC_STYLE_KEY)).toBe('lofi')
    expect(readMusicStyle(store)).toBe('lofi')

    writeMusicStyle('valse', store)
    expect(store.data.get(MUSIC_STYLE_KEY)).toBe('valse')
    expect(readMusicStyle(store)).toBe('valse')

    writeMusicStyle('ballad', store)
    expect(store.data.get(MUSIC_STYLE_KEY)).toBe('ballad')
    expect(readMusicStyle(store)).toBe('ballad')

    const hostile: PreferenceStorage = {
      getItem: () => {
        throw new Error('SecurityError')
      },
      setItem: () => {
        throw new Error('QuotaExceededError')
      },
    }
    expect(readMusicStyle(hostile)).toBe('ballad')
    expect(() => writeMusicStyle('lofi', hostile)).not.toThrow()
    expect(() => writeMusicStyle('ballad', null)).not.toThrow()
  })

  it('khoá kiểu nhạc tách khỏi khoá bật/tắt và cũng không phải credential', () => {
    expect(MUSIC_STYLE_KEY).toBe('caroduo_music_style')
    expect(MUSIC_STYLE_KEY).not.toBe(MUSIC_PREFERENCE_KEY)
    expect(MUSIC_STYLE_KEY).not.toMatch(/pid|player|cookie|token/i)
  })
})
