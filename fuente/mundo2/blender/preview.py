# Lámina de vista previa del kit (Cycles). Uso: python preview.py kit.blend salida.png
import bpy, sys, math
from mathutils import Vector
src, out = sys.argv[-2], sys.argv[-1]
bpy.ops.wm.open_mainfile(filepath=src)
sc = bpy.context.scene
rows = [['arbol_frondoso', 'arbol_araucaria', 'arbol_coihue', 'arbol_cipres', 'arbol_helecho', 'sauropodo'],
        ['totem', 'flores_1', 'hojas_tropicales', 'hongos', 'flores_2', 'arbusto_nalca', 'roca_1', 'obst_tocon'],
        ['mariposa_1', 'pajaro', 'deco_tronco', 'obst_tronco', 'obst_roca', 'arbusto_calafate', 'arbusto_helechos']]
for o in bpy.data.objects: o.hide_render = True
for r, names in enumerate(rows):
    x = 0; gap = [10, 4.2, 4.6][r]
    for n in names:
        o = bpy.data.objects.get(n)
        if not o: continue
        o.hide_render = False; o.location = (x - (len(names) - 1) * gap / 2, [6, -6, -14][r], 0 if r < 2 else (1.2 if n in ('mariposa_1', 'pajaro') else 0)); x += gap
        if n in ('mariposa_1', 'pajaro'): o.scale = (4, 4, 4)
        if n == 'sauropodo': o.location.y = 22; o.location.x = 18
for n, loc in (('pista_tierra', (0, -2, 0)), ('pista_pasto', (0, -2, 0)), ('pista_deco', (0, -2, 0)), ('pista_tierra', (0, 22, 0))):
    o = bpy.data.objects[n]; o.hide_render = False; o.location = loc; o.rotation_euler = (0, 0, math.pi / 2); o.scale = (1, 1.6, 1)
a = bpy.data.objects['arco']; a.hide_render = False; a.location = (-8, 30, 0)
c = bpy.data.objects['acantilado']; c.hide_render = False; c.location = (-34, 40, 0)
w = bpy.data.objects['cascada_agua']; w.hide_render = False; w.location = (-34, 40, 0)
for k, n in enumerate(['cerro_1', 'cerro_3', 'cerro_2']):
    o = bpy.data.objects[n]; o.hide_render = False; o.location = ((k - 1) * 95, 150, -5)
for k, n in enumerate(['nube_1', 'nube_2']):
    o = bpy.data.objects[n]; o.hide_render = False; o.location = ((k - .5) * 60, 120, 48)
cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co
co.location = (0, -36, 11); co.rotation_euler = (math.radians(80), 0, 0); cam.lens = 28
sun = bpy.data.lights.new('s', 'SUN'); sun.energy = 2.2; so = bpy.data.objects.new('s', sun); sc.collection.objects.link(so)
so.rotation_euler = (math.radians(45), math.radians(-20), math.radians(-35)); sun.angle = math.radians(8)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (.45, .7, 1.0, 1); bg.inputs[1].default_value = .9
sc.render.engine = 'CYCLES'; sc.cycles.samples = 24; sc.cycles.use_denoising = False; sc.cycles.device = 'CPU'
sc.render.resolution_x, sc.render.resolution_y = 1400, 800; sc.view_settings.view_transform = 'Standard'
sc.render.filepath = out; bpy.ops.render.render(write_still=True)
