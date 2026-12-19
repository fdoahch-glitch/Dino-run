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
nk0=n((0,-0.02,1.70),(.30,.27));nk1=n((0,-0.06,1.95),(.23,.22))
e(pel,bel);e(bel,che);e(che,nk0);e(nk0,nk1)
tl0=n((0,0.06,0.48),(.13,.10));tl1=n((0,0.09,0.26),.025);e(pel,tl0);e(tl0,tl1)
for s in(1,-1):
    sh=n((s*.42,0.0,1.55),.21);el=n((s*1.12,0.06,1.86),.135);wr=n((s*1.80,0.0,2.28),.11)
    kn=n((s*2.02,0.02,2.36),.085);mi=n((s*2.75,0.06,2.44),.055);tp=n((s*3.38,0.08,2.30),.012)
    e(che,sh);e(sh,el);e(el,wr);e(wr,kn);e(kn,mi);e(mi,tp)
    # tres dedos con garras que salen de la muñeca hacia arriba
    for (dx,dz,dy) in((-.16,.30,-.04),(.02,.38,-.06),(.18,.30,-.04)):
        f1=n((s*(1.80+dx*.5),dy,2.28+dz*.55),.05);f2=n((s*(1.80+dx),dy-.02,2.28+dz),.035);e(wr,f1);e(f1,f2)
    hp=n((s*.30,0.02,0.82),.20);knee=n((s*.56,-0.16,0.58),.16);an=n((s*.60,-0.06,0.20),.095);ft=n((s*.62,-0.16,0.10),.085)
    e(pel,hp);e(hp,knee);e(knee,an);e(an,ft)
    for (dx,dy,dz) in((-.14,-.24,-.07),(.02,-.30,-.08),(.17,-.24,-.05)):
        t1=n((s*(.62+dx*.6),-.16+dy*.6,.07+dz*.5),.042);t2=n((s*(.62+dx),-.16+dy,.06+dz),.03);e(ft,t1);e(t1,t2)
skin('cuerpo',N,E,'piel','cuerpo')
# panza clara
sphere('panza',(0,-0.20,1.12),(.36,.22,.50),'panza','panza')
# ---------------- CABEZA -------------
sphere('craneo',(0,-0.10,2.30),(.42,.40,.36),'piel','cabeza')
sphere('mejillas',(0,-0.12,2.16),(.37,.30,.20),'piel','cabeza')
# cresta (hacia arriba y atrás, aplanada a los lados)
cone('cresta',(0,0.04,2.52),(0,0.24,3.38),.21,'piel','cabeza',seg=16,bend=(0,-0.08,0),flat=.55,rings=10)
# cejas enojadas
for s in(1,-1):
    sphere('ceja'+str(s),(s*.19,-0.43,2.485),(.16,.075,.05),'piel','cabeza',seg=20,ring=10,rot=__import__('mathutils').Euler((0.35,0,s*-0.55)))
# ojos
for s in(1,-1):
    c=V((s*.20,-0.37,2.40))
    sphere('ojo'+str(s),c,(.125,.10,.12),'ojo','cabeza',seg=24,ring=12)
    sphere('iris'+str(s),c+V((-s*.02,-0.07,-.005)),(.055,.03,.055),'iris','cabeza',seg=20,ring=10)
    sphere('pupila'+str(s),c+V((-s*.025,-0.093,-.005)),(.028,.015,.028),'pupila','cabeza',seg=16,ring=8)
# pico superior (crema, apunta hacia delante y abajo)
cone('pico_sup',(0,-0.32,2.26),(0,-0.86,1.98),.16,'pico','cabeza',seg=18,bend=(0,-0.05,0.06),flat=1.25,rings=10)
# boca abierta: mandibula = cascaron con un gran hueco al frente, por dentro rosado (solidify)
def mouth():
    bm=bmesh.new();bmesh.ops.create_uvsphere(bm,u_segments=40,v_segments=24,radius=1)
    C=V((0,-0.26,1.86));S=(.30,.34,.44)
    bmesh.ops.transform(bm,matrix=Matrix.Translation(C)@Matrix.Diagonal((*S,1)),verts=bm.verts)
    kill=[]
    for f in bm.faces:
        c=f.calc_center_median();d=c-C;nx,ny,nz=d.x/S[0],d.y/S[1],d.z/S[2]
        # hueco ovalado alto mirando al frente
        if ny<-0.15 and (nx/0.80)**2+((nz-0.02)/0.92)**2<1.0: kill.append(f)
    bmesh.ops.delete(bm,geom=kill,context='FACES')
    for f in bm.faces:f.smooth=True
    o=obj_from_bm(bm,'mand','piel','mand');o.data.materials.append(M['boca'])
    sol=o.modifiers.new('so','SOLIDIFY');sol.thickness=0.045;sol.offset=-1;sol.use_rim=True;sol.material_offset=1;sol.material_offset_rim=0
    ss=o.modifiers.new('ss','SUBSURF');ss.levels=1
    dg=bpy.context.evaluated_depsgraph_get();me2=bpy.data.meshes.new_from_object(o.evaluated_get(dg))
    o.modifiers.clear();o.data=me2
    for p in me2.polygons:p.use_smooth=True
    # borde del hueco para poner dientes
    rim=[]
    bm=bmesh.new();bmesh.ops.create_uvsphere(bm,u_segments=40,v_segments=24,radius=1)
    return C,S
C,S=mouth()
# lengua dentro de la mandibula
sphere('lengua',(0,-0.16,1.56),(.17,.18,.09),'lengua','mand')
# dientes en el borde del hueco: arriba (fijos a la cabeza) y abajo (mandibula)
def rimpt(ang):
    # punto del borde del oval (en coords normalizadas de la esfera)
    nx=0.80*math.sin(ang);nz=0.02+0.92*math.cos(ang)
    ny=-math.sqrt(max(0,1-nx*nx-nz*nz))
    return V((C.x+nx*S[0]*.97,C.y+ny*S[1]*.97,C.z+nz*S[2]*.97))
for k in range(9):
    for s in(1,-1):
        ang=s*(0.55+k*0.12)          # mitad superior del oval
        p=rimpt(ang);q=rimpt(ang+s*.06)
        inward=(V((C.x,C.y-0.25,C.z))-p);inward.y=0;inward.normalize()
        L=0.10-0.006*k
        cone('dsup',p,p+inward*L*.55+V((0,-0.01,-L*.8)),.028,'diente','cabeza',seg=8,rings=3)
for k in range(8):
    for s in(1,-1):
        ang=s*(math.pi-0.20-k*0.15)
        p=rimpt(ang)
        inward=(V((C.x,C.y-0.25,C.z))-p);inward.y=0;inward.normalize()
        L=0.085-0.004*k
        cone('dinf',p,p+inward*L*.5+V((0,-0.01,L*.85)),.025,'diente','mand',seg=8,rings=3)
# ---------------- GARRAS -------------
for s in(1,-1):
    for (dx,dz,dy) in((-.16,.30,-.04),(.02,.38,-.06),(.18,.30,-.04)):
        b=V((s*(1.80+dx),dy-.02,2.28+dz))
        cone('garra_m',b,b+V((s*dx*.4,-.10,.10)),.035,'garra','mano'+str(s),seg=8,rings=5,bend=(0,-.03,.02))
    for (dx,dy,dz) in((-.14,-.24,-.07),(.02,-.30,-.08),(.17,-.24,-.05)):
        b=V((s*(.62+dx),-.16+dy,.06+dz))
        cone('garra_p',b,b+V((s*dx*.4,-.08,-.10)),.03,'garra','pie'+str(s),seg=8,rings=5,bend=(0,-.03,0))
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
        f=u*(len(trail)-1);fr=f-int(f);scal=math.sin(fr*math.pi)*0.16*(1-u*.6)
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
        cone('vena',A+V((0,-0.012,0)),Bp+V((0,-0.012,0)),.028,'piel','memb'+str(s),seg=6,rings=8,bend=(0,0.05,0))
for s in(1,-1):memb(s)
bpy.ops.wm.save_as_mainfile(filepath='/tmp/ptb/ptero_final_partes.blend')
print('partes',len(PARTS))
