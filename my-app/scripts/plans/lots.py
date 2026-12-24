# Writes components/madison/lots.ts: the county's outline of each campus hall
# that academy.ts describes, straightened the way make.py does it. Run from the
# app folder: python3 scripts/plans/lots.py
import gzip,json,math,re
import numpy as np
from shapely.geometry import Polygon,Point
src=open('scripts/plans/make.py').read();src=src[src.index('def square'):]
exec(src[:re.search(r'\n(?=[A-Za-z#])',src).start()])
C=[Polygon(p[0],p[1:]).buffer(0) for p in json.load(gzip.open('scripts/plans/county.json.gz'))]
at={ # a point inside each one
 'mills':(-1530,250),
 'luther':(-1595,200),
 'agengineering':(-2550,-140),
 'poultry':(-2510,-115),
 'farm1':(-2155,0),
 'farm2':(-2155,50),
 'farm3':(-2180,100),
 'farm4':(-2052,50),
 'farm5':(-1957,35),
 'soils':(-2205,-198),
 'education':(-1470,-110),
 'birge':(-1600,20),
 'ingraham':(-1720,-90),
 'sewell':(-1735,-195),
 'barnard':(-1475,115),
 'usquare':(-1150,200),
 'discovery':(-1950,190),
 'computer':(-1850,370),
 'stats':(-1772,380),
 'noland':(-1660,350),
 'edsci':(-1580,330),
 'animal':(-2430,-150),
 'smith':(-1510,435),
 'mechanical':(-2200,190),
}
out=['// The county\'s outlines of the halls in academy.ts, in metres from the Capitol.',
     '// Written by scripts/plans/lots.py. x, z, x, z and so on, a wall at a time.',
     'type P2 = [number, number]','const flat = {']
for k,(x,z) in at.items():
    P=Point(x,z);p=min(C,key=lambda c:c.distance(P))
    assert p.contains(P),(k,p.distance(P))
    if p.geom_type!='Polygon': p=max(p.geoms,key=lambda g:g.area)
    q=square(p);v=[round(float(t),1) for u in list(q.exterior.coords)[:-1] for t in u]
    out.append(f'  {k}: {json.dumps([int(t) if t==int(t) else t for t in v],separators=(",",":"))},')
out+=['}','export type Lot = keyof typeof flat','export const lot = (k: Lot): P2[] => {','  const f = flat[k],','    p: P2[] = []','  for (let i = 0; i < f.length; i += 2) p.push([f[i], f[i + 1]])','  return p','}']
open('components/madison/lots.ts','w').write('\n'.join(out)+'\n')
