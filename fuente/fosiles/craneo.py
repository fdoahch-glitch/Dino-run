# Cráneo de terópodo para la bitácora ("Mis Fósiles"), hecho en Blender. Reemplaza el recorte de 201 px de la lámina pintada.
# La forma se define como un volumen (campo de distancias) con sus ventanas óseas, y se convierte en malla lisa; los dientes son conos curvos.
# Uso: python craneo.py <salida.png> [--px=1024] [--s=64]     (bpy, numpy y scikit-image por pip)
import bpy, sys, math, random, numpy as np
from mathutils import Vector
from skimage.measure import marching_cubes
arg = lambda k, d: next((type(d)(a.split('=')[1]) for a in sys.argv if a.startswith('--' + k + '=')), d)
OUT = [a for a in sys.argv[1:] if not a.startswith('--')][0]; PX = arg('px', 1024); SM = arg('s', 64)
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene

def smin(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)
def elip(X, Y, Z, c, r, rot=0):
    x, y, z = X - c[0], Y - c[1], Z - c[2]; ca, sa = math.cos(rot), math.sin(rot); x, z = x * ca + z * sa, -x * sa + z * ca
    q = np.sqrt((x / r[0]) ** 2 + (y / r[1]) ** 2 + (z / r[2]) ** 2); return (q - 1) * min(r)
def capsula(X, Y, Z, a, b, ra, rb):
    a, b = np.array(a, float), np.array(b, float); d = b - a; t = np.clip(((X - a[0]) * d[0] + (Y - a[1]) * d[1] + (Z - a[2]) * d[2]) / d.dot(d), 0, 1)
    return np.sqrt((X - a[0] - t * d[0]) ** 2 + (Y - a[1] - t * d[1]) ** 2 + (Z - a[2] - t * d[2]) ** 2) - (ra + (rb - ra) * t)
def malla(f, lo, hi, h, name):
    ax = [np.arange(lo[i], hi[i] + h, h) for i in range(3)]; X, Y, Z = np.meshgrid(*ax, indexing='ij')
    v, t, _, _ = marching_cubes(f(X, Y, Z).astype(np.float32), 0, spacing=(h, h, h)); v += np.array(lo)
    me = bpy.data.meshes.new(name); me.from_pydata(v.tolist(), [], t[:, ::-1].tolist()); me.update()
    for p in me.polygons: p.use_smooth = True
    o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); return o

# perfil visto de lado: x va del hocico (-) a la nuca (+)
xs = [-2.35, -2.2, -1.7, -1.0, -.3, .35, .9, 1.35, 1.7]
top = [.30, .56, .80, .95, 1.10, 1.22, 1.24, 1.12, .80]      # borde superior
bot = [.12, .02, -.02, -.02, .00, .02, -.05, -.20, .10]        # borde de la mandíbula superior
wid = [.10, .26, .36, .42, .50, .66, .80, .78, .50]             # medio ancho
def craneo(X, Y, Z):
    t, b, w = (np.interp(X, xs, a) for a in (top, bot, wid)); c, hh = (t + b) / 2, (t - b) / 2
    w2 = w * (1 - .34 * np.clip((Z - c) / np.maximum(hh, .05), -1, 1))                         # más angosto arriba
    q = (np.abs((Z - c) / np.maximum(hh, .05)) ** 2.6 + np.abs(Y / w2) ** 2.6) ** (1 / 2.6); d = (q - 1) * np.minimum(hh, w2)
    d = np.maximum(d, np.maximum(-2.4 - X, X - 1.72))
    A = np.abs(Y)
    hueco = elip(X, Y, Z, (-.5, 0, .36), (1.75, .27, .38)); d = smax(d, -hueco, .05)                   # interior hueco
    for c_, r_, ro in (((-2.02, 0, .52), (.17, .6, .10), .5), ((-1.05, 0, .52), (.40, .9, .25), .28), ((-1.63, 0, .42), (.12, .9, .09), .3), ((.13, 0, .74), (.27, 1.2, .33), -.15), ((.13, 0, .32), (.15, 1.2, .2), .1), ((1.05, 0, .46), (.24, 1.3, .42), -.3)):
        d = smax(d, -elip(X, A, Z, c_, r_, ro), .07)
    d = smax(d, -elip(X, A, Z, (1.0, .42, 1.25), (.42, .24, .22)), .08)
    d = smin(d, elip(X, A, Z, (-.18, .36, .98), (.30, .13, .15), .15), .22)                                # cuernito lagrimal
    d = smin(d, elip(X, A, Z, (.42, .44, 1.06), (.34, .14, .14), .1), .22)                                # ceja postorbital
    for k in range(6): d = smin(d, elip(X, Y, Z, (-1.95 + k * .27, 0, .75 + k * .058), (.13, .11, .07)), .08)   # rugosidad nasal
    d = smin(d, elip(X, Y, Z, (1.72, 0, .52), (.15, .2, .15)), .1)                                     # cóndilo
    d = smin(d, elip(X, Y, Z, (1.5, 0, 1.02), (.12, .62, .22)), .12)                                   # cresta de la nuca
    n = .012 * np.sin(X * 11 + 3 * np.sin(Z * 5)) * np.sin(Z * 13 + Y * 6); return d + n
jx = [-2.2, -2.0, -1.4, -.6, .2, .9, 1.4, 1.62]; jt = [-.12, .0, -.02, -.02, .06, .24, .10, .0]; jb = [-.30, -.40, -.42, -.44, -.50, -.50, -.34, -.16]; jw = [.10, .24, .34, .42, .54, .68, .74, .72]
def mandi(X, Y, Z):
    t, b, w = (np.interp(X, jx, a) for a in (jt, jb, jw)); c, hh = (t + b) / 2, (t - b) / 2; A = np.abs(Y); m = w - .12
    q = (np.abs((Z - c) / np.maximum(hh, .04)) ** 2.4 + np.abs((A - m) / .12) ** 2.4) ** (1 / 2.4); d = (q - 1) * .12
    d = smin(d, elip(X, Y, Z, (-2.0, 0, -.2), (.2, .24, .16)), .08); d = np.maximum(d, np.maximum(-2.28 - X, X - 1.7))
    d = smax(d, -elip(X, A, Z, (.62, .6, -.14), (.26, .5, .11), .1), .05)
    return d + .01 * np.sin(X * 12 + 2 * np.sin(Z * 6)) * np.sin(Z * 15)
C = malla(craneo, (-2.5, -.95, -.35), (1.95, .95, 1.42), .022, 'craneo'); J = malla(mandi, (-2.4, -.9, -.65), (1.85, .9, .4), .022, 'mandibula')

rnd = random.Random(4)
def diente(o, x, y, z, L, up, name):
    """Cono curvo hacia atrás, aplanado de lado."""
    v, f, N, M = [], [], 12, 10
    for j in range(N + 1):
        t = j / N; r = .072 * (L / .4) ** .5 * (1 - t ** 1.7) + .002; cx = x + .30 * L * t * t; cz = z + (L * t - .06) * (1 if up else -1)
        for k in range(M): a = k / M * math.tau; v.append((cx + r * 1.2 * math.cos(a), y + r * .8 * math.sin(a) + (0.03 * t * (-1 if y > 0 else 1)), cz))
    for j in range(N):
        for k in range(M): f.append((j * M + k, j * M + (k + 1) % M, (j + 1) * M + (k + 1) % M, (j + 1) * M + k))
    me = bpy.data.meshes.new(name); me.from_pydata(v, [], f); me.update()
    for p in me.polygons: p.use_smooth = True
    d = bpy.data.objects.new(name, me); sc.collection.objects.link(d); d.parent = o; return d
D = []
for s in (-1, 1):
    x = -2.18; k = 0
    while x < -.05:
        L = (.30 + .20 * math.sin(min(1, (x + 2.25) / 1.3) * math.pi * .9)) * rnd.uniform(.78, 1.12); w = np.interp(x, xs, wid) - .07; D.append(diente(C, x, s * w, np.interp(x, xs, bot) + .06, L, False, 'd')); x += .165
    x = -2.1
    while x < -.1:
        L = (.22 + .12 * math.sin(min(1, (x + 2.2) / 1.3) * math.pi)) * rnd.uniform(.8, 1.1); w = np.interp(x, jx, jw) - .13; D.append(diente(J, x, s * w, np.interp(x, jx, jt) - .04, L, True, 'd')); x += .165
# mandíbula abierta: gira en la articulación
J.location = Vector((1.35, 0, -.06)); J.data.transform(__import__('mathutils').Matrix.Translation((-1.35, 0, 0)))
for d in D:
    if d.parent == J: d.data.transform(__import__('mathutils').Matrix.Translation((-1.35, 0, 0)))
J.rotation_euler = (0, -.40, 0)

# ---------- materiales ----------
def nodo(nt, t, **k):
    n = nt.nodes.new(t)
    for a, b in k.items(): setattr(n, a, b)
    return n
def hueso(name, c, ru, esc=1.0, dientes=False):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; bs = nt.nodes['Principled BSDF']; L = nt.links
    co = nodo(nt, 'ShaderNodeTexCoord'); n1 = nodo(nt, 'ShaderNodeTexNoise'); n1.inputs['Scale'].default_value = 2.2 * esc; n1.inputs['Detail'].default_value = 8; n1.inputs['Roughness'].default_value = .62
    L.new(co.outputs['Object'], n1.inputs['Vector']); r = nodo(nt, 'ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .32; r.color_ramp.elements[1].position = .70
    r.color_ramp.elements[0].color = c[0]; r.color_ramp.elements[1].color = c[2]; e = r.color_ramp.elements.new(.5); e.color = c[1]; L.new(n1.outputs['Fac'], r.inputs['Fac'])
    ge = nodo(nt, 'ShaderNodeAmbientOcclusion'); ge.inputs['Distance'].default_value = .22; ge.samples = 8
    mx = nodo(nt, 'ShaderNodeMix', data_type='RGBA', blend_type='MULTIPLY'); mx.inputs['Factor'].default_value = .85; rr = nodo(nt, 'ShaderNodeValToRGB'); rr.color_ramp.elements[0].color = (.16, .07, .03, 1); rr.color_ramp.elements[0].position = .25; rr.color_ramp.elements[1].position = .85
    L.new(ge.outputs['AO'], rr.inputs['Fac']); L.new(r.outputs['Color'], mx.inputs[6]); L.new(rr.outputs['Color'], mx.inputs[7])
    L.new(mx.outputs[2], bs.inputs['Base Color']); bs.inputs['Roughness'].default_value = ru
    if not dientes:
        vo = nodo(nt, 'ShaderNodeTexVoronoi', feature='DISTANCE_TO_EDGE'); vo.inputs['Scale'].default_value = 2.6
        ma = nodo(nt, 'ShaderNodeVectorMath', operation='ADD'); sn = nodo(nt, 'ShaderNodeVectorMath', operation='SCALE'); sn.inputs['Scale'].default_value = .35; L.new(n1.outputs['Color'], sn.inputs[0]); L.new(co.outputs['Object'], ma.inputs[0]); L.new(sn.outputs[0], ma.inputs[1]); L.new(ma.outputs[0], vo.inputs['Vector'])
        gr = nodo(nt, 'ShaderNodeMapRange'); gr.inputs['From Max'].default_value = .018; L.new(vo.outputs['Distance'], gr.inputs['Value'])
        n2 = nodo(nt, 'ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = 16; n2.inputs['Detail'].default_value = 6; L.new(co.outputs['Object'], n2.inputs['Vector'])
        su = nodo(nt, 'ShaderNodeMath', operation='ADD'); L.new(gr.outputs['Result'], su.inputs[0]); L.new(n2.outputs['Fac'], su.inputs[1])
        bu = nodo(nt, 'ShaderNodeBump'); bu.inputs['Strength'].default_value = .55; bu.inputs['Distance'].default_value = .035; L.new(su.outputs[0], bu.inputs['Height']); L.new(bu.outputs['Normal'], bs.inputs['Normal'])
        m2 = nodo(nt, 'ShaderNodeMix', data_type='RGBA', blend_type='MULTIPLY'); m2.inputs['Factor'].default_value = .7; L.new(mx.outputs[2], m2.inputs[6]); cr = nodo(nt, 'ShaderNodeValToRGB'); cr.color_ramp.elements[0].color = (.2, .09, .04, 1); L.new(gr.outputs['Result'], cr.inputs['Fac']); L.new(cr.outputs['Color'], m2.inputs[7]); L.new(m2.outputs[2], bs.inputs['Base Color'])
    return m
H = hueso('hueso', ((.30, .13, .04, 1), (.68, .40, .14, 1), (.90, .68, .36, 1)), .48); DI = hueso('diente', ((.62, .42, .2, 1), (.92, .8, .56, 1), (1, .94, .8, 1)), .25, 1.6, True)
C.data.materials.append(H); J.data.materials.append(H)
for d in D: d.data.materials.append(DI)
def cruda(name, c0, c1, esc, fu):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; bs = nt.nodes['Principled BSDF']; L = nt.links; co = nodo(nt, 'ShaderNodeTexCoord'); n = nodo(nt, 'ShaderNodeTexNoise'); n.inputs['Scale'].default_value = esc; n.inputs['Detail'].default_value = 10; L.new(co.outputs['Object'], n.inputs['Vector'])
    r = nodo(nt, 'ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .35; r.color_ramp.elements[1].position = .68; r.color_ramp.elements[0].color = c0; r.color_ramp.elements[1].color = c1; L.new(n.outputs['Fac'], r.inputs['Fac']); L.new(r.outputs['Color'], bs.inputs['Base Color']); bs.inputs['Roughness'].default_value = .95
    b = nodo(nt, 'ShaderNodeBump'); b.inputs['Strength'].default_value = fu; b.inputs['Distance'].default_value = .12; L.new(n.outputs['Fac'], b.inputs['Height']); L.new(b.outputs['Normal'], bs.inputs['Normal']); return m
# conjunto inclinado y fondo de tierra excavada
E_ = bpy.data.objects.new('grupo', None); sc.collection.objects.link(E_); C.parent = E_; J.parent = E_; E_.rotation_euler = (math.radians(4), math.radians(6), math.radians(24))
bpy.ops.mesh.primitive_grid_add(x_subdivisions=160, y_subdivisions=160, size=14, location=(0, 1.55, .2), rotation=(math.radians(90), 0, 0)); F = bpy.context.object; F.data.materials.append(cruda('tierra', (.13, .05, .02, 1), (.42, .20, .085, 1), 1.3, .9))
from mathutils import noise
for v in F.data.vertices:
    d = math.hypot(v.co.x * .8, v.co.y); v.co.z += .35 * noise.noise(v.co * .8) + .12 * noise.noise(v.co * 2.7) + .55 * max(0, d - 2.3)   # hueco de excavación: los bordes suben hacia la cámara
for p in F.data.polygons: p.use_smooth = True

# ---------- luz y cámara ----------
def luz(loc, e, col, size):
    l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.color = col; l.size = size; o = bpy.data.objects.new('l', l); sc.collection.objects.link(o); o.location = loc; o.rotation_euler = (Vector((-.2, 0, .2)) - o.location).to_track_quat('-Z', 'Y').to_euler()
luz((-3.2, -4.2, 5), 640, (1, .88, .68), 1.6); luz((4.5, -3.5, .5), 110, (.6, .74, 1), 3); luz((2.6, -.6, 4.2), 200, (1, .72, .4), 1.0)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.5, .36, .24, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .35
cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co; cam.lens = 92
co.location = (-.9, -11.2, .9); co.rotation_euler = (Vector((-.32, 0, .16)) - co.location).to_track_quat('-Z', 'Y').to_euler()
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = SM; sc.cycles.use_denoising = True; sc.cycles.sample_clamp_indirect = 2; sc.cycles.max_bounces = 4
sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'; sc.render.resolution_x = sc.render.resolution_y = PX; sc.render.filepath = OUT; bpy.ops.render.render(write_still=True)
