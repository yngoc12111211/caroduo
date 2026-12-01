# AQ1 — PoC socket capacity (đo qua Cloudflare Quick Tunnel)

> **Lưu ý quan trọng:** đây là số đo **proxy trên máy dev**, KHÔNG phải số đo thật trên
> Hetzner CX22. Kết quả chỉ chứng minh gateway/stack chịu được tải nhỏ và probe script
> hoạt động end-to-end. Số liệu chính thức cho AQ1 vẫn phải đo trên VPS thật.

## Metadata

- **Ngày chạy**: 2026-12-01
- **Môi trường**: Docker Compose local (Windows + Docker Desktop) + Cloudflare Quick Tunnel
- **Target**: `https://nuts-hanging-subsequently-utah.trycloudflare.com`
- **URL WS**: `wss://nuts-hanging-subsequently-utah.trycloudflare.com/ws`
- **Commit**: `74e115d`
- **Ghi chú**: probe chạy TỪ CÙNG MÁY với server, nên RTT phản ánh loopback + 1 vòng
  Cloudflare edge (HKG), không phản ánh Singapore→VN.

## Lệnh chạy

```bash
node scripts/capacity-probe.mjs \
  wss://nuts-hanging-subsequently-utah.trycloudflare.com/ws \
  50 15 \
  https://nuts-hanging-subsequently-utah.trycloudflare.com
```

## Kết quả thô

```text
AQ1 capacity probe → wss://nuts-hanging-subsequently-utah.trycloudflare.com/ws
target=50 socket, duration=15s, ping mỗi 1000ms

opened=50/50  failed=0  dropped=0
pongs=750  timeouts=0  elapsed=35.0s
RTT p50=102.0ms  p95=328.0ms  p99=394.0ms

PASS — đạt mục tiêu
```

## Tổng hợp

| Chỉ số | Giá trị |
|---|---:|
| Target sockets | 50 |
| Duration (s) | 15 |
| Sockets mở thành công | 50 / 50 (100%) |
| Disconnect giữa chừng | 0 |
| Pongs nhận được | 750 |
| Ping timeout | 0 |
| RTT p50 | 102 ms |
| RTT p95 | 328 ms |
| RTT p99 | 394 ms |

## Quan sát

- 50 socket đồng thời qua tunnel: không fail, không drop, không timeout.
- p95/p99 cao hơn p50 do cloudflared + Cloudflare edge HKG trên cùng máy dev.
- `elapsed=35s` cho duration 15s vì script đợi đóng socket tuần tự.

## Kết luận AQ1

- [x] Probe script chạy đúng end-to-end qua HTTPS/WSS công khai.
- [x] Gateway + T3 idle timeout + rate limit không chặn nhầm probe hợp lệ.
- [ ] **Chưa đạt yêu cầu AQ1 chính thức** — cần đo lại trên Hetzner CX22 (2 vCPU/4GB) với
      target lớn hơn (200–1000 socket) và chạy từ máy khác VPS.

## Hành động tiếp theo

1. Deploy CX22 (B2), trỏ domain.
2. Chạy `node scripts/capacity-probe.mjs wss://<domain>/ws 500 60 https://<domain>` từ
   máy khác VPS.
3. Điền lại file này (hoặc tạo `aq1-capacity-probe-YYYY-MM-DD.md`) với số liệu thật.
