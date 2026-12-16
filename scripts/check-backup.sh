#!/bin/bash
# Controle simple : une sauvegarde doit exister pour la veille (ou la date donnee).
set -uo pipefail

BACKUP_DIR="/Users/ladmin/magscene-tools-backups/db"
MARKER="/Users/ladmin/Library/Logs/magtools-backup-ALERT"
DAY="${1:-$(date -v-1d +%Y-%m-%d)}"
FILE="$BACKUP_DIR/magtools-db-$DAY.sqlite.gz"

if [ -s "$FILE" ]; then
  echo "$(date "+%Y-%m-%d %H:%M:%S") OK : sauvegarde du $DAY presente ($(stat -f%z "$FILE") octets)"
  [ -f "$MARKER" ] && rm -f "$MARKER"
  exit 0
else
  echo "$(date "+%Y-%m-%d %H:%M:%S") ALERTE : aucune sauvegarde pour le $DAY ($FILE)"
  printf 'Alerte %s : aucune sauvegarde pour le %s\n' "$(date "+%Y-%m-%d %H:%M:%S")" "$DAY" > "$MARKER"
  exit 1
fi
