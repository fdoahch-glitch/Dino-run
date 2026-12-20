import bpy,sys
src,dst,step=sys.argv[-3],sys.argv[-2],int(sys.argv[-1])
bpy.ops.wm.open_mainfile(filepath=src)
ob=bpy.data.objects['Golem'];arm=bpy.data.objects['Esqueleto']
bpy.ops.object.select_all(action='DESELECT');ob.select_set(True);arm.select_set(True)
bpy.ops.export_scene.gltf(filepath=dst,export_format='GLB',use_selection=True,export_image_format='WEBP',export_image_quality=82,
    export_animation_mode='NLA_TRACKS',export_skins=True,export_yup=True,export_apply=False,export_force_sampling=True,export_frame_step=step)
