#!/usr/bin/env bash
# Sao lưu cơ sở dữ liệu mỗi ngày một file, giữ KEEP bản mới nhất.
# Thông tin kết nối lấy từ PGHOST, PGPORT, PGUSER, PGPASSWORD, PGDATABASE (xem backup.env.example).
set -euo pipefail

DIR="${BACKUP_DIR:-/var/backups/stralightvn}"
KEEP="${BACKUP_KEEP:-7}"
FILE="$DIR/stralightvn-$(date +%F).dump"
TMP="$FILE.tmp"

umask 077
mkdir -p "$DIR"
trap 'rm -f "$TMP"' EXIT
trap 'echo "Sao lưu lỗi, các bản cũ vẫn giữ nguyên." >&2' ERR

pg_dump --format=custom --no-owner --no-privileges \
  --table=public.accounts --table=public.records --file="$TMP"
pg_restore --list "$TMP" > /dev/null   # đọc lại được thì mới coi là xong
mv "$TMP" "$FILE"

# Tên file theo ngày nên sắp theo tên cũng là sắp theo thời gian.
find "$DIR" -maxdepth 1 -name 'stralightvn-????-??-??.dump' | sort -r | tail -n +"$((KEEP + 1))" | while IFS= read -r old; do rm -f "$old"; done
echo "Đã sao lưu: $FILE ($(du -h "$FILE" | cut -f1))"

# Báo cho dịch vụ theo dõi; quá một ngày không thấy báo thì dịch vụ đó gửi email cảnh báo.
if [ -n "${BACKUP_PING_URL:-}" ]; then curl -fsS -m 10 --retry 3 -o /dev/null "$BACKUP_PING_URL" || echo "Không báo được cho dịch vụ theo dõi." >&2; fi
