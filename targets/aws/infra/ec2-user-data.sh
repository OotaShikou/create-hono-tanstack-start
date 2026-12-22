#!/bin/sh
mkdir -p /srv/www
echo ec2-example-ok > /srv/www/index.html
command -v python3 >/dev/null 2>&1 || dnf install -y python3
cd /srv/www || exit 1
nohup python3 -m http.server 8080 > /var/log/http.log 2>&1 &
