import bpy,math,sys
from mathutils import Vector as V, Matrix
bpy.ops.wm.open_mainfile(filepath='/tmp/mg/w/bajo.blend');sc=bpy.context.scene;sc.render.fps=30
ob=bpy.data.objects['Coloso']
# aplicar transformacion del importador (y-up -> z-up ya esta en matrix)
bpy.context.view_layer.objects.active=ob;ob.select_set(True)
bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
B={}
def b(n,h,t,p=None):B[n]=(V(h),V(t),p)
b('raiz',(0,.2,.72),(0,.2,1.0))
b('torso',(0,.2,1.0),(0,.2,1.45),'raiz')
b('pecho',(0,.2,1.45),(0,.25,1.95),'torso')
b('cabeza',(0,-.05,1.72),(0,-.2,2.35),'pecho')
b('mandibula',(0,-.25,1.72),(0,-.55,1.5),'cabeza')
J={'D':dict(h0=(.45,.3,1.95),h1=(.92,.33,1.9),b1=(1.08,.4,1.45),a1=(1.12,0,1.1),p1=(1.15,-.05,.62),
          m0=(.42,.2,.85),m1=(.52,.38,.42),k1=(.55,.35,.15),f1=(.55,-.02,.05)),
   'I':dict(h0=(-.45,.2,1.95),h1=(-.95,-.05,1.85),b1=(-1.14,-.17,1.45),a1=(-1.12,-.45,1.1),p1=(-1.15,-.5,.62),
          m0=(-.45,.05,.85),m1=(-.7,-.2,.42),k1=(-.77,-.25,.15),f1=(-.8,-.66,.05))}
for Sd,j in J.items():
    b('hombro.'+Sd,j['h0'],j['h1'],'pecho');b('brazo.'+Sd,j['h1'],j['b1'],'hombro.'+Sd)
    b('antebrazo.'+Sd,j['b1'],j['a1'],'brazo.'+Sd);b('puno.'+Sd,j['a1'],j['p1'],'antebrazo.'+Sd)
    b('muslo.'+Sd,j['m0'],j['m1'],'raiz');b('pierna.'+Sd,j['m1'],j['k1'],'muslo.'+Sd);b('pie.'+Sd,j['k1'],j['f1'],'pierna.'+Sd)
ad=bpy.data.armatures.new('Esqueleto');arm=bpy.data.objects.new('Esqueleto',ad);sc.collection.objects.link(arm)
bpy.context.view_layer.objects.active=arm;bpy.ops.object.mode_set(mode='EDIT')
for n,(h,t,p) in B.items():e=ad.edit_bones.new(n);e.head=h;e.tail=t
for n,(h,t,p) in B.items():
    if p:ad.edit_bones[n].parent=ad.edit_bones[p]
bpy.ops.object.mode_set(mode='OBJECT')
def segd(p,a,c):
    ab=c-a;t=max(0,min(1,(p-a).dot(ab)/ab.length_squared));return (p-(a+ab*t)).length
VG={n:ob.vertex_groups.new(name=n) for n in B}
def sm(a,b,x):t=max(0,min(1,(x-a)/(b-a)));return t*t*(3-2*t)
import bmesh
bm=bmesh.new();bm.from_mesh(ob.data);bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=0.0008);bm.to_mesh(ob.data);bm.free()
ob.data.update()
import numpy as np
nv=len(ob.data.vertices);par=list(range(nv))
def fd(i):
    while par[i]!=i:par[i]=par[par[i]];i=par[i]
    return i
for e in ob.data.edges:
    a_,b_=fd(e.vertices[0]),fd(e.vertices[1])
    if a_!=b_:par[a_]=b_
isl={}
for i in range(nv):isl.setdefault(fd(i),[]).append(i)
print('islas',len(isl),'mayores',sorted(len(x) for x in isl.values())[-5:])
CO=[v.co.copy() for v in ob.data.vertices]
def wts(p):
    ws={}
    for n,(h,t,par_) in B.items():
        if n=='mandibula':continue
        if n[:5] in('piern','pie.D','pie.I') and p.z>0.58:continue
        if n[:5] in('muslo',) and abs(p.x)>0.95 and p.z>0.6:continue
        if n[:5] in('puno.','anteb') and (abs(p.x)<0.8 or p.z<0.55):continue
        ws[n]=1/(segd(p,h,t)+0.03)**7
    if abs(p.x)<0.32 and p.y<-0.3 and 1.4<p.z<1.8:
        k=1-sm(1.6,1.7,p.z)
        ws['mandibula']=ws['cabeza']*k*6
        ws['cabeza']*=(1-k);ws['pecho']*=(1-k)
    return ws
def grp(n):
    if n.split('.')[0] in('antebrazo','puno','brazo'):return 'A'+n[-1]
    if n.split('.')[0] in('muslo','pierna','pie'):return 'L'+n[-1]
    if n in('raiz','torso'):return 'T'
    return 'O'
def put(i,ws):
    d=max(ws,key=ws.get);g=grp(d)
    if g[0]=='A':ws={n:w for n,w in ws.items() if grp(n)==g or n.startswith('hombro.'+d[-1]) or n=='pecho'}
    else:ws={n:w for n,w in ws.items() if grp(n)[0]!='A'}
    top=sorted(ws.items(),key=lambda x:-x[1])[:3];tot=sum(w for _,w in top)
    for n,w in top:
        if w/tot>0.03:VG[n].add([i],w/tot,'REPLACE')
for vs in isl.values():
    P_=np.array([CO[i] for i in vs]);ext=(P_.max(0)-P_.min(0)).max()
    if ext<0.55:
        c=P_.mean(0);ws=wts(V(c))
        for i in vs:put(i,ws)
    else:
        for i in vs:put(i,wts(CO[i]))
dom=[]
gn={g.index:g.name for g in ob.vertex_groups}
for v in ob.data.vertices:
    dom.append(grp(gn[max(v.groups,key=lambda g:g.weight).group]) if v.groups else 'O')
bad=set([('A','L'),('A','T'),('A','A')])
from mathutils.kdtree import KDTree
kd=KDTree(len(dom));na_=0
for v in ob.data.vertices:
    if dom[v.index][0]=='A':kd.insert(v.co,v.index);na_+=1
kd.balance()
bm=bmesh.new();bm.from_mesh(ob.data);bm.faces.ensure_lookup_table();bm.verts.ensure_lookup_table()
fr=[v for v in bm.verts if dom[v.index][0]!='A' and abs(v.co.x)>0.6 and v.co.z<1.35 and kd.find(v.co)[2]<0.13]
print('flecos',len(fr))
frs=set(v.index for v in fr)
dl=[f for f in bm.faces if any(v.index in frs for v in f.verts)]
bmesh.ops.delete(bm,geom=dl,context='FACES_ONLY');bm.faces.ensure_lookup_table()
dl=[]
for f in bm.faces:
    gs=set(dom[v.index] for v in f.verts)
    arms=[g for g in gs if g[0]=='A'];oth=[g for g in gs if g[0] in 'LT' or (g[0]=='A')]
    if arms and (any(g[0] in 'LT' for g in gs) or len(arms)>1 or any(g[0]=='L' for g in gs)):
        if any(g[0] in 'LT' for g in gs) or len(set(arms))>1:dl.append(f)
print('caras cortadas',len(dl))
bmesh.ops.delete(bm,geom=dl,context='FACES_ONLY')
bm.verts.ensure_lookup_table();seen=set();rm=[]
for v0 in bm.verts:
    if v0.index in seen:continue
    st=[v0];comp=[];seen.add(v0.index)
    while st:
        v=st.pop();comp.append(v)
        for e in v.link_edges:
            o=e.other_vert(v)
            if o.index not in seen:seen.add(o.index);st.append(o)
    if len(comp)<500:
        cx=sum(abs(v.co.x) for v in comp)/len(comp)
        na=sum(1 for v in comp if dom[v.index][0]=='A')
        if cx>0.6 and na<len(comp)*0.5:rm+=comp
print('restos quitados',len(rm))
bmesh.ops.delete(bm,geom=rm,context='VERTS')
uvl=bm.loops.layers.uv.active
bnd=[e for e in bm.edges if e.is_boundary]
res=bmesh.ops.holes_fill(bm,edges=bnd,sides=200)
nf=res['faces'];print('huecos tapados',len(nf))
for f in nf:
    for l in f.loops:l[uvl].uv=(0.2754,0.3262)
bmesh.ops.triangulate(bm,faces=nf)
bm.to_mesh(ob.data);bm.free();ob.data.update()
# legs vs other leg / torso low ok
ob.parent=arm;md=ob.modifiers.new('Esqueleto','ARMATURE');md.object=arm
BM={n:arm.data.bones[n].matrix_local.to_3x3() for n in B}
def R(ax,d):return Matrix.Rotation(math.radians(d),3,ax)
I3=Matrix.Identity(3)
def pose(f,rot,loc=(0,0,0)):
    for n in B:
        pb=arm.pose.bones[n];pb.rotation_mode='QUATERNION';M=rot.get(n,I3);Bm=BM[n]
        pb.rotation_quaternion=(Bm.inverted()@M@Bm).to_quaternion();pb.keyframe_insert('rotation_quaternion',frame=f)
        pb.location=(Bm.inverted()@V(loc)) if n=='raiz' else V((0,0,0));pb.keyframe_insert('location',frame=f)
def acc(rot,n,M):rot[n]=M@rot.get(n,I3)
# helpers en ejes del mundo. adelante = -Y. pitch(+)=inclinar hacia adelante
def lean(rot,n,deg):acc(rot,n,R('X',-deg))
def arm_(rot,S,fwd=0,out=0,elbow=0,wrist=0):
    s=1 if S=='D' else -1
    acc(rot,'brazo.'+S,R('X',-fwd));acc(rot,'brazo.'+S,R('Y',s*out*-1 if False else -s*out))
    acc(rot,'antebrazo.'+S,R('X',-elbow));acc(rot,'puno.'+S,R('X',-wrist))
def leg(rot,S,lift=0,knee=0,foot=0):
    acc(rot,'muslo.'+S,R('X',-lift));acc(rot,'pierna.'+S,R('X',knee));acc(rot,'pie.'+S,R('X',-foot))
def new_action(nm):
    if not arm.animation_data:arm.animation_data_create()
    a=bpy.data.actions.new(nm);a.use_fake_user=True;arm.animation_data.action=a;return a
acts=[]
def P(f,head=0,jaw=0,chest=0,torso=0,D=(0,0,0),I=(0,0,0),lD=(0,0),lI=(0,0),loc=(0,0,0),twist=0,roll=0):
    rot={};lean(rot,'torso',torso);lean(rot,'pecho',chest);lean(rot,'cabeza',head);acc(rot,'mandibula',R('X',jaw))
    if twist:acc(rot,'torso',R('Z',twist))
    if roll:acc(rot,'cabeza',R('Y',roll))
    arm_(rot,'D',*D);arm_(rot,'I',*I);leg(rot,'D',*lD,foot=0);leg(rot,'I',*lI);pose(f,rot,loc)
# Respirar (bucle 2 s)
acts.append(new_action('Respirar'))
for f in range(0,61,6):
    ph=2*math.pi*f/60;k=math.sin(ph)
    P(f,head=-3*k,jaw=4+3*k,chest=-3*k,D=(3*k,-4*k,4*k),I=(-3*k,-4*k,-4*k),loc=(0,0,.025*k))
# Avanzar (bucle 1.2 s, pasos pesados)
acts.append(new_action('Avanzar'))
for f in range(0,37,3):
    ph=2*math.pi*f/36;k=math.sin(ph);u=abs(math.cos(ph))
    P(f,head=3*k,chest=4,torso=4,twist=6*k,D=(-14*k,4,8),I=(14*k,4,8),lD=(18*k+8,12*max(0,k)+10),lI=(-18*k+8,12*max(0,-k)+10),loc=(0,0,-.06+.06*u))
# Pisoton (1.2 s): sube pierna derecha y golpea a los 0.5 s
acts.append(new_action('Pisoton'))
P(0)
P(9,chest=-8,head=-6,jaw=10,D=(-10,25,20),I=(-10,25,20),lD=(55,70),lI=(-5,8),loc=(0,0,.08),twist=-8)
P(15,chest=14,head=10,jaw=18,D=(20,10,30),I=(20,10,30),lD=(5,5),lI=(-5,12),loc=(0,0,-.12))
P(19,chest=10,head=6,jaw=14,D=(14,8,24),I=(14,8,24),lD=(5,8),lI=(-5,12),loc=(0,0,-.09))
P(36)
# Lanzar (1.2 s): brazo derecho atras-arriba y lanza (bomba sale a 0.55 s = frame 16)
acts.append(new_action('Lanzar'))
P(0)
P(10,chest=-14,head=-8,jaw=6,twist=-18,D=(-150,10,-25,0),I=(25,10,15),lD=(-6,4),lI=(10,10),loc=(0,.08,0))
P(16,chest=18,head=8,jaw=22,twist=16,D=(70,0,10,10),I=(-15,15,20),lD=(8,8),lI=(-8,6),loc=(0,-.1,-.05))
P(22,chest=12,head=4,jaw=14,twist=10,D=(45,0,20),I=(-8,10,15),loc=(0,-.07,-.04))
P(36)
# Golpe (0.7 s): el agua le pega, retrocede
acts.append(new_action('Golpe'))
P(0);P(5,chest=-18,head=-20,jaw=26,torso=-6,D=(30,35,40),I=(30,35,40),lD=(-6,10),lI=(-6,10),loc=(0,.18,.03),roll=10)
P(12,chest=-6,head=-6,jaw=12,D=(12,12,20),I=(12,12,20),loc=(0,.06,0));P(21)
# Furia (1.8 s): golpea el suelo con los dos punos y ruge
acts.append(new_action('Furia'))
P(0)
P(12,chest=-18,head=-22,jaw=30,D=(-160,25,-30),I=(-160,25,-30),loc=(0,.05,.1))
P(20,chest=28,head=10,jaw=26,torso=10,D=(70,10,20,20),I=(70,10,20,20),lD=(-15,30),lI=(-15,30),loc=(0,-.1,-.25))
for i,f in enumerate((26,32,38,44)):
    P(f,chest=-12,head=-24,jaw=34,roll=(8 if i%2 else -8),D=(-30,60,60),I=(-30,60,60),loc=(0,0,.02))
P(54)
# Derrumbe (2 s): se enfria, cae de rodillas y se desploma hacia adelante
acts.append(new_action('Derrumbe'))
P(0)
P(10,chest=-14,head=-18,jaw=20,D=(20,30,30),I=(20,30,30),loc=(0,.1,0))
P(26,chest=20,head=20,jaw=6,torso=10,D=(30,10,10),I=(30,10,10),lD=(70,100),lI=(70,100),loc=(0,-.05,-.38))
P(44,chest=35,head=30,jaw=2,torso=30,D=(60,15,5),I=(60,15,5),lD=(85,115),lI=(85,115),loc=(0,-.25,-.5))
P(60,chest=38,head=32,jaw=2,torso=34,D=(62,15,5),I=(62,15,5),lD=(85,115),lI=(85,115),loc=(0,-.28,-.52))
arm.animation_data.action=None
for pb in arm.pose.bones:pb.rotation_quaternion=(1,0,0,0);pb.location=(0,0,0)
for a in acts:
    tr=arm.animation_data.nla_tracks.new();tr.name=a.name;tr.strips.new(a.name,0,a);tr.mute=True
bpy.ops.wm.save_as_mainfile(filepath='/tmp/mg/w/coloso_rig.blend')
bpy.ops.object.select_all(action='DESELECT');ob.select_set(True);arm.select_set(True)
bpy.ops.export_scene.gltf(filepath='/tmp/mg/w/coloso_lava.glb',export_format='GLB',use_selection=True,export_image_format='WEBP',export_image_quality=85,
    export_animation_mode='NLA_TRACKS',export_skins=True,export_yup=True,export_apply=False,export_force_sampling=True,export_frame_step=1)
print('ok')
