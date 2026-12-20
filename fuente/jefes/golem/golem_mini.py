# Guardianes de roca MINI (los 3 atacantes antes del jefe de Cerro Guido). Pedido del usuario: versión en miniatura del jefe,
# más simple y amigable, hecha en Blender a partir del mismo modelo. Parte del GLB del jefe ya aligerado (golem_jefe.glb, mismos
# huesos y las mismas 8 animaciones) y:
#   · lo simplifica más (~8 mil triángulos, sin mapa de normales: se ve más liso y "de juguete");
#   · cabeza 1,8 veces más grande (proporción tierna) y puños un poco más chicos;
#   · piedra más clara y cálida (arenisca de Cerro Guido) en vez de gris oscuro;
#   · ojos grandes redondos (blanco + pupila con brillo) pegados al hueso de la cabeza.
# Uso: python golem_mini.py golem_jefe.glb golem_mini.glb   (bpy 5.1 en Python 3.13)
import bpy,sys,bmesh,math
from mathutils import Vector as V
src,dst=sys.argv[1],sys.argv[2]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene;sc.render.fps=24
bpy.ops.import_scene.gltf(filepath=src)
arm=[o for o in bpy.data.objects if o.type=='ARMATURE'][0];ob=[o for o in bpy.data.objects if o.type=='MESH'][0];ob.name='GuardianMini'
W=ob.matrix_world;Wi=W.inverted()
def grp(n):return ob.vertex_groups[n].index
def wgt(v,gi):
    for g in v.groups:
        if g.group==gi:return g.weight
    return 0.0
# 1) cabeza más grande y puños más chicos (cada vértice se escala según cuánto lo mueve ese hueso)
def bone_w(n):return arm.matrix_world@arm.data.bones[n].head_local
HC=V((0,-0.05,2.5));gH=grp('Head')
HAND={n:(bone_w(n),grp(n)) for n in('LeftHand','RightHand')}
for v in ob.data.vertices:
    p=W@v.co;w=wgt(v,gH)
    if w>0:p=p+(p-HC)*(0.8*w)
    for n,(c,gi) in HAND.items():
        wh=wgt(v,gi)
        if wh>0:p=p+(p-c)*(-0.15*wh)
    v.co=Wi@p
# 2) más simple
bpy.context.view_layer.objects.active=ob
d=ob.modifiers.new('d','DECIMATE');d.ratio=0.3;d.use_collapse_triangulate=True
while ob.modifiers[0].name!='d':bpy.ops.object.modifier_move_up(modifier='d')
bpy.ops.object.modifier_apply(modifier='d')
bpy.ops.object.vertex_group_limit_total(group_select_mode='ALL',limit=4);bpy.ops.object.vertex_group_normalize_all(lock_active=False)
bpy.ops.object.shade_smooth()
print('triangulos',sum(len(p.vertices)-2 for p in ob.data.polygons))
# 3) material: sin normales ni metal; color aclarado hacia arenisca cálida
mat=ob.data.materials[0];nt=mat.node_tree;bs=[n for n in nt.nodes if n.type=='BSDF_PRINCIPLED'][0]
for inp in('Normal','Metallic','Roughness'):
    for l in list(bs.inputs[inp].links):nt.links.remove(l)
bs.inputs['Metallic'].default_value=0;bs.inputs['Roughness'].default_value=.9
tn=bs.inputs['Base Color'].links[0].from_node;src_img=tn.image
import numpy as np
src_img.scale(1024,1024);px=np.array(src_img.pixels[:],dtype=np.float32).reshape(-1,4)
img=bpy.data.images.new('mini_color',1024,1024);tn.image=img   # imagen nueva: así el exportador no reutiliza el archivo original
arena=np.array([0.80,0.66,0.47]);L=px[:,:3].mean(1,keepdims=True)
verde=(px[:,1]>px[:,0]*1.04)&(px[:,1]>px[:,2]*1.1)   # el musgo se deja verde (más claro)
nuevo=np.where(verde[:,None],px[:,:3]*1.25,0.35*px[:,:3]+0.65*arena*(0.55+0.9*L))
px[:,:3]=np.clip(nuevo,0,1);img.pixels[:]=px.ravel();img.update()
img.pack()
# 4) ojos grandes y amables (blanco + pupila + brillo), rígidos a la cabeza
hb=arm.data.bones['Head']
def esfera(name,loc,r,col,emit=0):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=10,radius=r,location=loc);o=bpy.context.active_object;o.name=name
    m=bpy.data.materials.new(name);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*col,1);b.inputs['Roughness'].default_value=.4
    if emit:b.inputs['Emission Color'].default_value=(*col,1);b.inputs['Emission Strength'].default_value=emit
    o.data.materials.append(m);bpy.ops.object.shade_smooth();return o
# cara: se busca el frente de la cabeza ya agrandada
co=[W@v.co for v in ob.data.vertices];EZ=2.72
fr=min(p.y for p in co if abs(p.z-EZ)<.05 and abs(p.x)<.12)
partes=[]
for s in(1,-1):
    partes.append(esfera('ojo',(s*.14,fr+.1,EZ),.105,(0.97,0.97,0.95)))
    partes.append(esfera('pupila',(s*.13,fr+.015,EZ-.01),.055,(0.05,0.05,0.07)))
    partes.append(esfera('brillo',(s*.11,fr-.03,EZ+.025),.018,(1,1,1),2))
for o in partes:
    g=o.vertex_groups.new(name='Head');g.add([v.index for v in o.data.vertices],1.0,'REPLACE')
bpy.ops.object.select_all(action='DESELECT')
for o in partes:o.select_set(True)
bpy.context.view_layer.objects.active=partes[0];bpy.ops.object.join();ojos=bpy.context.active_object;ojos.name='Ojos'
ojos.parent=arm;ojos.matrix_parent_inverse=arm.matrix_world.inverted();mm=ojos.modifiers.new('Esqueleto','ARMATURE');mm.object=arm
bpy.ops.object.select_all(action='DESELECT');ob.select_set(True);ojos.select_set(True);arm.select_set(True)
bpy.ops.export_scene.gltf(filepath=dst,export_format='GLB',use_selection=True,export_image_format='AUTO',
    export_animation_mode='ACTIONS',export_skins=True,export_yup=True,export_apply=False,export_force_sampling=True,export_frame_step=1)
print('ok')
