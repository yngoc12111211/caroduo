/**
 * Khoá bất biến: MỌI mã lỗi REST server gửi đi phải có câu tiếng Việt.
 *
 * ── Lỗi bắt được 2026-12-11 ────────────────────────────────────────────────
 * Cùng lớp với `noticeFor`: client render `body.error` THÔ.
 *   - `new-room-form`: `setMessage(body.note ?? body.error ?? ...)` ⇒
 *     `invalid_settings` / `room_code_exhausted` hiện nguyên id.
 *   - `DeleteDataButton`: `setMessage(String(body.error ?? ...))` ⇒
 *     `missing_player_id` hiện nguyên id ngay trên nút xoá dữ liệu.
 *
 * ── Vì sao test quét SOURCE thay vì liệt kê tay ────────────────────────────
 * Liệt kê tay chính là thứ đã sai: danh sách 29 mã viết trong test sẽ không
 * cập nhật khi ai thêm route mới. Quét mọi `error: '...'` literal trong
 * `src/app/api/**\/route.ts` thì mã THÊM SAU tự động bị bắt.
 */

import { describe, it, expect } from 'vitest'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import {
  KNOWN_REST_ERROR_CODES,
  apiErrorMessage,
} from '../../src/shared/api-error-copy'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')

/** Mọi `route.ts` dưới `src/app/api`, đệ quy. */
function routeFiles(dir: string): string[] {
  const out: string[] = []
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry)
    if (statSync(full).isDirectory()) out.push(...routeFiles(full))
    else if (entry === 'route.ts') out.push(full)
  }
  return out
}

/**
 * Trích `error: '<code>'` từ mọi route.
 *
 * Chỉ bắt literal chuỗi ngay sau `error:` — đó là hình dạng duy nhất trong
 * codebase này (`NextResponse.json({ error: 'x' })`). Biến động
 * (`error: outcome.error`) không quét được ở đây, nên có test riêng cho
 * `MoveErrorCode` bên dưới.
 */
function restErrorCodes(): string[] {
  const codes = new Set<string>()
  for (const file of routeFiles(path.join(repoRoot, 'src/app/api'))) {
    const source = readFileSync(file, 'utf8')
    for (const match of source.matchAll(/error:\s*'([a-z][a-z0-9_]*)'/g)) {
      codes.add(match[1] as string)
    }
    // Hình dạng dự phòng trong chính biểu thức: `error: checked.error ?? 'invalid_ssv'`.
    for (const match of source.matchAll(/error:\s*[^,\n]*\?\?\s*'([a-z][a-z0-9_]*)'/g)) {
      codes.add(match[1] as string)
    }
  }
  return [...codes].sort()
}

/** Mọi `.ts` dưới `src/server`, đệ quy — nơi repo khai mã lỗi động. */
function serverFiles(dir: string): string[] {
  const out: string[] = []
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry)
    if (statSync(full).isDirectory()) out.push(...serverFiles(full))
    else if (entry.endsWith('.ts')) out.push(full)
  }
  return out
}

/**
 * Mã lỗi khai trong `src/server/**` — route trả `{ error: outcome.error }` nên
 * mã thật nằm ở đây, không phải literal trong route.
 *
 * Ví dụ: `ad-sessions.ts` trả `already_done` / `expired` / `minor` / `cap`;
 * `daily-puzzle.ts` trả `wrong_move` / `player_missing`.
 */
function serverErrorCodes(): string[] {
  const codes = new Set<string>()
  for (const file of serverFiles(path.join(repoRoot, 'src/server'))) {
    const source = readFileSync(file, 'utf8')
    for (const match of source.matchAll(/error:\s*'([a-z][a-z0-9_]*)'/g)) {
      codes.add(match[1] as string)
    }
    // Hình dạng `type SolveErrorCode = 'a' | 'b'`.
    for (const match of source.matchAll(/export type \w*ErrorCode =\s*([^\n]+)/g)) {
      for (const lit of (match[1] as string).matchAll(/'([a-z][a-z0-9_]*)'/g)) {
        codes.add(lit[1] as string)
      }
    }
  }
  return [...codes].sort()
}

/**
 * Mã động lấy từ repo (`outcome.error`) — không hiện trong literal.
 * Đọc từ union `MoveErrorCode` để mã thêm sau vẫn bị bắt.
 */
function moveErrorCodes(): string[] {
  const source = readFileSync(path.join(repoRoot, 'src/server/repo/moves.ts'), 'utf8')
  const start = source.indexOf('export type MoveErrorCode =')
  expect(start).toBeGreaterThan(-1)
  const end = source.indexOf('\n\n', start)
  const block = source.slice(start, end)
  return [...block.matchAll(/'([A-Z][A-Z0-9_]+)'/g)].map((m) =>
    (m[1] as string).toLowerCase(),
  )
}

/**
 * Mã của `/rematch` — route trả `{ error: outcome.error }`, KHÔNG phải literal.
 * Đọc union `RematchError` để danh sách không lệch khi repo thêm mã.
 */
function rematchErrorCodes(): string[] {
  const source = readFileSync(path.join(repoRoot, 'src/server/repo/rematch.ts'), 'utf8')
  const start = source.indexOf('export type RematchError =')
  expect(start).toBeGreaterThan(-1)
  const end = source.indexOf('\n\n', start)
  const block = source.slice(start, end)
  return [...block.matchAll(/'([a-z][a-z0-9_]*)'/g)].map((m) => m[1] as string)
}

/**
 * Lấy đối số của mỗi lời gọi `setMessage(` / `setError(` / `setNotice(` bằng
 * cách cân ngoặc. Chỉ những chuỗi này mới thật sự ĐI RA MÀN HÌNH.
 *
 * ── Vì sao không quét cả file bằng regex ───────────────────────────────────
 * `RewardedHint` có `throw new Error(String(json.error ?? 'reward_failed'))`
 * — cùng hình dạng với lỗi, nhưng mã đó KHÔNG hiển thị: nó chỉ vào
 * `err.message` rồi so sánh với `'ad_closed_early'` để chọn câu. Quét cả file
 * sẽ báo sai. Chỉ đối số của hàm set* mới là chữ cho người dùng.
 */
function setCallArguments(source: string): string[] {
  const out: string[] = []
  const pattern = /set(?:Message|Error|Notice)\s*\(/g
  for (const match of source.matchAll(pattern)) {
    const start = (match.index ?? 0) + match[0].length
    let depth = 1
    let i = start
    // Bỏ qua chuỗi để ngoặc trong chuỗi không làm lệch độ sâu.
    while (i < source.length && depth > 0) {
      const ch = source[i]
      if (ch === '"' || ch === "'" || ch === '`') {
        const quote = ch
        i += 1
        while (i < source.length && source[i] !== quote) {
          if (source[i] === '\\') i += 1
          i += 1
        }
        i += 1
        continue
      }
      if (ch === '(') depth += 1
      else if (ch === ')') depth -= 1
      i += 1
    }
    out.push(source.slice(start, i - 1))
  }
  return out
}

describe('apiErrorMessage — mọi mã lỗi REST đều có câu tiếng Việt', () => {
  const codes = restErrorCodes()

  it('trích được mã thật (test không xanh rỗng)', () => {
    // 29 mã ở thời điểm 2026-12-11. Đặt sàn thấp để không phải sửa test mỗi
    // lần thêm route, nhưng đủ cao để regex hỏng là lộ ngay.
    expect(codes.length).toBeGreaterThanOrEqual(20)
    expect(codes).toContain('missing_player_id')
    expect(codes).toContain('invalid_settings')
    expect(codes).toContain('room_code_exhausted')
  })

  it.each(restErrorCodes())(
    '%s ⇒ dịch được, KHÔNG trả lại id thô',
    (code) => {
      const fallback = '__FALLBACK__'
      const message = apiErrorMessage(code, fallback)
      expect(message).not.toBe(fallback)
      expect(message).not.toBe(code)
      expect(message.length).toBeGreaterThan(0)
      expect(message).not.toContain('undefined')
      expect(message).not.toMatch(/[0-9a-f]{8}-[0-9a-f]{4}-/)
    },
  )

  it.each(moveErrorCodes())(
    'MoveErrorCode %s (đi qua body.error) ⇒ cũng dịch được',
    (code) => {
      const fallback = '__FALLBACK__'
      expect(apiErrorMessage(code, fallback)).not.toBe(fallback)
    },
  )

  it.each(rematchErrorCodes())(
    'RematchError %s (đi qua body.error) ⇒ cũng dịch được',
    (code) => {
      const fallback = '__FALLBACK__'
      expect(apiErrorMessage(code, fallback)).not.toBe(fallback)
    },
  )

  it.each(serverErrorCodes())(
    'mã server %s (route trả `{ error: outcome.error }`) ⇒ cũng dịch được',
    (code) => {
      const fallback = '__FALLBACK__'
      expect(apiErrorMessage(code, fallback)).not.toBe(fallback)
    },
  )

  it('mã lạ ⇒ trả fallback của caller, không trả id thô', () => {
    expect(apiErrorMessage('totally_unknown_code', 'Câu dự phòng.')).toBe('Câu dự phòng.')
  })

  it('đầu vào không phải chuỗi ⇒ trả fallback (không "undefined")', () => {
    for (const bad of [undefined, null, 42, {}, '']) {
      expect(apiErrorMessage(bad, 'Câu dự phòng.')).toBe('Câu dự phòng.')
    }
  })

  it('bảng KHÔNG chứa mã thừa ngoài route (không nhãn chết)', () => {
    // Mã phải có thật ở một trong ba nguồn: literal trong route, union
    // `MoveErrorCode`, union `RematchError`. Nếu ai xoá route/repo thì nhãn ở
    // đây thành rác và che mất mã mới cùng tên.
    const fromRoutes = new Set([
      ...restErrorCodes(),
      ...moveErrorCodes(),
      ...rematchErrorCodes(),
      ...serverErrorCodes(),
    ])
    const orphans = KNOWN_REST_ERROR_CODES.filter((code) => !fromRoutes.has(code))
    expect(orphans).toEqual([])
  })
})

/** Mọi `.tsx` dưới `src/` đệ quy. */
function tsxFiles(dir: string): string[] {
  const out: string[] = []
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry)
    if (statSync(full).isDirectory()) out.push(...tsxFiles(full))
    else if (entry.endsWith('.tsx')) out.push(full)
  }
  return out
}

describe('guard — không .tsx nào render mã lỗi REST thô', () => {
  const files = tsxFiles(path.join(repoRoot, 'src'))

  it('quét được file thật (test không xanh rỗng)', () => {
    expect(files.length).toBeGreaterThan(15)
  })

  it('không file nào đặt `body.error` thẳng vào chữ hiển thị', () => {
    // Hình dạng đã gây lỗi: đối số của `setMessage`/`setError`/`setNotice`
    // chứa `<gì đó>.error` nhưng KHÔNG đi qua `apiErrorMessage`. Đó chính là
    // chỗ người chơi đọc thấy `missing_player_id`.
    const offenders: string[] = []
    for (const file of files) {
      const source = readFileSync(file, 'utf8')
      for (const arg of setCallArguments(source)) {
        if (/\.error\b/.test(arg) && !/apiErrorMessage/.test(arg)) {
          offenders.push(`${path.relative(repoRoot, file)}: ${arg.trim().slice(0, 80)}`)
        }
      }
      /**
       * Hình dạng thứ hai — `RoomSeat` / `CorrespondenceSeat`:
       *   setError(body.message ?? 'Không vào được phòng. Thử lại.')
       *
       * Chỉ đọc `message` là ĐÚNG cho `room_unavailable` (route viết sẵn câu),
       * nhưng SAI cho 401 `missing_player_id` / 400 `invalid_code` — hai mã đó
       * không có `message`, nên người chơi nhận "Thử lại." trong khi cookie
       * hết hạn thì thử lại bao nhiêu lần cũng không qua.
       *
       * CHỈ xét `message` của RESPONSE BODY (`body`/`json`/`data`/`res`).
       * `QuickPlay` có `err.message` từ `Error` do chính client tạo — chuỗi đó
       * đã là tiếng Việt và không phải mã lỗi server, nên bỏ qua.
       */
      const responseMessage = /\b(?:body|json|data|res|response)\.message\b/
      for (const arg of setCallArguments(source)) {
        if (responseMessage.test(arg) && !/\.error\b/.test(arg)) {
          offenders.push(
            `${path.relative(repoRoot, file)} (chỉ message): ${arg.trim().slice(0, 60)}`,
          )
        }
      }
    }
    expect(offenders).toEqual([])
  })
})
