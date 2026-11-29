# NFR-O1 — Structured JSON logging (2026-11-30)

## Khoảng trống phát hiện

PRD 9.5 / architecture-decision "Cross-Cutting Concerns" yêu cầu JSON log cho
mọi event quan trọng:

> `room.created`, `room.joined`, `game.started`, `move.accepted`,
> `move.rejected`, `game.ended`, `player.disconnected`, `error.*`

Code trước đó chỉ có `console.log`/`console.error` text thường (`[ws] ...`)
và 2 `console.error` rời rạc ⇒ grep được nhưng **không parse được**, không gắn
được `gameId`/`playerId`, không phục vụ NFR-O2 (error tracking gắn anonymous ID).

## Implement

| Thành phần | File |
|---|---|
| Dependency-free structured JSON logger, output tương thích Pino | `src/server/log.ts` |
| 8 hằng event bắt buộc, inject `sink`/`now` để test | `src/server/log.ts` |
| `maskIp()` — chỉ 2 octet IPv4 / prefix IPv6, không PII đầy | `src/server/log.ts` |
| Wire event: `room.joined`, `game.started`, `move.accepted`, `move.rejected`, `game.ended`, `player.disconnected`, `error.*` | `src/server/ws/gateway.ts` |
| Wire event `room.created` | `src/app/api/rooms/route.ts` |
| Hướng dẫn lọc log JSON, quy tắc không PII | `docs/deploy.md` mục 7 |
| 9 unit test | `tests/unit/log.test.ts` |

Quyết định thiết kế:

- **Không dùng Pino** dù architecture đề xuất: thêm dependency tăng image + bề
  mặt supply-chain trên VPS $5/tháng. Output CÙNG FORMAT Pino
  (`{"level","event","ts",...}`) ⇒ đổi sau không sửa pipeline.
- Log **KHÔNG ĐƯỢC throw**: serialize lỗi (circular ref) ⇒ nuốt, request tiếp tục.
- `null`/`undefined` field bị bỏ — không in giá trị caller tưởng là đã bỏ qua.
- `move` dùng `encodeMove()` — **cùng ký hiệu 3 ký tự** với `move_log`
  (`H08`, không phải `H8`); KHÔNG tự +1 ở gateway (I3).
- `playerId` là anonymous UUID (không tên/email), IP chỉ 2 octet ⇒ không lộ
  UUID ra HTML công khai (NFR-S1) và không log secret/cookie/token.
- `error.upgrade_rejected` log `status` + IP masquerade, giúp debug rate limit
  mà không lộ cookie.

## Kiểm chứng

- `pnpm verify`: 99 file / **1268 test pass**, coverage 100%.
- Rebuild `app` + `ws` qua Docker; log thật trong container:
  - `app`: `{"event":"room.created",...,"code":"972220",...}`
  - `ws`: `{"event":"game.started",...,"isAi":true}`, `move.accepted` với
    `move:"H08"`/`"A01"`, `player.disconnected`, `game.ended`.
- E2E hồi quy qua Caddy: pages 30/30, daily 12/12, AI-match 17/17,
  rematch 13/13, health 4/4, alerts exit 0.
