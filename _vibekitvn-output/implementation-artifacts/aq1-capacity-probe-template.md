# AQ1 — Kết quả PoC socket capacity (template)

> Copy file này thành `aq1-capacity-probe-YYYY-MM-DD.md` rồi điền kết quả thật.

## Metadata

- **Ngày chạy**: YYYY-MM-DD
- **Người chạy**: 
- **Môi trường chạy probe**: (máy khác VPS / trên VPS / local — ghi rõ)
- **Target**: (domain/staging/production-like)
- **URL WS**: `wss://<domain>/ws`
- **URL HTTP base**: `https://<domain>`
- **Commit/phiên bản deploy**: 
- **Ghi chú hạ tầng**: (Hetzner CX22 SG, cấu hình app/ws/db/caddy, giới hạn OS nếu có)

## Lệnh chạy

```bash
node scripts/capacity-probe.mjs <ws_url> <target_sockets> <duration_seconds> <https_base>

# Ví dụ từ script:
node scripts/capacity-probe.mjs wss://example.com/ws 200 30 https://example.com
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

| Chỉ số | Giá trị | Ghi chú |
|---|---:|---|
| Target sockets |  |  |
| Duration (s) |  |  |
| Sockets mở thành công |  |  |
| Tỷ lệ kết nối thành công (%) |  |  |
| Disconnect giữa chừng |  |  |
| Pongs nhận được |  |  |
| Ping timeout |  |  |
| RTT ping p50 (ms) |  |  |
| RTT ping p95 (ms) |  |  |
| RTT ping p99 (ms) |  |  |

## Quan sát / bất thường

- 
- 

## Kết luận AQ1

- [ ] Đạt / chưa đạt mục tiêu capacity mong muốn
- **Kết luận**: 
- **Rủi ro còn lại**: 
- **Hành động tiếp theo**: 

## Liên quan

- PRD/Architecture: AQ1, T3, NFR-S3
- Script: `scripts/capacity-probe.mjs` (`pnpm probe:capacity`)
- Runbook: `docs/deploy.md`, `docs/TODO-outside-code.md`
