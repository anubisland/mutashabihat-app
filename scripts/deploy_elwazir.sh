#!/usr/bin/env bash
# Deploy the static site to https://mutashabihat.elwazir.org (self-hosted Caddy).
# Plain HTML: no build step; only the runtime files are shipped.
set -euo pipefail
cd "$(dirname "$0")/.."

SLUG=mutashabihat
HOST=ssh.elwazir.org
DEST=/mnt/ZFS/elwazir-apps/www/$SLUG/

OUT=$(mktemp -d)
trap 'rm -rf "$OUT"' EXIT

FILES=(index.html classic.html manifest.json sw.js quran_cache.json
  app-icon.svg app-icon.jpg app-icon-192.png app-icon-512.png app-icon-maskable-512.png
  favicon.ico favicon-32x32.png header-emblem.svg header-emblem.png)
DIRS=(css js v2 data/surahs.json)

cp "${FILES[@]}" "$OUT"/
for d in "${DIRS[@]}"; do rsync -aR --exclude='.*' "$d" "$OUT"/; done

[ -f "$OUT/index.html" ] || { echo "index.html missing; refusing to deploy" >&2; exit 1; }

# mktemp is 0700 and macOS rsync has no --chmod: make everything world-readable for Caddy.
chmod -R u=rwX,go=rX "$OUT"
# Refuse symlinks: they could point outside the staged tree once on the server.
links=$(find "$OUT" -type l)
[ -z "$links" ] || { echo "symlinks in staged output; refusing to deploy:" >&2; echo "$links" >&2; exit 1; }

ssh "$HOST" "mkdir -p '$DEST'"
rsync -az --safe-links --delete-excluded --delete --exclude='.*' -e ssh "$OUT"/ "$HOST:$DEST"
echo "Deployed to https://$SLUG.elwazir.org/"
