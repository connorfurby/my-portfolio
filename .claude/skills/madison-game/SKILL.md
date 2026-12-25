---
name: madison-game
description: Use for any change to the Madison city or its games in this repo - adding an animal, fish, alien, sport, vehicle, blaster, building, room, theme, shop item, menu or screen, or fixing collisions, controls, graphics or speed.
---

# Adding to Madison

1. Open `my-app/docs/MANUAL.md`. Read sections 1 to 4 if this is your first time here,
   then only the recipe in section 6 that fits.
2. Search `my-app/docs/FILES.md` for the files. Open the nearest existing example and
   copy its shape.
3. Real place or animal? Look it up first: photos, outline, size, a true detail.
4. Build it. Every place the recipe lists has to know about it.
5. `bash scripts/dev/run.sh`, then `python3 scripts/dev/look.py` on a desktop and a
   phone size. Look at the picture.
6. Game? Have a bot finish it with `scripts/dev/sim.sh`.
7. Geometry changed? `scripts/dev/bake.sh`, wait for `DONE`, then
   `scripts/dev/sim.sh scripts/stuck/test.ts`.
8. `bash scripts/dev/ship.sh "What changed, in plain words"`.
9. Tell Connor what is live and what you didn't test. Update the manual if it was wrong.

Before calling it done, check it against sections 2 (rules), 5 (look) and 9 (traps).
