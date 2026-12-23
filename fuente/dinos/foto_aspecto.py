# Foto del Chilesaurus con fondo transparente para las tarjetas "Aspectos" de la Tienda; el juego la tiñe con window.drPintaPiel.
# Uso: python foto_aspecto.py <salida.png>     (bpy por pip)
import bpy, sys, os, math
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
bpy.ops.import_scene.gltf(filepath=os.path.join(os.path.dirname(os.path.abspath(__file__)), 'n_chile.glb'))
for o in sc.objects:
    if o.name == 'Icosphere': o.hide_render = True
arm = bpy.data.objects['Armature']; arm.animation_data_create(); a = bpy.data.actions['Run']; arm.animation_data.action = a
if a.slots: arm.animation_data.action_slot = a.slots[0]
for t in list(arm.animation_data.nla_tracks): t.mute = True
sc.frame_set(int(a.frame_range[0] + (a.frame_range[1] - a.frame_range[0]) * .3))
def luz(loc, e, col, size):
    l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.color = col; l.size = size; o = bpy.data.objects.new('l', l); sc.collection.objects.link(o); o.location = loc; o.rotation_euler = (Vector((0, 0, .5)) - o.location).to_track_quat('-Z', 'Y').to_euler()
luz((2.6, -2.2, 3), 130, (1, .95, .86), 1.6); luz((3, 2.5, .8), 45, (.8, .88, 1), 2.5); luz((-1.5, 1.5, 2.6), 90, (1, 1, 1), 1)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .45
cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co; cam.lens = 100
co.location = (3.3, -4.6, 1.5); co.rotation_euler = (Vector((-.02, -.06, .47)) - co.location).to_track_quat('-Z', 'Y').to_euler()
sc.render.engine = 'CYCLES'; sc.cycles.samples = 64; sc.cycles.use_denoising = True; sc.render.film_transparent = True; sc.view_settings.view_transform = 'Standard'
sc.render.resolution_x = sc.render.resolution_y = 512; sc.render.image_settings.color_mode = 'RGBA'; sc.render.filepath = sys.argv[1]; bpy.ops.render.render(write_still=True)
