import os
GEO=os.environ.get('GEO','/tmp/geo')+'/'
import cv2,numpy as np,struct,sys
from lay import *
from sklearn.ensemble import HistGradientBoostingClassifier as H
im=cv2.imread(GEO+'ortho.png'); 
# plans
b=open('public/map/madison.bin','rb').read();at=4;P=[]
for i in range(struct.unpack_from('<H',b)[0]):
    n=b[at];at+=4;P.append(np.frombuffer(b,'<i2',2*n,at).reshape(-1,2)/4);at+=4*n
h,w=im.shape[:2]
bld=np.zeros((h,w),np.uint8)
for p in P: cv2.fillPoly(bld,[px(p)],1,8,4)
np.save(GEO+'bld.npy',bld)
lab=cv2.cvtColor(im,cv2.COLOR_BGR2LAB).astype(np.float32)
hsv=cv2.cvtColor(im,cv2.COLOR_BGR2HSV).astype(np.float32)
g=lab[...,0]
Q=lambda a:np.clip(a,-60,255).astype(np.float16)
F=[Q(lab[...,0]),Q(lab[...,1]),Q(lab[...,2]),Q(hsv[...,1])]
for r in (3,7,15,31,61):
    m=cv2.blur(g,(r,r));s=np.sqrt(np.maximum(cv2.blur(g*g,(r,r))-m*m,0));F+=[Q(g-m),Q(s),Q(cv2.blur(lab[...,1],(r,r))),Q(cv2.blur(lab[...,2],(r,r)))]
F.append(Q(cv2.blur(g,(61,61))))
F.append(Q(cv2.blur(hsv[...,1],(7,7))));del hsv
X=np.stack(F,-1); del F;print(X.shape)
st=streets()
pos=np.zeros((h,w),np.uint8);nearp=np.zeros((h,w),np.uint8)
for hf,k,L in st:
    t=1.6 if k>2 else hf*1.4
    cv2.polylines(pos,[px(L)],False,1 if k>2 else 2,max(1,int(t/S)),8,4)
    cv2.polylines(nearp,[px(L)],False,1,int((7 if k>2 else 2*hf+14)/S),8,4)
cov=cv2.imread('public/map/cover.png',0)
yy,xx=np.mgrid[0:h,0:w]
cv=cov[((Z0+yy*S+1800)/2.5).astype(int),((X0+xx*S+3600)/2.5).astype(int)]
print(np.unique(cv,return_counts=True))
np.save(GEO+'cv.npy',cv)
bd=cv2.dilate(bld,np.ones((5,5),np.uint8))
lake=(g<30)
C=(xx*S+X0<-900)&(yy*S+Z0>-420)&(yy*S+Z0<620)&(bd==0)
rs=np.random.default_rng(1)
def take(m,n):
    i=np.flatnonzero(m);return rs.choice(i,min(n,len(i)),False)
A=np.concatenate([take(C&(pos==1),90000),take(C&(pos==2),50000)])
N=take(C&(nearp==0)&(cv>0)&(cv!=120),200000)
Xf=X.reshape(-1,X.shape[-1])
xs=np.concatenate([Xf[A],Xf[N]]);ys=np.r_[np.ones(len(A)),np.zeros(len(N))]
clf=H(max_iter=200,max_leaf_nodes=48,learning_rate=.1).fit(xs,ys);print('fit',clf.score(xs,ys))
# drop negatives the first model calls paved with confidence: missing paths
p=clf.predict_proba(xs)[:,1];keep=~((ys==0)&(p>.6))&~((ys==1)&(p<.15));print(keep.mean())
clf=H(max_iter=250,max_leaf_nodes=48,learning_rate=.1).fit(xs[keep],ys[keep])
y0,y1,x1=int((-420-Z0)/S),int((620-Z0)/S),int((-420-X0)/S)
pr=np.concatenate([clf.predict_proba(X[a:a+80,:x1].reshape(-1,X.shape[-1]).astype(np.float32))[:,1].reshape(-1,x1).astype(np.float32) for a in range(y0,y1,80)])[:y1-y0]
out=np.zeros((h,w),np.float32);out[y0:y1,:x1]=pr;np.save(GEO+'prob.npy',out)
cv2.imwrite(GEO+'prob.png',(out*255).astype(np.uint8))
