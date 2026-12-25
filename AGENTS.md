# Working on this repo

This is Connor Furby's portfolio: a pixel-art 3D Madison that is also a game. The app is
in `my-app`, and `main` deploys to www.connorfurby.com.

**Read `my-app/docs/MANUAL.md` before changing anything in the city or the game.** It
covers the rules, how the parts fit, the design tokens, a recipe for each kind of
addition, and how to test. Then search `my-app/docs/FILES.md` for the file you need.
Don't read the codebase through.

- Push finished work to `main` without asking: `bash scripts/dev/ship.sh "What changed"`
  from `my-app`. It formats, checks, builds, commits and pushes.
- Look at every visual change first: `scripts/dev/run.sh`, then `scripts/dev/look.py`.
- Changed a building, a hill or a street? Bake (`scripts/dev/bake.sh`) before shipping.
- Keep the pixel look, keep phones as detailed as desktops, and match real places to
  photos.
- Never name another fraternity or sorority. Never invent facts about Connor.
- When you learn something the manual doesn't say, or something in it stops being true,
  fix the manual in the same commit.
