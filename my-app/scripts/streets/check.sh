# See check.ts. Run from the app folder.
set -e
ES=${1:-esbuild}
OUT=${STREETS:-/tmp/streets}
mkdir -p "$OUT"
if [ ! -f "$OUT/fx.u8" ] || [ -n "$(find public/map components/madison/{campus,ground,land,avenue,mall,street,hill,langdon,randall,dorm,west,halls,details,garden}.ts scripts/streets/ground.mjs -newer "$OUT/fx.u8" 2>/dev/null)" ]; then
  node --max-old-space-size=5000 scripts/streets/ground.mjs "$ES" "$OUT"
fi
"$ES" scripts/streets/check.ts --bundle --platform=node --log-level=error --outfile="$OUT/check.js"
node "$OUT/check.js" "$OUT" "$PWD" "${2:-60}" "$3"
