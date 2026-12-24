# Replaces the outline of every plain building with the one Dane County has on
# file, and leaves the hand-built places alone. Run from the app folder:
#     python3 scripts/plans/make.py
# Reads GEO/county.pkl (outlines in game metres), GEO/hand.u8 (what stands with
# the plain ones taken away), GEO/modelled.json (their numbers) and
# scripts/plans/before.bin (the map file as it was). Writes public/map/madison.bin.
import os,struct,json,pickle,math
import numpy as np,cv2
from shapely.geometry import Polygon,box,LineString
from shapely.ops import unary_union,split
from shapely.strtree import STRtree
GEO=os.environ.get('GEO','/tmp/geo')+'/'
X0,Z0=-3225,-660
AREA=box(-3220,-655,515,828)

def square(p,tol=.9):
    """Straightens a traced outline: walls near the main direction snap to it."""
    r=np.array(p.exterior.coords)[:-1]
    if len(r)<4: return p
    d=np.roll(r,-1,0)-r;L=np.hypot(*d.T);a=np.arctan2(d[:,1],d[:,0])
    m=L>2
    if not m.any(): m=L>0
    th=np.angle((L[m]**1.5*np.exp(4j*a[m])).sum())/4
    c,s=math.cos(-th),math.sin(-th);R=np.array([[c,-s],[s,c]])
    q=r@R.T
    sm=np.array(Polygon(q).simplify(tol).exterior.coords)[:-1]
    n=len(sm)
    if n<4: return p
    E=[]
    for i in range(n):
        u,v=sm[i],sm[(i+1)%n];e=v-u;l=np.hypot(*e);g=math.degrees(math.atan2(e[1],e[0]))
        k=round(g/90);off=abs(g-90*k)
        t='o' if off>(13 if l>3.5 else 47) else ('h' if k%2==0 else 'v')
        E.append([t,l,u,v])
    # Neighbours lying the same way become one wall, unless they are really a step.
    F=[]
    for t,l,u,v in E:
        w=(u+v)/2
        if F and t!='o' and F[-1][0]==t:
            pr=F[-1];ax=1 if t=='h' else 0
            if abs(pr[2][ax]-w[ax])<1.1 or min(pr[1],l)<1.5:
                pr[2]=(pr[2]*pr[1]+w*l)/(pr[1]+l);pr[1]+=l;pr[4]=v;continue
        F.append([t,l,w,u,v])
    if len(F)>1 and F[0][0]==F[-1][0]!='o':
        a0,b0=F[0],F[-1];ax=1 if a0[0]=='h' else 0
        if abs(a0[2][ax]-b0[2][ax])<1.1: a0[2]=(a0[2]*a0[1]+b0[2]*b0[1])/(a0[1]+b0[1]);a0[1]+=b0[1];a0[3]=b0[3];F.pop()
    out=[]
    for i in range(len(F)):
        A,B=F[i],F[(i+1)%len(F)];x=A[4]
        if A[0]=='h' and B[0]=='v': x=np.array([B[2][0],A[2][1]])
        elif A[0]=='v' and B[0]=='h': x=np.array([A[2][0],B[2][1]])
        elif A[0]=='h' and B[0]=='h': out+= [np.array([x[0],A[2][1]]),np.array([x[0],B[2][1]])];continue
        elif A[0]=='v' and B[0]=='v': out+= [np.array([A[2][0],x[1]]),np.array([B[2][0],x[1]])];continue
        elif A[0]=='h': x=np.array([x[0],A[2][1]])
        elif A[0]=='v': x=np.array([A[2][0],x[1]])
        elif B[0]=='h': x=np.array([x[0],B[2][1]])
        elif B[0]=='v': x=np.array([B[2][0],x[1]])
        out.append(x)
    if len(out)<4: return p
    z=Polygon(np.array(out)@R)
    if not z.is_valid: z=z.buffer(0)
    if z.geom_type!='Polygon' or z.is_empty: return p.simplify(.6)
    u=z.union(p).area
    return z if z.intersection(p).area/u>.88 else p.simplify(.6)

def simple(p):
    """No courtyards: a building round one is cut in two through it."""
    if p.is_empty: return []
    if p.geom_type!='Polygon': return [s for g in p.geoms if g.geom_type=='Polygon' for s in simple(g)]
    if not p.interiors: return [p]
    c=p.interiors[0].centroid;b=p.bounds
    R=p.minimum_rotated_rectangle;r=np.array(R.exterior.coords);d=r[1]-r[0]
    if np.hypot(*d)>np.hypot(*(r[2]-r[1])): d=r[2]-r[1]
    d=d/np.hypot(*d)*999
    return [s for g in split(p,LineString([(c.x-d[0],c.y-d[1]),(c.x+d[0],c.y+d[1])])).geoms for s in simple(g)]

b=open('scripts/plans/before.bin','rb').read();N,trees=struct.unpack_from('<HH',b);at=4;old=[]
for i in range(N):
    n,spec=b[at],b[at+1];tall=struct.unpack_from('<H',b,at+2)[0];at+=4
    old.append([np.frombuffer(b,'<i2',2*n,at).reshape(-1,2)/4,spec,tall]);at+=4*n
rest=b[at:]
modelled=set(json.load(open(GEO+'modelled.json')))
hand=np.fromfile(GEO+'hand.u8',np.uint8).reshape(2984,7500)
hand=cv2.morphologyEx((hand>11).astype(np.uint8),cv2.MORPH_OPEN,np.ones((5,5),np.uint8))
H=[]
for c in cv2.findContours(hand,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_SIMPLE)[0]:
    if cv2.contourArea(c)>60: H.append(Polygon(c[:,0]*.5+[X0+.25,Z0+.25]).buffer(0))
H+=[Polygon(old[i][0]).buffer(0) for i in modelled if old[i][0][0][0]<7000 and len(old[i][0])>2]
HU=unary_union([h.buffer(.15) for h in H])
# The Kohl Center, the Bakke and the stadium's own ground.
county=[]
for p in pickle.load(open(GEO+'county.pkl','rb')):
    p=p.buffer(0)
    if p.is_empty or not AREA.contains(p.centroid): continue
    for q in simple(p):
        q=square(q)
        o=q.intersection(HU).area/q.area
        if o>.3: continue
        if o>.004:
            q=q.difference(HU.buffer(.25)).buffer(-.9,join_style=2).buffer(.9,join_style=2)
        for g in simple(q):
            g=g.simplify(.12)
            if g.area>16: county.append(g)
P=[Polygon(o[0]).buffer(0) if len(o[0])>2 and o[0][0][0]<7000 else None for o in old]
T=STRtree(county);taken={};left=0;gone=[]
for i,p in enumerate(P):
    if i in modelled or p is None or p.is_empty or not AREA.contains(p.centroid): continue
    best=[(p.intersection(county[k]).area,k) for k in T.query(p)]
    for a,k in best:
        if a>0: taken.setdefault(k,[]).append((a,i))
own={}
for k,l in taken.items():
    for a,i in sorted(l,reverse=True): own.setdefault(i,[]).append((a,k))
ids={};used=set()
for a,i,k in sorted(((a,i,k) for i,l in own.items() for a,k in l),reverse=True):
    if i in ids or k in used: continue
    if a<.2*min(P[i].area,county[k].area): continue
    ids[i]=k;used.add(k)
new=[list(o) for o in old]
for i,p in enumerate(P):
    if i in modelled or p is None or p.is_empty or not AREA.contains(p.centroid): continue
    if i in ids: new[i][0]=np.array(county[ids[i]].exterior.coords)[:-1]
    else: gone.append(i);new[i][0]=np.full((3,2),8000.)+[[0,0],[1,0],[0,1]]
cen=[(k,p.centroid) for k,p in enumerate(P) if p is not None and not p.is_empty and k not in gone and not (k in modelled)]
cx=np.array([[c.x,c.y] for _,c in cen]);add=0
for k,q in enumerate(county):
    if k in used: continue
    l=taken.get(k)
    if l: i=max(l)[1]
    else:
        # Take after the neighbours of about its size.
        d=np.hypot(cx[:,0]-q.centroid.x,cx[:,1]-q.centroid.y);o=np.argsort(d)[:12]
        i=min((cen[j][0] for j in o),key=lambda j:abs(math.log(P[j].area/q.area)))
    tall=old[i][2]
    if q.area<70: tall=min(tall,42)
    new.append([np.array(q.exterior.coords)[:-1],old[i][1]|(1 if q.area<230 and tall<130 else 0) if not l else old[i][1],tall]);add+=1
out=bytearray(struct.pack('<HH',len(new),trees))
for p,spec,tall in new:
    p=np.asarray(p,float)
    if p[0][0]<7000:
        if np.sum(p[:,0]*np.roll(p[:,1],-1)-np.roll(p[:,0],-1)*p[:,1])<0: p=p[::-1]
    assert len(p)<256
    out+=struct.pack('<BBH',len(p),spec,tall)+np.round(p*4).astype('<i2').tobytes()
out+=rest
if __name__=='__main__':
    open('public/map/madison.bin','wb').write(out)
    print('county used',len(county),'kept numbers',len(ids),'added',add,'gone',len(gone),'bytes',len(b),len(out),'corners',np.mean([len(c.exterior.coords)-1 for c in county]))
    json.dump(gone,open(GEO+'gone.json','w'))
