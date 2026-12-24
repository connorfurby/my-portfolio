# From the app folder: bash scripts/ground/check.sh path/to/esbuild
node --max-old-space-size=6500 scripts/ground/survey.mjs "$1" && python3 scripts/ground/check.py
