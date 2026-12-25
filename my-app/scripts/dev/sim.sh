#!/bin/bash
# sim.sh scripts/stuck/test.ts [args]: bundles one of the test scripts and runs
# it without a browser.
cd "$(dirname "$0")/../.." || exit 1
S=$1; shift
O=/tmp/sim-$(basename "$(dirname "$S")")-$(basename "$S" .ts).mjs
/tmp/t/node_modules/.bin/esbuild "$S" --bundle --resolve-extensions=.ts,.tsx,.js,.mjs,.json --platform=node --format=esm --outfile="$O" --log-level=error &&
  node --import ./scripts/dev/node.mjs "$O" "$@"
