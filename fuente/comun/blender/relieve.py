"""LOS 5 MUNDOS: relieve horneado en las texturas (28-dic). No necesita Blender: python3 relieve.py [mundos] (numpy y Pillow, unos 10 s)
Lee mundoN/*_kit_luz.glb (lo deja hornea_luz.py) -> *_kit_viva.glb, el que carga el juego. Si cambia un kit, volver a correr los dos.
Un ruido repetible inclina la luz del sol y mancha camino, suelo y roca de los cerros. Va dentro de las texturas, con su mismo tamaño:
calcularlo en cada píxel costaba 25 % más de tiempo de dibujo y así no cuesta nada."""
import io,json,struct,os,sys
import numpy as np
from PIL import Image
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..')
r=np.random.default_rng(7)
def ruido(n=512):
    h=np.zeros((n,n))
    for f,a in((8,.5),(16,.26),(32,.16),(64,.11),(128,.06)):
        g=r.random((f,f));t=np.arange(n)/n*f;i=t.astype(int);u=t-i;u=u*u*(3-2*u);k=(i+1)%f
        U=u[None,:];V=u[:,None];h+=a*((g[np.ix_(i,i)]*(1-U)+g[np.ix_(i,k)]*U)*(1-V)+(g[np.ix_(k,i)]*(1-U)+g[np.ix_(k,k)]*U)*V)
    e=n/256*.5;lim=lambda x:np.clip(x,-.5,.5)
    return np.stack([lim((np.roll(h,-1,1)-np.roll(h,1,1))*3.2*e*2),lim((np.roll(h,-1,0)-np.roll(h,1,0))*3.2*e*2),lim((h/1.09-.5)*1.7)],-1)
Z=ruido()
def lee(w,h,ru,rv):
    """ruido repetido ru x rv veces (enteros: la textura sigue uniendo sus bordes)"""
    n=len(Z);x=(np.arange(w)+.5)/w*ru*n;y=(np.arange(h)+.5)/h*rv*n;i=x.astype(int);j=y.astype(int);u=(x-i)[None,:,None];v=(y-j)[:,None,None];i%=n;j%=n;k=(i+1)%n;l=(j+1)%n
    return (Z[np.ix_(j,i)]*(1-u)+Z[np.ix_(j,k)]*u)*(1-v)+(Z[np.ix_(l,i)]*(1-u)+Z[np.ix_(l,k)]*u)*v
# repeticiones (u, v) del ruido grande y del fino · luz: cuánto aclara la pendiente en u y en v (sol desde -x y -z; en los cerros, desde arriba) · mancha
P=lambda k:((5,7),(18,27),(.31*k,.21*k),.42*k)   # camino, 16 x 24 m
S=lambda k:((2,2),(9,9),(.31*k,.21*k),.42*k)     # suelo, 8 x 8 m
R=lambda k:((1,1),(2,2),(.40*k,.62*k),.62*k)     # roca, 18 m en los cerros y 3 m en las piedras
C=lambda k:((5,3),(13,9),(.40*k,.62*k),.62*k)    # cerros de Atacama: una sola imagen de unos 120 x 80 m
# los caminos de Toqui y Loma Koken ya tienen mucho grano: con más fuerza se ensucian
MUNDOS={'hornitos':('mundo5/hornitos2',{'pista':P(1),'suelo':S(1),'roca_t':R(1)}),
 'atacama':('mundo3/atacama2',{'arena':P(.8),'duna':S(1),'cerro_1':C(.8),'cerro_2':C(.8),'cerro_3':C(.8)}),
 'toqui':('mundo4/toqui3',{'pista':P(.5),'suelo':S(.8),'roca_t':R(.7)}),
 'lomakoken':('mundo6/lomakoken3',{'pista':P(.5),'suelo':S(.8),'arena':S(.6),'roca_t':R(.7)}),
 'cerroguido':('mundo7/cerroguido2',{'pista':P(.85),'suelo':S(1),'roca_t':R(.8)})}
def hornea(ruta,QUE):
    b=open(D+'/'+ruta+'_kit_luz.glb','rb').read();n=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+n]);B=b[28+n:]
    nuevo={}
    for im in j['images']:
        if im['name'] not in QUE:continue
        g,f,(lu,lv),mancha=QUE[im['name']];v=j['bufferViews'][im['bufferView']];o=v.get('byteOffset',0)
        p=Image.open(io.BytesIO(B[o:o+v['byteLength']])).convert('RGB');w,h=p.size;a=lee(w,h,*g);c=lee(w,h,*f)
        s=(a*1.1+c*.9)*1.25;luz=1+s[...,0]*lu+s[...,1]*lv;m=luz*(1+(a[...,2]*.8+c[...,2]*.5)*mancha)
        x=(np.asarray(p)/255.)**2.2*m[...,None];p=Image.fromarray((np.clip(x,0,1)**(1/2.2)*255+.5).astype(np.uint8))
        t=io.BytesIO();p.save(t,'JPEG',quality=93,subsampling=0);nuevo[im['bufferView']]=t.getvalue();print(im['name'],p.size,v['byteLength'],'->',len(t.getvalue()),'luz',m.min().round(2),m.max().round(2))
    assert len(nuevo)==len(QUE)
    sal=b''
    for i,v in enumerate(j['bufferViews']):
        o=v.get('byteOffset',0);d=nuevo.get(i,B[o:o+v['byteLength']]);sal+=b'\0'*(-len(sal)%4);v['byteOffset']=len(sal);v['byteLength']=len(d);sal+=d
    sal+=b'\0'*(-len(sal)%4);j['buffers'][0]['byteLength']=len(sal);t=json.dumps(j,separators=(',',':')).encode();t+=b' '*(-len(t)%4)
    open(D+'/'+ruta+'_kit_viva.glb','wb').write(struct.pack('<4sII',b'glTF',2,28+len(t)+len(sal))+struct.pack('<I4s',len(t),b'JSON')+t+struct.pack('<I4s',len(sal),b'BIN\0')+sal)
for m in sys.argv[1:] or MUNDOS:print(m);hornea(*MUNDOS[m])
