/**
 * AQ3 — config provider ads: fail-safe & format chữ ký.
 * Không bao giờ bật ads khi thiếu secret/ad unit/network code.
 */

import { describe, it, expect } from 'vitest'

import { adsConfigFromEnv } from '../../src/server/ads/config'

const SECRET = 'a-very-long-shared-secret-for-ssv-testing-2026'
const BASE = { ADS_PROVIDER: 'gam' }

/** ProcessEnv có NODE_ENV bắt buộc theo @types/node — test chỉ cần cast. */
const cfg = (o: Record<string, string>) => adsConfigFromEnv(o as NodeJS.ProcessEnv)

describe('ads config', () => {
  it('mặc định là none', () => {
    expect(cfg({}).provider).toBe('none')
  })

  it('gam cần đủ secret + ad unit (+ network code trên production)', () => {
    expect(cfg({ ...BASE }).provider).toBe('none')
    expect(cfg({ ...BASE, AD_SSV_SECRET: SECRET }).provider).toBe('none')
    expect(
      cfg({ ...BASE, AD_SSV_SECRET: SECRET, AD_SSV_AD_UNIT: '/x/rewarded' }).provider,
    ).toBe('gam')
    expect(
      cfg({
        ...BASE,
        NODE_ENV: 'production',
        AD_SSV_SECRET: SECRET,
        AD_SSV_AD_UNIT: '/x/rewarded',
      }).provider,
    ).toBe('none')
    expect(
      cfg({
        ...BASE,
        NODE_ENV: 'production',
        AD_SSV_SECRET: SECRET,
        AD_SSV_AD_UNIT: '/x/rewarded',
        AD_GAM_NETWORK_CODE: '1234567890',
      }).provider,
    ).toBe('gam')
  })

  it('secret ngắn hơn 32 bytes ⇒ fail-safe về none', () => {
    expect(
      cfg({ ...BASE, AD_SSV_SECRET: 'too-short', AD_SSV_AD_UNIT: '/x' }).provider,
    ).toBe('none')
  })

  it('format mặc định caroduo, có thể chọn query', () => {
    expect(cfg({}).ssvFormat).toBe('caroduo')
    expect(cfg({ AD_SSV_FORMAT: 'query' }).ssvFormat).toBe('query')
    expect(cfg({ AD_SSV_FORMAT: 'bogus' }).ssvFormat).toBe('caroduo')
  })

  it('demo chỉ bật ngoài production hoặc có cờ rõ ràng', () => {
    expect(cfg({ ADS_PROVIDER: 'demo' }).provider).toBe('demo')
    expect(cfg({ ADS_PROVIDER: 'demo', NODE_ENV: 'production' }).provider).toBe('none')
    expect(
      cfg({
        ADS_PROVIDER: 'demo',
        NODE_ENV: 'production',
        ADS_ALLOW_DEMO_IN_PROD: 'true',
      }).provider,
    ).toBe('demo')
  })
})
