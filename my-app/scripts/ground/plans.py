import os
GEO=os.environ.get('GEO','/tmp/geo')+'/'
import struct,numpy as np
def plans():
    b=open('public/map/madison.bin','rb').read();at=4;P=[]
    for i in range(struct.unpack_from('<H',b)[0]):
        n=b[at];at+=4;P.append(np.frombuffer(b,'<i2',2*n,at).reshape(-1,2)/4);at+=4*n
    return P
