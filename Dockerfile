# syntax=docker/dockerfile:1

# ============================================================
# CaroDuo — multi-stage Dockerfile cho Next.js 15 standalone + WS gateway
#
# 3 stage: deps → builder → runner
# Kết quả: 1 image chứa CẢ app lẫn ws. Chạy 2 container từ cùng image,
# khác nhau ở CMD. Nhờ vậy chỉ build 1 lần, layer dùng chung.
# ============================================================

# ---------- Stage 1: deps ----------
FROM node:22-alpine AS deps

# libc6-compat: cần cho một số native module trên Alpine
RUN apk add --no-cache libc6-compat

WORKDIR /app

# Copy riêng lockfile + manifest để tận dụng Docker layer cache.
# Chừng nào 2 file này chưa đổi, stage deps không chạy lại.
COPY package.json pnpm-lock.yaml ./

RUN corepack enable && corepack prepare pnpm@9.15.9 --activate

# --frozen-lockfile: fail nếu lockfile lệch package.json (đảm bảo build tất định)
RUN pnpm install --frozen-lockfile


# ---------- Stage 2: builder ----------
FROM node:22-alpine AS builder

RUN apk add --no-cache libc6-compat

WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY . .

RUN corepack enable && corepack prepare pnpm@9.15.9 --activate

# Next.js telemetry: tắt để build không gọi mạng ra ngoài
ENV NEXT_TELEMETRY_DISABLED=1

# ── Origin cho canonical/OG/sitemap (sửa 2026-12-02) ────────────────────────
# `.dockerignore` loại `.env` khỏi build context (đúng: secret không được nằm
# trong layer). Nhưng `SITE_URL` trong `shared/og-meta.ts` được đọc lúc BUILD
# cho các route prerender — không có biến này thì nó rơi về `https://caroduo.com`
# và origin đó bị "nướng" vào HTML. Đo trên image thật: container có
# `PUBLIC_ORIGIN=<tunnel>` nhưng `/sitemap.xml` vẫn ghi `caroduo.com`.
#
# `ARG` + `ENV` chỉ ở builder (KHÔNG sang runner) nên không rò gì vào production
# image. Compose truyền qua `build.args` để `docker compose build` lấy từ `.env`.
#
# ⚠️ ĐỔI DOMAIN = PHẢI BUILD LẠI. Sitemap/robots CỐ Ý không `force-dynamic`
# (xem `src/app/sitemap.ts`): canonical/og:url của trang tĩnh vốn là giá trị lúc
# build, cho sitemap đọc env runtime sẽ khiến sitemap nói domain mới còn trang
# khai canonical domain cũ ⇒ Google coi domain cũ là bản chính. Comment cũ ở đây
# ghi "đã force-dynamic nên chỉ cần restart" — SAI, và đúng kiểu sai khiến người
# vận hành đổi domain rồi restart, sitemap giữ domain cũ vĩnh viễn.
ARG NEXT_PUBLIC_SITE_URL=https://caroduo.com
ENV NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL
# `PUBLIC_ORIGIN` thắng `NEXT_PUBLIC_SITE_URL` trong `og-meta.ts`. Phải khai ARG
# thì compose mới truyền được; thiếu khai báo thì Docker chỉ cảnh báo rồi bỏ qua
# và origin lại rơi về mặc định — đúng cái bug đang sửa.
ARG PUBLIC_ORIGIN=
ENV PUBLIC_ORIGIN=$PUBLIC_ORIGIN

# Build Next.js (output: standalone) + biên dịch WS gateway sang dist/
RUN pnpm build


# ---------- Stage 3: runner ----------
FROM node:22-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

# Không chạy bằng root — giảm thiệt hại nếu container bị chiếm
RUN addgroup --system --gid 1001 nodejs \
 && adduser --system --uid 1001 nextjs

# --- Next.js standalone ---
# .next/standalone chứa server.js + node_modules đã tree-shake
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./

# ⚠️ GOTCHA: standalone KHÔNG tự copy 2 thứ dưới đây.
# Quên = trang trả HTTP 200 nhưng MẤT TOÀN BỘ CSS/JS, không có lỗi rõ ràng.
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/public ./public

# --- WS gateway ---
# dist/server/ws/gateway.js + node_modules của ws.
# Vì standalone đã có sẵn node_modules, chỉ cần copy thêm dist.
COPY --from=builder --chown=nextjs:nodejs /app/dist ./dist
COPY --from=builder --chown=nextjs:nodejs /app/node_modules/ws ./node_modules/ws

USER nextjs

EXPOSE 3000 3001

# Mặc định chạy app. Container ws override bằng `command: ["node","dist/server/ws/gateway.js"]`
CMD ["node", "server.js"]


# ---------- Stage 4: migrator ----------
# ⚠️ VÌ SAO CẦN STAGE RIÊNG, KHÔNG DÙNG LẠI RUNNER
#
# `pnpm db:migrate` cần `pg`. Nhưng `pg` KHÔNG nằm trong `.next/standalone`
# (Next.js chỉ bundle những gì app import — migrate không phải một phần của app).
#
# Và KHÔNG thể `COPY node_modules/pg` vào runner: pnpm dùng symlink
# (`node_modules/pg` → `node_modules/.pnpm/pg@8.23.1/node_modules/pg`) và `pg`
# cần thêm 5 package con (pg-pool, pg-protocol, pg-types, pgpass,
# pg-connection-string). Copy riêng thư mục `pg` cho ra symlink gãy hoặc module
# thiếu — chỉ lộ ra khi chạy migrate thật.
#
# Cách đúng: một stage tự nhất quán, cài `--prod` từ lockfile → node_modules
# đầy đủ và tự khớp. Stage này KHÔNG chứa Next.js app, chỉ chứa công cụ migrate.
FROM node:22-alpine AS migrator

WORKDIR /app

RUN corepack enable && corepack prepare pnpm@9.15.9 --activate

# Chỉ prod dependencies — `--frozen-lockfile` để build tất định.
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --prod --frozen-lockfile

# dist/ chứa migrate.js + pg-adapter.js đã biên dịch.
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/db ./db
COPY --from=builder /app/scripts/migrate.mjs ./scripts/migrate.mjs
COPY --from=builder /app/scripts/wcm-job.mjs ./scripts/wcm-job.mjs
# Job dọn phòng hết hạn (F-03 AC4). Thiếu dòng này thì cron
# `docker compose --profile tools run --rm jobs node scripts/rooms-job.mjs`
# chết với MODULE_NOT_FOUND — im lặng, vì cron chỉ ghi log.
COPY --from=builder /app/scripts/rooms-job.mjs ./scripts/rooms-job.mjs
# Job tính lại bảng xếp hạng (2026-12-03). `recordGameResult` chỉ cộng dồn và
# không idempotent, nên đây là đường DUY NHẤT sửa được số liệu đã thiếu/dư.
COPY --from=builder /app/scripts/leaderboard-job.mjs ./scripts/leaderboard-job.mjs
# Dọn `ad_reward_sessions` hết hạn (2026-12-05). Runbook cũ gọi script này
# trong container `app`, nhưng image runner KHÔNG chứa `scripts/` (chỉ có
# `server.js` + `.next` + `dist`) và cũng không có `pnpm` (corepack chỉ cài ở
# stage deps/builder) ⇒ cron chạy `>/dev/null 2>&1` thất bại IM LẶNG mỗi giờ,
# bảng session phình vô hạn. Script cần `pg` + `dist/` nên chỗ đúng là stage
# migrator (dùng chung image với các job khác).
COPY --from=builder /app/scripts/purge-ad-sessions.mjs ./scripts/purge-ad-sessions.mjs

USER node

CMD ["node", "scripts/migrate.mjs"]
