#!/bin/bash
# به‌روزرسانی سایت پت یاب روی سرور (بک‌اند + وب) و روشن کردن ورود با رمز عبور
# استفاده: bash update.sh 09xxxxxxxxx   (شماره‌ی مدیر سایت)
set -e
ADMIN="$1"
if ! [[ "$ADMIN" =~ ^09[0-9]{9}$ ]]; then echo "شماره‌ی مدیر را بده: bash update.sh 0912..."; exit 1; fi
cd /root
cat petyab-update.tar.gz.part* > petyab-update.tar.gz
rm -rf /root/petyab-update && mkdir -p /root/petyab-update
tar -xzf petyab-update.tar.gz -C /root/petyab-update
U=/root/petyab-update

# پشتیبان دیتابیس قبل از هر تغییری
bash /opt/petyab/backup.sh 2>/dev/null || cp -a /opt/petyab/backend/pb_data "/var/backups/petyab-before-update-$(date +%F-%H%M)"

systemctl stop petyab-web petyab-db
rm -rf /opt/petyab/backend.old && mkdir -p /opt/petyab/backend.old
cp -a /opt/petyab/backend/pocketbase /opt/petyab/backend/pb_migrations /opt/petyab/backend.old/
cp "$U/backend/pocketbase" /opt/petyab/backend/pocketbase && chmod 755 /opt/petyab/backend/pocketbase
rm -rf /opt/petyab/backend/pb_migrations && cp -r "$U/backend/pb_migrations" /opt/petyab/backend/
rm -rf /opt/petyab/web.old && mv /opt/petyab/web /opt/petyab/web.old && cp -r "$U/web" /opt/petyab/web
chown -R petyab:petyab /opt/petyab/backend /opt/petyab/web

# تنظیمات: کد آزمایشی خاموش، ورود با رمز روشن، شماره‌ی مدیر
sed -i '/^PETYAB_DEV_OTP=/d; /^PETYAB_AUTH_MODE=/d; /^ADMIN_PHONES=/d' /etc/petyab.env
printf 'PETYAB_AUTH_MODE=password\nADMIN_PHONES=%s\n' "$ADMIN" >> /etc/petyab.env

systemctl start petyab-db
sleep 4
systemctl start petyab-web
sleep 4
systemctl is-active petyab-db petyab-web
curl -s http://127.0.0.1:8090/api/auth-mode; echo
curl -s -o /dev/null -w "home %{http_code}\n" http://127.0.0.1:3000/
rm -rf /root/petyab-update /root/petyab-update.tar.gz /root/petyab-update.tar.gz.part*
echo UPDATE-DONE
