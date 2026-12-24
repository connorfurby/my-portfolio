import os
GEO=os.environ.get('GEO','/tmp/geo')+'/'
import pickle,cv2,numpy as np,math,struct
from shapely.geometry import LineString,Polygon,Point,MultiPolygon,box,MultiLineString
from shapely.ops import unary_union,nearest_points
from shapely import STRtree,make_valid
from lay import *
from plans import plans
lines=pickle.load(open(GEO+'lines.pkl','rb'));z=np.load(GEO+'mask.npz');wide=z['wide']
h,w=wide.shape
st=streets();walked=[(hf,L) for hf,k,L,drive in streets(drives=True) if k<3 and hf>2.7 and len(L)>1 and not drive]
roads=unary_union([LineString(L).buffer(hf,cap_style=2) for hf,k,L in st if k<3 and len(L)>1])
walk=unary_union([LineString(L).buffer(hf+4.8) for hf,L in walked])
band=walk.difference(unary_union([LineString(L).buffer(hf+2.0) for hf,L in walked]))
homes=unary_union([Polygon(q).buffer(0) for q in plans() if len(q)>2])
# plazas
def smooth(m,eps=.7):
    f=cv2.GaussianBlur(m.astype(np.float32),(0,0),2.0)
    cs,hi=cv2.findContours((f>.5).astype(np.uint8),cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE)
    out=[]
    for i,c in enumerate(cs):
        if hi[0][i][3]>=0 or len(c)<8: continue
        H=[];j=hi[0][i][2]
        def g(c):
            q=c[:,0].astype(float)*S+[X0+S/2,Z0+S/2];return q
        while j>=0:
            if len(cs[j])>12: H.append(g(cs[j]))
            j=hi[0][j][0]
        a=make_valid(Polygon(g(c),H).simplify(eps));out.append(a)
    return unary_union(out)
plaza=smooth(wide&~(cv2.erode(z['side'].astype(np.uint8),np.ones((3,3)))>0),1.5)
print('plaza',plaza.area)
base=unary_union([plaza,walk,homes])
sh=[LineString(l[0]) for l in lines]
tree=STRtree(sh)
def touch(i,pt):
    if base.distance(pt)<1.6: return True
    return any(j!=i and sh[j].distance(pt)<1.8 for j in tree.query(pt.buffer(2)))
drop=set();fix=0
for rnd in range(4):
    for i,l in enumerate(sh):
        if i in drop: continue
        c=np.array(l.coords)
        for e in (0,-1):
            pt=Point(c[e])
            live=base.distance(pt)<1.6 or any(j!=i and j not in drop and sh[j].distance(pt)<1.8 for j in tree.query(pt.buffer(2)))
            if live: continue
            a=c[e];b=c[1 if e==0 else -2]
            for k in range(1,len(c)):
                b=c[k if e==0 else -1-k]
                if np.hypot(*(a-b))>6: break
            d=(a-b)/(np.hypot(*(a-b)) or 1);best=None
            for ang in (0,.2,-.2,.4,-.4,.65,-.65,.95,-.95):
                u=np.array([d[0]*math.cos(ang)-d[1]*math.sin(ang),d[0]*math.sin(ang)+d[1]*math.cos(ang)])
                for t in np.arange(1.5,26,1.5):
                    q=Point(a+u*t)
                    if base.distance(q)<.6 or any(j!=i and j not in drop and sh[j].distance(q)<1 for j in tree.query(q.buffer(1.2))):
                        s=t*(1+1.2*abs(ang))
                        if best is None or s<best[0]: best=(s,a+u*(t+.8))
                        break
            if best and best[0]<max(8,min(26,l.length*.7)):
                c=np.vstack([[best[1]],c]) if e==0 else np.vstack([c,[best[1]]]);fix+=1
            else: drop.add(i);break
        if i not in drop: sh[i]=LineString(c)
    tree=STRtree(sh);print(rnd,'dropped',len(drop),'joined',fix)
def soft(l):
    q=np.array(l.simplify(1.0).coords)
    for _ in range(2):
        if len(q)<3: break
        a,b=q[:-1],q[1:];n=np.empty((2*len(a),2));n[0::2]=a*.75+b*.25;n[1::2]=a*.25+b*.75;n[0]=q[0];n[-1]=q[-1];q=n
    return LineString(q)
from paths import routes,NOT
extra=unary_union([soft(LineString(q)).buffer(hw) for q,hw in routes()])
bad=unary_union([Polygon(q) for q in NOT])
plaza=plaza.difference(bad)
strokes=unary_union([soft(s).buffer(lines[i][1],join_style=1) for i,s in enumerate(sh) if i not in drop]).difference(bad)
PLUS=[[(-2313+118*np.cos(a),507+124*np.sin(a)) for a in np.linspace(0,6.2,48)],[(-1878,166),(-1795,166),(-1768,205),(-1764,262),(-1880,262)]]
A=unary_union([strokes,extra,*[Polygon(q) for q in PLUS],plaza,band])
A=A.buffer(1.4,join_style=2).buffer(-2.3,join_style=2).buffer(.9,join_style=2)
# Paths past the photographs, kept only where both ends lead somewhere.
W=box(X0,-420,-420,620)
far=[(hf,LineString(L)) for hf,k,L in st if k>2 and len(L)>1 and not W.contains(Point(L[len(L)//2]))]
ok=[]
net=unary_union([roads.buffer(6),homes])
ft=STRtree([l for _,l in far])
for i,(hf,l) in enumerate(far):
    f=0
    for e in (0,-1):
        q=Point(l.coords[e]);f+=net.distance(q)<3 or any(k!=i and far[k][1].distance(q)<2 for k in ft.query(q.buffer(3)))
    if f==2: ok.append(l.buffer(max(1.2,hf)))
print('far paths',len(far),'kept',len(ok))
A=A.difference(roads.buffer(-.3))
A=unary_union([A.intersection(box(X0,-520,-400,640)),unary_union(ok).difference(roads)])
A=A.simplify(.3)
polys=[g for g in (A.geoms if hasattr(A,'geoms') else [A]) if g.area>70 or (g.area>25 and homes.distance(g)<1)]
polys=[Polygon(g.exterior,[r for r in g.interiors if Polygon(r).area>22 and Polygon(r).buffer(-1).area>4]) for g in polys]
print('polys',len(polys),'pts',sum(len(g.exterior.coords)+sum(len(r.coords) for r in g.interiors) for g in polys))
pickle.dump(polys,open(GEO+'polys.pkl','wb'))
import gzip
R=[]
for g in polys:
    for r in [g.exterior,*g.interiors]:
        q=np.round(np.array(r.coords)[:-1]*8).astype(int);k=np.r_[True,(np.diff(q,axis=0)!=0).any(1)];q=q[k]
        if len(q)>2: R.append(q)
def split(q):
    # steps have to fit a byte
    out=[q[0]]
    for a,b in zip(q,q[1:]):
        n=int(np.ceil(np.abs(b-a).max()/127)) or 1
        for t in range(1,n+1): out.append(np.round(a+(b-a)*t/n).astype(int))
    return np.array(out)
b=struct.pack('<H',len(R))
for q in R:
    q=split(q);b+=struct.pack('<Hhh',len(q),*q[0])+np.diff(q,axis=0).astype(np.int8).tobytes()
out='public/map/paved.bin.gz'
open(out,'wb').write(gzip.compress(b,9,mtime=0));print('bytes',len(b),len(gzip.compress(b,9)))
im=cv2.imread(GEO+'ortho.png');o=im.copy()
for g in polys:
    cv2.fillPoly(o,[px(np.array(g.exterior.coords))]+[px(np.array(r.coords)) for r in g.interiors],(255,0,255),cv2.LINE_AA,4)
im=cv2.addWeighted(im,.55,o,.45,0)
cv2.imwrite(GEO+'polyov.png',im)
for n,(x,z,a,d) in dict(hill=(-1700,-330,700,380),dorm=(-2700,-420,700,380),eng=(-2560,50,700,380),mid=(-2200,-230,700,380),mall=(-1200,-130,700,380),lang=(-1120,-420,700,380),camp=(-2560,300,700,320),far=(-3225,-480,700,380)).items():
    i,j=int((x-X0)*2),int((z-Z0)*2);cv2.imwrite(GEO+'po_{n}.jpg',im[j:j+d*2,i:i+a*2])
