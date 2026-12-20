import bpy,sys
sys.path.insert(0,'/tmp/mgs');from mat import mat
TRI=int(sys.argv[-1])
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene
bpy.ops.import_scene.gltf(filepath='/tmp/glb/magma.glb')
lo=[o for o in sc.objects if o.type=='MESH'][0];lo.name='Coloso'
for o in list(sc.objects):
    if o is not lo:bpy.data.objects.remove(o)
bpy.context.view_layer.objects.active=lo;lo.select_set(True)
d=lo.modifiers.new('d','DECIMATE');d.ratio=TRI/len(lo.data.polygons);d.use_collapse_triangulate=True
bpy.ops.object.modifier_apply(modifier='d');print('tris',len(lo.data.polygons),'verts',len(lo.data.vertices))
for p in lo.data.polygons:p.use_smooth=True
ml=lo.data.materials[0];mat(ml)
bpy.ops.wm.save_as_mainfile(filepath='/tmp/mg/w/bajo.blend')
