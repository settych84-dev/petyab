#!/bin/bash
# گرفتن گواهی HTTPS رایگان. فقط بعد از اینکه petyaab.ir به IP سرور اشاره کرد اجرا شود.
set -e
certbot --nginx --non-interactive --agree-tos --register-unsafely-without-email --redirect -d petyaab.ir -d www.petyaab.ir
systemctl reload nginx
