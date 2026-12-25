"""Paso 1: une las 46 piezas del Atacamatitán en UNA malla cerrada (25-dic).
Al correr y agacharse las piezas se separaban y se veían huecos. Aquí se calcula qué hay dentro y fuera del dino (número de vueltas),
se saca una sola piel de ese volumen, se pega a la superficie original, se alisan las uniones y Blender la reduce a 27.000 triángulos.
Uso (Python con bpy, numpy, scipy, scikit-image, libigl, xatlas, pillow):   cd una_carpeta_vacía
  python malla.py ata_46_piezas.glb && python pinta.py ata_46_piezas.glb nuevo.glb     (unos 30 s; nuevo.glb → fuente/dinos/n_ata.glb)"""
from glb import *;import sys;import igl,time;from skimage.measure import marching_cubes;import scipy.sparse as sp;from scipy.sparse.csgraph import connected_components;from scipy.spatial import cKDTree
import bpy
t0=time.time();j,B=lee(sys.argv[1]);p=j['meshes'][0]['primitives'][0];a=p['attributes'];V=acc(j,B,a['POSITION']);F=acc(j,B,p['indices']).reshape(-1,3).astype(np.int64)
h=.0045;lo=V.min(0)-4*h;n=np.ceil((V.max(0)+4*h-lo)/h).astype(int);print(n,n.prod())
X=np.stack(np.meshgrid(*[lo[k]+np.arange(n[k])*h for k in range(3)],indexing='ij'),-1).reshape(-1,3)
# solo cerca de la superficie hace falta exacto; el resto también sirve
W=igl.fast_winding_number(V,F.astype(np.int32),X).reshape(n);print('wn',time.time()-t0,W.min(),W.max())
v,f,_,_=marching_cubes(W,.5,spacing=(h,)*3);v+=lo
nc,l=connected_components(sp.coo_matrix((np.ones(len(f)*2),(np.r_[f[:,0],f[:,1]],np.r_[f[:,1],f[:,2]])),shape=(len(v),)*2));print('componentes',nc,np.bincount(l)[np.argsort(-np.bincount(l))[:8]])
k=np.argmax(np.bincount(l));m=l==k;f=f[m[f[:,0]]];re=np.cumsum(m)-1;f=re[f];v=v[m]
# orientación
vol=np.einsum('ij,ij->i',v[f[:,0]],np.cross(v[f[:,1]],v[f[:,2]])).sum()
if vol<0:f=f[:,::-1]
# bordes de las piezas viejas
u,inv=np.unique(np.round(V,4),axis=0,return_inverse=True);G=inv.ravel()[F];e=np.sort(np.concatenate([G[:,[0,1]],G[:,[1,2]],G[:,[2,0]]]),1);ue,ct=np.unique(e,axis=0,return_counts=True);bd=ue[(ct==1)&(ue[:,0]!=ue[:,1])]
bp=np.concatenate([u[bd[:,0]]*(1-s)+u[bd[:,1]]*s for s in np.linspace(0,1,6)]);np.save('bordes.npy',bp)
db=cKDTree(bp).query(v)[0]
E=np.unique(np.sort(np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]),1),axis=0);A=sp.coo_matrix((np.ones(len(E)*2),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),shape=(len(v),)*2).tocsr();A=sp.diags(1/np.asarray(A.sum(1)).ravel())@A
def suaviza(v,it,w):
    for _ in range(it):
        for s in(.5,-.52):v=v+s*w[:,None]*(A@v-v)
    return v
v=suaviza(v,6,np.ones(len(v)))
cara=(v[:,2]>.74)&(v[:,1]>.27);pie=v[:,1]<-.43
r=np.where(cara,.004,np.where(pie,.006,.012));cerca=np.clip(1-(db-r)/(r*1.5),0,1)
for it in range(3):
    d2,_,c=igl.point_mesh_squared_distance(v,V,F.astype(np.int32));d=np.sqrt(d2);w=(1-cerca)*(d<h*1.6);v=v+(c-v)*w[:,None]*.8;v=suaviza(v,3,.25+.75*cerca)
for _ in range(90):v=v+.5*cerca[:,None]*(A@v-v)*np.clip(cerca,0,1)[:,None]*np.where(cara|pie,.15,.9)[:,None]
d=np.sqrt(igl.point_mesh_squared_distance(v,V,F.astype(np.int32))[0]);print('dist media/95/max',d.mean(),np.percentile(d,95),d.max(),len(v),len(f),time.time()-t0)
np.savez('alta.npz',v=v,f=f)
bpy.ops.wm.read_factory_settings(use_empty=True);me=bpy.data.meshes.new('d');me.from_pydata(v.tolist(),[],f.tolist());o=bpy.data.objects.new('d',me);bpy.context.scene.collection.objects.link(o);bpy.context.view_layer.objects.active=o;o.select_set(True)
md=o.modifiers.new('x','DECIMATE');md.ratio=27000/len(f);bpy.ops.object.modifier_apply(modifier='x');me=o.data
bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.quads_convert_to_tris();bpy.ops.object.mode_set(mode='OBJECT')
v=np.array([x.co[:] for x in me.vertices]);f=np.array([list(q.vertices) for q in me.polygons]);np.savez('baja.npz',v=v,f=f)
e=np.sort(np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]),1);_,ct=np.unique(e,axis=0,return_counts=True);print('baja',len(v),len(f),'abiertos',(ct==1).sum(),'raros',(ct>2).sum(),'euler',len(v)-len(ct)+len(f),time.time()-t0)
