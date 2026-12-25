"""Paso 2: pinta la malla unida con los colores del modelo de piezas (borrando las rayas de las uniones), le pasa los pesos de los huesos
suavizados y escribe el GLB con el MISMO esqueleto y las MISMAS animaciones. Uso: python pinta.py ata_46_piezas.glb nuevo.glb"""
from glb import *;import igl,xatlas,time,sys;import scipy.sparse as sp;from scipy.spatial import cKDTree;from scipy import ndimage
t0=time.time();j,B=lee(sys.argv[1]);p=j['meshes'][0]['primitives'][0];a=p['attributes'];V=acc(j,B,a['POSITION']);F=acc(j,B,p['indices']).reshape(-1,3).astype(np.int64);UV=acc(j,B,a['TEXCOORD_0']);J=acc(j,B,a['JOINTS_0']).astype(int);W=acc(j,B,a['WEIGHTS_0']);TX=img(j,B,0).astype(np.float32)
nb=len(j['skins'][0]['joints']);WD=np.zeros((len(V),nb));np.add.at(WD,(np.arange(len(V))[:,None],J),W);WD/=WD.sum(1,keepdims=True)
d=np.load('baja.npz');v,f=d['v'],d['f'];hi=np.load('alta.npz');bp=np.load('bordes.npy');kb=cKDTree(bp)
# solo caras viejas que dan hacia afuera
fn=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);L=np.linalg.norm(fn,axis=1);good=L>1e-12;F=F[good];fn=fn[good]/L[good,None];c=V[F].mean(1)
w=igl.fast_winding_number(V,F.astype(np.int32),c+fn*.006);out=np.abs(w)<.5;print('caras exteriores',out.mean());FO=F[out].astype(np.int32)
def cerca(q):
    d2,i,c=igl.point_mesh_squared_distance(q,V,FO);T=FO[i];A,Bb,C_=V[T[:,0]],V[T[:,1]],V[T[:,2]];v0,v1,v2=Bb-A,C_-A,c-A
    d00,d01,d11,d20,d21=[np.einsum('ij,ij->i',x,y) for x,y in((v0,v0),(v0,v1),(v1,v1),(v2,v0),(v2,v1))];D=np.maximum(d00*d11-d01**2,1e-18);b=(d11*d20-d01*d21)/D;g=(d00*d21-d01*d20)/D;bc=np.clip(np.stack([1-b-g,b,g],1),0,1);return T,bc/bc.sum(1,keepdims=True),c,np.sqrt(d2)
# normales suaves desde la malla fina
hn=igl.per_vertex_normals(hi['v'],hi['f'].astype(np.int32));_,i,_=igl.point_mesh_squared_distance(v,hi['v'],hi['f'].astype(np.int32));N=hn[hi['f'][i]].mean(1);N/=np.linalg.norm(N,axis=1,keepdims=True)
# UV nuevos
S=2048;at=xatlas.Atlas();at.add_mesh(v.astype(np.float32),f.astype(np.uint32),N.astype(np.float32));co=xatlas.ChartOptions();co.max_cost=4.;co.normal_seam_weight=1.;po=xatlas.PackOptions();po.resolution=S;po.padding=6;po.bilinear=True;at.generate(co,po);vm,fi,uv=at[0];print('islas',at.chart_count,'atlas',at.width,at.height,'uso',at.utilization,len(v),'->',len(vm),time.time()-t0)
# posición 3D de cada texel
pos=np.zeros((S,S,3),np.float32);mk=np.zeros((S,S),bool);px=uv*S-.5;PV=v[vm]
for t in fi:
    q=px[t];x0,y0=np.maximum(np.floor(q.min(0)).astype(int)-1,0);x1,y1=np.minimum(np.ceil(q.max(0)).astype(int)+2,S);xx,yy=np.meshgrid(np.arange(x0,x1),np.arange(y0,y1))
    a_,b_,c_=q;D=(b_[1]-c_[1])*(a_[0]-c_[0])+(c_[0]-b_[0])*(a_[1]-c_[1])
    if abs(D)<1e-9:continue
    u=((b_[1]-c_[1])*(xx-c_[0])+(c_[0]-b_[0])*(yy-c_[1]))/D;w_=((c_[1]-a_[1])*(xx-c_[0])+(a_[0]-c_[0])*(yy-c_[1]))/D;m=(u>=-.001)&(w_>=-.001)&(u+w_<=1.001)
    P=u[m][:,None]*PV[t[0]]+w_[m][:,None]*PV[t[1]]+(1-u[m]-w_[m])[:,None]*PV[t[2]];pos[yy[m],xx[m]]=P;mk[yy[m],xx[m]]=True
Q=pos[mk].astype(np.float64);print('texels',len(Q),time.time()-t0)
T,bc,cp,dd=cerca(Q);uo=np.einsum('ij,ijk->ik',bc,UV[T]);H,Wd=TX.shape[:2];lin=lambda x:np.where(x<=.04045,x/12.92,((x+.055)/1.055)**2.4);TL=lin(TX/255)
col=np.stack([ndimage.map_coordinates(TL[...,k],[uo[:,1]*H-.5,uo[:,0]*Wd-.5],order=1,mode='nearest') for k in range(3)],1);print('color',time.time()-t0)
cara=(Q[:,2]>.74)&(Q[:,1]>.27);pie=Q[:,1]<-.43;R=np.where(cara,.0025,np.where(pie,.004,.007));db=kb.query(cp,workers=-1)[0];ok=(db>R)&(dd<R*1.5);lum=col@np.array([.2126,.7152,.0722]);cu=~cara&~pie
# migas oscuras que la textura vieja traía en los bordes de cada pieza: más oscuras que su entorno
cel=.02;kk=np.floor(Q/cel).astype(np.int64);kk=(kk[:,0]+500)*1000003+(kk[:,1]+500)*1009+kk[:,2]+500;_,g_=np.unique(kk,return_inverse=True);o_=np.lexsort((lum,g_));gi=np.searchsorted(g_[o_],np.arange(g_.max()+1));cn=np.bincount(g_);med=lum[o_][gi+(cn*.6).astype(int).clip(max=cn-1)][g_]
mal=cu&(lum<.4*med)&(db<.025);mm=np.zeros((S,S),bool);mm[mk]=mal;mm=ndimage.binary_dilation(mm,iterations=3);ok&=~mm[mk];print('texels de unión',1-ok.mean(),'migas',mal.mean())
kv=cKDTree(Q[ok]);ba=~ok;dk,ik=kv.query(Q[ba],k=32,workers=-1);sg=np.maximum(dk[:,:1],.002)*1.3;g=np.exp(-(dk/sg)**2);g/=g.sum(1,keepdims=True);col2=col.copy();col2[ba]=np.einsum('ij,ijk->ik',g,col[ok][ik])
# segunda pasada: funde el color de lado a lado de la unión
z=(db<R*2.2)&~cara&~pie;ks=cKDTree(Q[::3]);dk,ik=ks.query(Q[z],k=60,workers=-1);g=np.exp(-(dk/.005)**2);g/=g.sum(1,keepdims=True);m=np.clip(2.2-db[z]/R[z],0,1)[:,None];col2[z]=col2[z]*(1-m)+m*np.einsum('ij,ijk->ik',g,col2[::3][ik])
O=np.zeros((S,S,3));O[mk]=col2;i=ndimage.distance_transform_edt(~mk,return_distances=False,return_indices=True);O=O[i[0],i[1]];O=np.where(O<=.0031308,O*12.92,1.055*np.clip(O,0,1)**(1/2.4)-.055);im=Image.fromarray((np.clip(O,0,1)*255+.5).astype('uint8'));print('pintado',time.time()-t0)
# pesos: del modelo viejo, y suavizados sobre la malla unida (antes cada pieza tenía los suyos y por eso se abría)
T,bc,cp,dd=cerca(v);w=np.einsum('ij,ijk->ik',bc,WD[T])
E=np.unique(np.sort(np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]),1),axis=0);el=1/np.maximum(np.linalg.norm(v[E[:,0]]-v[E[:,1]],axis=1),1e-3);A=sp.coo_matrix((np.r_[el,el],(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),shape=(len(v),)*2).tocsr();A=sp.diags(1/np.asarray(A.sum(1)).ravel())@A
IT=20
for _ in range(IT):w=.4*w+.6*(A@w)
o=np.argsort(-w,1)[:,:4];w4=np.take_along_axis(w,o,1);w4/=w4.sum(1,keepdims=True);w8=np.floor(w4*255).astype(int);w8[:,0]+=255-w8.sum(1);o=np.where(w8>0,o,0)
# ---- GLB: mismo esqueleto y mismas animaciones, malla y textura nuevas
usados={k for an in j['animations'] for s in an['samplers'] for k in(s['input'],s['output'])}|{j['skins'][0]['inverseBindMatrices']}
bv=[];BB=bytearray();ac=[];mapa={}
def vista(b,**k):
    global BB
    BB+=b'\0'*(-len(BB)%4);bv.append(dict(buffer=0,byteOffset=len(BB),byteLength=len(b),**k));BB+=b;return len(bv)-1
for k in sorted(usados):
    A_=dict(j['accessors'][k]);vw=j['bufferViews'][A_['bufferView']];t=np.dtype({5126:'<f4',5123:'<u2',5122:'<i2',5121:'u1',5120:'i1'}[A_['componentType']]);c=C[A_['type']];st=vw.get('byteStride',t.itemsize*c);r=np.ndarray((A_['count'],c),t,B,vw.get('byteOffset',0)+A_.get('byteOffset',0),(st,t.itemsize)).copy()
    pad=-(t.itemsize*c)%4 if A_['type']!='SCALAR' else 0
    if pad:r=np.concatenate([r,np.zeros((len(r),pad//t.itemsize),t)],1)
    A_.pop('byteOffset',0);A_['bufferView']=vista(r.tobytes(),**({'byteStride':t.itemsize*c+pad} if pad else {}));mapa[k]=len(ac);ac.append(A_)
def at_(x,ct,ty,norm=False,**e):
    x=np.ascontiguousarray(x);s=x.shape[1]*x.itemsize;pad=-s%4
    if pad:x=np.concatenate([x,np.zeros((len(x),pad//x.itemsize),x.dtype)],1)
    q=dict(bufferView=vista(x.tobytes(),byteStride=s+pad,target=34962),componentType=ct,count=len(x),type=ty,**e)
    if norm:q['normalized']=True
    ac.append(q);return len(ac)-1
P16=np.round(np.clip(v[vm],-1,1)*32767).astype('<i2');at={'POSITION':at_(P16,5122,'VEC3',True,min=P16.min(0).tolist(),max=P16.max(0).tolist()),'NORMAL':at_(np.round(N[vm]*32767).astype('<i2'),5122,'VEC3',True),'TEXCOORD_0':at_(np.round(np.clip(uv,0,1)*65535).astype('<u2'),5123,'VEC2',True),'JOINTS_0':at_(o[vm].astype('u1'),5121,'VEC4'),'WEIGHTS_0':at_(w8[vm].astype('u1'),5121,'VEC4',True)}
ac.append(dict(bufferView=vista(fi.astype('<u2').tobytes(),target=34963),componentType=5123,count=fi.size,type='SCALAR'))
b=io.BytesIO();im.save(b,'WEBP',quality=92,method=6);iv=vista(b.getvalue())
j['meshes'][0]['primitives'][0].update(attributes=at,indices=len(ac)-1)
for an in j['animations']:
    for s in an['samplers']:s['input'],s['output']=mapa[s['input']],mapa[s['output']]
j['skins'][0]['inverseBindMatrices']=mapa[j['skins'][0]['inverseBindMatrices']]
j['materials'][0].pop('normalTexture',0);tx=j['textures'][j['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']];j['textures']=[tx];j['materials'][0]['pbrMetallicRoughness']['baseColorTexture']={'index':0}
src=tx.get('extensions',{}).get('EXT_texture_webp',tx);src['source']=0;j['images']=[dict(name='atlas_color',mimeType='image/webp',bufferView=iv)]
j['accessors']=ac;j['bufferViews']=bv;BB+=b'\0'*(-len(BB)%4);j['buffers']=[{'byteLength':len(BB)}];js=json.dumps(j,separators=(',',':')).encode();js+=b' '*(-len(js)%4)
open(sys.argv[2],'wb').write(struct.pack('<4sII',b'glTF',2,28+len(js)+len(BB))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(BB),b'BIN\0')+BB);print('ok',28+len(js)+len(BB),j['textures'],time.time()-t0)
