#!/bin/bash
# One-time setup on a new machine: packages, esbuild for the scripts, and a
# headless browser for the pictures.
cd "$(dirname "$0")/../.." || exit 1
[ -d node_modules ] || npm ci
mkdir -p /tmp/t && (cd /tmp/t && [ -x node_modules/.bin/esbuild ] || npm i --silent esbuild)
python3 -c "import playwright, cv2" 2>/dev/null || pip install --break-system-packages playwright opencv-python-headless numpy
python3 -m playwright install chromium
