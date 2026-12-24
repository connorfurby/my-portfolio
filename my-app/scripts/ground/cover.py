import os
GEO=os.environ.get('GEO','/tmp/geo')+'/'
import cv2,numpy as np,pickle
from lay import *
from plans import plans
c=cv2.imread('public/map/cover.png',0);H,W=c.shape;St=2.5
polys=pickle.load(open(GEO+'polys.pkl','rb'))
def mask(rings):
    m=np.zeros((H*2,W*2),np.uint8)
    for g in rings: cv2.fillPoly(m,[np.round((r-[-3600,-1800])/St*2*16).astype(np.int32) for r in g],1,8,4)
    return m
pav=mask([[np.array(g.exterior.coords)]+[np.array(r.coords) for r in g.interiors] for g in polys])
bld=mask([[p] for p in plans()])
pav=cv2.resize(pav,(W,H),interpolation=cv2.INTER_AREA);bl=cv2.resize(bld,(W,H),interpolation=cv2.INTER_NEAREST)
yy,xx=np.mgrid[0:H,0:W];x=-3600+(xx+.5)*St;z=-1800+(yy+.5)*St
win=(x>-3225)&(x<-1000)&(z>-420)&(z<620)
m=win&(c==0)&(bl==0);print('to lawn',m.sum()*6.25,'m2')
c[m]=60
cv2.imwrite('public/map/cover.png',c,[cv2.IMWRITE_PNG_COMPRESSION,9])
