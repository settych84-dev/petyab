#!/bin/bash
# تعیین رمز حساب مدیر روی سرور. رمز را خودت تایپ می‌کنی (در چت یا جای دیگری ننویس).
# استفاده: bash set-admin.sh 09xxxxxxxxx
set -e
set -a; . /etc/petyab.env; set +a
cd /opt/petyab/backend
sudo -E -u petyab ./pocketbase verify-phone "$1" --set-password --dir /opt/petyab/backend/pb_data 2>&1 | grep -v '^\['
