#!/bin/bash
# Works everything out again after any change to buildings, ground or streets:
# hidden pieces, where people can walk, how high things stand, back yards, what
# the rides can see, the map sheets, doorsteps and districts. About an hour on two
# cores, so run it in the background. It bakes a copy, and work can go on.
#     (setsid bash scripts/dev/bake.sh > /tmp/bake.log 2>&1 &)
set -o pipefail
HERE=$(cd "$(dirname "$0")/../.." && pwd)
R=/tmp/bk/my-app
X=/tmp/t/node_modules/.bin/esbuild
SHEETS=289
rm -rf $R; mkdir -p $R
(cd "$HERE" && tar cf - --exclude=./.next --exclude=./node_modules .) | tar xf - -C $R || exit 1
ln -sfn "$HERE/node_modules" $R/node_modules
cd $R || exit 1
step() { echo "== $*"; "$@" 2>&1 | tail -2 || { echo "FAILED $*"; exit 1; }; }
export NODE_OPTIONS=--max-old-space-size=8000
# The yards hold up the walking map and the other way round, so they go first,
# from empty.
sed -i -E 's/"[A-Za-z0-9+\/=]{20,}"/""/g' components/madison/yardlist.ts
for k in tidy walk tops yards tidy walk tops; do step node scripts/$k/make.mjs $X; done
# Whatever lies in the same place as something else, once the yards are settled.
step node scripts/tidy/flicker.mjs $X --write
step python3 scripts/sight/make.py $X
for i in 1 2 3; do
  step python3 scripts/atlas/make.py $X
  [ "$(ls public/map/atlas | wc -l)" = $SHEETS ] && break
  [ $i = 3 ] && { echo "ATLAS FAILED"; exit 1; }
done
cp components/madison/yardlist.ts "$HERE/components/madison/"
rm -rf "$HERE/public/map/atlas"
cp -r public/map/. "$HERE/public/map/"
cd "$HERE" || exit 1
step node scripts/sills/make.mjs $X
step node scripts/districts/make.mjs $X
npx prettier --no-semi --write components/madison/{sills,yardlist,acres}.ts > /dev/null
echo DONE
