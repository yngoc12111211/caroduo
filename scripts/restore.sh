#!/usr/bin/env bash
# ============================================================
# restore.sh — khôi phục từ backup (story 7-6 D4)
#
#   ./scripts/restore.sh backups/caroduo-20261129-0300.dump
#
# ── GHI ĐÈ DỮ LIỆU HIỆN TẠI ────────────────────────────────────────────────
# Script này xoá và thay toàn bộ schema. Luôn backup trước khi restore, và luôn
# chạy trên staging trước. Đây là lý do phải gõ đúng tên file: không có đường
# "nhầm một cái là mất dữ liệu".
# ============================================================

set -euo pipefail

FILE="${1:-}"
if [ -z "$FILE" ] || [ ! -f "$FILE" ]; then
  echo "Dùng: $0 <đường-dẫn-file.dump>" >&2
  exit 1
fi

COMPOSE_DIR="${COMPOSE_DIR:-/opt/caroduo}"
cd "$COMPOSE_DIR"

echo "⚠️  SẮP GHI ĐÈ database bằng: $FILE"
echo "⚠️  Mọi dữ liệu hiện tại sẽ MẤT."
read -r -p "Gõ 'restore' để tiếp tục: " CONFIRM
if [ "$CONFIRM" != "restore" ]; then
  echo "Huỷ."
  exit 1
fi

echo "→ verify file trước khi đụng DB"
docker compose exec -T db sh -c 'pg_restore --list' < "$FILE" > /dev/null

echo "→ dừng app + ws (tránh ghi trong lúc restore)"
docker compose stop app ws

echo "→ restore"
docker compose exec -T db sh -c \
  'pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --clean --if-exists --no-owner' < "$FILE"

echo "→ khởi động lại"
docker compose start app ws

echo "→ kiểm tra"
docker compose exec -T db sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "SELECT count(*) FROM players;"'

echo "Xong. Mở https://\$DOMAIN/health để xác nhận."
