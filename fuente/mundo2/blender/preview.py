# Lámina de vista previa del kit (Cycles). Uso: python preview.py kit.blend salida.png
import bpy, sys, math
from mathutils import Vector
src, out = sys.argv[-2], sys.argv[-1]
bpy.ops.wm.open_mainfile(filepath=src)
sc = bpy.context.scene
rows = [['arbol_araucaria', 'arbol_coihue', 'arbol_cipres', 'arbol_helecho'],
        ['arbusto_nalca', 'arbusto_helechos', 'arbusto_calafate', 'arbusto_equiseto', 'roca_1', 'roca_2', 'roca_3'],
        ['deco_tronco', 'deco_tocon', 'obst_tronco', 'obst_roca', 'obst_tocon']]
for o in bpy.data.objects: o.hide_render = True
y = 0
for r, names in enumerate(rows):
    x = 0; gap = [9, 4.2, 5.5][r]
    for n in names:
        o = bpy.data.objects.get(n)
        if not o: continue
        o.hide_render = False; o.location = (x - (len(names) - 1) * gap / 2, [0, -9, -15][r], 0); x += gap
t = bpy.data.objects['pista_tramo']; t.hide_render = False; t.location = (0, -6, -0.02); t.scale = (3, 1, 1); t.rotation_euler = (0, 0, math.pi / 2)
for k, n in enumerate(['cerro_1', 'cerro_3', 'cerro_2']):
    o = bpy.data.objects[n]; o.hide_render = False; o.location = ((k - 1) * 95, 150, -5)
for k, n in enumerate(['nube_1', 'nube_2']):
    o = bpy.data.objects[n]; o.hide_render = False; o.location = ((k - .5) * 60, 120, 48)
cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co
co.location = (0, -42, 13); co.rotation_euler = (math.radians(77), 0, 0); cam.lens = 30
sun = bpy.data.lights.new('s', 'SUN'); sun.energy = 2.2; so = bpy.data.objects.new('s', sun); sc.collection.objects.link(so)
so.rotation_euler = (math.radians(45), math.radians(-20), math.radians(-35)); sun.angle = math.radians(8)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (.45, .7, 1.0, 1); bg.inputs[1].default_value = .9
sc.render.engine = 'CYCLES'; sc.cycles.samples = 24; sc.cycles.use_denoising = False; sc.cycles.device = 'CPU'
sc.render.resolution_x, sc.render.resolution_y = 1400, 800; sc.view_settings.view_transform = 'Standard'
sc.render.filepath = out; bpy.ops.render.render(write_still=True)
