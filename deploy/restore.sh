#!/usr/bin/env bash
# Khôi phục một bản sao lưu vào dự án Supabase đã tạo bảng (supabase/migrations).
#   ./restore.sh <file.dump>            chỉ chạy khi bảng đích đang trống
#   ./restore.sh <file.dump> --replace  XÓA dữ liệu đang có rồi nạp bản sao lưu
# Chạy trong một giao dịch: lỗi giữa chừng thì dữ liệu đang có không đổi.
set -euo pipefail

FILE="${1:?Thiếu đường dẫn file .dump}"
MODE="${2:-}"
[ -f "$FILE" ] || { echo "Không thấy file $FILE" >&2; exit 1; }

echo "Đích: ${PGUSER:?Thiếu PGUSER} tại ${PGHOST:?Thiếu PGHOST}"
rows=$(psql -XAtq -v ON_ERROR_STOP=1 -c "select (select count(*) from public.accounts) + (select count(*) from public.records)")
if [ "$rows" != "0" ] && [ "$MODE" != "--replace" ]; then
  echo "Cơ sở dữ liệu đích đang có $rows dòng. Thêm --replace nếu chắc chắn muốn xóa hết và thay bằng bản sao lưu." >&2
  exit 1
fi

umask 077
SQL="$(mktemp)"
trap 'rm -f "$SQL"' EXIT
pg_restore --data-only --no-owner --no-privileges --file="$SQL" "$FILE"
psql -Xq -v ON_ERROR_STOP=1 --single-transaction \
  -c "truncate public.accounts, public.records" -f "$SQL" > /dev/null
psql -XAt -F ': ' -v ON_ERROR_STOP=1 -c "select 'Tài khoản', count(*) from public.accounts union all select 'Bản ghi', count(*) from public.records"
