# Golem de agua PEQUENO (atacante de las 3 rondas): mismo esqueleto y clips, ~10k triangulos, mas claro y amable, ojos grandes
import bpy,bmesh,math,sys
from mathutils import Vector as V
from mathutils.bvhtree import BVHTree
TRI=int(sys.argv[-1])
bpy.ops.wm.open_mainfile(filepath='/tmp/fg/w/golem_rig_mini.blend');sc=bpy.context.scene
ob=bpy.data.objects['Golem'];arm=bpy.data.objects['Esqueleto']
bpy.context.view_layer.objects.active=ob
for o in sc.objects:o.select_set(o is ob)
print('tris',len(ob.data.polygons))
# color mas claro/turquesa y textura 512
import numpy as np
for im in bpy.data.images:
    if im.name.startswith('color_agua'):
        im.scale(512,512);im.pack();a=np.array(im.pixels[:]).reshape(-1,4)
        a[:,:3]=np.clip(a[:,:3]*np.array([1.15,1.25,1.1])+np.array([0.04,0.10,0.08]),0,1);im.pixels[:]=a.ravel();im.update()
    elif im.size[0]>512:im.scale(512,512)
# ojos grandes y amables (blanco + pupila) pegados a la cara, en el hueso cabeza
sc.frame_set(0)
dg=bpy.context.evaluated_depsgraph_get();bvh=BVHTree.FromObject(ob,dg)
mW=bpy.data.materials.new('OjoBlanco');mW.use_nodes=True;mW.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(0.97,0.99,1,1);mW.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=0.2
mP=bpy.data.materials.new('OjoPupila');mP.use_nodes=True;mP.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(0.02,0.05,0.12,1);mP.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=0.1
eyes=[]
for sx in (-1,1):
    h=bvh.ray_cast(V((0.16*sx,-4,4.02)),V((0,1,0)))
    p=h[0] if h[0] else V((0.16*sx,-0.45,4.02))
    for nm,r,off,mt in (('ojo',0.11,0.02,mW),('pupila',0.065,0.09,mP)):
        bm=bmesh.new();bmesh.ops.create_uvsphere(bm,u_segments=12,v_segments=8,radius=r)
        m=bpy.data.meshes.new(nm);bm.to_mesh(m);bm.free();o=bpy.data.objects.new(nm,m);sc.collection.objects.link(o);m.materials.append(mt)
        for pp in m.polygons:pp.use_smooth=True
        o.location=p+V((0.01*sx,-off-0.1,0.02));o.scale=(1,0.6,1.1)
        vg=o.vertex_groups.new(name='cabeza');vg.add(list(range(len(m.vertices))),1.0,'REPLACE');eyes.append(o)
print('ojo en',p)
bpy.ops.object.select_all(action='DESELECT')
for o in eyes:o.select_set(True)
ob.select_set(True);bpy.context.view_layer.objects.active=ob
bpy.ops.object.transform_apply(location=False,rotation=False,scale=False)
for o in eyes:
    bpy.context.view_layer.objects.active=o;bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
bpy.context.view_layer.objects.active=ob;bpy.ops.object.join()
bpy.ops.wm.save_as_mainfile(filepath='/tmp/fg/w/golem_mini.blend')
