import bpy, bmesh, math
from mathutils import Vector, Matrix
V=Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
PARTS=[]
def mat(name,col,rough=.6):
    m=bpy.data.materials.get(name)
    if m: return m
    m=bpy.data.materials.new(name);m.use_nodes=True
    b=m.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*col,1);b.inputs['Roughness'].default_value=rough
    return m
M={'piel':mat('piel',(0.62,0.22,0.07)),'panza':mat('panza',(0.85,0.55,0.32)),'memb':mat('memb',(0.80,0.42,0.18)),
   'pico':mat('pico',(0.92,0.80,0.62),.4),'diente':mat('diente',(0.97,0.93,0.82),.3),'boca':mat('boca',(0.55,0.12,0.12),.4),
   'lengua':mat('lengua',(0.80,0.35,0.35),.35),'ojo':mat('ojo',(0.95,0.93,0.88),.1),'iris':mat('iris',(0.55,0.30,0.05),.1),
   'pupila':mat('pupila',(0.01,0.01,0.01),.05),'garra':mat('garra',(0.90,0.84,0.70),.35)}
def obj_from_bm(bm,name,m,part):
    me=bpy.data.meshes.new(name);bm.to_mesh(me);bm.free()
    o=bpy.data.objects.new(name,me);sc.collection.objects.link(o);me.materials.append(M[m])
    o['part']=part;PARTS.append(o);return o
def sphere(name,c,s,m,part,seg=32,ring=16,rot=None):
    bm=bmesh.new();bmesh.ops.create_uvsphere(bm,u_segments=seg,v_segments=ring,radius=1)
    T=Matrix.Translation(c)@(rot.to_matrix().to_4x4() if rot else Matrix())@Matrix.Diagonal((*s,1))
    bmesh.ops.transform(bm,matrix=T,verts=bm.verts)
    for f in bm.faces:f.smooth=True
    return obj_from_bm(bm,name,m,part)
def cone(name,base,tip,r,m,part,seg=12,bend=None,flat=1.0,rings=6):
    """cono curvo: de base a tip, radio r en base; bend = vector de curvatura en el medio"""
    bm=bmesh.new();base=V(base);tip=V(tip);ax=(tip-base)
    up=V((0,0,1)) if abs(ax.normalized().z)<.9 else V((0,1,0))
    xa=ax.cross(up).normalized();ya=ax.cross(xa).normalized()
    rows=[]
    for i in range(rings+1):
        t=i/rings;p=base+ax*t
        if bend: p=p+V(bend)*math.sin(t*math.pi)*1.0*(1-t*.3)
        rr=r*(1-t)**1.1+0.002
        row=[bm.verts.new(p+xa*math.cos(a)*rr*flat+ya*math.sin(a)*rr) for a in [k/seg*2*math.pi for k in range(seg)]]
        rows.append(row)
    for i in range(rings):
        for k in range(seg):
            bm.faces.new((rows[i][k],rows[i][(k+1)%seg],rows[i+1][(k+1)%seg],rows[i+1][k]))
    bm.faces.new(list(reversed(rows[0])))
    for f in bm.faces:f.smooth=True
    return obj_from_bm(bm,name,m,part)
def skin(name,nodes,edges,m,part,sub=2):
    me=bpy.data.meshes.new(name);me.from_pydata([n[0] for n in nodes],edges,[])
    o=bpy.data.objects.new(name,me);sc.collection.objects.link(o)
    sk=o.modifiers.new('sk','SKIN');sk.use_smooth_shade=True;sk.branch_smoothing=.6
    for i,n in enumerate(nodes):
        r=n[1] if isinstance(n[1],tuple) else (n[1],n[1])
        me.skin_vertices[0].data[i].radius=r
    me.skin_vertices[0].data[0].use_root=True
    ss=o.modifiers.new('ss','SUBSURF');ss.levels=sub;ss.render_levels=sub
    dg=bpy.context.evaluated_depsgraph_get();me2=bpy.data.meshes.new_from_object(o.evaluated_get(dg))
    bpy.data.objects.remove(o);o=bpy.data.objects.new(name,me2);sc.collection.objects.link(o);me2.materials.append(M[m])
    for p in me2.polygons:p.use_smooth=True
    o['part']=part;PARTS.append(o);return o

# ---------------- CUERPO (un solo esqueleto skin: tronco, cuello, brazos, piernas, dedos) -------------
N=[];E=[]
def n(p,r):N.append((V(p),r));return len(N)-1
def e(a,b):E.append((a,b))
pel=n((0,0.06,0.78),(.40,.36));bel=n((0,0.0,1.08),(.47,.40));che=n((0,0.0,1.40),(.50,.40))
nk0=n((0,-0.02,1.72),(.28,.26));nk1=n((0,-0.04,2.05),(.21,.20));nk2=n((0,-0.02,2.28),(.18,.18))
e(pel,bel);e(bel,che);e(che,nk0);e(nk0,nk1);e(nk1,nk2)
tl0=n((0,0.06,0.48),(.13,.10));tl1=n((0,0.09,0.26),.025);e(pel,tl0);e(tl0,tl1)
for s in(1,-1):
    sh=n((s*.42,0.0,1.55),.19);el=n((s*1.12,0.06,1.86),.11);wr=n((s*1.80,0.0,2.28),.085)
    kn=n((s*2.02,0.02,2.36),.07);mi=n((s*2.75,0.06,2.44),.042);tp=n((s*3.38,0.08,2.30),.012)
    e(che,sh);e(sh,el);e(el,wr);e(wr,kn);e(kn,mi);e(mi,tp)
    # tres dedos con garras que salen de la muñeca hacia arriba
    for (dx,dz,dy) in((-.16,.30,-.04),(.02,.38,-.06),(.18,.30,-.04)):
        f1=n((s*(1.80+dx*.5),dy,2.28+dz*.55),.05);f2=n((s*(1.80+dx),dy-.02,2.28+dz),.035);e(wr,f1);e(f1,f2)
    hp=n((s*.30,0.02,0.82),.24);knee=n((s*.56,-0.16,0.58),.20);an=n((s*.60,-0.06,0.20),.11);ft=n((s*.62,-0.16,0.10),.10)
    e(pel,hp);e(hp,knee);e(knee,an);e(an,ft)
    for (dx,dy,dz) in((-.20,-.34,-.08),(.03,-.42,-.09),(.25,-.33,-.06)):
        t1=n((s*(.62+dx*.55),-.16+dy*.55,.07+dz*.5),.05);t2=n((s*(.62+dx),-.16+dy,.06+dz),.035);e(ft,t1);e(t1,t2)
skin('cuerpo',N,E,'piel','cuerpo')
# panza clara
sphere('panza',(0,-0.17,1.10),(.33,.17,.46),'panza','panza')
for s_ in(1,-1):sphere('pectoral',(s_*.22,-0.20,1.48),(.24,.14,.17),'piel','panza',rot=__import__('mathutils').Euler((0,0,s_*.3)))
# ---------------- CABEZA (v2: craneo alargado, pico largo, mandibulas abiertas) -------------
def path(pts,t):
    f=t*(len(pts)-1);i=min(int(f),len(pts)-2);k=f-i;return V(pts[i]).lerp(V(pts[i+1]),k)
def loft(name,pts,wf,hf,sign,part,mats,matf,seg=16,rows=28,inner=True,thick=.03):
    """seccion en arco: sign=+1 '∩' (abierto abajo), -1 '∪' (abierto arriba). matf(t)-> indice de material exterior"""
    bm=bmesh.new();R=[]
    for i in range(rows+1):
        t=i/rows;P=path(pts,t);D=(path(pts,min(1,t+.01))-path(pts,max(0,t-.01))).normalized()
        X=V((1,0,0));U=D.cross(X).normalized()  # 'arriba' local
        if U.z<0:U=-U
        w=wf(t);h=hf(t);row=[]
        for k in range(seg+1):
            a=math.pi*k/seg
            row.append(bm.verts.new(P+X*math.cos(a)*w+U*math.sin(a)*h*sign))
        R.append(row)
    for i in range(rows):
        t=(i+.5)/rows
        for k in range(seg):
            q=[R[i][k],R[i+1][k],R[i+1][k+1],R[i][k+1]]
            if sign>0:q=q[::-1]
            f=bm.faces.new(q);f.material_index=matf(t);f.smooth=True
    me=bpy.data.meshes.new(name);bm.to_mesh(me);bm.free()
    o=bpy.data.objects.new(name,me);sc.collection.objects.link(o)
    for m in mats:me.materials.append(M[m])
    n=len(mats)
    if inner:
        so=o.modifiers.new('so','SOLIDIFY');so.thickness=thick;so.offset=1;so.use_rim=True;so.material_offset=n;so.material_offset_rim=0
        me.materials.append(M['boca'])
        for _ in range(n-1):me.materials.append(M['boca'])
    ss=o.modifiers.new('ss','SUBSURF');ss.levels=1
    dg=bpy.context.evaluated_depsgraph_get();me2=bpy.data.meshes.new_from_object(o.evaluated_get(dg))
    o.modifiers.clear();o.data=me2
    for p in me2.polygons:p.use_smooth=True
    o['part']=part;PARTS.append(o);return o,R
UPJ=[(0,-0.16,2.42),(0,-0.45,2.38),(0,-0.75,2.32),(0,-1.04,2.22)]
LOJ=[(0,-0.10,2.22),(0,-0.30,2.02),(0,-0.52,1.80),(0,-0.76,1.58)]
sphere('craneo',(0,-0.02,2.46),(.27,.34,.27),'piel','cabeza')
sphere('nuca',(0,0.10,2.36),(.22,.22,.22),'piel','cabeza')
sphere('mejillas',(0,-0.16,2.30),(.25,.20,.15),'piel','cabeza')
# mandibula superior: piel atras, pico crema adelante; por dentro paladar rosado
loft('mand_sup',UPJ,lambda t:.18*(1-t)**1.1+.012,lambda t:.15*(1-t)**.9+.015,+1,'cabeza',['piel','pico'],lambda t:1 if t>.30 else 0)
# mandibula inferior (abierta)
loft('mand_inf',LOJ,lambda t:.23*(1-t)**.75+.02,lambda t:.11*(1-t)**.8+.015,-1,'mandib',['piel','pico'],lambda t:1 if t>.72 else 0)
# garganta y lengua
sphere('garganta',(0,-0.08,2.22),(.17,.10,.17),'boca','cabeza')
cone('lengua',path(LOJ,.05)+V((0,0,.05)),path(LOJ,.92)+V((0,0,.03)),.04,'lengua','mandib',seg=14,rings=10,flat=2.3)
# dientes en los bordes de ambas mandibulas
for i in range(10):
    t=.10+i*.075
    for s in(1,-1):
        P=path(UPJ,t);w=.18*(1-t)**1.1+.012
        b=P+V((s*w*.97,0,0));L=.075*(1-t*.5)
        cone('dsup',b,b+V((-s*.012,-0.01,-L)),.022,'diente','cabeza',seg=8,rings=3)
for i in range(9):
    t=.12+i*.085
    for s in(1,-1):
        P=path(LOJ,t);w=.23*(1-t)**.75+.02
        b=P+V((s*w*.97,0,0));L=.065*(1-t*.5)
        cone('dinf',b,b+V((-s*.012,-0.015,L)),.02,'diente','mandib',seg=8,rings=3)
# cresta larga hacia arriba y atras
cone('cresta',(0,0.06,2.62),(0,0.40,3.48),.22,'piel','cabeza',seg=16,bend=(0,-0.10,0),flat=.42,rings=12)
# ojos amarillos hundidos bajo cejas pesadas
for s in(1,-1):
    c=V((s*.185,-0.25,2.53))
    sphere('ojo'+str(s),c,(.105,.09,.105),'ojo','cabeza',seg=24,ring=12)
    sphere('iris'+str(s),c+V((-s*.012,-0.068,-.008)),(.068,.03,.07),'iris','cabeza',seg=20,ring=10)
    sphere('pupila'+str(s),c+V((-s*.016,-0.088,-.008)),(.025,.016,.03),'pupila','cabeza',seg=16,ring=8)
    cone('ceja'+str(s),(s*.07,-0.35,2.57),(s*.27,-0.19,2.62),.075,'piel','cabeza',seg=12,rings=8,bend=(0,-0.04,0.03))
    sphere('parpado'+str(s),c+V((0,-0.005,-0.06)),(.10,.085,.05),'piel','cabeza',seg=20,ring=10)
# cabeza mas grande (como el diseño): escalar todas las piezas de la cabeza desde la base del cuello
PIV=V((0,-0.03,2.20))
for o in PARTS:
    if o['part'] in('cabeza','mandib'):
        for v in o.data.vertices:v.co=PIV+(v.co-PIV)*1.3
# ---------------- GARRAS -------------
for s in(1,-1):
    for (dx,dz,dy) in((-.16,.30,-.04),(.02,.38,-.06),(.18,.30,-.04)):
        b=V((s*(1.80+dx),dy-.02,2.28+dz))
        cone('garra_m',b,b+V((s*dx*.4,-.14,.12)),.042,'garra','mano'+str(s),seg=8,rings=5,bend=(0,-.03,.02))
    for (dx,dy,dz) in((-.20,-.34,-.08),(.03,-.42,-.09),(.25,-.33,-.06)):
        b=V((s*(.62+dx),-.16+dy,.06+dz))
        cone('garra_p',b,b+V((s*dx*.35,-.13,-.12)),.04,'garra','pie'+str(s),seg=8,rings=5,bend=(0,-.03,0))
# ---------------- MEMBRANAS DE LAS ALAS -------------
def memb(s):
    lead=[V((s*.40,0.04,1.50)),V((s*1.12,0.08,1.86)),V((s*1.80,0.03,2.28)),V((s*2.02,0.05,2.36)),V((s*2.75,0.09,2.44)),V((s*3.38,0.10,2.30))]
    trail=[V((s*.34,0.06,0.84)),V((s*.95,0.08,0.92)),V((s*1.55,0.10,1.02)),V((s*2.10,0.10,1.18)),V((s*2.85,0.10,1.62)),V((s*3.38,0.10,2.30))]
    # parametrizar
    def pts(L,u):
        f=u*(len(L)-1);i=min(int(f),len(L)-2);k=f-i;return L[i].lerp(L[i+1],k)
    NU,NV=48,14;bm=bmesh.new();grid=[]
    for i in range(NU+1):
        u=i/NU;a=pts(lead,u);b=pts(trail,u)
        # festones: el borde de atras se recoge entre las varillas
        f=u*(len(trail)-1);fr=f-int(f);scal=math.sin(fr*math.pi)**.7*0.30*(1-u*.5)
        b=b.lerp(a,scal/ max((a-b).length,.01))
        row=[]
        for j in range(NV+1):
            v=j/NV;p=a.lerp(b,v);p.y+=math.sin(v*math.pi)*0.12*math.sin(u*math.pi)+0.0
            row.append(bm.verts.new(p))
        grid.append(row)
    for i in range(NU):
        for j in range(NV):
            q=(grid[i][j],grid[i+1][j],grid[i+1][j+1],grid[i][j+1]);bm.faces.new(q if s>0 else q[::-1])
    for f in bm.faces:f.smooth=True
    o=obj_from_bm(bm,'memb'+str(s),'memb','memb'+str(s))
    # varillas (venas gruesas) sobre la membrana
    for (ua,ub) in((.18,.12),(.38,.36),(.52,.55),(.70,.70)):
        A=pts(lead,ua);Bp=pts(trail,ub);Bp=A.lerp(Bp,.92)
        mid=A.lerp(Bp,.5);mid.y+=0.06
        cone('vena',A+V((0,-0.012,0)),Bp+V((0,-0.012,0)),.017,'piel','memb'+str(s),seg=6,rings=8,bend=(0,0.05,0))
for s in(1,-1):memb(s)
bpy.ops.wm.save_as_mainfile(filepath='/tmp/ptb/ptero_final_partes.blend')
print('partes',len(PARTS))
