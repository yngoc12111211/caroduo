# AQ2 — RTT Singapore → Việt Nam (đo qua Cloudflare Quick Tunnel)

> **Lưu ý quan trọng:** số đo này chạy từ **máy dev tại VN** tới **server cũng trên máy đó**
> qua Cloudflare edge (HKG). Nó KHÔNG phải RTT Singapore→VN thật. Giá trị dùng để xác
> nhận script + đường đi end-to-end hoạt động. Số liệu chính thức vẫn cần VPS CX22 (SG).

## Metadata

- **Ngày chạy**: 2026-12-01
- **Vị trí chạy probe**: Việt Nam (máy dev), mạng Ethernet nhà
- **Target**: `https://nuts-hanging-subsequently-utah.trycloudflare.com`
- **URL WS**: `wss://nuts-hanging-subsequently-utah.trycloudflare.com/ws`
- **Samples**: 10
- **Commit**: `74e115d`
- **Ghi chú**: server và probe cùng máy ⇒ đường đi thực tế là
  máy → Cloudflare edge (HKG) → tunnel → máy.

## Lệnh chạy

```bash
node scripts/rtt-probe.mjs \
  https://nuts-hanging-subsequently-utah.trycloudflare.com \
  wss://nuts-hanging-subsequently-utah.trycloudflare.com/ws \
  10
```

## Kết quả thô

```text
AQ2 RTT probe → https://nuts-hanging-subsequently-utah.trycloudflare.com / wss://nuts-hanging-subsequently-utah.trycloudflare.com/ws

HTTP /health: n=10 p50=124.0ms p95=1061.0ms p99=1061.0ms
WS ping/pong: n=17 p50=129.0ms p95=161.0ms p99=161.0ms
HTTP move round-trip: n=9 p50=155.0ms p95=164.0ms p99=164.0ms

Đối chiếu: HTTP p95 < 300ms, WS p95 < 300ms, move p95 < 500ms ⇒ trải nghiệm tốt.
```

## Tổng hợp

| Đo lường | n | p50 | p95 | p99 | Ngưỡng | Kết quả |
|---|---:|---:|---:|---:|---|---|
| HTTP GET `/health` | 10 | 124 ms | 1061 ms | 1061 ms | p95 < 300 ms | **vượt ngưỡng** (cold start tunnel) |
| WS ping/pong | 17 | 129 ms | 161 ms | 161 ms | p95 < 300 ms | đạt |
| Move round-trip | 9 | 155 ms | 164 ms | 164 ms | p95 < 500 ms | đạt |

## Quan sát

- HTTP p95 1061ms là outlier do request đầu qua tunnel chưa có kết nối ấm; các mẫu sau
  nhanh hơn nhiều (p50 124ms).
- WS và move round-trip đều ổn định, chênh lệch p50↔p99 nhỏ (~35ms) ⇒ đường tunnel ổn định
  khi đã thiết lập.
- Chưa có packet loss hay timeout.

## Kết luận AQ2

- [x] Script chạy đúng, đo được cả 3 tầng HTTP/WS/move.
- [x] WS + move round-trip đạt ngưỡng trải nghiệm tốt.
- [ ] **Chưa đạt yêu cầu AQ2 chính thức** — cần đo lại từ VN tới VPS **Singapore thật**,
      vì qua tunnel thì server cũng ở VN.

## Hành động tiếp theo

1. Deploy CX22 Singapore (B2).
2. Chạy lại probe từ máy VN:
   `node scripts/rtt-probe.mjs https://<domain> wss://<domain>/ws 30`
3. Tạo `aq2-rtt-probe-YYYY-MM-DD.md` với số liệu thật và so ngưỡng PRD.
