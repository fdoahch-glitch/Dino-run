# Paso 3: esqueleto, pesos y animaciones del Golem de Agua
import os
SUF=os.environ.get('SUF','')
import bpy,math,sys,bmesh
import numpy as np
from mathutils import Vector as V, Matrix
bpy.ops.wm.open_mainfile(filepath='/tmp/fg/w/agua'+SUF+'.blend');sc=bpy.context.scene;sc.render.fps=30
ob=bpy.data.objects['Gigante'];extras=[o for o in sc.objects if o.get('extra')]
B={}
def b(n,h,t,p=None):B[n]=(V(h),V(t),p)
b('raiz',(0,.15,1.3),(0,.15,1.8))
b('torso',(0,.15,1.8),(0,.2,2.5),'raiz')
b('pecho',(0,.2,2.5),(0,.2,3.3),'torso')
b('cabeza',(0,-.05,3.55),(0,-.25,4.4),'pecho')
J={'D':dict(h0=(.35,.25,3.37),h1=(1.0,.25,3.37),b1=(.9,.1,2.6),a1=(.5,-.55,2.3),m0=(.7,.1,1.45),m1=(.95,-.05,.8),k1=(1.05,0,.3),f1=(1.05,-.55,.1)),
   'I':dict(h0=(-.35,.25,3.37),h1=(-1.1,.25,3.37),b1=(-1.35,.1,2.5),a1=(-.65,-.55,1.87),m0=(-.75,.1,1.45),m1=(-1.1,-.05,.8),k1=(-1.25,0,.3),f1=(-1.25,-.55,.1))}
for S,j in J.items():
    b('hombro.'+S,j['h0'],j['h1'],'pecho');b('brazo.'+S,j['h1'],j['b1'],'hombro.'+S);b('antebrazo.'+S,j['b1'],j['a1'],'brazo.'+S)
    b('muslo.'+S,j['m0'],j['m1'],'raiz');b('pierna.'+S,j['m1'],j['k1'],'muslo.'+S);b('pie.'+S,j['k1'],j['f1'],'pierna.'+S)
b('mazo',(.5,-.55,2.3),(1.38,-.8,2.62),'antebrazo.D')
ad=bpy.data.armatures.new('Esqueleto');arm=bpy.data.objects.new('Esqueleto',ad);sc.collection.objects.link(arm)
bpy.context.view_layer.objects.active=arm;bpy.ops.object.mode_set(mode='EDIT')
for n,(h,t,p) in B.items():e=ad.edit_bones.new(n);e.head=h;e.tail=t
for n,(h,t,p) in B.items():
    if p:ad.edit_bones[n].parent=ad.edit_bones[p]
bpy.ops.object.mode_set(mode='OBJECT')
def segd(p,a,c):
    ab=c-a;t=max(0,min(1,(p-a).dot(ab)/ab.length_squared));return (p-(a+ab*t)).length
H0,H1=V((-1.2,-.6,1.72)),V((1.05,-.75,2.42))   # linea del mango
def wts(p):
    # mango y cabeza del mazo: rigidos con los antebrazos (los dos brazos se mueven igual)
    if (p.x>0.95 and p.y<-0.22 and 1.85<p.z<3.45) or (segd(p,H0,H1)<0.2 and p.y<-0.3):
        return {'mazo':1.0} if p.x>0.95 else {('antebrazo.D' if p.x>-0.1 else 'antebrazo.I'):1.0}
    ws={}
    for n,(h,t,_) in B.items():
        if n=='mazo':continue
        g=n.split('.')[0]
        if g in('brazo','antebrazo'):
            if p.y>0.55 and p.z>2.3:continue      # capa de piel en la espalda: sigue al pecho
            if p.z<1.5:continue
        if g in('pierna','pie') and p.z>1.0:continue
        if g=='muslo' and p.z>1.75:continue
        ws[n]=1/(segd(p,h,t)+0.04)**6
    return ws
def grp(n):
    g=n.split('.')[0]
    if g in('brazo','antebrazo','mazo'):return 'A'
    if g in('muslo','pierna','pie'):return 'L'+n[-1]
    return 'T'
VG={n:ob.vertex_groups.new(name=n) for n in B}
def put(vg,i,ws):
    d=max(ws,key=ws.get);g=grp(d)
    if g=='A':ws={n:w for n,w in ws.items() if grp(n)=='A' or n.startswith('hombro') or n=='pecho'}
    else:ws={n:w for n,w in ws.items() if grp(n)!='A'}
    top=sorted(ws.items(),key=lambda x:-x[1])[:3];tot=sum(w for _,w in top)
    for n,w in top:
        if w/tot>0.03:vg[n].add([i],w/tot,'REPLACE')
# islas (mechones de piel, trenzas): peso de su centro, rigidas
me=ob.data;nv=len(me.vertices);par=list(range(nv))
def fd(i):
    while par[i]!=i:par[i]=par[par[i]];i=par[i]
    return i
for e in me.edges:
    a_,b_=fd(e.vertices[0]),fd(e.vertices[1])
    if a_!=b_:par[a_]=b_
isl={}
for i in range(nv):isl.setdefault(fd(i),[]).append(i)
print('islas',len(isl),sorted(len(x) for x in isl.values())[-6:])
CO=[v.co.copy() for v in me.vertices]
for vs in isl.values():
    P_=np.array([CO[i] for i in vs]);ext=(P_.max(0)-P_.min(0)).max()
    if ext<0.45:
        ws=wts(V(P_.mean(0)))
        for i in vs:put(VG,i,ws)
    else:
        for i in vs:put(VG,i,wts(CO[i]))

# cortar las uniones brazo-cuerpo (el modelo viene fundido: punos pegados a la barba y la panza)
gn={g.index:g.name for g in ob.vertex_groups}
dom=[grp(gn[max(v.groups,key=lambda g:g.weight).group]) if v.groups else 'T' for v in me.vertices]
SH=[V(J[S]['h1']) for S in 'DI']
bm=bmesh.new();bm.from_mesh(me);bm.faces.ensure_lookup_table();bm.verts.ensure_lookup_table()
dl=[]
for f in bm.faces:
    gs=set(dom[v.index][0] for v in f.verts)
    if 'A' in gs and len(gs)>1:
        c=f.calc_center_median()
        if min((c-s_).length for s_ in SH)<0.62 and c.z>2.85:continue
        dl.append(f)
print('caras cortadas',len(dl))
cutv=set(v for f in dl for v in f.verts)
bmesh.ops.delete(bm,geom=dl,context='FACES_ONLY')
lv=[v for v in bm.verts if not v.link_faces];bmesh.ops.delete(bm,geom=lv,context='VERTS')
# restos chicos sueltos
bm.verts.ensure_lookup_table();seen=set();rm=[]
for v0 in bm.verts:
    if v0 in seen:continue
    st=[v0];comp=[];seen.add(v0)
    while st:
        v=st.pop();comp.append(v)
        for e in v.link_edges:
            o=e.other_vert(v)
            if o not in seen:seen.add(o);st.append(o)
    if len(comp)<60:rm+=comp
print('restos',len(rm));bmesh.ops.delete(bm,geom=rm,context='VERTS')
bnd=[e for e in bm.edges if e.is_boundary and e.verts[0] in cutv and e.verts[1] in cutv]
res=bmesh.ops.holes_fill(bm,edges=bnd,sides=300);nf=res['faces'];print('huecos',len(nf))
bmesh.ops.triangulate(bm,faces=nf)
uvl=bm.loops.layers.uv.active
for f in nf:
    # color del borde vecino: promedio de UV de los vertices del contorno
    us=[l[uvl].uv.copy() for v in f.verts for l in v.link_loops if l.face not in nf][:1]
    for l in f.loops:
        if us:l[uvl].uv=us[0]
bm.to_mesh(me);bm.free();me.update()
# adornos: cada uno rigido al hueso de su centro
for o in extras:
    vg={n:o.vertex_groups.new(name=n) for n in B}
    c=o.matrix_world@(sum((v.co for v in o.data.vertices),V())/len(o.data.vertices))
    ws=wts(c);d=max(ws,key=ws.get);vg[d].add(list(range(len(o.data.vertices))),1.0,'REPLACE')
bpy.ops.object.select_all(action='DESELECT')
for o in extras:o.select_set(True)
ob.select_set(True);bpy.context.view_layer.objects.active=ob;bpy.ops.object.join()
ob=bpy.context.view_layer.objects.active;ob.name='Golem'
ob.parent=arm;md=ob.modifiers.new('Esqueleto','ARMATURE');md.object=arm
print('tris',sum(len(p.vertices)-2 for p in ob.data.polygons))
# ---------- animaciones ----------
BM={n:arm.data.bones[n].matrix_local.to_3x3() for n in B}
def R(ax,d):return Matrix.Rotation(math.radians(d),3,ax)
I3=Matrix.Identity(3)
def pose(f,rot,loc=(0,0,0)):
    for n in B:
        pb=arm.pose.bones[n];pb.rotation_mode='QUATERNION';M=rot.get(n,I3);Bm=BM[n]
        pb.rotation_quaternion=(Bm.inverted()@M@Bm).to_quaternion();pb.keyframe_insert('rotation_quaternion',frame=f)
        pb.location=(Bm.inverted()@V(loc)) if n=='raiz' else V((0,0,0));pb.keyframe_insert('location',frame=f)
def acc(rot,n,M):rot[n]=M@rot.get(n,I3)
def new_action(nm):
    if not arm.animation_data:arm.animation_data_create()
    a=bpy.data.actions.new(nm);a.use_fake_user=True;arm.animation_data.action=a;return a
acts=[]
# brazos: los dos con el MISMO giro (sostienen el mango con las dos manos). fwd>0 = sube hacia adelante; codo>0 = estira
def P(f,head=0,chest=0,torso=0,fwd=0,codo=0,maz=0,lD=(0,0),lI=(0,0),loc=(0,0,0),twist=0,roll=0,head_y=0):
    rot={};acc(rot,'torso',R('X',-torso));acc(rot,'pecho',R('X',-chest));acc(rot,'cabeza',R('X',-head))
    if twist:acc(rot,'torso',R('Z',twist))
    if roll:acc(rot,'cabeza',R('Y',roll))
    if head_y:acc(rot,'cabeza',R('Z',head_y))
    for S in 'DI':acc(rot,'hombro.'+S,R('X',-fwd*0.35));acc(rot,'brazo.'+S,R('X',-fwd*0.65));acc(rot,'antebrazo.'+S,R('X',codo))
    acc(rot,'mazo',R('X',-maz))
    for S,(lift,knee) in (('D',lD),('I',lI)):acc(rot,'muslo.'+S,R('X',-lift));acc(rot,'pierna.'+S,R('X',knee));acc(rot,'pie.'+S,R('X',-lift+knee*0.3))
    pose(f,rot,loc)
acts.append(new_action('Quieto'))
for f in range(0,61,6):
    k=math.sin(2*math.pi*f/60);P(f,head=-2*k,chest=-2.5*k,fwd=3*k,codo=2*k,loc=(0,0,.03*k))
acts.append(new_action('Avanzar'))
for f in range(0,37,3):
    ph=2*math.pi*f/36;k=math.sin(ph);u=abs(math.cos(ph))
    P(f,head=3*k,chest=3,torso=5,twist=7*k,fwd=6+4*u,lD=(20*k+6,14*max(0,k)+8),lI=(-20*k+6,14*max(0,-k)+8),loc=(0,0,-.07+.07*u))
# Golpear (1.4 s): sube el mazo sobre la cabeza y golpea el suelo a los 0.7 s (frame 21)
acts.append(new_action('Golpear'))
P(0)
P(12,chest=-14,head=-10,torso=-6,fwd=105,codo=-20,lD=(-4,6),lI=(-4,6),loc=(0,.1,.08))
P(21,chest=32,head=4,torso=30,fwd=-45,codo=50,maz=-30,lD=(35,60),lI=(35,60),loc=(0,-.2,-.55))
P(27,chest=30,head=6,torso=28,fwd=-42,codo=48,maz=-28,lD=(35,60),lI=(35,60),loc=(0,-.2,-.52))
P(42)
# Lanzar (1.2 s): barre el mazo de abajo hacia arriba y lanza agua a los 0.5 s (frame 15)
acts.append(new_action('Lanzar'))
P(0)
P(8,chest=18,torso=12,fwd=-35,codo=20,twist=-10,lD=(18,30),lI=(18,30),loc=(0,0,-.25))
P(15,chest=-12,head=-12,torso=-4,fwd=95,codo=-10,maz=20,twist=8,loc=(0,-.05,.05))
P(21,chest=-8,head=-8,fwd=80,codo=-5,maz=15,twist=6)
P(36)
# Golpe recibido (0.7 s)
acts.append(new_action('Golpe'))
P(0);P(5,chest=-16,head=-20,torso=-6,fwd=20,codo=-15,lD=(-6,10),lI=(-6,10),loc=(0,.2,.03),roll=10);P(12,chest=-6,head=-6,fwd=8,loc=(0,.06,0));P(21)
# Furia (1.8 s): levanta el mazo y ruge, luego dos golpes
acts.append(new_action('Furia'))
P(0)
P(12,chest=-22,head=-28,fwd=110,codo=-20,loc=(0,.05,.1))
P(18,chest=-22,head=-30,fwd=112,codo=-20,roll=6,loc=(0,.05,.1))
P(26,chest=28,head=8,torso=18,fwd=-15,codo=30,lD=(25,45),lI=(25,45),loc=(0,-.1,-.4))
P(34,chest=-6,head=-12,fwd=90,codo=-10)
P(42,chest=28,head=8,torso=18,fwd=-15,codo=30,lD=(25,45),lI=(25,45),loc=(0,-.1,-.4))
P(54)
# Caer (2 s): cae de rodillas y se desploma hacia adelante (en el juego se deshace en agua)
acts.append(new_action('Caer'))
P(0)
P(10,chest=-14,head=-18,fwd=25,codo=-10,loc=(0,.1,0))
P(26,chest=20,head=20,torso=10,fwd=-20,codo=10,lD=(70,100),lI=(70,100),loc=(0,-.05,-.55))
P(44,chest=35,head=30,torso=30,fwd=-40,codo=5,lD=(85,115),lI=(85,115),loc=(0,-.25,-.7))
P(60,chest=38,head=32,torso=34,fwd=-42,codo=5,lD=(85,115),lI=(85,115),loc=(0,-.28,-.72))
arm.animation_data.action=None
for pb in arm.pose.bones:pb.rotation_quaternion=(1,0,0,0);pb.location=(0,0,0)
for a in acts:
    tr=arm.animation_data.nla_tracks.new();tr.name=a.name;tr.strips.new(a.name,0,a);tr.mute=True
bpy.ops.wm.save_as_mainfile(filepath='/tmp/fg/w/golem_rig'+SUF+'.blend')
print('ok')
