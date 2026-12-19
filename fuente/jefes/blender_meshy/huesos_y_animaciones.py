import bpy,math,sys
from mathutils import Vector as V, Matrix
bpy.ops.wm.open_mainfile(filepath='/tmp/jt/jefe_tex.blend');sc=bpy.context.scene;sc.render.fps=30
ob=bpy.data.objects['PteroJefe'];S=3.5
B={}
def b(n,h,t,p=None):B[n]=(V(h)*S,V(t)*S,p)
b('raiz',(0,-.12,-.10),(0,-.2,0.0))
b('pecho',(0,-.2,0.0),(0,-.28,.12),'raiz')
b('cuello',(0,-.28,.12),(0,-.36,.22),'pecho')
b('cabeza',(0,-.36,.20),(0,-.5,.32),'cuello')
b('mandibula',(0,-.37,.07),(0,-.50,-.06),'cabeza')
b('cola',(0,-.05,-.12),(0,.65,-.32),'raiz')
for s,Sd in((1,'L'),(-1,'R')):
    b('hombro.'+Sd,(s*.08,-.26,.03),(s*.17,-.28,.10),'pecho')
    b('brazo.'+Sd,(s*.17,-.28,.10),(s*.27,-.31,.26),'hombro.'+Sd)
    b('antebrazo.'+Sd,(s*.27,-.31,.26),(s*.33,-.33,.38),'brazo.'+Sd)
    b('mano.'+Sd,(s*.33,-.33,.38),(s*.40,-.33,.40),'antebrazo.'+Sd)
    b('dedo1.'+Sd,(s*.40,-.33,.40),(s*.70,-.31,.41),'mano.'+Sd)
    b('dedo2.'+Sd,(s*.70,-.31,.41),(s*1.0,-.28,.38),'dedo1.'+Sd)
    b('muslo.'+Sd,(s*.12,-.12,-.18),(s*.17,-.20,-.24),'raiz')
    b('pierna.'+Sd,(s*.17,-.20,-.24),(s*.20,-.22,-.36),'muslo.'+Sd)
    b('pie.'+Sd,(s*.20,-.22,-.36),(s*.24,-.32,-.44),'pierna.'+Sd)
ad=bpy.data.armatures.new('Esqueleto');arm=bpy.data.objects.new('Esqueleto',ad);sc.collection.objects.link(arm)
bpy.context.view_layer.objects.active=arm;bpy.ops.object.mode_set(mode='EDIT')
for n,(h,t,p) in B.items():
    e=ad.edit_bones.new(n);e.head=h;e.tail=t
for n,(h,t,p) in B.items():
    if p:ad.edit_bones[n].parent=ad.edit_bones[p]
bpy.ops.object.mode_set(mode='OBJECT')
def segd(p,a,c):
    ab=c-a;t=max(0,min(1,(p-a).dot(ab)/ab.length_squared));return (p-(a+ab*t)).length
VG={n:ob.vertex_groups.new(name=n) for n in B}
def smooth(a,b,x):
    t=max(0,min(1,(x-a)/(b-a)));return t*t*(3-2*t)
for v in ob.data.vertices:
    p=v.co;ws={}
    for n,(h,t,par) in B.items():
        if n=='mandibula':continue
        d=segd(p,h,t)
        pw=3
        ws[n]=1/(d+0.04)**pw
    # mandibula: region de la mandibula inferior (abierta)
    jk=smooth(0.0,1,0)  # placeholder
    inj=(p.y<-1.15 and abs(p.x)<0.55 and -0.55<p.z<0.30)
    if inj:
        kz=1-smooth(0.12,0.34,p.z)      # 1 abajo (mandibula), 0 arriba (craneo)
        ws['mandibula']=ws.get('cabeza',0.001)*kz*8+0.0
        for n in('cabeza','cuello','pecho'):ws[n]=ws.get(n,0)*(1-kz)
    top=sorted(ws.items(),key=lambda x:-x[1])[:3];tot=sum(w for _,w in top)
    for n,w in top:
        if w/tot>0.02:VG[n].add([v.index],w/tot,'REPLACE')
ob.parent=arm;md=ob.modifiers.new('Esqueleto','ARMATURE');md.object=arm
BM={n:arm.data.bones[n].matrix_local.to_3x3() for n in B}
def R(axis,deg):return Matrix.Rotation(math.radians(deg),3,axis)
def pose(f,rot,loc=None):
    for n in B:
        pb=arm.pose.bones[n];pb.rotation_mode='QUATERNION';M=rot.get(n,Matrix.Identity(3));Bm=BM[n]
        pb.rotation_quaternion=(Bm.inverted()@M@Bm).to_quaternion();pb.keyframe_insert('rotation_quaternion',frame=f)
        pb.location=(Bm.inverted()@V(loc)) if (loc and n=='raiz') else V((0,0,0));pb.keyframe_insert('location',frame=f)
def side(rot,n,s,axis,deg):
    k=n+'.'+('L' if s>0 else 'R');rot[k]=R(axis,s*deg)@rot.get(k,Matrix.Identity(3))
def wings(rot,down=0,fore=0,ante=0,mano=0,d1=0,d2=0):
    for s in(1,-1):
        side(rot,'hombro',s,'Y',down*.5);side(rot,'brazo',s,'Y',down*.6)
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
acts.append(new_action('Aleteo'))
for f in range(0,25,2):
    ph=2*math.pi*f/24;rot={}
    wings(rot,down=8+28*math.sin(ph),ante=14*math.sin(ph-.6),mano=8*math.sin(ph-1.0),d1=14*math.sin(ph-1.3),d2=12*math.sin(ph-1.7),fore=5*math.cos(ph))
    pitch(rot,'cabeza',-4*math.sin(ph+.4));pitch(rot,'mandibula',-(6+2*math.sin(2*ph)));legs(rot,6*math.sin(ph+1.2))
    rot['cola']=R('X',8*math.sin(ph+1.5));pose(f,rot,(0,0,0.5*math.sin(ph-.5)))
acts.append(new_action('Planear'))
for f in range(0,49,4):
    ph=2*math.pi*f/48;rot={}
    wings(rot,down=10+8*math.sin(ph),ante=4*math.sin(ph-.6),d1=5*math.sin(ph-1.2),d2=4*math.sin(ph-1.6))
    legs(rot,3*math.sin(ph+1));pitch(rot,'cabeza',2*math.sin(ph+.5));pitch(rot,'mandibula',-6);rot['cola']=R('X',5*math.sin(ph+1.5));pose(f,rot,(0,0,0.15*math.sin(ph)))
def K(f,head=0,neck=0,chest=0,jaw=0,down=10,fore=0,roll=0,loc=(0,0,0),d1=0,leg=0):
    rot={};pitch(rot,'pecho',chest);pitch(rot,'cuello',neck);pitch(rot,'cabeza',head);pitch(rot,'mandibula',-(jaw-6))
    if roll:rot['cabeza']=R('Y',roll)@rot['cabeza']
    wings(rot,down=down,fore=fore,ante=(down-10)*.4,d1=d1,d2=d1*.8);legs(rot,leg);pose(f,rot,loc)
acts.append(new_action('Rugido'))
K(0);K(8,head=9,neck=6,chest=8,jaw=-4,down=-8,fore=-6,loc=(0,.25,.3),d1=-10,leg=-8)
K(14,head=-6,neck=-6,chest=-6,jaw=22,down=32,fore=12,loc=(0,-.5,0),d1=10,leg=10)
for i,f in enumerate(range(17,36,3)):K(f,head=-5,neck=-5,chest=-5,jaw=20+3*(i%2),down=30,fore=12,roll=(6 if i%2 else -6),loc=(0,-.45,0),d1=8,leg=8)
K(45)
acts.append(new_action('Lanzar'))
K(0);K(8,head=8,neck=6,chest=8,jaw=-2,down=-10,fore=-5,loc=(0,.35,.2),d1=-8,leg=-6)
K(13,head=-8,neck=-8,chest=-6,jaw=24,down=30,fore=14,loc=(0,-.6,-.1),d1=14,leg=10)
K(17,head=-6,neck=-6,chest=-5,jaw=20,down=26,fore=12,loc=(0,-.5,-.08),d1=12,leg=8);K(30)
acts.append(new_action('Golpe'))
K(0);K(4,head=10,neck=6,chest=12,jaw=10,down=-8,fore=-10,loc=(0,.7,.25),d1=-14,leg=-14);K(10,head=4,chest=4,jaw=4,down=14,loc=(0,.2,.08));K(18)
arm.animation_data.action=None
for pb in arm.pose.bones:pb.rotation_quaternion=(1,0,0,0);pb.location=(0,0,0)
for a in acts:
    tr=arm.animation_data.nla_tracks.new();tr.name=a.name;tr.strips.new(a.name,0,a);tr.mute=True
bpy.ops.wm.save_as_mainfile(filepath='/tmp/jt/jefe_rig.blend')
bpy.ops.object.select_all(action='DESELECT');ob.select_set(True);arm.select_set(True)
bpy.ops.export_scene.gltf(filepath='/tmp/jt/jefe_meshy_final.glb',export_format='GLB',use_selection=True,export_image_format='WEBP',export_image_quality=88,
    export_animation_mode='NLA_TRACKS',export_skins=True,export_yup=True,export_apply=False,export_force_sampling=True,export_frame_step=1)
print('ok')
