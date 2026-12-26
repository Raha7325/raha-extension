#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
tool="$(command -v magick || command -v convert)"
for size in 16 32 48 128; do
  "$tool" -background none public/icon/icon.svg -resize "${size}x${size}" -depth 8 "public/icon/${size}.png"
done
echo "Rendered icon-16/32/48/128.png from public/icon/icon.svg"
