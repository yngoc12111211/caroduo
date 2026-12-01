import { describe, it, expect } from 'vitest'

import { publicOrigin } from '../../src/shared/public-origin'

const FALLBACK = 'https://caroduo.com'

describe('publicOrigin — link chia sẻ phải dùng host THẬT (bug 0.0.0.0:3000)', () => {
  it('dùng Host khi không có proxy', () => {
    expect(
      publicOrigin({ forwardedHost: null, forwardedProto: null, host: 'caroduo.com', fallbackOrigin: FALLBACK }),
    ).toBe('https://caroduo.com')
  })

  it('ưu tiên X-Forwarded-Host (Caddy/tunnel) hơn Host nội bộ', () => {
    expect(
      publicOrigin({
        forwardedHost: 'abc.trycloudflare.com',
        forwardedProto: 'https',
        host: '0.0.0.0:3000',
        fallbackOrigin: FALLBACK,
      }),
    ).toBe('https://abc.trycloudflare.com')
  })

  it('lấy phần tử đầu của danh sách X-Forwarded-Host', () => {
    expect(
      publicOrigin({
        forwardedHost: 'first.example, second.example',
        forwardedProto: 'https, http',
        host: '0.0.0.0:3000',
        fallbackOrigin: FALLBACK,
      }),
    ).toBe('https://first.example')
  })

  it('host wildcard bind 0.0.0.0:3000 rơi xuống fallback', () => {
    expect(
      publicOrigin({ forwardedHost: null, forwardedProto: null, host: '0.0.0.0:3000', fallbackOrigin: FALLBACK }),
    ).toBe(FALLBACK)
  })

  it('IPv6 wildcard [::] rơi xuống fallback', () => {
    expect(
      publicOrigin({ forwardedHost: null, forwardedProto: null, host: '[::]:3000', fallbackOrigin: FALLBACK }),
    ).toBe(FALLBACK)
  })

  it('X-Forwarded-Host rác 0.0.0.0 cũng rơi xuống fallback', () => {
    expect(
      publicOrigin({ forwardedHost: '0.0.0.0:3000', forwardedProto: 'https', host: 'real.example', fallbackOrigin: FALLBACK }),
    ).toBe(FALLBACK)
  })

  it('host có ký tự lạ (header injection) rơi xuống fallback', () => {
    expect(
      publicOrigin({
        forwardedHost: 'evil.com/r/1?x=1 <script>',
        forwardedProto: 'https',
        host: 'real.example',
        fallbackOrigin: FALLBACK,
      }),
    ).toBe(FALLBACK)
  })

  it('giữ port khi chạy dev', () => {
    expect(
      publicOrigin({ forwardedHost: null, forwardedProto: null, host: 'localhost:3100', fallbackOrigin: 'http://localhost:3000' }),
    ).toBe('http://localhost:3100')
  })

  it('X-Forwarded-Proto http được tôn trọng', () => {
    expect(
      publicOrigin({ forwardedHost: 'dev.example', forwardedProto: 'http', host: '0.0.0.0:3000', fallbackOrigin: FALLBACK }),
    ).toBe('http://dev.example')
  })

  it('proto lạ thì lấy scheme từ fallback', () => {
    expect(
      publicOrigin({ forwardedHost: 'dev.example', forwardedProto: 'ws', host: null, fallbackOrigin: 'http://localhost' }),
    ).toBe('http://dev.example')
  })

  it('không có host nào ⇒ fallback nguyên vẹn', () => {
    expect(
      publicOrigin({ forwardedHost: null, forwardedProto: null, host: null, fallbackOrigin: FALLBACK }),
    ).toBe(FALLBACK)
  })

  it('host rỗng/toàn khoảng trắng ⇒ fallback', () => {
    expect(
      publicOrigin({ forwardedHost: '   ', forwardedProto: 'https', host: '', fallbackOrigin: FALLBACK }),
    ).toBe(FALLBACK)
  })

  it('không có header Host ⇒ dùng requestOrigin (test/gọi handler trực tiếp)', () => {
    expect(
      publicOrigin({
        forwardedHost: null,
        forwardedProto: null,
        host: null,
        requestOrigin: 'http://localhost:3100',
        fallbackOrigin: FALLBACK,
      }),
    ).toBe('http://localhost:3100')
  })

  it('requestOrigin cũng là wildcard bind ⇒ vẫn rơi xuống fallback', () => {
    expect(
      publicOrigin({
        forwardedHost: null,
        forwardedProto: null,
        host: null,
        requestOrigin: 'http://0.0.0.0:3000',
        fallbackOrigin: FALLBACK,
      }),
    ).toBe(FALLBACK)
  })

  it('header Host rác + requestOrigin dùng được ⇒ lấy requestOrigin, không lấy fallback', () => {
    expect(
      publicOrigin({
        forwardedHost: null,
        forwardedProto: null,
        host: '0.0.0.0:3000',
        requestOrigin: 'http://localhost:3200',
        fallbackOrigin: FALLBACK,
      }),
    ).toBe('http://localhost:3200')
  })

  it('header Host THẬT luôn thắng requestOrigin', () => {
    expect(
      publicOrigin({
        forwardedHost: null,
        forwardedProto: null,
        host: 'caroduo.com',
        requestOrigin: 'http://0.0.0.0:3000',
        fallbackOrigin: FALLBACK,
      }),
    ).toBe('https://caroduo.com')
  })
})
