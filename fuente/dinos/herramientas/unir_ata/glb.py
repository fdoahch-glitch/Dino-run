import json,struct,io,numpy as np
from PIL import Image
T={5126:'<f4',5123:'<u2',5122:'<i2',5121:'u1',5125:'<u4',5120:'i1'};C={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def lee(r):
    b=open(r,'rb').read();n=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+n]);return j,b[28+n:]
def acc(j,B,i):
    A=j['accessors'][i];v=j['bufferViews'][A['bufferView']];t=np.dtype(T[A['componentType']]);c=C[A['type']];st=v.get('byteStride',t.itemsize*c)
    a=np.ndarray((A['count'],c),t,B,v.get('byteOffset',0)+A.get('byteOffset',0),(st,t.itemsize)).copy()
    if A.get('normalized'):a=np.maximum(a.astype(float)/{5123:65535,5122:32767,5121:255,5120:127}[A['componentType']],-1)
    return a
def img(j,B,k):
    v=j['bufferViews'][j['images'][k]['bufferView']];return np.asarray(Image.open(io.BytesIO(B[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']])).convert('RGB'))
