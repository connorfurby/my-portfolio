# Building outlines and the shoreline

Outlines come from Dane County's public Building Footprint layer and the lake
from the City of Madison's Lakes and Rivers layer, both read as map pictures.

- `match.py` traced the county pictures and lined them up with the game map. Its
  result is kept here as `county.json.gz`, in the city's own metres.
- `hand.mjs` works out what stands with every plain building taken away.
- `make.py` swaps each plain outline for the county's, keeping its number, height
  and wall, and writes `public/map/madison.bin`. `before.bin` is the file it
  started from. Hand-built places are left alone.
- `shoreline.py` redraws the shore in `public/map/madison.png` from `before.png`.

`match.py`, `hand.mjs` and `make.py` use a scratch folder at `/tmp/geo`. Afterwards
trace the ground again (`scripts/ground`) and bake.
