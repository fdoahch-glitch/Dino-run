import bpy,sys
TRI=int(sys.argv[-1])
bpy.ops.wm.open_mainfile(filepath='/tmp/mg/w/coloso_rig.blend');sc=bpy.context.scene
ob=bpy.data.objects['Coloso'];arm=bpy.data.objects['Esqueleto']
bpy.context.view_layer.objects.active=ob
for o in sc.objects:o.select_set(o is ob)
d=ob.modifiers.new('d','DECIMATE');d.ratio=TRI/len(ob.data.polygons);d.use_collapse_triangulate=True
bpy.ops.object.modifier_move_to_index(modifier='d',index=0);bpy.ops.object.modifier_apply(modifier='d')
print('tris',len(ob.data.polygons))
for im in bpy.data.images:
    if im.size[0]>=2048:im.scale(1024,1024)
bpy.ops.object.select_all(action='DESELECT');ob.select_set(True);arm.select_set(True)
bpy.ops.export_scene.gltf(filepath='/tmp/mg/w/coloso_mini.glb',export_format='GLB',use_selection=True,export_image_format='WEBP',export_image_quality=80,
    export_animation_mode='NLA_TRACKS',export_skins=True,export_yup=True,export_apply=False,export_force_sampling=True,export_frame_step=2)
bpy.ops.wm.save_as_mainfile(filepath='/tmp/mg/w/coloso_mini.blend')
