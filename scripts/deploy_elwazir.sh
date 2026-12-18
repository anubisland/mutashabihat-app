#!/usr/bin/env bash
# Deploy the static site to https://mutashabihat.elwazir.org (self-hosted Caddy).
# Plain HTML: no build step; only the runtime files are shipped.
set -euo pipefail
cd "$(dirname "$0")/.."

SLUG=mutashabihat
HOST=admin@ssh.elwazir.org
DEST=/mnt/ZFS/elwazir-apps/www/$SLUG/
SSH='ssh -o ProxyCommand="cloudflared access ssh --hostname %h"'

OUT=$(mktemp -d)
trap 'rm -rf "$OUT"' EXIT

FILES=(index.html classic.html manifest.json sw.js quran_cache.json
  app-icon.svg app-icon.jpg app-icon-192.png app-icon-512.png app-icon-maskable-512.png
  favicon.ico favicon-32x32.png header-emblem.svg header-emblem.png)
DIRS=(css js v2 data/surahs.json)

cp "${FILES[@]}" "$OUT"/
for d in "${DIRS[@]}"; do rsync -aR --exclude='.*' "$d" "$OUT"/; done

chmod -R u=rwX,go=rX "$OUT"
[ -f "$OUT/index.html" ] || { echo "index.html missing; refusing to deploy" >&2; exit 1; }

eval "$SSH" "$HOST" "mkdir -p '$DEST'"
rsync -az --delete --exclude='.*' -e "$SSH" "$OUT"/ "$HOST:$DEST"
echo "Deployed to https://$SLUG.elwazir.org/"
