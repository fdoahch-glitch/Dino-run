# Jefe de Cerro Guido (Magallanes): "Guardián de Roca". Modelo base subido por el usuario (stone-golem-rigged.glb, hecho con Meshy:
# 300 mil triángulos, 24 huesos y 2 animaciones: walk y run). Este script lo aligera, conserva sus huesos y sus 2 animaciones
# (renombradas Caminar y Correr) y le agrega Quieto, Gritar, Golpear (golpe al suelo), Lanzar, Golpe (recibe golpe), Caer (derrumbe) y Bolita (se hace roca para rodar).
# Uso: python golem_jefe.py ENTRADA.glb SALIDA.glb [proporcion]   (bpy 5.1 en Python 3.13; proporcion por defecto 0.09 → ~27 mil triángulos)
import bpy,math,sys,bmesh
from mathutils import Vector as V, Matrix
src,dst=sys.argv[1],sys.argv[2];RATIO=float(sys.argv[3]) if len(sys.argv)>3 else 0.09
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene;sc.render.fps=24
bpy.ops.import_scene.gltf(filepath=src)
for o in list(bpy.data.objects):
    if o.type=='MESH' and o.parent is None:bpy.data.objects.remove(o)   # "Icosphere" suelta que trae el archivo (forma de hueso)
arm=bpy.data.objects['Armature'];ob=[o for o in bpy.data.objects if o.type=='MESH'][0];ob.name='GuardianRoca'
bpy.context.view_layer.objects.active=ob
# 1) aligerar: primero se unen los vértices partidos en las costuras de UV (si no, el aligerado rompe la malla en islas)
bm=bmesh.new();bm.from_mesh(ob.data);bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5);bm.to_mesh(ob.data);bm.free()
d=ob.modifiers.new('d','DECIMATE');d.ratio=RATIO;d.use_collapse_triangulate=True
while ob.modifiers[0].name!='d':bpy.ops.object.modifier_move_up(modifier='d')
bpy.ops.object.modifier_apply(modifier='d')
# máximo 4 huesos por vértice y pesos normalizados (lo que espera three.js)
bpy.ops.object.vertex_group_limit_total(group_select_mode='ALL',limit=4);bpy.ops.object.vertex_group_normalize_all(lock_active=False)
print('triangulos',sum(len(p.vertices)-2 for p in ob.data.polygons))
# 2) animaciones nuevas, en ejes del mundo (Blender: +Z arriba, la cara mira a -Y). El armazón viene a escala 0,01 (centímetros).
for a in bpy.data.actions:
    a.name={'walk':'Caminar','run':'Correr'}.get(a.name,a.name);a.use_fake_user=True
BN=[b.name for b in arm.data.bones]
BM={n:arm.data.bones[n].matrix_local.to_3x3().normalized() for n in BN}
I3=Matrix.Identity(3)
def R(axis,deg):return Matrix.Rotation(math.radians(deg),3,axis)
def pose(f,rot,loc,hs=1):
    for n in BN:
        pb=arm.pose.bones[n];pb.rotation_mode='QUATERNION';M=rot.get(n,I3);Bm=BM[n]
        pb.rotation_quaternion=(Bm.inverted()@M@Bm).to_quaternion();pb.keyframe_insert('rotation_quaternion',frame=f)
        pb.location=(Bm.inverted()@(V(loc)*100)) if n=='Hips' else V((0,0,0));pb.keyframe_insert('location',frame=f)
        pb.scale=(hs,hs,hs) if n.endswith('Hand') else (1,1,1);pb.keyframe_insert('scale',frame=f)   # hs: encoge los puños (bolita)
def put(rot,n,M):rot[n]=M@rot.get(n,I3)
# lean>0 se inclina hacia delante; head>0 mira arriba; twist gira el torso; brazo=(abrir, adelante, codo); pierna=muslo adelante; rod=doblar rodilla
def K(f,lean=0,head=0,twist=0,roll=0,armL=(0,0,0),armR=(0,0,0),legL=0,legR=0,rodL=0,rodR=0,loc=(0,0,0),hs=1):
    rot={}
    put(rot,'Hips',R('X',lean*.3)@R('Y',roll*.5))
    for n in('Spine02','Spine01','Spine'):put(rot,n,R('X',lean*.23)@R('Z',twist/3)@R('Y',roll*.17))
    put(rot,'neck',R('X',-head*.4));put(rot,'Head',R('X',-head*.6))
    for s,Sd,a in((1,'Left',armL),(-1,'Right',armR)):
        up,fwd,el=a
        put(rot,Sd+'Shoulder',R('Y',-s*up*.25));put(rot,Sd+'Arm',R('X',-fwd)@R('Y',-s*up*.75));put(rot,Sd+'ForeArm',R('X',-el))
    for Sd,lg,rd in(('Left',legL,rodL),('Right',legR,rodR)):
        put(rot,Sd+'UpLeg',R('X',-lg-lean*.3));put(rot,Sd+'Leg',R('X',rd));put(rot,Sd+'Foot',R('X',-rd*.5+lg*.3))
    pose(f,rot,loc,hs)
def new_action(name):
    if not arm.animation_data:arm.animation_data_create()
    a=bpy.data.actions.new(name);a.use_fake_user=True;arm.animation_data.action=a;return a
acts=[bpy.data.actions['Caminar'],bpy.data.actions['Correr']]
# Quieto: respira pesado, hombros y puños se mecen (bucle 2 s)
acts.append(new_action('Quieto'))
for f in range(0,49,6):
    ph=2*math.pi*f/48;s=math.sin(ph)
    K(f,lean=6+2*s,head=-3+2*math.sin(ph+.6),armL=(4+2*s,6,14+4*s),armR=(4+2*s,6,14+4*s),rodL=8,rodR=8,legL=4,legR=4,loc=(0,0,-.04+.03*s))
# Gritar: se echa atrás, abre los brazos y se golpea el pecho con los puños (1,8 s)
acts.append(new_action('Gritar'))
K(0,lean=6,armL=(4,6,14),armR=(4,6,14),rodL=8,rodR=8,legL=4,legR=4,loc=(0,0,-.04))
K(8,lean=16,head=-8,armL=(-4,20,40),armR=(-4,20,40),rodL=20,rodR=20,legL=10,legR=10,loc=(0,0,-.15))
K(15,lean=-14,head=22,armL=(70,10,10),armR=(70,10,10),rodL=4,rodR=4,loc=(0,.1,.05))
K(20,lean=-14,head=24,armL=(72,8,12),armR=(72,8,12),rodL=4,rodR=4,loc=(0,.1,.05))
for i,f in enumerate((25,29,33,37)):
    L=i%2==0
    K(f,lean=-6,head=16,twist=(8 if L else -8),armL=((20,70,110) if L else (30,40,60)),armR=((30,40,60) if L else (20,70,110)),rodL=6,rodR=6,loc=(0,.05,0))
K(43,lean=6,armL=(4,6,14),armR=(4,6,14),rodL=8,rodR=8,legL=4,legR=4,loc=(0,0,-.04))
# Golpear: sube los dos puños sobre la cabeza y golpea el suelo (1,5 s). El golpe toca el suelo en el cuadro 18 (0,75 s):
# ahí el juego hace brotar las columnas de roca.
acts.append(new_action('Golpear'))
K(0,lean=6,armL=(4,6,14),armR=(4,6,14),rodL=8,rodR=8,legL=4,legR=4,loc=(0,0,-.04))
K(10,lean=-16,head=14,armL=(18,165,40),armR=(18,165,40),rodL=6,rodR=6,loc=(0,.12,.08))
K(14,lean=-18,head=16,armL=(16,175,30),armR=(16,175,30),rodL=6,rodR=6,loc=(0,.14,.1))
K(18,lean=42,head=-6,armL=(10,75,8),armR=(10,75,8),legL=30,legR=30,rodL=55,rodR=55,loc=(0,-.1,-.42))
K(23,lean=40,head=-2,armL=(12,72,10),armR=(12,72,10),legL=28,legR=28,rodL=50,rodR=50,loc=(0,-.1,-.38))
K(36,lean=6,armL=(4,6,14),armR=(4,6,14),rodL=8,rodR=8,legL=4,legR=4,loc=(0,0,-.04))
# Lanzar: arranca una costilla fósil con la mano derecha, la sube por detrás y la lanza (1,5 s).
# El juego pone la costilla en la mano derecha del cuadro 8 al 20 y la suelta en el cuadro 20 (0,83 s).
acts.append(new_action('Lanzar'))
K(0,lean=6,armL=(4,6,14),armR=(4,6,14),rodL=8,rodR=8,legL=4,legR=4,loc=(0,0,-.04))
K(8,lean=30,head=-4,twist=10,armR=(6,60,10),armL=(14,20,30),legL=10,legR=16,rodL=30,rodR=36,loc=(0,0,-.3))
K(15,lean=-10,head=10,twist=-24,armR=(40,150,80),armL=(30,40,40),legL=6,legR=-4,rodL=10,rodR=12,loc=(0,.08,0))
K(20,lean=28,head=-2,twist=22,armR=(10,70,-4),armL=(10,-12,30),legL=-6,legR=22,rodL=10,rodR=30,loc=(0,-.18,-.12))
K(26,lean=22,twist=12,armR=(8,30,10),armL=(8,0,24),legL=-2,legR=14,rodL=12,rodR=22,loc=(0,-.12,-.1))
K(36,lean=6,armL=(4,6,14),armR=(4,6,14),rodL=8,rodR=8,legL=4,legR=4,loc=(0,0,-.04))
# Golpe: recibe un cristal y se sacude hacia atrás (0,7 s)
acts.append(new_action('Golpe'))
K(0,lean=6,armL=(4,6,14),armR=(4,6,14),rodL=8,rodR=8,legL=4,legR=4,loc=(0,0,-.04))
K(4,lean=-20,head=20,roll=8,armL=(34,-14,30),armR=(28,-10,24),rodL=4,rodR=10,loc=(0,.25,0))
K(10,lean=-4,head=6,roll=-4,armL=(10,4,18),armR=(10,4,18),rodL=8,rodR=8,loc=(0,.08,-.02))
K(17,lean=6,armL=(4,6,14),armR=(4,6,14),rodL=8,rodR=8,legL=4,legR=4,loc=(0,0,-.04))
# Caer (derrumbe): se tambalea, cae de rodillas y se desploma de frente (2 s). Se queda en la última pose; el juego lo hace trizas.
acts.append(new_action('Caer'))
K(0,lean=6,armL=(4,6,14),armR=(4,6,14),rodL=8,rodR=8,legL=4,legR=4,loc=(0,0,-.04))
K(8,lean=-12,head=18,roll=10,twist=10,armL=(50,-10,20),armR=(30,0,20),legL=-6,legR=8,rodL=6,rodR=12,loc=(.08,.2,0))
K(16,lean=14,head=-10,roll=-8,twist=-6,armL=(16,20,30),armR=(20,24,30),legL=12,legR=-2,rodL=20,rodR=10,loc=(-.06,-.05,-.12))
K(26,lean=20,head=-14,armL=(12,30,40),armR=(12,30,40),legL=80,legR=80,rodL=110,rodR=110,loc=(0,0,-.85))
K(32,lean=24,head=-10,armL=(12,40,30),armR=(12,40,30),legL=80,legR=80,rodL=115,rodR=115,loc=(0,0,-.88))
K(42,lean=78,head=10,armL=(30,150,10),armR=(30,150,10),legL=30,legR=30,rodL=100,rodR=100,loc=(0,-.7,-.95))
K(48,lean=84,head=14,armL=(32,160,6),armR=(32,160,6),legL=24,legR=24,rodL=95,rodR=95,loc=(0,-.85,-1.0))
# Bolita: se encoge hasta hacerse una roca redonda (0,6 s, se queda en la última pose). Lo usan los guardianes mini antes de rodar hacia Alan.
acts.append(new_action('Bolita'))
K(0,lean=6,armL=(4,6,14),armR=(4,6,14),rodL=8,rodR=8,legL=4,legR=4,loc=(0,0,-.04))
K(6,lean=40,head=-20,armL=(10,60,70),armR=(10,60,70),legL=60,legR=60,rodL=80,rodR=80,loc=(0,0,-.6),hs=.7)
K(14,lean=82,head=-40,armL=(-10,95,120),armR=(-10,95,120),legL=95,legR=95,rodL=140,rodR=140,loc=(0,-.2,-1.05),hs=.25)
arm.animation_data.action=None
for tr in list(arm.animation_data.nla_tracks):arm.animation_data.nla_tracks.remove(tr)   # las pistas walk/run que crea el importador (si no, salen repetidas)
for pb in arm.pose.bones:pb.rotation_quaternion=(1,0,0,0);pb.location=(0,0,0)
for a in acts:
    tr=arm.animation_data.nla_tracks.new();tr.name=a.name;tr.strips.new(a.name,0,a);tr.mute=True
bpy.ops.wm.save_as_mainfile(filepath=dst.replace('.glb','.blend'))
bpy.ops.object.select_all(action='DESELECT');ob.select_set(True);arm.select_set(True)
bpy.ops.export_scene.gltf(filepath=dst,export_format='GLB',use_selection=True,export_image_format='AUTO',
    export_animation_mode='NLA_TRACKS',export_skins=True,export_yup=True,export_apply=False,export_force_sampling=True,export_frame_step=1)
print('ok')
