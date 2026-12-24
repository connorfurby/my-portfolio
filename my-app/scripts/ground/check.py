# Whole-map check. Prints what stands where it can't, and hand-laid ground that disagrees with the map.
import os
GEO=os.environ.get('GEO','/tmp/geo')+'/'
import json,numpy as np,cv2,pickle,sys
from lay import *
H,W=2940,6750
def curve(q):
    q=np.array(q)
    for _ in range(2):
        if len(q)<2: break
        a,b=q[:-1],q[1:];n=np.empty((2*len(a),2));n[0::2]=a*.75+b*.25;n[1::2]=a*.25+b*.75;q=np.vstack([q[:1],n,q[-1:]])
    return q
st=[(h,k,curve(L)) for h,k,L in streets() if k<3 and len(L)>1]
road=np.zeros((H,W),np.uint8)
D=np.full((H,W),99,np.float32)
for h,k,L in st:
    m=np.ones((H,W),np.uint8) if 0 else None
    cv2.polylines(road,[px(L)],False,1,max(1,int(2*h/S)),8,4)
D=cv2.distanceTransform(road,cv2.DIST_L2,5)*S     # how far in from the kerb
pav=np.zeros((H,W),np.uint8)
for g in pickle.load(open(GEO+'polys.pkl','rb')): cv2.fillPoly(pav,[px(np.array(g.exterior.coords))]+[px(np.array(r.coords)) for r in g.interiors],1,8,4)
at=lambda a,x,z:a[min(H-1,max(0,int((z-Z0)/S))),min(W-1,max(0,int((x-X0)/S)))]
inside=lambda x,z:X0<x<X0+W*S-1 and Z0<z<Z0+H*S-1
P=json.load(open(GEO+'props.json'))
any_=np.fromfile(GEO+'any.f32','<f4').reshape(H,W);g=np.fromfile(GEO+'g.f32','<f4').reshape(H,W);top=np.fromfile(GEO+'top.f32','<f4').reshape(H,W)
def group(rows):
    out=[]
    for r in rows:
        for q in out:
            if np.hypot(q[0][0]-r[0],q[0][1]-r[1])<14: q.append(r);break
        else: out.append([r])
    return out
bad=[r for r in P['posts'] if inside(r[0],r[1]) and at(D,r[0],r[1])>.9]
print('POSTS IN ROADS',len(bad))
for q in group(bad)[:70]: print('  ',len(q),q[0][:4],'in',round(float(at(D,*q[0][:2])),1))
bad=[r for r in P['trees'] if inside(r[0],r[1]) and at(D,r[0],r[1])>.3];print('TREES IN ROADS',len(bad),bad[:12])
bad=[r for r in P['trees'] if inside(r[0],r[1]) and at(cv2.erode(pav,np.ones((3,3),np.uint8)),r[0],r[1]) and at(D,r[0],r[1])==0];print('TREES ON PAVING',len(bad),len(P['trees']))
bad=[r for r in P['posts'] if r[3]>.7 and inside(r[0],r[1])];print('FLOATING POSTS',len(bad),[b[:4] for b in bad[:12]])
# hand-laid ground against the map
col=np.fromfile(GEO+'col.u8',np.uint8).reshape(H,W,3).astype(int);who=np.fromfile(GEO+'who.u8',np.uint8).reshape(H,W)
hand=(who>0)&(any_-g<1.4)&(top>g+.02)
r_,g_,b_=[col[...,i] for i in range(3)]
tar=hand&(b_>r_*1.15)&(col.sum(-1)<330)&(g_<r_*1.05);grass=hand&(g_>r_*1.15)&(g_>b_*1.02)
walk=hand&~tar&~grass
for name,m in(('tar laid off the road',tar&(cv2.dilate(road,np.ones((9,9),np.uint8))==0)),('lawn laid over paving or road',grass&((cv2.erode(pav,np.ones((5,5),np.uint8))>0)|(D>1))),('walk laid on lawn',walk&(cv2.dilate(pav,np.ones((5,5),np.uint8))==0)&(road==0)),('walk laid on a road',walk&(D>1.5))):
    n,l,s,c=cv2.connectedComponentsWithStats(cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_OPEN,np.ones((3,3))))
    big=sorted([(int(s[i,4]*S*S),int(X0+c[i][0]*S),int(Z0+c[i][1]*S)) for i in range(1,n) if s[i,4]*S*S>12],reverse=True)
    print(name.upper(),len(big),sum(b[0] for b in big),'m2',big[:26])
m=((pav>0)&(g<.05)).astype(np.uint8);n,l,s,c=cv2.connectedComponentsWithStats(m)
print('PATHS OVER WATER',sorted([(int(s[i,4]*S*S),int(X0+c[i][0]*S),int(Z0+c[i][1]*S)) for i in range(1,n) if s[i,4]*S*S>10],reverse=True)[:12])
