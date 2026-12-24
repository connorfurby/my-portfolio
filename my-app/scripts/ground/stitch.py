import os
GEO=os.environ.get('GEO','/tmp/geo')+'/'
from PIL import Image
import cv2, numpy as np, re
src=open('old.txt').read() if 0 else None
# Tiles i,j.jpg, 1500 by 750, five across and four down, from the Wisconsin DNR's
# leaf-off imagery (EN_Image_Basemap_Latest_Leaf_Off, exportImage). Tile i,j is
# centred on x = -2887.5 + 675 i, z = -431.25 + 337.5 j and 675 m wide.
T=[(i,j) for j in range(4) for i in range(5) if os.path.exists(GEO+f'{i},{j}.jpg')]
# grid 0.5 m/px x -3225..150 z -660..810
S=0.5; X0,Z0=-3225,-660; W,H=6750,2940
o=np.zeros((H,W,3),np.uint8)
h=0.0082936/2*111100
for j in (0,3,1,2):
  for i in range(5):
    if (i,j) not in T: continue
    im=np.asarray(Image.open(GEO+f'{i},{j}.jpg').convert('RGB'))
    zc=-600+337.5*(j+.5)
    im=cv2.resize(im,(1350,int(round(h/S))),interpolation=cv2.INTER_AREA)
    y=int(round((zc-h/2-Z0)/S)); x=i*1350
    y1=min(H,y+im.shape[0]); y0=max(0,y)
    o[y0:y1,x:x+1350]=im[y0-y:y1-y]
Image.fromarray(o).save(GEO+'ortho.png')
