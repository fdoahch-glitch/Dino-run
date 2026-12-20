import os
SUF=os.environ.get('SUF','')
import bpy,sys,bmesh
TRI=int(sys.argv[-1])
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene
bpy.ops.import_scene.gltf(filepath='/tmp/fg/in/fg.glb')
ob=[o for o in sc.objects if o.type=='MESH'][0];ob.name='Gigante'
bpy.context.view_layer.objects.active=ob;ob.select_set(True)
bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
bm=bmesh.new();bm.from_mesh(ob.data);n0=len(bm.verts);bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=float(os.environ.get('MERGE','0.0005')));print('merge',n0,'->',len(bm.verts));bm.to_mesh(ob.data);bm.free()
d=ob.modifiers.new('d','DECIMATE');d.ratio=TRI/len(ob.data.polygons);d.use_collapse_triangulate=True
bpy.ops.object.modifier_apply(modifier='d');print('tris',len(ob.data.polygons),'verts',len(ob.data.vertices))
for p in ob.data.polygons:p.use_smooth=True
bpy.ops.wm.save_as_mainfile(filepath='/tmp/fg/w/bajo'+SUF+'.blend')
