# Láminas de vista previa del kit Magallanes 2.0 (Cycles). Uso: python preview.py magallanes2_kit.blend salida_prefijo
#   → <prefijo>_escena.png (vista como en el juego: estuario a la izquierda) y <prefijo>_piezas.png (obstáculos, moneda y piezas)
# Los materiales con textura multiplican textura × color de vértice, igual que en el juego.
import bpy, sys, math, random
src, out = sys.argv[-2], sys.argv[-1]
bpy.ops.wm.open_mainfile(filepath=src)
sc = bpy.context.scene
for m in bpy.data.materials:
    if not m.node_tree: continue
    nt = m.node_tree; im = next((n for n in nt.nodes if n.type == 'TEX_IMAGE'), None); bs = nt.nodes.get('Principled BSDF')
    if not im or not bs: continue
    vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'; mu = nt.nodes.new('ShaderNodeMix'); mu.data_type = 'RGBA'; mu.blend_type = 'MULTIPLY'
    mu.inputs['Factor'].default_value = 1.0; nt.links.new(im.outputs['Color'], mu.inputs[6]); nt.links.new(vc.outputs['Color'], mu.inputs[7]); nt.links.new(mu.outputs[2], bs.inputs['Base Color'])
KIT = {o.name: o for o in bpy.data.objects}
for o in KIT.values(): o.hide_render = True
CP = []
def put(n, loc, rot=0, s=1.0):
    o = KIT[n].copy(); CP.append(o); sc.collection.objects.link(o); o.hide_render = False; o.location = loc; o.rotation_euler = (0, 0, rot); o.scale = (s, s, s); return o
sun = bpy.data.lights.new('s', 'SUN'); sun.energy = 2.8; so = bpy.data.objects.new('s', sun); sc.collection.objects.link(so)
so.rotation_euler = (math.radians(40), math.radians(15), math.radians(150)); sun.angle = math.radians(8)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (.55, .75, .92, 1); bg.inputs[1].default_value = .9
sc.render.engine = 'CYCLES'; sc.cycles.samples = 16; sc.cycles.use_denoising = False; sc.cycles.device = 'CPU'; sc.view_settings.view_transform = 'Standard'
cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co; cam.clip_end = 1200
# --- escena como en el juego: la cámara mira hacia -y, así +x (laguna) queda a la IZQUIERDA como en el juego
sh = []
for k in range(-1, 9):
    for n in ('pista_arena', 'pista_costado', 'pista_deco', 'estuario', 'orilla'): sh.append(put(n, (0, -24 * k, 0)))
rnd = random.Random(3)
for n, cnt, xr in (('pino_1', 6, (9, 30)), ('arbol_1', 7, (10, 30)), ('arbol_2', 7, (10, 30)), ('araucaria', 4, (12, 30)), ('helecho_arb', 8, (7.5, 20)), ('helecho', 14, (6.8, 20)),
                   ('arbusto', 12, (7, 22)), ('junco', 10, (6.5, 14)),
                   ('roca_1', 6, (7.5, 26)), ('roca_2', 5, (8, 26)), ('roca_3', 5, (8, 26)), ('roca_laja', 4, (7.5, 24)), ('roca_amonite', 3, (8, 26))):
    for i in range(cnt):
        side = -1 if (n not in ('junco',) and rnd.random() < .65) else (1 if rnd.random() < .5 else -1)
        x = side * rnd.uniform(*xr)
        if side > 0 and n != 'junco': x = rnd.uniform(28, 40)
        put(n, (x, -rnd.uniform(4, 150), 0), rnd.uniform(0, 6.3), rnd.uniform(.9, 1.4))
put('gonkoken', (20, -40, -.16), 0, 1.0); put('gonkoken', (22, -60, -.16), .3, .8); put('stegouros', (-12, -30, 0), 0, 1.0); put('stegouros', (-16, -50, 0), -.4, 1.0)
put('obst_tronco', (0, -14, 0), 0, 1.0); put('obst_roca', (3, -24, 0), 0, 1.0); put('obst_tocon', (-3, -34, 0), 0, 1.0)
c = put('moneda_dino', (3, -8, 1.2), 0, 1.2); c.rotation_euler = (0, 0, 0)
for k, n in enumerate(['loma_1', 'cerro_guido', 'loma_2']): put(n, ((k - 1) * 120, -250, -4), math.pi)
put('loma_1', (230, -230, -4), 2.6, 1.1); put('loma_2', (-240, -220, -4), .4)
put('cordillera', (0, -380, -4)); put('vega', (0, -220, -1))
co.location = (0, 9, 4.4); co.rotation_euler = (math.radians(80), 0, math.pi); cam.lens = 20
sc.render.resolution_x, sc.render.resolution_y = 720, 1280
sc.render.filepath = out + '_escena.png'; bpy.ops.render.render(write_still=True)
# --- piezas de cerca
for o in CP: bpy.data.objects.remove(o, do_unlink=True)
CP.clear()
names = ['obst_tronco', 'obst_roca', 'obst_tocon', 'moneda_dino', 'gonkoken', 'stegouros', 'roca_1', 'roca_amonite', 'roca_3', 'arbusto', 'helecho_arb', 'arbol_1', 'araucaria']
xs = [-9, -4.5, 0, 3.6, 9.5, -12, -8, -4, 0.5, 4.5, -10, 0, 9]
ys = [0, 0, 0, 0, 2, 9, 9, 9, 9, 9, 22, 22, 20]
for n, x, y in zip(names, xs, ys):
    o = put(n, (x, y, 1.4 if n == 'moneda_dino' else 0), math.pi + (.5 if n in ('gonkoken', 'stegouros') else 0), 2.0 if n == 'moneda_dino' else (.8 if n == 'gonkoken' else 1.0))
g = put('pista_costado', (0, 6, 0)); g2 = put('pista_costado', (0, 30, 0)); put('pista_arena', (0, 6, 0)); put('pista_arena', (0, 30, 0))
co.location = (0, -12, 5.5); co.rotation_euler = (math.radians(76), 0, 0); cam.lens = 22
sc.render.resolution_x, sc.render.resolution_y = 1500, 860
sc.render.filepath = out + '_piezas.png'; bpy.ops.render.render(write_still=True)
