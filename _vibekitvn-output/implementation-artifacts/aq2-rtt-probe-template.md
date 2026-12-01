# AQ2 — Kết quả đo RTT Singapore → Việt Nam (template)

> Copy file này thành `aq2-rtt-probe-YYYY-MM-DD.md` rồi điền kết quả thật.

## Metadata

- **Ngày chạy**: YYYY-MM-DD
- **Người chạy**: 
- **Vị trí chạy probe**: (thành phố/mạng tại VN — bắt buộc ghi rõ)
- **Target**: (domain production/staging)
- **URL HTTPS base**: `https://<domain>`
- **URL WS**: `wss://<domain>/ws`
- **Samples**: 
- **Commit/phiên bản deploy**: 
- **Loại mạng/thiết bị**: (Wi-Fi/4G/5G, ISP, thiết bị)

## Lệnh chạy

```bash
node scripts/rtt-probe.mjs <https_base> <ws_url> [samples]

# Ví dụ:
node scripts/rtt-probe.mjs https://<domain> wss://<domain>/ws 10
```

**Lệnh thực tế đã chạy**:

```bash
# dán lệnh ở đây
```

## Kết quả thô (paste output)

```text
(paste output probe)
```

## Tổng hợp

| Đo lường | n | p50 (ms) | p95 (ms) | p99 (ms) | Ghi chú |
|---|---:|---:|---:|---:|---|
| HTTP GET `/health` |  |  |  |  |  |
| WS handshake/ping-pong |  |  |  |  |  |
| Move round-trip (nếu có) |  |  |  |  |  |

## Quan sát / bất thường

- 
- 

## Kết luận AQ2

- [ ] Đạt / chưa đạt ngưỡng chấp nhận được cho người chơi VN
- **Kết luận**: 
- **Rủi ro còn lại**: 
- **Hành động tiếp theo**: 

## Liên quan

- PRD: AQ2
- Script: `scripts/rtt-probe.mjs` (`pnpm probe:rtt`)
- Runbook: `docs/deploy.md`, `docs/TODO-outside-code.md`
