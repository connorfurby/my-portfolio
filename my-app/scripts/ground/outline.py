import os
GEO=os.environ.get('GEO','/tmp/geo')+'/'
import cv2,numpy as np,math,heapq
from scipy import ndimage as N
from skimage.morphology import skeletonize,remove_small_objects,remove_small_holes
from shapely.geometry import LineString,Polygon,Point,MultiPolygon,box
from shapely.ops import unary_union
from shapely import STRtree
from lay import *
P=np.load(GEO+'prob.npy');bld=np.load(GEO+'bld.npy')>0;h,w=P.shape
W=lambda c,r:(X0+(c+.5)*S,Z0+(r+.5)*S)
st=streets(drives=True)
road=np.zeros((h,w),np.uint8);side=np.zeros((h,w),np.uint8)
for hf,k,L,drive in st:
    if k>2: continue
    cv2.polylines(road,[px(L)],False,1,int(2*hf/S),8,4)
    cv2.polylines(side,[px(L)],False,1,int((2*hf+(9.6 if hf>2.7 and not drive else 0))/S),8,4)
road=road>0;side=side>0
p=cv2.GaussianBlur(P,(0,0),1.6)
# hysteresis: strong seeds, weak links
strong=p>.62;weak=p>.40
lab,n=N.label(weak);ok=np.zeros(n+1,bool);ok[np.unique(lab[strong])]=1;ok[0]=0
m=ok[lab]
m&=~bld; m|=side
m=remove_small_objects(m,max_size=250); m=~remove_small_objects(~m,max_size=60)
D=cv2.distanceTransform(m.astype(np.uint8),cv2.DIST_L2,5)*S
# wide areas: opened with a 2.6 m disc
r=int(2.7/S);K=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*r+1,)*2)
wide=cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_OPEN,K)>0
wide=remove_small_objects(wide,max_size=260)
np.savez_compressed(GEO+'mask.npz',m=m,wide=wide,road=road,side=side)
thin=skeletonize(m)
nb=N.convolve(thin.astype(int),np.ones((3,3),int),mode='constant')-1
nodes=thin&(nb!=2)
# trace branches
idx={}
pts=np.argwhere(thin)
adj=[(-1,0),(1,0),(0,-1),(0,1),(-1,-1),(-1,1),(1,-1),(1,1)]
nl,nn=N.label(nodes,np.ones((3,3)))
branches=[];seen=np.zeros_like(thin)
T=thin
for r0,c0 in np.argwhere(nodes):
    for dr,dc in adj:
        r1,c1=r0+dr,c0+dc
        if not(0<=r1<h and 0<=c1<w) or not T[r1,c1] or nodes[r1,c1] or seen[r1,c1]: continue
        path=[(r0,c0),(r1,c1)];seen[r1,c1]=1
        while 1:
            r2,c2=path[-1];nx=None
            for a,b in adj:
                q=(r2+a,c2+b)
                if not(0<=q[0]<h and 0<=q[1]<w) or not T[q] or q==path[-2]: continue
                if nodes[q]:
                    if q!=path[0] or len(path)>3: nx=q;break
                elif not seen[q] and nx is None: nx=q
            if nx is None: break
            path.append(nx)
            if nodes[nx]: break
            seen[nx]=1
        branches.append(np.array(path))
print('branches',len(branches))
deg={}
for b in branches:
    for e in (tuple(b[0]),tuple(b[-1])): deg[nl[e]]=deg.get(nl[e],0)+1
lines=[]
for b in branches:
    L=len(b)*S
    inside=wide[b[:,0],b[:,1]];
    hw=np.median(D[b[:,0],b[:,1]])
    e0,e1=nl[tuple(b[0])],nl[tuple(b[-1])]
    loose=(e0>0 and deg[e0]==1) or (e1>0 and deg[e1]==1) or e0==0 or e1==0
    if inside.mean()>.85: continue
    conf=P[b[:,0],b[:,1]].mean()
    if loose and (L<9 or conf<.55): continue
    if side[b[:,0],b[:,1]].mean()>.7: continue
    q=np.array([W(c,r) for r,c in b.astype(float)])
    if len(q)>8:
        k=9 if len(q)>24 else 3
        pad=np.r_[np.repeat(q[:1],k,0),q,np.repeat(q[-1:],k,0)]
        s=np.stack([np.convolve(pad[:,i],np.ones(2*k+1)/(2*k+1),'valid') for i in(0,1)],1);s[0],s[-1]=q[0],q[-1];q=s
    lines.append((LineString(q).simplify(.45),max(1.25,min(2.6,hw)),loose,conf))
print('kept',len(lines),sum(l[0].length for l in lines))
import pickle;pickle.dump(lines,open(GEO+'lines.pkl','wb'))
