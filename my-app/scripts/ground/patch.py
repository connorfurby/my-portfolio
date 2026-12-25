# Lays one place again by hand without tracing the whole campus: everything
# paved inside each box is taken up and what is listed goes down in its place.
# From the app folder: python3 scripts/ground/patch.py
import gzip,struct,numpy as np
from shapely.geometry import Polygon,LineString,box
from shapely.ops import unary_union
from shapely import make_valid
F='public/map/paved.bin.gz'
PATCHES=[
 # Henry Mall: a walk outside each lane and two crossed walks on the lawn.
 (box(-2146,-40,-2105,136),[(1.0,[(-2143.4,-42),(-2143.4,138)]),(1.0,[(-2111,-42),(-2111,138)]),
  (.9,[(-2136,25.5),(-2118,36)]),(.9,[(-2118,25.5),(-2136,36)]),(.9,[(-2136,76),(-2118,94)]),(.9,[(-2118,76),(-2136,94)]),
  (.8,[(-2146,26),(-2143,26)]),(.8,[(-2146,73),(-2143,73)]),(.8,[(-2146,-6),(-2143,-6)]),(.9,[(-2111,10),(-2105,10)]),(.9,[(-2111,46),(-2105,46)]),(.9,[(-2111,72),(-2105,72)])]),
]
b=gzip.open(F).read();n,=struct.unpack_from('<H',b);o=2;R=[]
for _ in range(n):
    k,x,z=struct.unpack_from('<Hhh',b,o);o+=6
    d=np.frombuffer(b,np.int8,2*(k-1),o).reshape(-1,2).astype(int);o+=2*(k-1)
    R.append(np.vstack([[x,z],[x,z]+np.cumsum(d,0)]))
assert o==len(b)
for area,lines in PATCHES:
    near=[Polygon(q/8).intersects(area) for q in R];A=Polygon()
    # A ring that holds others: keep its holes with it.
    big=[i for i in range(len(R)) if near[i]]
    P={i:make_valid(Polygon(R[i]/8)) for i in range(len(R))}
    pick={j for j in range(len(R)) if near[j] or any(P[i].covers(P[j].representative_point()) for i in big)}
    for i in pick: A=A.symmetric_difference(P[i])
    A=unary_union([A.difference(area),unary_union([LineString(l).buffer(w,cap_style=2) for w,l in lines]).intersection(area)]).buffer(.01).simplify(.1)
    new=[]
    for g in getattr(A,'geoms',[A]):
        if g.geom_type=='Polygon' and g.area>3:
            new+=[np.array(g.exterior.coords)]+[np.array(r.coords) for r in g.interiors if Polygon(r).area>3]
    R=[q for i,q in enumerate(R) if i not in pick]+[np.round(q[:-1]*8).astype(int) for q in new]
    print('taken up',len(pick),'laid',len(new))
def split(q):
    out=[q[0]]
    for a,c in zip(q,q[1:]):
        m=int(np.ceil(np.abs(c-a).max()/127)) or 1
        for t in range(1,m+1): out.append(np.round(a+(c-a)*t/m).astype(int))
    return np.array(out)
b=struct.pack('<H',len(R))
for q in R:
    q=split(q);b+=struct.pack('<Hhh',len(q),*q[0])+np.diff(q,axis=0).astype(np.int8).tobytes()
open(F,'wb').write(gzip.compress(b,9,mtime=0))
