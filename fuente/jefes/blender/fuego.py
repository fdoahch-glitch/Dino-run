import bpy,bmesh,math,random
from mathutils import Vector as V, noise
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene;random.seed(7)
def add(name,r,cfun,disp,sub=4,stretch=0):
    bm=bmesh.new();col=bm.loops.layers.color.new('Col')
    g=bmesh.ops.create_icosphere(bm,subdivisions=sub,radius=r);vs=g['verts']
    for v in vs:
        n=v.co.normalized();d=noise.noise(n*2.5+V((r*9,0,0)))
        k=1+disp*d
        # cola de llamas hacia atras (+Y local = detras de la bola cuando vuela hacia la camara)
        if stretch and n.y>0: k+=stretch*(n.y**2)*(0.6+0.8*max(0,noise.noise(n*4+V((5,r,1)))))
        v.co=n*r*k
    fs=set(f for v in vs for f in v.link_faces)
    for f in fs:
        for l in f.loops:
            t=l.vert.co.length/r;l[col]=cfun(l.vert.co,t)
    me=bpy.data.meshes.new(name);bm.to_mesh(me);o=bpy.data.objects.new(name,me);sc.collection.objects.link(o)
    me.materials.append(m)
    for p in me.polygons:p.use_smooth=True
    o.select_set(True)
m=bpy.data.materials.new('Fuego');m.use_nodes=True;nt=m.node_tree;bs=nt.nodes['Principled BSDF']
vc=nt.nodes.new('ShaderNodeVertexColor');vc.layer_name='Col';nt.links.new(vc.outputs[0],bs.inputs['Base Color']);nt.links.new(vc.outputs[0],bs.inputs['Emission Color']);bs.inputs['Emission Strength'].default_value=1.0
bs.inputs['Alpha'].default_value=1
def hot(c,t):return (1.0,0.95,0.6,1)
def mid(c,t):
    k=max(0,min(1,(t-1)/1.2));return (1.0,0.62-0.35*k,0.12-0.1*k,1)
def out(c,t):
    k=max(0,min(1,(t-1)/2.0));return (0.95-0.3*k,0.30-0.22*k,0.04,1)
add('nucleo',0.30,hot,0.08,3)
add('llama',0.42,mid,0.22,4,1.4)
add('halo',0.55,out,0.30,4,2.6)
bpy.ops.wm.save_as_mainfile(filepath='/tmp/ptb/bola_fuego.blend')
bpy.ops.export_scene.gltf(filepath='/tmp/ptb/bola_fuego.glb',export_format='GLB',use_selection=True,export_vertex_color='ACTIVE',export_yup=True)
# vista
cam=bpy.data.objects.new('c',bpy.data.cameras.new('c'));sc.collection.objects.link(cam);sc.camera=cam
cam.location=(2.2,2.6,0.8);cam.rotation_euler=(V((0,0,0))-cam.location).to_track_quat('-Z','Z').to_euler()
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.05,.05,.07,1)
sc.render.engine='CYCLES';sc.cycles.samples=16;sc.render.resolution_x=500;sc.render.resolution_y=400;sc.view_settings.view_transform='AgX'
sc.render.filepath='/tmp/ptb/fuego.png';bpy.ops.render.render(write_still=True)
