# Straightens the paving. The photographs give plazas and yards wavy edges, and lawns
# that end in blobs. Real ones are poured in straight lines, square to the building they
# belong to. This takes everything in paved.bin.gz wider than a path, turns it to face
# its building, and gives it straight sides and square corners. Paths are left alone.
# Then it fills in slivers of lawn nobody would mow. Run it once, after shape.py, never on
# its own output. Places laid out by hand or really round are in KEEP.
#     python3 scripts/ground/square.py [picture.png]      from the app folder
import gzip,struct,sys,os
import numpy as np,cv2
sys.path.insert(0,os.path.dirname(__file__))
from shapely.geometry import Polygon,LineString,box
from shapely.ops import unary_union
from shapely.affinity import rotate
from shapely import STRtree,make_valid
from lay import *
from plans import plans
P='public/map/paved.bin.gz'
def read():
    b=gzip.open(P).read();n=struct.unpack_from('<H',b,0)[0];o=2;R=[]
    for _ in range(n):
        m,x,z=struct.unpack_from('<Hhh',b,o);o+=6
        d=np.frombuffer(b,np.int8,(m-1)*2,o).reshape(-1,2).astype(int);o+=(m-1)*2
        R.append((np.vstack([[x,z],d]).cumsum(0))/8)
    return R
def solid(R):
    # Even-odd, like the page does it.
    out=Polygon()
    ps=sorted([make_valid(Polygon(r)) for r in R if len(r)>2],key=lambda p:-p.area)
    t=STRtree(ps);deep=[]
    for i,p in enumerate(ps):
        q=p.representative_point();deep.append(sum(1 for j in t.query(q) if j!=i and ps[j].area>p.area and ps[j].contains(q)))
    a=unary_union([p for p,d in zip(ps,deep) if d==0]);h=unary_union([p for p,d in zip(ps,deep) if d==1]);i=unary_union([p for p,d in zip(ps,deep) if d==2])
    return a.difference(h).union(i)
parts=lambda g:[p for p in getattr(g,'geoms',[g]) if p.geom_type=='Polygon' and p.area>0] if not g.is_empty else []
def flat(g): return unary_union(parts(make_valid(g)) or [q for p in getattr(make_valid(g),'geoms',[]) for q in parts(p)])
KEEP=[box(-135,-135,135,135),box(-1665,-150,-1325,10),box(-1265,-115,-1080,145),box(-2146,-40,-2105,136),box(-2435,380,-2190,635),box(-2420,-300,-2230,-180),box(-60,-700,140,-480),box(-3225,-660,-1200,-215)]
CELL=3.5
# A ring has to be cut somewhere to be simplified, so cut it at its furthest corner.
def far(c):
    q=np.array(c.coords)[:-1];return int(np.argmax(np.hypot(*(q-q.mean(0)).T)))
# One block, laid out again on squares that run the way its buildings do: a square is
# paved if most of what isn't building was, lone squares go along with their neighbors,
# and anything smaller than a flower bed goes.
def block(b,paved,homes,deg):
    o=b.centroid;t=lambda g:rotate(g,-deg,origin=o);q=t(b);x0,z0,x1,z1=q.bounds
    x0=np.floor((x0-o.x)/CELL)*CELL+o.x-CELL;z0=np.floor((z0-o.y)/CELL)*CELL+o.y-CELL
    n,m=int((x1-x0)/CELL)+3,int((z1-z0)/CELL)+3;K=7
    def ink(g,im,v=1):
        for r in parts(g): cv2.fillPoly(im,[np.round((np.array(c.coords)-[x0,z0])/CELL*K*16-8).astype(np.int32) for c in (r.exterior,*r.interiors)],v,8,4)
    on=np.zeros((m*K,n*K),np.uint8);no=np.ones((m*K,n*K),np.uint8)
    ink(t(paved.intersection(b)),on);ink(q,no,0)
    for h in homes: ink(t(h),no)
    f=lambda a:a.reshape(m,K,n,K).mean((1,3));free=1-f(no);cover=f((on>0)&(no==0));v=np.where(free>.08,cover/np.maximum(free,.01),.5);w=np.where(free>.08,free,0)
    a=v>.5
    G=np.array([[1,2,1],[2,3,2],[1,2,1]],np.float32)
    for _ in range(3):
        s=cv2.filter2D((np.where(a,1.,0.)*w).astype(np.float32),-1,G,borderType=cv2.BORDER_CONSTANT);k=cv2.filter2D(w.astype(np.float32),-1,G,borderType=cv2.BORDER_CONSTANT)
        a=np.where(k>0,s/np.maximum(k,.01)+(a-.5)*.12>.5,a)
    for want,least in ((True,4),(False,5),(True,4)):
        c,l,st,_=cv2.connectedComponentsWithStats(((a==want)&(w>0)).astype(np.uint8),connectivity=4)
        for i in range(1,c):
            if st[i,4]<least: a[l==i]=not want
    # Nothing a single square wide sticking out.
    e=np.ones((2,2),np.uint8)
    lawn=cv2.morphologyEx(((~a)|(w==0)).astype(np.uint8),cv2.MORPH_OPEN,e)>0;a=~lawn|(a&(w>0)&~lawn)
    out=[]
    for j in range(m):
        i=0
        while i<n:
            if a[j,i]:
                k=i
                while k<n and a[j,k]: k+=1
                out.append(box(x0+i*CELL-.01,z0+j*CELL-.01,x0+k*CELL+.01,z0+(j+1)*CELL+.01));i=k
            else: i+=1
    if not out: return Polygon()
    # Steps along a slant become the slant.
    u=[]
    for g in parts(unary_union(out).buffer(.02,join_style=2)):
        r=lambda c:(lambda q:q if len(q)>3 else None)(LineString(np.roll(np.array(c.coords)[:-1],-far(c),0).tolist()+[tuple(np.array(c.coords)[far(c)])]).simplify(2.62).coords)
        e=r(g.exterior)
        if e: u.append(flat(Polygon(e,[h for h in map(r,g.interiors) if h])))
    return rotate(flat(unary_union(u)),deg,origin=o).intersection(b)
def main():
    R=read();A=flat(solid(R));B=A
    homes=[h for q in plans() if len(q)>2 for h in parts(Polygon(q).buffer(0)) if h.area>20];ht=STRtree(homes)
    st=[(hf,k,LineString(L)) for hf,k,L in streets() if k<3 and len(L)>1];lt=STRtree([l for _,_,l in st])
    roads=unary_union([l.buffer(hf,cap_style=2) for hf,_,l in st])
    def face(p):
        v=0j
        for g in [homes[i].exterior for i in ht.query(p.buffer(4))]:
            c=np.array(g.simplify(.6).coords);d=np.diff(c,axis=0);w=np.hypot(*d.T);v+=(w*np.exp(4j*np.arctan2(d[:,1],d[:,0]))).sum()
        return np.degrees(np.angle(v)/4)
    wide=flat(A.buffer(-2.1,join_style=2).buffer(2.3,join_style=2)).intersection(A);thin=flat(A.difference(wide.buffer(.4)).buffer(-.35).buffer(.4)).intersection(A)
    x0,z0,x1,z1=A.bounds;land=box(x0-9,z0-9,x1+9,z1+9).difference(roads.buffer(2.2,join_style=2));new=[];n=0
    for b in parts(flat(land)):
        w=wide.intersection(b)
        if w.area<30: continue
        n+=1;new.append(flat(block(b,w,[homes[i] for i in ht.query(b)],face(b))))
    A=unary_union([*[p for p in parts(flat(thin)) if p.area>6],*new])
    town=unary_union(homes);near=unary_union([town,A,roads.buffer(4.6)])
    # Slivers between a wall, a walk and a street.
    gap=near.buffer(1.1,join_style=2).buffer(-1.15,join_style=2).difference(near)
    A=unary_union([A,*[g for g in parts(flat(gap)) if g.area>.6 and g.distance(A)<.3]])
    A=flat(A.buffer(.5,join_style=2).buffer(-.5,join_style=2)).simplify(.2)
    k=unary_union(KEEP);A=flat(unary_union([A.difference(k),B.intersection(k)]).buffer(.02).simplify(.1))
    out=[]
    for g in parts(A):
        if g.area<25 or (g.area<70 and town.distance(g)>1.5 and roads.distance(g)>5.5): continue
        out.append(Polygon(g.exterior,[h for h in g.interiors if Polygon(h).area>30 and not Polygon(h).buffer(-1.3).is_empty]))
    print('straightened',n,'pieces;',len(R),'rings before,',sum(1+len(g.interiors) for g in out),'after;',round(sum(g.area for g in out)-B.area),'m2 more')
    return B,out,homes,roads
def write(polys):
    R=[]
    for g in polys:
        for r in [g.exterior,*g.interiors]:
            q=np.round(np.array(r.coords)[:-1]*8).astype(int);k=np.r_[True,(np.diff(q,axis=0)!=0).any(1)];q=q[k]
            if len(q)>2: R.append(q)
    b=struct.pack('<H',len(R))
    for q in R:
        s=[q[0]]
        for a,c in zip(q,q[1:]):
            n=int(np.ceil(np.abs(c-a).max()/127)) or 1
            for t in range(1,n+1): s.append(np.round(a+(c-a)*t/n).astype(int))
        s=np.array(s);b+=struct.pack('<Hhh',len(s),*s[0])+np.diff(s,axis=0).astype(np.int8).tobytes()
    open(P,'wb').write(gzip.compress(b,9,mtime=0));print('bytes',len(b))
def picture(name,B,A,homes,roads,x,z,w):
    K=1000/w;f=lambda c:np.round((np.array(c)-[x-w/2,z-w/2])*K*16).astype(np.int32);I=[]
    for G in (B,unary_union(A)):
        im=np.full((1000,1000,3),(90,160,90),np.uint8)
        def put(g,c):
            for p in parts(g): cv2.fillPoly(im,[f(p.exterior.coords)]+[f(h.coords) for h in p.interiors],c,cv2.LINE_AA,4)
        b=box(x-w/2,z-w/2,x+w/2,z+w/2);put(G.intersection(b),(190,205,215));put(roads.buffer(4.6).difference(roads.buffer(2.4)).intersection(b),(170,190,205));put(roads.intersection(b),(120,105,110))
        for h in homes:
            if h.intersects(b): put(h,(110,80,90))
        I.append(im)
    cv2.imwrite(name,np.hstack(I))
if __name__=='__main__':
    B,A,H,R=main()
    if len(sys.argv)>1:
        for i,(x,z,w) in enumerate([(-1060,20,200),(-560,60,240),(-1500,260,300),(-880,-150,240)]): picture(sys.argv[1].replace('.png',f'{i}.png'),B,A,H,R,x,z,w)
    if '-n' not in sys.argv: write(A)
