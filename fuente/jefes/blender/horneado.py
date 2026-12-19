import bpy,bmesh,math,sys
import numpy as np
bpy.ops.wm.open_mainfile(filepath='/tmp/ptb/ptero_final_partes.blend')
sc=bpy.context.scene
RES=int(sys.argv[-1]) if sys.argv[-1].isdigit() else 2048
parts=[o for o in sc.objects if o.type=='MESH']
for o in parts:
    vg=o.vertex_groups.new(name='P_'+o['part']);vg.add(list(range(len(o.data.vertices))),1.0,'REPLACE')
bpy.ops.object.select_all(action='DESELECT')
for o in parts:o.select_set(True)
bpy.context.view_layer.objects.active=parts[0];bpy.ops.object.join()
ob=bpy.context.view_layer.objects.active;ob.name='PteroJefe';ob.data.name='PteroJefe'
print('verts',len(ob.data.vertices),'tris',sum(len(p.vertices)-2 for p in ob.data.polygons))
bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.mesh.remove_doubles(threshold=0.0001)
bpy.ops.uv.smart_project(angle_limit=math.radians(60),island_margin=0.004,area_weight=0.0,scale_to_bounds=True)
bpy.ops.uv.pack_islands(margin=0.004,rotate=True)
bpy.ops.object.mode_set(mode='OBJECT')
# ---- materiales procedurales ----
def build(m):
    nt=m.node_tree;nt.nodes.clear();N=nt.nodes;L=nt.links
    out=N.new('ShaderNodeOutputMaterial');bs=N.new('ShaderNodeBsdfPrincipled');L.new(bs.outputs[0],out.inputs[0])
    tc=N.new('ShaderNodeTexCoord');obj=tc.outputs['Object']
    def noise(sc_,det=4,rough=.55):
        n=N.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=sc_;n.inputs['Detail'].default_value=det;n.inputs['Roughness'].default_value=rough;L.new(obj,n.inputs['Vector']);return n
    def ramp(inp,stops):
        r=N.new('ShaderNodeValToRGB');L.new(inp,r.inputs[0]);cr=r.color_ramp
        for i,(p,c) in enumerate(stops):
            e=cr.elements[i] if i<2 else cr.elements.new(p);e.position=p;e.color=(*c,1)
        return r
    def mix(a,b,f,blend='MIX'):
        x=N.new('ShaderNodeMix');x.data_type='RGBA';x.blend_type=blend
        if isinstance(f,float):x.inputs[0].default_value=f
        else:L.new(f,x.inputs[0])
        for k,v in((6,a),(7,b)):
            if isinstance(v,tuple):x.inputs[k].default_value=(*v,1)
            else:L.new(v,x.inputs[k])
        return x.outputs[2]
    def bump(h,st,dist=.02):
        b=N.new('ShaderNodeBump');b.inputs['Strength'].default_value=st;b.inputs['Distance'].default_value=dist;L.new(h,b.inputs['Height']);L.new(b.outputs[0],bs.inputs['Normal'])
    nm=m.name;rough=.55
    if nm=='piel' or nm=='memb':
        n1=noise(2.2,5);n2=noise(14,6,.6)
        if nm=='piel':
            c=ramp(n1.outputs[0],[(.35,(0.48,0.09,0.015)),(.65,(0.80,0.22,0.035))]).outputs[0]
            c=mix(c,ramp(n2.outputs[0],[(.4,(0.55,0.12,0.02)),(.6,(0.90,0.32,0.06))]).outputs[0],.25)
            # pliegues/escamitas
            vo=N.new('ShaderNodeTexVoronoi');vo.inputs['Scale'].default_value=55;L.new(obj,vo.inputs['Vector'])
            h=N.new('ShaderNodeMath');h.operation='ADD';L.new(vo.outputs[0],h.inputs[0]);L.new(noise(30,6).outputs[0],h.inputs[1])
            bump(h.outputs[0],.22,.01);rough=.62
        else:
            c=ramp(n1.outputs[0],[(.3,(0.50,0.12,0.03)),(.75,(0.78,0.27,0.08))]).outputs[0]
            # venitas: voronoi distancia al borde, deformada con ruido
            nd=noise(4,3);mv=N.new('ShaderNodeMix');mv.data_type='VECTOR';mv.inputs[0].default_value=.35;L.new(obj,mv.inputs[4]);L.new(nd.outputs[1],mv.inputs[5])
            vo=N.new('ShaderNodeTexVoronoi');vo.feature='DISTANCE_TO_EDGE';vo.inputs['Scale'].default_value=1.1;L.new(mv.outputs[1],vo.inputs['Vector'])
            vr=ramp(vo.outputs[0],[(0.0,(0,0,0)),(0.012,(1,1,1))])
            c=mix((0.55,0.13,0.03),c,vr.outputs[0])
            vo2=N.new('ShaderNodeTexVoronoi');vo2.feature='DISTANCE_TO_EDGE';vo2.inputs['Scale'].default_value=9;L.new(mv.outputs[1],vo2.inputs['Vector'])
            vr2=ramp(vo2.outputs[0],[(0.0,(0.88,0.84,0.82)),(0.012,(1,1,1))])
            c=mix(c,vr2.outputs[0],1.0,'MULTIPLY')
            bump(vr.outputs[0],.35,.01);rough=.5
    elif nm=='panza':
        w=N.new('ShaderNodeTexWave');w.inputs['Scale'].default_value=7;w.inputs['Distortion'].default_value=4;w.inputs['Detail'].default_value=3;L.new(obj,w.inputs['Vector']);w.bands_direction='Z'
        r=ramp(w.outputs[1],[(.0,(0.72,0.34,0.13)),(.10,(0.86,0.48,0.24))])
        c=mix(r.outputs[0],ramp(noise(6).outputs[0],[(.3,(0.74,0.33,0.12)),(.7,(0.90,0.52,0.27))]).outputs[0],.35)
        bump(w.outputs[1],.08,.02)
    elif nm in('pico','garra','diente'):
        base={'pico':(0.93,0.83,0.66),'garra':(0.88,0.80,0.64),'diente':(0.98,0.95,0.86)}[nm]
        c=mix(ramp(noise(5).outputs[0],[(.3,tuple(x*.82 for x in base)),(.7,base)]).outputs[0],base,.5);rough=.35
        bump(noise(40).outputs[0],.08,.01)
    elif nm=='boca':
        c=ramp(noise(6).outputs[0],[(.3,(0.66,0.20,0.24)),(.7,(0.88,0.40,0.42))]).outputs[0];rough=.3
        bump(noise(25).outputs[0],.2,.01)
    elif nm=='lengua':
        c=ramp(noise(8).outputs[0],[(.3,(0.62,0.22,0.24)),(.7,(0.90,0.48,0.47))]).outputs[0];rough=.3
    else:
        c={'ojo':(0.95,0.94,0.90),'iris':(0.80,0.48,0.06),'pupila':(0.01,0.01,0.01)}[nm];rough=.12
    if isinstance(c,tuple):bs.inputs['Base Color'].default_value=(*c,1)
    else:L.new(c,bs.inputs['Base Color'])
    bs.inputs['Roughness'].default_value=rough
for m in ob.data.materials:build(m)
# ---- horneado ----
sc.render.engine='CYCLES';sc.cycles.device='CPU'
def img(n,data=False):
    im=bpy.data.images.new(n,RES,RES,alpha=False,float_buffer=False);im.colorspace_settings.name='Non-Color' if data else 'sRGB';return im
def target(im):
    for m in ob.data.materials:
        t=m.node_tree.nodes.get('BAKE') or m.node_tree.nodes.new('ShaderNodeTexImage');t.name='BAKE';t.image=im;m.node_tree.nodes.active=t
bpy.ops.object.select_all(action='DESELECT');ob.select_set(True);bpy.context.view_layer.objects.active=ob
bk=sc.render.bake;bk.margin=6;bk.use_pass_direct=False;bk.use_pass_indirect=False;bk.use_pass_color=True
col=img('ptero_col');target(col);sc.cycles.samples=1;bpy.ops.object.bake(type='DIFFUSE');print('col ok')
nrm=img('ptero_nrm',True);target(nrm);bpy.ops.object.bake(type='NORMAL');print('nrm ok')
ao=img('ptero_ao',True);target(ao);sc.cycles.samples=48;bpy.ops.object.bake(type='AO');print('ao ok')
c=np.array(col.pixels[:]).reshape(-1,4);a=np.array(ao.pixels[:]).reshape(-1,4)
c[:,:3]*= (0.55+0.45*a[:,:1])
col.pixels[:]=c.ravel()
for im,f in((col,'ptero_col.png'),(nrm,'ptero_nrm.png')):
    im.filepath_raw='/tmp/ptb/'+f;im.file_format='PNG';im.save()
# material final unico
fm=bpy.data.materials.new('PteroJefe');fm.use_nodes=True;nt=fm.node_tree;bs=nt.nodes['Principled BSDF']
tc=nt.nodes.new('ShaderNodeTexImage');tc.image=col;nt.links.new(tc.outputs[0],bs.inputs['Base Color'])
tn=nt.nodes.new('ShaderNodeTexImage');tn.image=nrm;nm=nt.nodes.new('ShaderNodeNormalMap');nt.links.new(tn.outputs[0],nm.inputs['Color']);nt.links.new(nm.outputs[0],bs.inputs['Normal'])
bs.inputs['Roughness'].default_value=.58
ob.data.materials.clear();ob.data.materials.append(fm)
for p in ob.data.polygons:p.material_index=0
col.pack();nrm.pack()
bpy.ops.wm.save_as_mainfile(filepath='/tmp/ptb/ptero_final_tex.blend')
