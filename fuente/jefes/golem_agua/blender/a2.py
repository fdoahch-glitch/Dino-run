# Paso 2: convertir el gigante de hielo en GOLEM DE AGUA (material mojado, mazo de agua translúcido, amonites, conchas, gotas, remolino)
import os
SUF=os.environ.get('SUF','')
import bpy,bmesh,math,random,sys
sys.path.insert(0,'/tmp/fg/s');from mat import cuerpo,color
from mathutils import Vector as V, Matrix
from mathutils.bvhtree import BVHTree
random.seed(7)
bpy.ops.wm.open_mainfile(filepath='/tmp/fg/w/bajo'+SUF+'.blend');sc=bpy.context.scene
ob=bpy.data.objects['Gigante'];me=ob.data
cuerpo(me.materials[0]);me.materials[0].name='Cuerpo'
mAgua=color('Agua',(0.25,0.7,0.95),rough=0.05,alpha=0.7,em=(0.25,0.7,1.0),emS=0.8)
mConcha=color('Concha',(1,1,1),rough=0.35,vcol=True)
# --- mazo: la cabeza pasa a ser un bloque de agua translúcido ---
mMazo=me.materials[0].copy();mMazo.name='MazoAgua';bs=mMazo.node_tree.nodes['Principled BSDF']
bs.inputs['Alpha'].default_value=0.72;bs.inputs['Roughness'].default_value=0.06;bs.inputs['Emission Strength'].default_value=1.6
try:mMazo.surface_render_method='BLENDED'
except:pass
me.materials.append(mMazo)
for p in me.polygons:
    c=p.center
    if c.x>0.97 and c.y<-0.22 and 1.88<c.z<3.42:p.material_index=1
bvh=BVHTree.FromObject(ob,bpy.context.evaluated_depsgraph_get())
def hit(o,d):
    r=bvh.ray_cast(V(o),V(d).normalized());return r if r[0] else None
# --- generadores ---
def amonite(nm,R=0.3,vueltas=2.3,nu=44,nv=7,col=(0.86,0.72,0.52),col2=(0.45,0.3,0.2)):
    bm=bmesh.new();cl=bm.loops.layers.color.new('Col');b=0.18;th0=-vueltas*2*math.pi
    rows=[]
    for i in range(nu+1):
        th=th0*(1-i/nu)
        Rs=R*math.exp(b*th);rt=Rs*0.42;rib=1+0.10*max(0,math.sin(i*1.6))
        rd=V((math.cos(th),0,math.sin(th)));C=rd*Rs*0.78
        row=[]
        for j in range(nv):
            ph=2*math.pi*j/nv;row.append((bm.verts.new(C+(rd*math.cos(ph)*1.0+V((0,1,0))*math.sin(ph)*0.85)*rt*rib),rib,ph))
        rows.append(row)
    for i in range(nu):
        for j in range(nv):
            a,b_,c,d=rows[i][j][0],rows[i][(j+1)%nv][0],rows[i+1][(j+1)%nv][0],rows[i+1][j][0]
            f=bm.faces.new((a,b_,c,d))
            for l in f.loops:
                k=0.35+0.65*(i/nu);rb=1.0 if (i%2==0) else 0.78
                cc=[(col[q]*rb*(0.75+0.25*k)) for q in range(3)]
                if i%7==0:cc=list(col2)
                l[cl]=(*cc,1)
    tip=rows[-1];c0=sum((v[0].co for v in tip),V())/nv;cv=bm.verts.new(c0)
    for j in range(nv):
        f=bm.faces.new((tip[j][0],tip[(j+1)%nv][0],cv))
        for l in f.loops:l[cl]=(*col2,1)
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    m=bpy.data.meshes.new(nm);bm.to_mesh(m);bm.free();o=bpy.data.objects.new(nm,m);sc.collection.objects.link(o);m.materials.append(mConcha)
    for p in m.polygons:p.use_smooth=True
    return o
def concha(nm,s=0.08,col=(0.9,0.85,0.78)):
    # concha de bivalvo (abanico con costillas)
    bm=bmesh.new();cl=bm.loops.layers.color.new('Col');n=9;rings=4;vs=[[bm.verts.new((0,0,0))]]
    for r in range(1,rings+1):
        row=[]
        for j in range(n+1):
            a=math.radians(-75+150*j/n);rr=s*r/rings;h=s*0.35*math.sin(math.pi*r/(rings*1.0))*0.6+(0.012 if j%2 else 0)*r/rings
            row.append(bm.verts.new((math.sin(a)*rr,h,math.cos(a)*rr)))
        vs.append(row)
    for r in range(1,rings+1):
        for j in range(n):
            if r==1:f=bm.faces.new((vs[0][0],vs[1][j],vs[1][j+1]))
            else:f=bm.faces.new((vs[r-1][j],vs[r][j],vs[r][j+1],vs[r-1][j+1]))
            for l in f.loops:k=0.8+0.2*(j%2);l[cl]=(col[0]*k,col[1]*k,col[2]*k,1)
    m=bpy.data.meshes.new(nm);bm.to_mesh(m);bm.free();o=bpy.data.objects.new(nm,m);sc.collection.objects.link(o);m.materials.append(mConcha)
    return o
def gota(nm,s=0.06):
    bm=bmesh.new();bmesh.ops.create_uvsphere(bm,u_segments=8,v_segments=6,radius=s)
    for v in bm.verts:
        if v.co.z<0:v.co.z*=1.0
        else:v.co.z*=2.2;v.co.x*=1-0.7*v.co.z/(2.2*s);v.co.y*=1-0.7*v.co.z/(2.2*s)
    m=bpy.data.meshes.new(nm);bm.to_mesh(m);bm.free();o=bpy.data.objects.new(nm,m);sc.collection.objects.link(o);m.materials.append(mAgua)
    for p in m.polygons:p.use_smooth=True
    return o
def coloca(o,h,hund=0.35,giro=0,escala=1):
    loc,nrm=h[0],h[1];o.scale=(escala,)*3
    q=V((0,1,0)).rotation_difference(nrm)
    o.matrix_world=Matrix.Translation(loc-nrm*hund*escala*0.3)@q.to_matrix().to_4x4()@Matrix.Rotation(giro,4,'Y')@Matrix.Scale(escala,4)
extra=[]
if SUF:
    bpy.ops.wm.save_as_mainfile(filepath='/tmp/fg/w/agua'+SUF+'.blend');sys.exit(0)
# amonites grandes: hombreras, rodillas, cinturon, espalda, mazo
for nm,o_,d,R in (('am_hombro_I',(-1.25,-4,3.45),(0,1,0),0.28),('am_hombro_D',(1.15,-4,3.75),(0,1,0),0.22),
                 ('am_rodilla_I',(-1.05,-4,0.95),(0,1,0),0.17),('am_rodilla_D',(1.0,-4,0.95),(0,1,0),0.17),
                 ('am_cinto',(0.05,-4,1.45),(0,1,0),0.16),
                 ('am_espalda',(0.0,4,3.0),(0,-1,0),0.42),('am_esp2',(-0.75,4,2.3),(0,-1,0),0.24),('am_esp3',(0.8,4,2.45),(0,-1,0),0.2),
                 ('am_mazo_lado',(5,-0.8,2.65),(-1,0,0),0.3)):
    h=hit(o_,d)
    if not h:print('sin choque',nm);continue
    a=amonite(nm,R=R*1.35);h=(h[0],(h[1]*0.3-V(d)).normalized());coloca(a,h,hund=0.08,giro=random.uniform(0,6.28));extra.append(a)
# amonite dentro del mazo de agua
a=amonite('am_dentro_mazo',R=0.33,col=(0.95,0.8,0.55));a.matrix_world=Matrix.Translation((1.38,-0.82,2.62))@Matrix.Rotation(math.radians(90),4,'Z');extra.append(a)
# conchas pequenas por la capa y los hombros
n=0
for i in range(120):
    x=random.uniform(-1.4,1.4);z=random.uniform(1.6,3.9);back=random.random()<0.7
    h=hit((x,4 if back else -4,z),(0,-1 if back else 1,0))
    if not h:continue
    if not back and abs(x)<0.6 and z<3.2:continue  # no tapar barba ni manos
    if h[0].x>0.95 and h[0].y<-0.2:continue
    c=concha('concha%d'%i,s=random.uniform(0.09,0.15),col=random.choice(((0.92,0.86,0.78),(0.85,0.7,0.62),(0.75,0.85,0.9))))
    coloca(c,h,hund=-0.05,giro=random.uniform(0,6.28));extra.append(c);n+=1
    if n>=34:break
print('conchas',n)
# gotas colgando: barba, mazo, punos, capa
for nm,o_ in (('g_barba',(0,-0.55,1.7)),('g_barba2',(-0.25,-0.5,1.8)),('g_mazo',(1.3,-0.8,1.5)),('g_mazo2',(1.55,-0.6,1.5)),
              ('g_puno',(-0.6,-0.6,1.3)),('g_puno2',(0.45,-0.6,1.8)),('g_capa',(-0.9,0.7,1.8)),('g_capa2',(0.9,0.7,1.8)),('g_capa3',(0,0.9,1.8))):
    h=hit(o_,(0,0,1))
    if not h:print('sin gota',nm);continue
    g=gota(nm,s=random.uniform(0.08,0.11));g.location=h[0]-V((0,0,0.1));extra.append(g)
# remolino de agua alrededor de la cabeza del mazo (dos cintas helicoidales)
for k in range(2):
    bm=bmesh.new();N=64;w=0.13;prev=None
    for i in range(N+1):
        t=i/N;a=t*2*math.pi*1.25+k*math.pi;r=0.62+0.08*math.sin(t*9)
        c=V((1.38+(t-0.5)*1.0,-0.82+math.cos(a)*r,2.62+math.sin(a)*r*1.15))
        nrm=V((0,math.cos(a),math.sin(a)));ww=w*math.sin(math.pi*t)
        pair=(bm.verts.new(c+V((ww,0,0))),bm.verts.new(c-V((ww,0,0))))
        if prev:bm.faces.new((prev[0],prev[1],pair[1],pair[0]))
        prev=pair
    m=bpy.data.meshes.new('remolino%d'%k);bm.to_mesh(m);bm.free();o=bpy.data.objects.new('remolino%d'%k,m);sc.collection.objects.link(o);m.materials.append(mAgua);extra.append(o)
for o in extra:o['extra']=1
bpy.ops.wm.save_as_mainfile(filepath='/tmp/fg/w/agua'+SUF+'.blend')
print('ok',len(extra))
