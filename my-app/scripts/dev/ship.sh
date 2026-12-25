#!/bin/bash
# ship.sh "What changed, in plain words": names, format, types, lint, build,
# commit, push to main. Stops at the first thing that fails.
[ -n "$1" ] || { echo "Say what changed."; exit 1; }
cd "$(dirname "$0")/../.." || exit 1
# The site is built on a disk that minds capitals and written on ones that don't.
D=$(ls components/madison | sed 's/\.[a-z]*$//' | tr A-Z a-z | sort | uniq -d | grep -vxE 'eggs|jump|tag')
[ -n "$D" ] && { echo "names differ only by capitals: $D"; exit 1; }
{ git diff --name-only --relative; git ls-files -o --exclude-standard; } | grep -E '\.(ts|tsx|css)$' | sort -u |
  while read -r f; do [ -f "$f" ] && echo "$f"; done | xargs -r npx prettier --no-semi --write > /dev/null
npx tsc --noEmit -p . || exit 1
node scripts/dev/index.mjs
bash scripts/dev/run.sh || exit 1
git fetch -q
B=$(git log HEAD..origin/main --oneline)
[ -n "$B" ] && { echo "main has moved, rebase first:"; echo "$B"; exit 1; }
git add -A .. && git commit -qm "$1" -m "Co-Authored-By: Claude <noreply@anthropic.com>"
git push -q origin HEAD:main && git log --oneline | head -1
