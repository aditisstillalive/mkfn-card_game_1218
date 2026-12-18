#!/usr/bin/env bash
# Regenerate screenshots/ from shots.json: judge-check renders each scene of the real game in Chromium
# (failing on any console error or network request), then each PNG is re-encoded as a JPEG under the
# gate's 256 KiB cap. No image is edited or composited.
set -euo pipefail
cd "$(dirname "$0")/.."
tmp="$(mktemp -d)"
mapfile -t queries < <(python3 -I -c 'import json; [print("/" + s["query"]) for s in json.load(open("shots.json"))]')
mapfile -t names < <(python3 -I -c 'import json; [print(s["name"]) for s in json.load(open("shots.json"))]')
node "$HOME/.makefun/judge-check.mjs" game "${queries[@]}" --shots "$tmp" --wait 1200
rm -f screenshots/*
for i in "${!names[@]}"; do
  src="$tmp/$(printf '%02d' $((i + 1))).png"
  python3 -I - "$src" "screenshots/${names[$i]}" <<'EOF'
import sys
from PIL import Image
src, dst = sys.argv[1], sys.argv[2]
img = Image.open(src).convert('RGB')
for q in (90, 86, 82, 78, 74, 70):
    img.save(dst, 'JPEG', quality=q, optimize=True, progressive=True)
    import os
    if os.path.getsize(dst) <= 250 * 1024:
        break
print(dst, img.size, os.path.getsize(dst) // 1024, 'KiB q', q)
EOF
done
rm -rf "$tmp"
