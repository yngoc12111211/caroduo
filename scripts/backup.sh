#!/usr/bin/env bash
# ============================================================
# backup.sh — backup PostgreSQL hằng ngày (story 7-6 D4)
#
# Cài vào cron:
#   0 3 * * * /opt/caroduo/scripts/backup.sh >> /var/log/caroduo-backup.log 2>&1
#
# ── Vì sao `docker compose exec -T` thay vì pg_dump trên host ──────────────
# Không phải cài client PostgreSQL trên VPS, và mật khẩu không bao giờ xuất hiện
# trong `ps` (dùng biến môi trường của container).
#
# ── Vì sao verify bằng pg_restore --list ──────────────────────────────────
# `pg_dump` trả exit 0 rồi ghi file hỏng (đầy đĩa giữa chừng) là chuyện có
# thật. Backup không verify là backup giả — chỉ phát hiện khi cần restore, tức
# là lúc tệ nhất. Ở đây file chỉ được giữ nếu đọc lại được.
# ============================================================

set -euo pipefail

BACKUP_DIR="${BACKUP_DIR:-/opt/caroduo/backups}"
RETENTION="${RETENTION:-14}"
COMPOSE_DIR="${COMPOSE_DIR:-/opt/caroduo}"
STAMP="$(date -u +%Y%m%d-%H%M)"
TARGET="${BACKUP_DIR}/caroduo-${STAMP}.dump"

log() { echo "[$(date -u +%Y-%m-%dT%H:%M:%SZ)] $*"; }

fail() { log "ERROR: $*"; exit 1; }

mkdir -p "$BACKUP_DIR"
chmod 700 "$BACKUP_DIR"

cd "$COMPOSE_DIR" || fail "không vào được $COMPOSE_DIR"

# Dump ngay ra đĩa host qua stdout — không ghi file trung gian trong container.
log "bắt đầu dump → $TARGET"
if ! docker compose exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" --format=custom --no-owner' > "$TARGET"; then
  rm -f "$TARGET"
  fail "pg_dump thất bại"
fi

# File rỗng hoặc quá nhỏ = dump hỏng dù exit 0.
SIZE=$(wc -c < "$TARGET" | tr -d ' ')
if [ "$SIZE" -lt 1024 ]; then
  rm -f "$TARGET"
  fail "file dump quá nhỏ (${SIZE} bytes) — coi như hỏng"
fi

chmod 600 "$TARGET"

# Verify: pg_restore --list đọc được TOC ⇒ file không cụt.
log "verify bằng pg_restore --list"
if ! docker compose exec -T db sh -c 'pg_restore --list' < "$TARGET" > /dev/null; then
  fail "verify thất bại — giữ file để điều tra: $TARGET"
fi

log "OK: ${SIZE} bytes"

# Retention: giữ $RETENTION file mới nhất.
COUNT=$(ls -1t "$BACKUP_DIR"/caroduo-*.dump 2>/dev/null | wc -l | tr -d ' ')
if [ "$COUNT" -gt "$RETENTION" ]; then
  log "xoá $((COUNT - RETENTION)) bản cũ (giữ $RETENTION)"
  ls -1t "$BACKUP_DIR"/caroduo-*.dump | tail -n +$((RETENTION + 1)) | while read -r old; do
    log "  xoá $(basename "$old")"
    rm -f "$old"
  done
fi

log "hoàn tất"
