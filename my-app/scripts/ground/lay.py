import os
GEO=os.environ.get('GEO','/tmp/geo')+'/'
import struct,cv2,numpy as np
S=.5;X0,Z0=-3225,-660
def streets(p='public/map/streets.bin',drives=False):
    # Half the width, the kind and the line. With drives, whether it is one, with no terrace or sidewalk of its own, as well.
    b=open(p,'rb').read();n=struct.unpack_from('<H',b,0)[0];o=2;out=[]
    for _ in range(n):
        h,k,v,m=b[o]/10,b[o+1]&15,b[o+1]>>4,struct.unpack_from('<H',b,o+2)[0];o+=4
        L=np.frombuffer(b,'<i2',m*2,o).reshape(-1,2)/4;o+=4*m;out.append((h,k,L,v==3) if drives else (h,k,L))
    return out
def px(L,dx=0,dz=0): return np.round(((np.asarray(L)+[dx,dz])-[X0,Z0])/S*16).astype(np.int32)
if __name__=='__main__':
    import sys
    im=cv2.imread(GEO+'ortho.png')
    st=streets()
    from collections import Counter
    print(len(st),Counter((k,round(h,1)) for h,k,_ in st).most_common(40))
    for h,k,L in st:
        cv2.polylines(im,[px(L)],False,(0,255,255) if k>2 else (0,0,255),2,cv2.LINE_AA,4)
    cv2.imwrite(GEO+'ov.png',im)
    for name,(x,z,w,d) in dict(hill=(-1700,-330,700,380),eng=(-2560,50,700,380),dorm=(-2700,-420,700,380),mall=(-1200,-300,700,380)).items():
        i,j=int((x-X0)/S),int((z-Z0)/S); cv2.imwrite(GEO+'ov_{name}.jpg',im[j:j+int(d/S),i:i+int(w/S)])
