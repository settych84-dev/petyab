#!/bin/bash
# نصب پت یاب روی Ubuntu 24.04. با root اجرا شود، از داخل پوشه‌ی بسته: bash server/setup.sh
set -euo pipefail
cd "$(dirname "$0")/.."
SRC=$(pwd)
export DEBIAN_FRONTEND=noninteractive

echo "== 1. نصب برنامه‌ها"
apt-get update -y
apt-get install -y nginx sqlite3 ufw certbot python3-certbot-nginx curl xz-utils

echo "== 2. حافظه‌ی کمکی (swap) ۲ گیگ"
if ! swapon --show | grep -q /swapfile; then
  fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile
  grep -q /swapfile /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

echo "== 3a. Node.js"
NODE_V=v22.24.0
NODE_SHA=d97f6cf3dcda8aac8401ffc168b0e6b6debb387a10816752e40e4bc88de33fa2
if [ ! -x "$SRC/node/bin/node" ]; then
  mkdir -p "$SRC/node"
  for U in https://nodejs.org/dist/$NODE_V https://registry.npmmirror.com/-/binary/node/$NODE_V https://mirrors.cloud.tencent.com/nodejs-release/$NODE_V; do
    if curl -fL --connect-timeout 20 -o /tmp/node.tar.xz "$U/node-$NODE_V-linux-x64.tar.xz" && echo "$NODE_SHA  /tmp/node.tar.xz" | sha256sum -c -; then
      tar -xJf /tmp/node.tar.xz -C "$SRC/node" --strip-components=1 && break
    fi
  done
  "$SRC/node/bin/node" -v
fi

echo "== 3. کاربر و فایل‌ها"
id petyab >/dev/null 2>&1 || useradd --system --home /opt/petyab --shell /usr/sbin/nologin petyab
mkdir -p /opt/petyab
systemctl stop petyab-web petyab-db 2>/dev/null || true
for d in backend/pocketbase backend/pb_migrations web node; do rm -rf "/opt/petyab/$d"; done
mkdir -p /opt/petyab/backend
cp -r "$SRC/backend/pocketbase" "$SRC/backend/pb_migrations" /opt/petyab/backend/
cp -r "$SRC/web" "$SRC/node" /opt/petyab/
chown -R petyab:petyab /opt/petyab
chmod 750 /opt/petyab

if [ ! -f /etc/petyab.env ]; then
  cat > /etc/petyab.env <<ENV
# تنظیمات سایت. بعد از هر تغییر: systemctl restart petyab-db
# کد ورود فعلاً روی صفحه نشان داده می‌شود؛ بعد از تأیید پیامک، این خط حذف می‌شود
PETYAB_DEV_OTP=1
# شماره(های) مدیر سایت، با کاما جدا
ADMIN_PHONES=${ADMIN_PHONES:-}
# پیامک (sms.ir) - بعداً پر می‌شود
#SMS_PROVIDER=smsir
#SMS_API_KEY=
#SMS_TEMPLATE=
#SMS_CHAT_TEMPLATE=
ENV
fi
chown root:petyab /etc/petyab.env
chmod 640 /etc/petyab.env

echo "== 4. سرویس‌ها"
cp "$SRC/server/petyab-db.service" "$SRC/server/petyab-web.service" /etc/systemd/system/
systemctl daemon-reload
systemctl enable --now petyab-db
sleep 3
systemctl enable --now petyab-web

echo "== 5. Nginx"
cp "$SRC/server/nginx-petyab.conf" /etc/nginx/sites-available/petyab
ln -sf /etc/nginx/sites-available/petyab /etc/nginx/sites-enabled/petyab
rm -f /etc/nginx/sites-enabled/default
sed -i 's/# server_tokens off;/server_tokens off;/' /etc/nginx/nginx.conf || true
nginx -t
systemctl reload nginx

echo "== 6. دیوار آتش"
ufw allow OpenSSH
ufw allow 'Nginx Full'
ufw --force enable

echo "== 7. پشتیبان روزانه (ساعت ۴ صبح)"
install -m 750 "$SRC/server/backup.sh" /usr/local/bin/petyab-backup
echo "0 4 * * * root /usr/local/bin/petyab-backup" > /etc/cron.d/petyab-backup

echo "== 8. بروزرسانی‌های امنیتی خودکار"
apt-get install -y unattended-upgrades
dpkg-reconfigure -f noninteractive unattended-upgrades || true

sleep 3
echo "== وضعیت"
systemctl is-active petyab-db petyab-web nginx
curl -s -o /dev/null -w "db: %{http_code}\n" http://127.0.0.1:8090/api/health
curl -s -o /dev/null -w "web: %{http_code}\n" -H "Host: petyaab.ir" http://127.0.0.1/
echo "تمام."
