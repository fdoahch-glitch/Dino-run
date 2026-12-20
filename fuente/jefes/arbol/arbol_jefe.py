# Jefe del Mundo 3 (Toqui): "Árbol Guardián". Modelo base subido por el usuario (árbol jefe.glb, 800 mil triángulos, sin huesos).
# Este script lo aligera, le pone esqueleto, pesos y animaciones, y exporta arbol_jefe.glb.
# Uso: python arbol_jefe.py ENTRADA.glb SALIDA.glb [chico]   (bpy 5.1 en Python 3.13)
# Con "chico" hace el ARBOLITO GUARDIÁN (los 3 atacantes antes del jefe): mismo árbol pero más liviano (~10 mil triángulos),
# copa compacta con menos ramas abiertas, brazos y piernas más cortos, cabeza más grande, cejas amables, ojos grandes
# y hojas de un verde más fresco. Mismos huesos y animaciones, así el juego lo mueve igual que al gigante.
import bpy,math,sys
from mathutils import Vector as V, Matrix
src,dst=sys.argv[1],sys.argv[2]
CHICO=len(sys.argv)>3 and sys.argv[3]=='chico'
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene;sc.render.fps=30
bpy.ops.import_scene.gltf(filepath=src)
ob=[o for o in bpy.data.objects if o.type=='MESH'][0];ob.name='ArbolJefe'
bpy.context.view_layer.objects.active=ob
# el GLB viene con los vértices separados en cada costura de UV: se unen primero (si no, el aligerado lo rompe en miles de trozos)
import bmesh
bm=bmesh.new();bm.from_mesh(ob.data);bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5);bm.to_mesh(ob.data);bm.free()
alto=None
if CHICO:   # copia de alta resolución: el arbolito hornea su detalle (mapa de normales) desde aquí
    alto=ob.copy();alto.data=ob.data.copy();alto.name='Alto';sc.collection.objects.link(alto)
m=ob.modifiers.new('d','DECIMATE');m.ratio=0.0125 if CHICO else 0.035;m.use_collapse_triangulate=True
bpy.ops.object.modifier_apply(modifier='d')
# texturas a 2048 como máximo (WebP al exportar)
# --- boca: corta una ranura entre el bigote y la barba y pone una cavidad oscura detrás ---
MX0,MX1,MZ,MC=(0.16,0.16,2.37,0.16) if CHICO else (0.0,0.32,2.37,0.16)     # ancho de la boca (x), altura del labio (z), centro. El chico va con la boca cerrada (más amable)
import bmesh
bm=bmesh.new();bm.from_mesh(ob.data)
cut=[f for f in bm.faces if all(v.co.y<-0.18 for v in f.verts) and MX0<f.calc_center_median().x<MX1
     and min(v.co.z for v in f.verts)<MZ<max(v.co.z for v in f.verts)]
bmesh.ops.delete(bm,geom=cut,context='FACES');bm.to_mesh(ob.data);bm.free()
print('ranura caras',len(cut))
bpy.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=8,radius=1,location=(MC,-0.1,MZ-0.03))
cav=bpy.context.active_object;cav.name='BocaInterior';cav.scale=(0.17,0.13,0.08)
bpy.ops.object.transform_apply(scale=True)
mc=bpy.data.materials.new('boca');mc.use_nodes=True;bs=mc.node_tree.nodes['Principled BSDF']
bs.inputs['Base Color'].default_value=(0.09,0.02,0.015,1);bs.inputs['Roughness'].default_value=0.9
cav.data.materials.append(mc)
# lengua: esfera aplastada roja en la parte baja de la cavidad
bpy.ops.mesh.primitive_uv_sphere_add(segments=12,ring_count=6,radius=1,location=(MC,-0.12,MZ-0.08))
ln=bpy.context.active_object;ln.scale=(0.1,0.09,0.03);bpy.ops.object.transform_apply(scale=True)
ml=bpy.data.materials.new('lengua');ml.use_nodes=True;ml.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(0.35,0.06,0.05,1)
ln.data.materials.append(ml)
bpy.context.view_layer.objects.active=ob
# --- esqueleto (Blender: +Z arriba, la cara mira a -Y) ---
B={}
def b(n,h,t,p=None):B[n]=(V(h),V(t),p)
b('raiz',(0,0,0.0),(0,0,0.45))
b('cadera',(0,0,0.75),(0,0,1.25),'raiz')
b('tronco',(0,0,1.25),(0,0,1.95),'cadera')
b('pecho',(0,0,1.95),(0,0,2.45),'tronco')
b('cabeza',(0,-0.15,2.45),(0,-0.2,3.0),'pecho')
b('copa',(0,0.05,3.0),(0,0.1,3.8),'cabeza')
b('mandibula',(MC,-0.02,MZ+0.06),(MC,-0.42,MZ-0.08),'cabeza')
for s,Sd in((1,'L'),(-1,'R')):
    b('rama.'+Sd,(s*0.5,0,3.0),(s*1.6,0,3.3),'copa')
    b('hombro.'+Sd,(s*0.5,0,2.05),(s*1.1,-0.05,2.0),'pecho')
    b('brazo.'+Sd,(s*1.1,-0.05,2.0),(s*1.5,-0.25,1.5),'hombro.'+Sd)
    b('antebrazo.'+Sd,(s*1.5,-0.25,1.5),(s*1.65,-0.6,1.1),'brazo.'+Sd)
    b('mano.'+Sd,(s*1.65,-0.6,1.1),(s*1.7,-0.95,0.85),'antebrazo.'+Sd)
    b('muslo.'+Sd,(s*0.5,0,0.8),(s*0.65,0,0.38),'cadera')
    b('pierna.'+Sd,(s*0.65,0,0.38),(s*0.75,-0.05,0.0),'muslo.'+Sd)
ad=bpy.data.armatures.new('Esqueleto');arm=bpy.data.objects.new('Esqueleto',ad);sc.collection.objects.link(arm)
bpy.context.view_layer.objects.active=arm;bpy.ops.object.mode_set(mode='EDIT')
for n,(h,t,p) in B.items():
    e=ad.edit_bones.new(n);e.head=h;e.tail=t
for n,(h,t,p) in B.items():
    if p:ad.edit_bones[n].parent=ad.edit_bones[p]
bpy.ops.object.mode_set(mode='OBJECT')
# --- pesos: distancia a cada hueso, con zonas para no mezclar brazos con cuerpo ---
def sm(a,b,x):
    t=max(0,min(1,(x-a)/(b-a)));return t*t*(3-2*t)
def segd(p,a,c):
    ab=c-a;t=max(0,min(1,(p-a).dot(ab)/ab.length_squared));return (p-(a+ab*t)).length
VG={n:ob.vertex_groups.new(name=n) for n in B}
# distancia "por la superficie" (geodésica): así un puño que toca el muslo no arrastra la pierna
import heapq
key={};nodes=[];vmap=[]
for v in ob.data.vertices:
    k=(round(v.co.x,4),round(v.co.y,4),round(v.co.z,4))
    if k not in key:key[k]=len(nodes);nodes.append(v.co.copy())
    vmap.append(key[k])
adj=[[] for _ in nodes]
for e in ob.data.edges:
    i,j=vmap[e.vertices[0]],vmap[e.vertices[1]]
    if i!=j:
        d=(nodes[i]-nodes[j]).length;adj[i].append((j,d));adj[j].append((i,d))
BN=[n for n in B if n not in('raiz','mandibula')]
ed=[[segd(p,B[n][0],B[n][1]) for n in BN] for p in nodes]
geo={}
for bi,n in enumerate(BN):
    dist=[1e9]*len(nodes);hq=[]
    for i,row in enumerate(ed):
        if row[bi]<0.5 and row[bi]<=min(row)+1e-6:dist[i]=row[bi];hq.append((row[bi],i))
    heapq.heapify(hq)
    while hq:
        d,i=heapq.heappop(hq)
        if d>dist[i] or d>2.5:continue
        for j,w in adj[i]:
            nd=d+w
            if nd<dist[j]:dist[j]=nd;heapq.heappush(hq,(nd,j))
    geo[n]=dist
for v in ob.data.vertices:
    p=v.co;ws={};gi=vmap[v.index]
    for n in BN:
        d=geo[n][gi]
        if d>=1e9:continue
        ws[n]=1/(d+0.05)**4
    if not ws:ws={'tronco':1.0}
    ws.pop('mandibula',None)
    top=sorted(ws.items(),key=lambda x:-x[1])[:3];tot=sum(w for _,w in top)
    # mandíbula: todo lo que está bajo el labio, delante, en el ancho de la boca (incluye la barba)
    kx=1-sm(0.16,0.30,abs(p.x-MC));kz=1-sm(MZ-0.02,MZ+0.0,p.z);ky=1-sm(-0.12,0.05,p.y);kb=sm(1.75,1.95,p.z)
    kj=kx*kz*ky*kb
    for n,w in top:
        w=w/tot*(1-kj)
        if w>0.03:VG[n].add([v.index],w,'REPLACE')
    if kj>0.03:VG['mandibula'].add([v.index],kj,'REPLACE')
def skin_rigid(o,bone):
    g=o.vertex_groups.new(name=bone);g.add([v.index for v in o.data.vertices],1.0,'REPLACE')
    o.parent=arm;mm=o.modifiers.new('Esqueleto','ARMATURE');mm.object=arm
skin_rigid(cav,'cabeza');skin_rigid(ln,'mandibula')
extra=[]
if CHICO:
    import chico;extra=chico.aplicar(bpy,ob,[cav,ln],arm,B,skin_rigid,alto)
ob.parent=arm;md=ob.modifiers.new('Esqueleto','ARMATURE');md.object=arm
BM={n:arm.data.bones[n].matrix_local.to_3x3() for n in B}
def R(axis,deg):return Matrix.Rotation(math.radians(deg),3,axis)
I3=Matrix.Identity(3)
def pose(f,rot,loc=(0,0,0)):
    for n in B:
        pb=arm.pose.bones[n];pb.rotation_mode='QUATERNION';M=rot.get(n,I3);Bm=BM[n]
        pb.rotation_quaternion=(Bm.inverted()@M@Bm).to_quaternion();pb.keyframe_insert('rotation_quaternion',frame=f)
        pb.location=(Bm.inverted()@V(loc)) if n=='raiz' else V((0,0,0));pb.keyframe_insert('location',frame=f)
def put(rot,n,M):rot[n]=M@rot.get(n,I3)
# Ejes del mundo: X = inclinar (lean>0 hacia delante, hacia la cara); head>0 mira arriba; jaw>0 abre la boca.
def K(f,lean=0,head=0,twist=0,crown=0,ramas=0,armL=(0,0,0),armR=(0,0,0),legL=0,legR=0,jaw=0,loc=(0,0,0)):
    rot={}
    put(rot,'tronco',R('X',lean*.5)@R('Z',twist*.5));put(rot,'pecho',R('X',lean*.5)@R('Z',twist*.5))
    put(rot,'cabeza',R('X',-head));put(rot,'copa',R('Y',crown)@R('X',-crown*.3))
    put(rot,'mandibula',R('X',jaw))
    for s,Sd,a in((1,'L',armL),(-1,'R',armR)):
        up,fwd,el=a   # up: subir el brazo hacia afuera; fwd: llevarlo adelante; el: doblar el codo
        put(rot,'hombro.'+Sd,R('Y',-s*up*.4));put(rot,'brazo.'+Sd,R('X',-fwd)@R('Y',-s*up*.6));put(rot,'antebrazo.'+Sd,R('X',-el))
        put(rot,'rama.'+Sd,R('Y',-s*ramas))
    put(rot,'muslo.L',R('X',-legL));put(rot,'pierna.L',R('X',legL*.6))
    put(rot,'muslo.R',R('X',-legR));put(rot,'pierna.R',R('X',legR*.6))
    pose(f,rot,loc)
def new_action(name):
    if not arm.animation_data:arm.animation_data_create()
    a=bpy.data.actions.new(name);a.use_fake_user=True;arm.animation_data.action=a;return a
acts=[]
# Quieto: respira, la copa se mece y entreabre la boca (bucle 2 s)
acts.append(new_action('Quieto'))
for f in range(0,61,6):
    ph=2*math.pi*f/60
    K(f,lean=2*math.sin(ph),head=2*math.sin(ph+.5),crown=3*math.sin(ph+1),ramas=4*math.sin(ph+1.4),jaw=2+2*math.sin(ph),
      armL=(3*math.sin(ph),0,4+3*math.sin(ph+.5)),armR=(3*math.sin(ph),0,4+3*math.sin(ph+.5)),loc=(0,0,.03*math.sin(ph)))
# Correr: zancadas pesadas, brazos alternados (bucle 0,8 s)
acts.append(new_action('Correr'))
for f in range(0,25,2):
    ph=2*math.pi*f/24;s=math.sin(ph)
    K(f,lean=12,head=4,twist=8*s,crown=6*math.sin(ph+.8),ramas=7*math.sin(2*ph+1),jaw=6+4*math.sin(2*ph),
      armL=(5,-35*s,25),armR=(5,35*s,25),legL=38*s,legR=-38*s,loc=(0.08*s,0,.22*abs(math.cos(ph))-.1))
# Saltar: se agacha, salta y cae con fuerza (1,2 s; en el aire del cuadro 9 al 24)
acts.append(new_action('Saltar'))
K(0)
K(6,lean=18,head=-4,armL=(10,-25,30),armR=(10,-25,30),legL=25,legR=25,jaw=2,loc=(0,0,-.35))
K(10,lean=-6,head=8,crown=-8,ramas=14,armL=(60,20,-5),armR=(60,20,-5),legL=-10,legR=-10,jaw=14,loc=(0,0,.7))
K(16,lean=0,head=6,crown=6,ramas=-10,armL=(70,10,0),armR=(70,10,0),legL=20,legR=10,jaw=10,loc=(0,0,1.1))
K(24,lean=10,armL=(30,10,10),armR=(30,10,10),legL=8,legR=8,jaw=4,loc=(0,0,.15))
K(28,lean=22,head=-6,crown=10,ramas=-14,armL=(5,-15,30),armR=(5,-15,30),legL=28,legR=28,jaw=12,loc=(0,0,-.4))
K(36)
# Gritar: se echa atrás, abre los brazos, abre la boca y sacude la copa (1,6 s)
acts.append(new_action('Gritar'))
K(0);K(8,lean=8,head=-6,armL=(-5,10,25),armR=(-5,10,25),jaw=4,loc=(0,-.05,-.05))
K(15,lean=-12,head=14,crown=-8,ramas=14,armL=(55,15,-10),armR=(55,15,-10),jaw=40,loc=(0,.15,.08))
for i,f in enumerate(range(19,41,4)):K(f,lean=-12,head=14+(2 if i%2 else -2),crown=(8 if i%2 else -8),ramas=(-10 if i%2 else 14),armL=(58,15,-10),armR=(58,15,-10),jaw=(37 if i%2 else 43),loc=(0,.15,.08))
K(48)
# Boca: abre y cierra la boca (bucle 1 s), para amenazar o burlarse
acts.append(new_action('Boca'))
for f in range(0,31,3):
    ph=2*math.pi*f/30
    K(f,head=3*math.sin(ph),jaw=17+17*math.sin(ph-1.5708),crown=2*math.sin(ph))
# Lanzar: se agacha, arranca una roca con la mano derecha, la sube y la lanza adelante (1,6 s).
# El juego pone la roca en 'mano.R' del cuadro 10 al 30 y la suelta en el cuadro 30 (1,0 s).
acts.append(new_action('Lanzar'))
K(0)
K(10,lean=30,head=-6,armR=(0,62,10),armL=(10,20,20),legL=10,legR=-6,jaw=4,loc=(0,0,-.35))
K(20,lean=-12,head=10,twist=-14,armR=(70,-55,70),armL=(25,25,20),legL=4,legR=-4,jaw=8,loc=(0,.12,.05))
K(30,lean=22,head=-4,twist=16,armR=(10,95,-5),armL=(5,-10,15),legL=-8,legR=12,jaw=32,loc=(0,-.25,-.12))
K(48)
# Golpe: recibe un golpe (0,7 s)
acts.append(new_action('Golpe'))
K(0);K(5,lean=-16,head=14,crown=10,ramas=-12,armL=(30,-10,30),armR=(30,-10,30),jaw=30,loc=(0,.3,0));K(12,lean=-5,head=4,crown=-4,ramas=6,jaw=6,loc=(0,.1,0));K(21)
# Caer: derrotado, se tambalea y cae hacia atrás (2 s)
acts.append(new_action('Caer'))
K(0);K(10,lean=-10,head=12,twist=10,armL=(40,0,10),armR=(30,0,10),legL=-10,legR=10,jaw=22,loc=(.1,.2,0))
K(22,lean=10,head=-10,twist=-8,armL=(10,30,20),armR=(15,30,20),legL=14,legR=-4,jaw=10,loc=(-.1,-.1,-.2))
K(40,lean=-40,head=20,crown=-15,ramas=20,armL=(70,-20,0),armR=(70,-20,0),legL=-30,legR=-30,jaw=36,loc=(0,.6,-.9))
K(60,lean=-80,head=25,crown=-20,ramas=25,armL=(80,-30,0),armR=(80,-30,0),legL=-60,legR=-60,jaw=36,loc=(0,1.4,-1.6))
arm.animation_data.action=None
for pb in arm.pose.bones:pb.rotation_quaternion=(1,0,0,0);pb.location=(0,0,0)
for a in acts:
    tr=arm.animation_data.nla_tracks.new();tr.name=a.name;tr.strips.new(a.name,0,a);tr.mute=True
bpy.ops.wm.save_as_mainfile(filepath=dst.replace('.glb','.blend'))
bpy.ops.object.select_all(action='DESELECT');ob.select_set(True);arm.select_set(True);cav.select_set(True);ln.select_set(True)
for o in extra:o.select_set(True)
bpy.ops.export_scene.gltf(filepath=dst,export_format='GLB',use_selection=True,export_image_format='AUTO',
    export_animation_mode='NLA_TRACKS',export_skins=True,export_yup=True,export_apply=False,export_force_sampling=True,export_frame_step=1)
print('ok',sum(len(p.vertices)-2 for p in ob.data.polygons))
