# The ground

Every path, plaza and drive on campus is traced from aerial photographs, so the
painted ground has one source: `public/map/paved.bin.gz`.

1. `stitch.py` joins the photo tiles (Wisconsin DNR leaf-off imagery) into one
   picture, half a metre a pixel, in the city's own coordinates.
2. `classify.py` learns what pavement looks like from the mapped streets and
   scores every pixel.
3. `outline.py` thins that into centre lines and plazas.
4. `shape.py` closes gaps, drops loose ends, adds the paths in `paths.py` that
   trees hide, and writes `public/map/paved.bin.gz`.
5. `cover.py` turns campus lawn wherever the photo shows no pavement.

Run them from the app folder with `GEO` set to a scratch folder holding the
tiles. The photos are only used for tracing and are not part of the site.

`check.sh` looks over the whole map afterwards: poles, signs and trees in the
road, trees on paths, posts off the ground, paths over water, and hand-laid
ground that disagrees with the photo. `square.py` then lays the wide areas
straight, block by block; `-n` only draws it. Then bake: `scripts/tidy`, `walk`, `tops`
and `sight`.
