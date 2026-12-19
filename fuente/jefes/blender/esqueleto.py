import bpy,math,sys
from mathutils import Vector as V, Matrix, Quaternion, Euler
bpy.ops.wm.open_mainfile(filepath='/tmp/ptb/ptero_final_tex.blend')
sc=bpy.context.scene;sc.render.fps=30
ob=bpy.data.objects['PteroJefe']
B={}  # nombre:(head,tail,parent)
def b(n,h,t,p=None):B[n]=(V(h),V(t),p)
b('raiz',(0,0.06,0.78),(0,0.0,1.08))
b('pecho',(0,0.0,1.08),(0,0.0,1.55),'raiz')
b('cuello',(0,-0.02,1.55),(0,-0.03,2.18),'pecho')
b('cabeza',(0,-0.03,2.18),(0,0.07,3.07),'cuello')
b('mandibula',(0,-0.12,2.226),(0,-0.94,1.394),'cabeza')
b('cola',(0,0.06,0.70),(0,0.09,0.26),'raiz')
for s,S in((1,'L'),(-1,'R')):
    b('hombro.'+S,(s*.12,0.0,1.48),(s*.42,0.0,1.55),'pecho')
    b('brazo.'+S,(s*.42,0.0,1.55),(s*1.12,0.06,1.86),'hombro.'+S)
    b('antebrazo.'+S,(s*1.12,0.06,1.86),(s*1.80,0.0,2.28),'brazo.'+S)
    b('mano.'+S,(s*1.80,0.0,2.28),(s*2.02,0.02,2.36),'antebrazo.'+S)
    b('dedo1.'+S,(s*2.02,0.02,2.36),(s*2.75,0.06,2.44),'mano.'+S)
    b('dedo2.'+S,(s*2.75,0.06,2.44),(s*3.38,0.08,2.30),'dedo1.'+S)
    b('muslo.'+S,(s*.30,0.02,0.82),(s*.56,-0.16,0.58),'raiz')
    b('pierna.'+S,(s*.56,-0.16,0.58),(s*.60,-0.06,0.20),'muslo.'+S)
    b('pie.'+S,(s*.60,-0.06,0.20),(s*.62,-0.42,0.02),'pierna.'+S)
ad=bpy.data.armatures.new('Esqueleto');arm=bpy.data.objects.new('Esqueleto',ad);sc.collection.objects.link(arm)
bpy.context.view_layer.objects.active=arm;bpy.ops.object.mode_set(mode='EDIT')
for n,(h,t,p) in B.items():
    e=ad.edit_bones.new(n);e.head=h;e.tail=t;e.roll=0
for n,(h,t,p) in B.items():
    if p:e=ad.edit_bones[n];e.parent=ad.edit_bones[p];e.use_connect=False
bpy.ops.object.mode_set(mode='OBJECT')
# ---- pesos ----
def segd(p,a,c):
    ab=c-a;t=max(0,min(1,(p-a).dot(ab)/ab.length_squared));return (p-(a+ab*t)).length
body=[n for n in B if n not in('cabeza','mandibula')]
def cands(part):
    if part=='cuerpo':return body,6
    if part=='panza':return ['raiz','pecho'],4
    if part.startswith('mano'):return ['mano.'+('L' if part.endswith('1') and not part.endswith('-1') else 'R')],1
    if part.startswith('pie'):return ['pie.'+('L' if not part.endswith('-1') else 'R')],1
    if part.startswith('memb'):
        S='R' if part.endswith('-1') else 'L'
        return [x+'.'+S for x in('brazo','antebrazo','mano','dedo1','dedo2','muslo')]+['pecho','raiz'],3
    return None,0
gi={g.index:g.name[2:] for g in ob.vertex_groups if g.name.startswith('P_')}
VG={n:ob.vertex_groups.new(name=n) for n in B}
for v in ob.data.vertices:
    part=None
    for g in v.groups:
        if g.group in gi:part=gi[g.group];break
    p=v.co
    if part=='cabeza':VG['cabeza'].add([v.index],1,'REPLACE');continue
    if part=='mandib':VG['mandibula'].add([v.index],1,'REPLACE');continue
    if part=='mand':
        # el cascaron de la boca: arriba sigue a la cabeza, abajo a la mandibula
        k=max(0,min(1,(2.02-p.z)/0.22));k=k*k*(3-2*k)
        if k<1:VG['cabeza'].add([v.index],1-k,'REPLACE')
        if k>0:VG['mandibula'].add([v.index],k,'REPLACE')
        continue
    cs,pw=cands(part)
    ws=sorted(((1/(segd(p,B[n][0],B[n][1])+0.02)**pw,n) for n in cs),reverse=True)[:3]
    tot=sum(w for w,_ in ws)
    for w,n in ws:
        if w/tot>0.01:VG[n].add([v.index],w/tot,'REPLACE')
for g in list(ob.vertex_groups):
    if g.name.startswith('P_'):ob.vertex_groups.remove(g)
ob.parent=arm;md=ob.modifiers.new('Esqueleto','ARMATURE');md.object=arm
# ---- animaciones ----
BM={n:arm.data.bones[n].matrix_local.to_3x3() for n in B}
def R(axis,deg):return Matrix.Rotation(math.radians(deg),3,axis)
def pose(f,rot,loc=None):
    """rot: {hueso: Matrix3 en ejes del esqueleto (relativa al padre)}"""
    for n in B:
        pb=arm.pose.bones[n];pb.rotation_mode='QUATERNION'
        M=rot.get(n,Matrix.Identity(3));Bm=BM[n]
        pb.rotation_quaternion=(Bm.inverted()@M@Bm).to_quaternion()
        pb.keyframe_insert('rotation_quaternion',frame=f)
        pb.location=(Bm.inverted()@V(loc)) if (loc and n=='raiz') else V((0,0,0))
        pb.keyframe_insert('location',frame=f)
def side(rot,n,s,axis,deg):
    k=n+'.'+('L' if s>0 else 'R');rot[k]=R(axis,s*deg)@rot.get(k,Matrix.Identity(3))
def wings(rot,down=0,fore=0,ante=0,mano=0,d1=0,d2=0):
    for s in(1,-1):
        side(rot,'brazo',s,'Y',down)
        if fore:rot['brazo.'+('L' if s>0 else 'R')]=R('Z',-s*fore)@rot['brazo.'+('L' if s>0 else 'R')]
        side(rot,'antebrazo',s,'Y',ante);side(rot,'mano',s,'Y',mano);side(rot,'dedo1',s,'Y',d1);side(rot,'dedo2',s,'Y',d2)
def pitch(rot,n,up):rot[n]=R('X',-up)@rot.get(n,Matrix.Identity(3))
def legs(rot,a):
    for s in(1,-1):
        k='.'+('L' if s>0 else 'R');rot['muslo'+k]=R('X',a);rot['pierna'+k]=R('X',-a*.8);rot['pie'+k]=R('X',a*.6)
def new_action(name):
    if not arm.animation_data:arm.animation_data_create()
    a=bpy.data.actions.new(name);a.use_fake_user=True;arm.animation_data.action=a;return a
acts=[]
# Aleteo (bucle 0,8 s)
acts.append(new_action('Aleteo'))
for f in range(0,25,2):
    ph=2*math.pi*f/24;rot={}
    wings(rot,down=36*math.sin(ph),ante=14*math.sin(ph-.6),mano=8*math.sin(ph-1.0),d1=12*math.sin(ph-1.3),d2=10*math.sin(ph-1.7),fore=6*math.cos(ph))
    pitch(rot,'cabeza',-4*math.sin(ph+.4));pitch(rot,'mandibula',2*math.sin(2*ph));legs(rot,6*math.sin(ph+1.2))
    rot['cola']=R('X',8*math.sin(ph+1.5))
    pose(f,rot,(0,0,0.16*math.sin(ph-.5)))
# Planear (bucle lento 1,6 s)
acts.append(new_action('Planear'))
for f in range(0,49,4):
    ph=2*math.pi*f/48;rot={}
    wings(rot,down=7*math.sin(ph),ante=4*math.sin(ph-.6),d1=5*math.sin(ph-1.2),d2=4*math.sin(ph-1.6))
    legs(rot,3*math.sin(ph+1));pitch(rot,'cabeza',2*math.sin(ph+.5));rot['cola']=R('X',5*math.sin(ph+1.5))
    pose(f,rot,(0,0,0.06*math.sin(ph)))
# Rugido (1,5 s)
acts.append(new_action('Rugido'))
def K(f,head=0,neck=0,chest=0,jaw=0,down=0,fore=0,roll=0,loc=(0,0,0),d1=0,leg=0):
    rot={};pitch(rot,'pecho',chest);pitch(rot,'cuello',neck);pitch(rot,'cabeza',head);pitch(rot,'mandibula',-jaw)
    if roll:rot['cabeza']=R('Y',roll)@rot['cabeza']
    wings(rot,down=down,fore=fore,ante=down*.4,d1=d1,d2=d1*.8);legs(rot,leg);pose(f,rot,loc)
K(0);K(8,head=15,neck=10,chest=8,jaw=-8,down=-20,fore=-8,loc=(0,.1,.12),d1=-10,leg=-8)
K(14,head=24,neck=-14,chest=-6,jaw=30,down=12,fore=14,loc=(0,-.25,0),d1=10,leg=10)
for i,f in enumerate(range(17,36,3)):K(f,head=22,neck=-12,chest=-5,jaw=28+4*(i%2),down=10,fore=14,roll=(7 if i%2 else -7),loc=(0,-.22,0),d1=8,leg=8)
K(45)
# Lanzar (bola de fuego sale de la boca en ~0,47 s = cuadro 14)
acts.append(new_action('Lanzar'))
K(0);K(8,head=14,neck=12,chest=8,jaw=-6,down=-18,fore=-6,loc=(0,.18,.1),d1=-8,leg=-6)
K(13,head=24,neck=-16,chest=-6,jaw=32,down=20,fore=16,loc=(0,-.3,-.05),d1=14,leg=10)
K(17,head=20,neck=-14,chest=-5,jaw=28,down=16,fore=14,loc=(0,-.26,-.04),d1=12,leg=8)
K(30)
# Golpe (0,6 s)
acts.append(new_action('Golpe'))
K(0);K(4,head=16,neck=8,chest=12,jaw=14,down=-18,fore=-10,loc=(0,.35,.12),d1=-14,leg=-14);K(10,head=8,chest=4,jaw=6,down=-8,loc=(0,.1,.04));K(18)
for a in acts:
    for fc in a.fcurves if hasattr(a,'fcurves') else []:
        for k in fc.keyframe_points:k.interpolation='BEZIER'
arm.animation_data.action=None
# reposo
for pb in arm.pose.bones:pb.rotation_quaternion=(1,0,0,0);pb.location=(0,0,0)
# NLA: una pista por accion (para que el exportador las saque todas)
for a in acts:
    tr=arm.animation_data.nla_tracks.new();tr.name=a.name;st=tr.strips.new(a.name,0,a);tr.mute=True
bpy.ops.wm.save_as_mainfile(filepath='/tmp/ptb/ptero_final.blend')
bpy.ops.object.select_all(action='DESELECT');ob.select_set(True);arm.select_set(True)
bpy.ops.export_scene.gltf(filepath='/tmp/ptb/ptero_jefe_final.glb',export_format='GLB',use_selection=True,export_image_format='WEBP',export_image_quality=88,
    export_animation_mode='NLA_TRACKS',export_skins=True,export_yup=True,export_apply=False,export_tangents=False,export_force_sampling=True,export_frame_step=1)
print('ok')
