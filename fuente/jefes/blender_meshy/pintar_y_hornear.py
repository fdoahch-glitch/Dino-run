import bpy,bmesh,math,sys,random
import numpy as np
from mathutils import Vector as V
from mathutils.bvhtree import BVHTree
RES=int(sys.argv[-1]) if sys.argv[-1].isdigit() else 2048
S=3.5
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene
bpy.ops.import_scene.gltf(filepath='/tmp/jt/jefe.glb')
ob=[o for o in sc.objects if o.type=='MESH'][0];ob.name='PteroJefe'
for o in list(sc.objects):
    if o is not ob:bpy.data.objects.remove(o)
ob.parent=None;ob.matrix_world.identity()
me=ob.data
for v in me.vertices:v.co*=S
# --- mascaras por vertice (antes de suavizar) ---
bm=bmesh.new();bm.from_mesh(me);bm.verts.ensure_lookup_table();bm.normal_update()
bvh=BVHTree.FromBMesh(bm)
N=len(bm.verts);thin=np.zeros(N);cav=np.zeros(N);belly=np.zeros(N);cream=np.zeros(N);dorsal=np.zeros(N)
sm=lambda a,b,x:max(0,min(1,(x-a)/(b-a)))
for v in bm.verts:
    n=v.normal;p=v.co;i=v.index
    h=bvh.ray_cast(p-n*0.007,-n,2.0)
    t=h[3] if h[0] is not None else 9
    thin[i]=1-sm(0.045,0.095,t)       # membrana: grosor < ~0.07
    h2=bvh.ray_cast(p+n*0.007,n,0.40)
    inhead=(p.y<-1.0 and p.z>-0.5 and abs(p.x)<0.6)
    if inhead and h2[0] is not None and thin[i]<0.5:cav[i]=1-sm(0.08,0.30,h2[3])
    ax=abs(p.x)
    # pecho/panza: centro, bajo la cabeza, mira al frente o abajo
    belly[i]=sm(0.45,0.2,ax/ S*3.5/3.5*1.0 if False else ax)*sm(0.1,-0.1,n.y+0.1*0)*0  # (se calcula abajo)
    belly[i]=(1-sm(0.35,0.62,ax))*sm(0.15,-0.25,n.y*(-1)*0+ (n.y))*0
    # simplificado:
    belly[i]=(1-sm(0.35,0.6,ax))*sm(0.05,0.35,-n.y)*sm(0.12,-0.10,p.z/ S*1.0*0+p.z/ S*3.5/3.5)*(1-thin[i])*(1 if p.y>-1.25 else 0)
    # beak/dientes/garras
    zf=p.z
    beak=(p.y<-1.55)*sm(0.02,0.0,0)  # reservado
    cream[i]=0
    # garras de los pies y manos
    if (p.z<-1.15 and ax>0.3 and p.y<-0.2): cream[i]=max(cream[i],sm(-1.15,-1.45,p.z))
    # punta del pico
    if p.y<-1.95 and -0.3<p.z<1.15: cream[i]=max(cream[i],sm(-1.95,-2.15,p.y))
    dorsal[i]=sm(-0.2,0.5,n.z)
bm.free()
def attr(name,arr):
    a=me.color_attributes.new(name,'FLOAT_COLOR','POINT')
    for i,v in enumerate(arr):a.data[i].color=(float(v),float(v),float(v),1.0)
# --- suavizar un poco lo facetado (solo lo grueso) ---
vg=ob.vertex_groups.new(name='grueso')
for i in range(N):
    if thin[i]<0.5:vg.add([i],1.0,'REPLACE')
md=ob.modifiers.new('suave','SMOOTH');md.factor=0.5;md.iterations=3;md.vertex_group='grueso'
bpy.context.view_layer.objects.active=ob;ob.select_set(True)
bpy.ops.object.modifier_apply(modifier='suave')
ob.vertex_groups.remove(ob.vertex_groups['grueso'])
attr('m_thin',thin);attr('m_cav',cav);attr('m_belly',belly);attr('m_cream',cream);attr('m_dorsal',dorsal)
for p in me.polygons:p.use_smooth=True
try:bpy.ops.object.shade_auto_smooth(angle=math.radians(55))
except Exception as e:print('autosmooth',e)
print('verts',len(me.vertices),'tris',len(me.polygons))
# --- UV ---
bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=math.radians(66),island_margin=0.004,area_weight=0.0,scale_to_bounds=True)
bpy.ops.uv.pack_islands(margin=0.004,rotate=True)
bpy.ops.object.mode_set(mode='OBJECT')
# --- material procedural ---
m=bpy.data.materials.new('jefe');m.use_nodes=True;nt=m.node_tree;nt.nodes.clear();Nn=nt.nodes;L=nt.links
out=Nn.new('ShaderNodeOutputMaterial');bs=Nn.new('ShaderNodeBsdfPrincipled');L.new(bs.outputs[0],out.inputs[0])
tc=Nn.new('ShaderNodeTexCoord');obj=tc.outputs['Object']
def A(n):
    x=Nn.new('ShaderNodeVertexColor');x.layer_name=n
    sep=Nn.new('ShaderNodeSeparateColor');L.new(x.outputs[0],sep.inputs[0]);return sep.outputs[0]
def noise(s,det=5,r=.55):
    n=Nn.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=s;n.inputs['Detail'].default_value=det;n.inputs['Roughness'].default_value=r;L.new(obj,n.inputs['Vector']);return n
def ramp(inp,stops):
    r=Nn.new('ShaderNodeValToRGB');L.new(inp,r.inputs[0]);cr=r.color_ramp
    for i,(p,c) in enumerate(stops):
        e=cr.elements[i] if i<2 else cr.elements.new(p);e.position=p;e.color=(*c,1)
    return r.outputs[0]
def mix(a,b,f,blend='MIX'):
    x=Nn.new('ShaderNodeMix');x.data_type='RGBA';x.blend_type=blend
    if isinstance(f,float):x.inputs[0].default_value=f
    else:L.new(f,x.inputs[0])
    for k,v in((6,a),(7,b)):
        if isinstance(v,tuple):x.inputs[k].default_value=(*v,1)
        else:L.new(v,x.inputs[k])
    return x.outputs[2]
n1=noise(3.0,5);n2=noise(18,6,.6)
skin=ramp(n1.outputs[0],[(.3,(0.50,0.10,0.02)),(.7,(0.82,0.25,0.05))])
skin=mix(skin,ramp(n2.outputs[0],[(.4,(0.55,0.12,0.02)),(.6,(0.92,0.36,0.08))]),.25)
skin=mix(skin,(0.38,0.07,0.015),mix.__call__ if False else A('m_dorsal'),'MULTIPLY') if False else skin
# membrana: ambar claro con venas
nd=noise(4,3);mv=Nn.new('ShaderNodeMix');mv.data_type='VECTOR';mv.inputs[0].default_value=.4;L.new(obj,mv.inputs[4]);L.new(nd.outputs[1],mv.inputs[5])
vo=Nn.new('ShaderNodeTexVoronoi');vo.feature='DISTANCE_TO_EDGE';vo.inputs['Scale'].default_value=7;L.new(mv.outputs[1],vo.inputs['Vector'])
vr=ramp(vo.outputs[0],[(0.0,(0,0,0)),(0.03,(1,1,1))])
memb=ramp(n1.outputs[0],[(.3,(0.74,0.27,0.07)),(.75,(0.95,0.52,0.20))])
memb=mix((0.45,0.10,0.02),memb,vr)
col=mix(skin,memb,A('m_thin'))
bell=mix(ramp(noise(9).outputs[0],[(.3,(0.78,0.45,0.22)),(.7,(0.93,0.68,0.42))]),(0.9,0.7,0.45),.3)
col=mix(col,bell,A('m_belly'))
col=mix(col,(0.52,0.07,0.08),A('m_cav'))
col=mix(col,ramp(noise(30).outputs[0],[(.3,(0.80,0.68,0.50)),(.7,(0.95,0.88,0.72))]),A('m_cream'))
sx=Nn.new('ShaderNodeSeparateXYZ');L.new(obj,sx.inputs[0]);ab=Nn.new('ShaderNodeMath');ab.operation='ABSOLUTE';L.new(sx.outputs[0],ab.inputs[0])
cx=Nn.new('ShaderNodeCombineXYZ');L.new(ab.outputs[0],cx.inputs[0]);L.new(sx.outputs[1],cx.inputs[1]);L.new(sx.outputs[2],cx.inputs[2])
def disc(c,r0,r1):
    d=Nn.new('ShaderNodeVectorMath');d.operation='DISTANCE';L.new(cx.outputs[0],d.inputs[0]);d.inputs[1].default_value=c
    return ramp(d.outputs['Value'],[(r0,(1,1,1)),(r1,(0,0,0))])
EC=(0.35,-1.62,0.80)
col=mix(col,(0.93,0.90,0.80),disc(EC,0.13,0.17))
col=mix(col,(0.95,0.62,0.05),disc((0.35,-1.66,0.80),0.085,0.11))
col=mix(col,(0.01,0.01,0.01),disc((0.35,-1.69,0.80),0.04,0.055))
col=mix(col,(0.25,0.05,0.01),disc(EC,0.20,0.24),'MULTIPLY') if False else col
L.new(col,bs.inputs['Base Color']);bs.inputs['Roughness'].default_value=.6
hb=Nn.new('ShaderNodeMath');hb.operation='ADD';L.new(vr,hb.inputs[0]) if False else None
bmp=Nn.new('ShaderNodeBump');bmp.inputs['Strength'].default_value=.15;bmp.inputs['Distance'].default_value=.02;L.new(noise(60,6).outputs[0],bmp.inputs['Height']);L.new(bmp.outputs[0],bs.inputs['Normal'])
me.materials.clear();me.materials.append(m)
# --- horneado ---
sc.render.engine='CYCLES';sc.cycles.device='CPU'
def img(n,data=False):
    im=bpy.data.images.new(n,RES,RES,alpha=False);im.colorspace_settings.name='Non-Color' if data else 'sRGB';return im
def target(im):
    t=nt.nodes.get('BAKE') or nt.nodes.new('ShaderNodeTexImage');t.name='BAKE';t.image=im;nt.nodes.active=t
bk=sc.render.bake;bk.margin=6;bk.use_pass_direct=False;bk.use_pass_indirect=False;bk.use_pass_color=True
col_i=img('jefe_col');target(col_i);sc.cycles.samples=1;bpy.ops.object.bake(type='DIFFUSE');print('col ok')
nrm=img('jefe_nrm',True);target(nrm);bpy.ops.object.bake(type='NORMAL');print('nrm ok')
ao=img('jefe_ao',True);target(ao);sc.cycles.samples=48;bpy.ops.object.bake(type='AO');print('ao ok')
c=np.array(col_i.pixels[:]).reshape(-1,4);a=np.array(ao.pixels[:]).reshape(-1,4)
c[:,:3]*=(0.55+0.45*a[:,:1]);col_i.pixels[:]=c.ravel()
for im,f in((col_i,'jefe_col.png'),(nrm,'jefe_nrm.png')):im.filepath_raw='/tmp/jt/'+f;im.file_format='PNG';im.save()
for nm_ in ['m_thin','m_cav','m_belly','m_cream','m_dorsal']:
    try:me.color_attributes.remove(me.color_attributes[nm_])
    except Exception as e:print('rm',nm_,e)
fm=bpy.data.materials.new('PteroJefe');fm.use_nodes=True;t2=fm.node_tree;b2=t2.nodes['Principled BSDF']
tc2=t2.nodes.new('ShaderNodeTexImage');tc2.image=col_i;t2.links.new(tc2.outputs[0],b2.inputs['Base Color'])
tn=t2.nodes.new('ShaderNodeTexImage');tn.image=nrm;nm=t2.nodes.new('ShaderNodeNormalMap');t2.links.new(tn.outputs[0],nm.inputs['Color']);t2.links.new(nm.outputs[0],b2.inputs['Normal'])
b2.inputs['Roughness'].default_value=.6
me.materials.clear();me.materials.append(fm);col_i.pack();nrm.pack()
bpy.ops.wm.save_as_mainfile(filepath='/tmp/jt/jefe_tex.blend')
