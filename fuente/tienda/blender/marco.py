# Marco de madera de las tarjetas, visto de frente y con fondo transparente.   python marco.py salida.png
import math, random, sys
import bpy
from mathutils import Vector as V
import estudio as E
from estudio import M
from modela import elip, lin
W, H = 3.6, 4.08  # mismas proporciones que la tarjeta (360 x 408)

def contorno(w, h, r, n=12):
    p = []
    for cx, cz, a in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        p += [(cx + math.cos(math.radians(a + 90 * i / n)) * r, cz + math.sin(math.radians(a + 90 * i / n)) * r) for i in range(n + 1)]
    return p

def anillo(nom, fuera, dentro, grosor, mat, bisel, y=0):
    a, b = contorno(*fuera), contorno(*dentro); n = len(a)
    v = [V((x, y, z)) for x, z in a] + [V((x, y, z)) for x, z in b] + [V((x, y - grosor, z)) for x, z in a] + [V((x, y - grosor, z)) for x, z in b]
    f = []
    for i in range(n):
        j = (i + 1) % n
        f += [[2 * n + i, 2 * n + j, 3 * n + j, 3 * n + i], [i, n + i, n + j, j], [i, j, 2 * n + j, 2 * n + i], [n + i, 3 * n + i, 3 * n + j, n + j]]
    o = M._obj(nom, v, f)
    import bmesh
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()
    m = o.modifiers.new('b', 'BEVEL'); m.width = bisel; m.segments = 5; m.limit_method = 'ANGLE'; M._aplica(o)
    for p in o.data.polygons: p.use_smooth = True
    o.data.materials.append(mat); return o

def madera():
    m, N, L, p = E.nodos('madera'); co = N.new('ShaderNodeTexCoord'); mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1.4, 1, 9); L.new(co.outputs['Object'], mp.inputs['Vector'])
    n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 1.6; n.inputs['Detail'].default_value = 7; n.inputs['Distortion'].default_value = 1.2; L.new(mp.outputs['Vector'], n.inputs['Vector'])
    r = N.new('ShaderNodeValToRGB'); e = r.color_ramp.elements; e[0].position = .36; e[0].color = (*lin(0x7a3c10), 1); e[1].position = .66; e[1].color = (*lin(0xd8872c), 1); L.new(n.outputs['Fac'], r.inputs['Fac']); L.new(r.outputs['Color'], p.inputs['Base Color'])
    b = N.new('ShaderNodeBump'); b.inputs['Strength'].default_value = .6; b.inputs['Distance'].default_value = .05; L.new(n.outputs['Fac'], b.inputs['Height']); L.new(b.outputs['Normal'], p.inputs['Normal'])
    p.inputs['Roughness'].default_value = .45; return m

M.limpia(); random.seed(1)
anillo('madera', (W, H, .46), (W - .42, H - .42, .3), .28, madera(), .09)
anillo('oro', (W - .36, H - .36, .32), (W - .5, H - .5, .26), .2, E.mate(0xffc44a, .25, .4, .6), .045)
anillo('borde', (W + .06, H + .06, .49), (W - .03, H - .03, .45), .16, E.mate(0x3c1a04, .6), .03, .05)
for x in (-1, 1):
    for z in (-1, 1):
        o = M._obj('c', *elip((x * (W / 2 - .2), -.29, z * (H / 2 - .2)), (.085, .06, .085))); o.data.materials.append(E.mate(0xffd98a, .2, .5, .9))
        for p in o.data.polygons: p.use_smooth = True
sc = bpy.context.scene; w = bpy.data.worlds.new('f'); sc.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']; bg.inputs['Color'].default_value = (1, .9, .75, 1); bg.inputs['Strength'].default_value = .55
l = bpy.data.lights.new('s', 'SUN'); l.energy = 2.8; l.angle = .5; s = bpy.data.objects.new('s', l); sc.collection.objects.link(s); s.rotation_euler = (math.radians(42), math.radians(-35), 0)
cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = H + .08; c = bpy.data.objects.new('c', cam); sc.collection.objects.link(c); sc.camera = c; c.location = (0, -10, 0); c.rotation_euler = (math.radians(90), 0, 0)
E.rinde(sys.argv[1], 360, 48, 408)
