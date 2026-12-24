# Redraws the shore in public/map/madison.png from the City of Madison's lakes
# and rivers layer, at twice the detail. GEO/lake.npy is that layer, half a metre
# a pixel from x -3400, z -1080.36. The Union's terrace and the creek's banks are
# built by hand to the old line, so those stretches keep it.
#     python3 scripts/plans/shoreline.py
import cv2,numpy as np,os,sys
GEO=os.environ.get('GEO','/tmp/geo')+'/'
old=cv2.imread('scripts/plans/before.png');h,w=old.shape[:2]   # b road, g metres from shore, r land
W,H=w*2,h*2;E=5300/W
up=cv2.resize(old,(W,H),interpolation=cv2.INTER_LINEAR)
xs=(np.arange(W)+.5)*E-3600;zs=(np.arange(H)+.5)*2900/H-1800
fine=4 # work at 0.625 m
FW,FH=W*fine,H*fine
r=cv2.resize(old[...,2],(FW,FH),interpolation=cv2.INTER_LINEAR);water=(r<128).astype(np.uint8)
lake=np.load(GEO+'lake.npy')
fx=(np.arange(FW)+.5)*5300/FW-3600;fz=(np.arange(FH)+.5)*2900/FH-1800
i0,i1=np.searchsorted(fx,[-3395,1090]);j0,j1=np.searchsorted(fz,[-1075,-60])
I=((fx[i0:i1]+3400)/.5).astype(int);J=((fz[j0:j1]+1080.36)/.5).astype(int)
new=lake[np.clip(J,0,lake.shape[0]-1)][:,np.clip(I,0,lake.shape[1]-1)]
use=np.ones(new.shape,bool);X=fx[i0:i1][None,:];Z=fz[j0:j1][:,None]
use&=~((X>-1475)&(X<-1165))            # the Terrace
use&=~((X>-3130)&(X<-2915)&(Z>-452))   # the creek
use&=~((Z>-300)&(X>-900))              # Monona, traced elsewhere
part=water[j0:j1,i0:i1];b=part.copy();part[use]=new[use]
# No slivers where the two meet.
water=cv2.morphologyEx(water,cv2.MORPH_OPEN,np.ones((5,5),np.uint8));water=cv2.morphologyEx(water,cv2.MORPH_CLOSE,np.ones((5,5),np.uint8))
px=5300/FW
sd=(cv2.distanceTransform(1-water,cv2.DIST_L2,5)-cv2.distanceTransform(water,cv2.DIST_L2,5))*px
sd=cv2.GaussianBlur(sd,(0,0),2)
s=cv2.resize(sd,(W,H),interpolation=cv2.INTER_AREA)
out=cv2.resize(old,(W,H),interpolation=cv2.INTER_NEAREST)
g=np.clip(np.round(s),0,156);out[...,1]=np.where(g>16,g//4*4,g)  # coarser inland, to keep the file small

out[...,2]=np.clip(np.round(127.5+s*127.5/7.5),0,255)
cv2.imwrite('public/map/madison.png',out,[cv2.IMWRITE_PNG_COMPRESSION,9])
ch=(b!=water[j0:j1,i0:i1]);print('changed m2',ch.sum()*px*px)
