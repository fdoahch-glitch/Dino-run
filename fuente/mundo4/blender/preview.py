# Lámina de vista previa del kit Toqui 2.0 (Cycles). Uso: python preview.py toqui2_kit.blend salida.png
import bpy, sys, math
src, out = sys.argv[-2], sys.argv[-1]
bpy.ops.wm.open_mainfile(filepath=src)
sc = bpy.context.scene
rows = [['obst_tronco', 'obst_roca', 'obst_tocon', 'moneda_dino', 'roca_1', 'roca_2', 'roca_3', 'roca_laja'],
        ['pino_1', 'pino_2', 'araucaria', 'cicada', 'helecho_arb', 'arbusto', 'equiseto', 'basalto_1', 'basalto_2', 'hueso_chico']]
for o in bpy.data.objects: o.hide_render = True
for r, names in enumerate(rows):
    gap = [4.2, 4.6][r]
    for k, n in enumerate(names):
        o = bpy.data.objects.get(n)
        if not o: continue
        o.hide_render = False; o.location = (k * gap - (len(names) - 1) * gap / 2, [-4, -11][r], 1.6 if n == 'moneda_dino' else 0)
for n in ('pista_piedra', 'pista_costado', 'pista_deco', 'rio', 'orilla'):
    o = bpy.data.objects[n]; o.hide_render = False; o.location = (0, 6, 0)
    for k in (1, 2, 3):
        c = o.copy(); sc.collection.objects.link(c); c.location = (0, 6 + 24 * k, 0); c.hide_render = False
for k, n in enumerate(['meseta_1', 'meseta_3', 'meseta_2']):
    o = bpy.data.objects[n]; o.hide_render = False; o.location = ((k - 1) * 110, 230, -4)
v = bpy.data.objects['volcan']; v.hide_render = False; v.location = (150, 300, -2)
p = bpy.data.objects['pluma']; p.hide_render = False; p.location = (150, 300, 31)
g = bpy.data.objects['vega']; g.hide_render = False; g.location = (0, 190, -1)
cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co
co.location = (0, -24, 6.5); co.rotation_euler = (math.radians(82), 0, 0); cam.lens = 24; cam.clip_end = 900
sun = bpy.data.lights.new('s', 'SUN'); sun.energy = 2.6; so = bpy.data.objects.new('s', sun); sc.collection.objects.link(so)
so.rotation_euler = (math.radians(40), math.radians(-15), math.radians(-30)); sun.angle = math.radians(8)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (.62, .8, .92, 1); bg.inputs[1].default_value = .9
sc.render.engine = 'CYCLES'; sc.cycles.samples = 16; sc.cycles.use_denoising = False; sc.cycles.device = 'CPU'
sc.render.resolution_x, sc.render.resolution_y = 1400, 800; sc.view_settings.view_transform = 'Standard'
sc.render.filepath = out; bpy.ops.render.render(write_still=True)
