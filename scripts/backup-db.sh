#!/bin/bash
# Sauvegarde quotidienne de la base SQLite de MagTools.
# Copie coherente via l API de sauvegarde SQLite, compression gzip,
# rotation des fichiers de plus de 14 jours.
set -euo pipefail

APP_DIR="/Users/ladmin/magscene-tools-main"
DB="$APP_DIR/database/database.sqlite"
BACKUP_DIR="/Users/ladmin/magscene-tools-backups/db"
KEEP_DAYS=14
STAMP=$(date +%Y-%m-%d)
TARGET="$BACKUP_DIR/magtools-db-$STAMP.sqlite.gz"

mkdir -p "$BACKUP_DIR"
chmod 700 "$BACKUP_DIR"

TMP=$(mktemp "$BACKUP_DIR/.magtools-db-XXXXXX.sqlite")
trap "rm -f \"$TMP\"" EXIT

/usr/bin/sqlite3 "$DB" ".timeout 5000" ".backup \"$TMP\""
[ "$(/usr/bin/sqlite3 "$TMP" "PRAGMA integrity_check;")" = "ok" ]
chmod 600 "$TMP"
/usr/bin/gzip -c "$TMP" > "$TARGET.tmp"
mv -f "$TARGET.tmp" "$TARGET"
chmod 600 "$TARGET"

find "$BACKUP_DIR" -maxdepth 1 -type f -name "magtools-db-*.sqlite.gz" -mtime +$KEEP_DAYS -delete

echo "$(date "+%Y-%m-%d %H:%M:%S") sauvegarde OK : $TARGET ($(stat -f%z "$TARGET") octets)"
