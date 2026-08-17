#!/usr/bin/env bash
#
# Nightly MongoDB backup for the deployed stack.
#
#   ./scripts/backup-mongo.sh
#
# Dumps the database from inside the running mongodb container, writes a dated
# gzip archive to BACKUP_DIR, and prunes anything older than KEEP_DAYS.
#
# This protects against application mistakes and accidental deletion. It does
# NOT protect against losing the server, because the archives sit on the same
# disk. Copy them off the box periodically if the data ever matters:
#
#   rsync -avz vps:~/taskflow-backups/ ~/taskflow-backups/
#
set -euo pipefail

PROJECT_DIR="${PROJECT_DIR:-$HOME/taskflow}"
BACKUP_DIR="${BACKUP_DIR:-$HOME/taskflow-backups}"
KEEP_DAYS="${KEEP_DAYS:-7}"
COMPOSE_FILE="${COMPOSE_FILE:-docker-compose.prod.yml}"
ENV_FILE="${ENV_FILE:-.env.prod}"

cd "$PROJECT_DIR"

if [ ! -f "$ENV_FILE" ]; then
  echo "backup: $ENV_FILE not found in $PROJECT_DIR" >&2
  exit 1
fi

# Read the credentials without echoing them into the process list.
MONGO_USER="$(grep -E '^MONGO_USER=' "$ENV_FILE" | cut -d= -f2-)"
MONGO_PASSWORD="$(grep -E '^MONGO_PASSWORD=' "$ENV_FILE" | cut -d= -f2-)"

if [ -z "$MONGO_USER" ] || [ -z "$MONGO_PASSWORD" ]; then
  echo "backup: MONGO_USER or MONGO_PASSWORD missing from $ENV_FILE" >&2
  exit 1
fi

mkdir -p "$BACKUP_DIR"
STAMP="$(date +%F-%H%M)"
ARCHIVE="$BACKUP_DIR/taskflow-$STAMP.archive.gz"

compose() {
  docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" "$@"
}

# --archive to stdout keeps the dump as a single stream, so nothing is written
# inside the container and nothing needs cleaning up there.
compose exec -T \
  -e MONGO_USER="$MONGO_USER" \
  -e MONGO_PASSWORD="$MONGO_PASSWORD" \
  mongodb \
  sh -c 'mongodump --username "$MONGO_USER" --password "$MONGO_PASSWORD" \
          --authenticationDatabase admin --db taskflow --archive --gzip --quiet' \
  > "$ARCHIVE"

if [ ! -s "$ARCHIVE" ]; then
  echo "backup: produced an empty archive, removing it" >&2
  rm -f "$ARCHIVE"
  exit 1
fi

echo "backup: wrote $ARCHIVE ($(du -h "$ARCHIVE" | cut -f1))"

DELETED="$(find "$BACKUP_DIR" -name 'taskflow-*.archive.gz' -mtime "+$KEEP_DAYS" -print -delete | wc -l)"
echo "backup: pruned $DELETED archive(s) older than $KEEP_DAYS days"
echo "backup: $(find "$BACKUP_DIR" -name 'taskflow-*.archive.gz' | wc -l) archive(s) retained"
