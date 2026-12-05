#!/usr/bin/env bash
# 每日备份：数据库快照 + 上传文件归档，保留 14 天
# 用法：crontab -e  →  17 4 * * * /var/www/cycling/server/deploy/backup.sh >> /var/log/cycling-backup.log 2>&1
set -euo pipefail

APP_DIR=/var/www/cycling/server
BACKUP_DIR=/var/backups/cycling
STAMP=$(date +%Y%m%d-%H%M%S)

mkdir -p "$BACKUP_DIR"

# SQLite 在线备份（不影响正在运行的服务）
sqlite3 "$APP_DIR/data/cycling.db" ".backup '$BACKUP_DIR/cycling-$STAMP.db'"

# 上传的图片与视频
tar -czf "$BACKUP_DIR/uploads-$STAMP.tar.gz" -C "$APP_DIR" uploads

# 清理 14 天前的备份
find "$BACKUP_DIR" -type f -mtime +14 -delete

echo "[$(date '+%F %T')] backup ok: $STAMP"
