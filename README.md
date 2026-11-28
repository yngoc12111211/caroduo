# CaroDuo

Cờ caro trực tuyến — chơi cùng bạn bè bằng một đường link, không cần cài app, không cần tài khoản.

> **Trạng thái:** đang dựng nền tảng (story 1-1). Chưa có game.

---

## Chạy local

```bash
cp .env.example .env
docker compose up --build
```

Mở **https://localhost**

Lần đầu sẽ thấy cảnh báo chứng chỉ. Đó là bình thường — Caddy dùng CA riêng. Xem cách trust bên dưới.

---

## Trust root CA của Caddy (để hết cảnh báo chứng chỉ)

**Windows**

```powershell
docker compose cp caddy:/data/caddy/pki/authorities/local/root.crt .
# Double-click root.crt → Install Certificate → Local Machine → Trusted Root Certification Authorities
```

**macOS**

```bash
docker compose cp caddy:/data/caddy/pki/authorities/local/root.crt .
sudo security add-trusted-cert -d -r trustRoot -k /Library/Keychains/System.keychain root.crt
```

**Linux**

```bash
docker compose cp caddy:/data/caddy/pki/authorities/local/root.crt .
sudo cp root.crt /usr/local/share/ca-certificates/caddy-root.crt
sudo update-ca-certificates
```

---

## Kiến trúc

```
                    ┌─────────────┐
   https://localhost│   Caddy     │  TLS + reverse proxy
                    └──────┬──────┘
                    ┌──────┴──────┐
                    ▼             ▼
              ┌──────────┐  ┌──────────┐
              │   app    │  │    ws    │
              │ Next.js  │  │  gateway │
              │  :3000   │  │  :3001   │
              └────┬─────┘  └────┬─────┘
                   └──────┬──────┘
                          ▼
                    ┌──────────┐
                    │    db    │
                    │ postgres │
                    │  :5432   │
                    └──────────┘
```

**Vì sao `app` và `ws` là 2 container riêng?** Next.js standalone không hỗ trợ gắn WebSocket server vào cùng HTTP server một cách chính thức. Làm gộp cần hack, và nếu hack sai thì phải làm lại toàn bộ Dockerfile. Hai container dùng **cùng một image**, khác nhau ở `command` — chỉ build một lần.

---

## Cấu trúc thư mục

```
src/
├─ app/       Next.js App Router — routes + pages
├─ core/      Engine luật + AI. KHÔNG import gì ngoài shared/types
├─ client/    Component bàn cờ. KHÔNG import core/rules
├─ server/    WS gateway, repo (SQL), service
└─ shared/    Type dùng chung client + server
```

Ranh giới này được **ESLint cưỡng chế** từ story 1-2. Đừng phá.

---

## Lệnh

| Lệnh | Việc |
|---|---|
| `pnpm dev` | Next.js dev server (không có WS, không có HTTPS) |
| `pnpm build` | Build Next.js standalone + biên dịch WS gateway |
| `pnpm typecheck` | Kiểm tra TypeScript strict |
| `pnpm start:ws` | Chạy WS gateway từ `dist/` (sau khi build) |
| `node scripts/verify-ws.cjs` | Verify WS gateway: ping/pong, RTT, shutdown sạch |

---

## Biến môi trường

Xem `.env.example`. Bắt buộc phải có:

| Biến | Dùng cho |
|---|---|
| `POSTGRES_PASSWORD` | Mật khẩu DB. `docker compose` từ chối chạy nếu thiếu |
| `DATABASE_URL` | Chuỗi kết nối, host là `db` (tên service) |
| `COOKIE_HMAC_SECRET` | Ký cookie anonymous ID (story 3-1) |

Sinh secret:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

---

## Gotcha đã gặp

**Next.js standalone không copy `static/` và `public/`.** `.next/standalone` chỉ chứa `server.js` + node_modules đã tree-shake. Nếu Dockerfile quên 2 dòng `COPY`, trang vẫn trả **HTTP 200** nhưng **mất toàn bộ CSS/JS** — không có lỗi nào trong log. Đã verify bằng thực nghiệm: trước copy 0/5 file JS trả 200, sau copy 5/5.
