#!/bin/bash
# پشتیبان روزانه: دیتابیس و عکس‌ها؛ ۱۴ نسخه‌ی آخر نگه داشته می‌شود
set -e
D=/var/backups/petyab
mkdir -p "$D"
T=$(date +%F)
TMP=$(mktemp -d)
sqlite3 /opt/petyab/backend/pb_data/data.db ".backup '$TMP/data.db'"
sqlite3 /opt/petyab/backend/pb_data/auxiliary.db ".backup '$TMP/auxiliary.db'" 2>/dev/null || true
tar -czf "$D/petyab-$T.tar.gz" -C "$TMP" . -C /opt/petyab/backend/pb_data storage 2>/dev/null || tar -czf "$D/petyab-$T.tar.gz" -C "$TMP" .
rm -rf "$TMP"
chmod 600 "$D/petyab-$T.tar.gz"
ls -1t "$D"/petyab-*.tar.gz | tail -n +15 | xargs -r rm -f
