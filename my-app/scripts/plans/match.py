# Turns the stitched county picture into polygons in game metres, and lines them up.
import cv2,numpy as np,sys,os,pickle
from shapely.geometry import Polygon,box
from shapely.strtree import STRtree
from shapely import affinity
APP='/home/claude/my-portfolio/my-app';os.chdir(APP);sys.path.insert(0,'scripts/ground')
from plans import plans
X0,Z0,S=-3225,-660,.25
o=cv2.imread('/tmp/geo/county.png').astype(int)
b,r=o[...,0],o[...,2]
bld=(b<200)
line=(r<222)&bld      # the darker brown outline
fill=(bld&~line).astype(np.uint8)
n,l,s,c=cv2.connectedComponentsWithStats(fill,connectivity=4)
polys=[]
d=cv2.distanceTransform((~(line)).astype(np.uint8),cv2.DIST_L2,3)
for i in range(1,n):
    x,y,w,h,a=s[i]
    if a<16/S/S*1.0: continue
    m=np.pad((l[y:y+h,x:x+w]==i).astype(np.uint8),8)
    m=cv2.dilate(m,np.ones((5,5),np.uint8)) # half the outline is the building's
    cs,hi=cv2.findContours(m,cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE)
    outer=[k for k in range(len(cs)) if hi[0][k][3]<0]
    for k in outer:
        f=lambda q:(q[:,0,:].astype(float)-8+[x,y]+.5)*S+[X0,Z0]
        if len(cs[k])<12: continue
        p=Polygon(f(cs[k]),[f(cs[j]) for j in range(len(cs)) if hi[0][j][3]==k and cv2.contourArea(cs[j])>60/S/S])
        p=p.buffer(0).simplify(.55)
        if p.area>14: polys.append(p)
print('county buildings',len(polys))
P=[Polygon(p).buffer(0) if len(p)>2 else None for p in plans()]
T=STRtree(polys)
def fit():
    A=[];B=[]
    for p in P:
        if p is None or p.is_empty or p.area<60 or p.centroid.x>500: continue
        for k in T.query(p):
            q=G[k];i=p.intersection(q).area;u=p.area+q.area-i
            if i/u>.86: A.append(polys[k].centroid.coords[0]);B.append(p.centroid.coords[0])
    return np.array(A),np.array(B)
G=polys
for it in range(3):
    T=STRtree(G);A,B=fit()
    M=np.c_[A,np.ones(len(A))];cx=np.linalg.lstsq(M,B[:,0],rcond=None)[0];cz=np.linalg.lstsq(M,B[:,1],rcond=None)[0]
    e=np.hypot(M@cx-B[:,0],M@cz-B[:,1]);k=e<np.percentile(e,85)
    cx=np.linalg.lstsq(M[k],B[k,0],rcond=None)[0];cz=np.linalg.lstsq(M[k],B[k,1],rcond=None)[0]
    G=[affinity.affine_transform(q,[cx[0],cx[1],cz[0],cz[1],cx[2],cz[2]]) for q in polys]
    print(len(A),cx.round(5),cz.round(5),'median error m',np.median(e).round(2))
pickle.dump(G,open('/tmp/geo/county.pkl','wb'))
