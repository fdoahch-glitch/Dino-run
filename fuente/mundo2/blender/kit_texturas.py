# Texturas del kit Aysén 2.0, horneadas en Blender (Cycles, bake EMIT) desde nodos procedurales.
# Todas se repiten sin costura: la coordenada que se repite se envuelve en un círculo (ruido 3D/4D periódico).
import bpy, math, os

def _n(nt, t, **kw):
    n = nt.nodes.new(t)
    for k, v in kw.items():
        if k.startswith('in_'):
            n.inputs[k[3:].replace('_', ' ')].default_value = v
        else:
            setattr(n, k, v)
    return n

class G:
    """Ayudante para armar árboles de nodos con pocas líneas."""
    def __init__(s, nt): s.nt = nt; s.L = nt.links
    def link(s, a, b): s.L.new(a, b); return b
    def math(s, op, a, b=None, clamp=False):
        m = _n(s.nt, 'ShaderNodeMath', operation=op, use_clamp=clamp)
        for i, x in enumerate((a, b)):
            if x is None: continue
            if isinstance(x, (int, float)): m.inputs[i].default_value = x
            else: s.L.new(x, m.inputs[i])
        return m.outputs[0]
    def comb(s, x, y, z):
        c = _n(s.nt, 'ShaderNodeCombineXYZ')
        for i, v in enumerate((x, y, z)):
            if isinstance(v, (int, float)): c.inputs[i].default_value = v
            else: s.L.new(v, c.inputs[i])
        return c.outputs[0]
    def noise(s, vec, scale, detail=4, rough=.55, w=None, dist=0.0):
        n = _n(s.nt, 'ShaderNodeTexNoise', noise_dimensions='4D' if w is not None else '3D')
        n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail; n.inputs['Roughness'].default_value = rough
        n.inputs['Distortion'].default_value = dist
        s.L.new(vec, n.inputs['Vector'])
        if w is not None:
            if isinstance(w, (int, float)): n.inputs['W'].default_value = w
            else: s.L.new(w, n.inputs['W'])
        return n.outputs['Fac']
    def voro(s, vec, scale, feature='F1', out='Distance', w=None, rand=1.0):
        n = _n(s.nt, 'ShaderNodeTexVoronoi', voronoi_dimensions='4D' if w is not None else '3D', feature=feature)
        n.inputs['Scale'].default_value = scale; n.inputs['Randomness'].default_value = rand
        s.L.new(vec, n.inputs['Vector'])
        if w is not None:
            if isinstance(w, (int, float)): n.inputs['W'].default_value = w
            else: s.L.new(w, n.inputs['W'])
        return n.outputs[out]
    def mix(s, a, b, fac):
        m = _n(s.nt, 'ShaderNodeMix', data_type='RGBA', blend_type='MIX', clamp_factor=True)
        for sock, v in ((m.inputs[0], fac), (m.inputs[6], a), (m.inputs[7], b)):
            if isinstance(v, (int, float)): sock.default_value = v
            elif isinstance(v, tuple): sock.default_value = v
            else: s.L.new(v, sock)
        return m.outputs[2]
    def mul(s, a, b):
        m = _n(s.nt, 'ShaderNodeMix', data_type='RGBA', blend_type='MULTIPLY', clamp_factor=True); m.inputs[0].default_value = 1
        for sock, v in ((m.inputs[6], a), (m.inputs[7], b)):
            if isinstance(v, tuple): sock.default_value = v
            else: s.L.new(v, sock)
        return m.outputs[2]
    def ss(s, x, a, b):   # smoothstep(a,b,x) con Map Range
        m = _n(s.nt, 'ShaderNodeMapRange', interpolation_type='SMOOTHSTEP', clamp=True)
        m.inputs['From Min'].default_value = a; m.inputs['From Max'].default_value = b
        s.L.new(x, m.inputs['Value']); return m.outputs[0]

def C(h, a=1.0):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple([x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c] + [a])

def bake(name, w, h, build, out_dir, samples=6, quality=90):
    """Plano con UV 0..1, material procedural → imagen horneada (JPEG)."""
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = samples
    bpy.ops.mesh.primitive_plane_add(size=2); ob = bpy.context.active_object; ob.name = 'bake_' + name
    mat = bpy.data.materials.new('bake_' + name); mat.use_nodes = True; nt = mat.node_tree
    for n in list(nt.nodes): nt.nodes.remove(n)
    out = _n(nt, 'ShaderNodeOutputMaterial'); em = _n(nt, 'ShaderNodeEmission'); nt.links.new(em.outputs[0], out.inputs[0])
    g = G(nt); tc = _n(nt, 'ShaderNodeTexCoord'); sep = _n(nt, 'ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['UV'], sep.inputs[0])
    col = build(g, sep.outputs[0], sep.outputs[1]); nt.links.new(col, em.inputs['Color'])
    img = bpy.data.images.new(name, w, h, alpha=False); img.colorspace_settings.name = 'sRGB'
    tn = _n(nt, 'ShaderNodeTexImage'); tn.image = img; nt.nodes.active = tn
    ob.data.materials.append(mat); bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active = ob
    bpy.ops.object.bake(type='EMIT', margin=0, use_clear=True)
    path = os.path.join(out_dir, name + '.jpg'); img.filepath_raw = path; img.file_format = 'JPEG'
    sc.render.image_settings.quality = quality; img.save(filepath=path, quality=quality) if hasattr(img, 'save') else None
    bpy.data.objects.remove(ob, do_unlink=True)
    img2 = bpy.data.images.load(path); img2.name = name + '_tex'; return img2

TAU = math.tau
def ring(g, t, period, R=None):
    """t (0..1) → círculo de radio R: devuelve (cos, sin) para ruido periódico."""
    R = R if R is not None else period / TAU
    a = g.math('MULTIPLY', t, TAU)
    return g.math('MULTIPLY', g.math('COSINE', a), R), g.math('MULTIPLY', g.math('SINE', a), R)

def tierra(g, u, v):
    """Pista: 16 m de ancho (x de -8 a 8) × 24 m de largo; se repite a lo largo."""
    x = g.math('MULTIPLY', g.math('SUBTRACT', u, .5), 16.0); ax = g.math('ABSOLUTE', x)
    cy, sy = ring(g, v, 24.0); P = g.comb(x, cy, sy)
    n1 = g.noise(P, .35, 3, .5); n2 = g.noise(P, 1.6, 5, .6); n3 = g.noise(P, 9.0, 3, .5)
    base = g.mix(C('#cf9c6c'), C('#e0b386'), g.ss(n1, .38, .66))
    base = g.mix(base, C('#b0805a'), g.math('MULTIPLY', g.ss(n2, .55, .75), .55))
    base = g.mix(base, C('#eecba0'), g.math('MULTIPLY', g.ss(n3, .55, .8), .35))
    # grietas: borde de celdas de Voronoi, cortadas por ruido para que no sean una red completa
    cr = g.voro(P, .55, 'DISTANCE_TO_EDGE')
    crack = g.math('MULTIPLY', g.math('SUBTRACT', 1.0, g.ss(cr, .0, .035)), g.ss(g.noise(P, .9, 2, .5), .5, .62))
    base = g.mix(base, C('#86603f'), g.math('MULTIPLY', crack, .85))
    # piedritas
    pb = g.voro(P, 1.8, 'F1'); msk = g.ss(g.noise(P, 2.0, 2, .5), .46, .54); peb = g.math('MULTIPLY', g.math('SUBTRACT', 1.0, g.ss(pb, .2, .24)), msk)
    base = g.mix(base, C('#7d5f42'), g.math('MULTIPLY', g.math('SUBTRACT', 1.0, g.ss(pb, .22, .32)), g.math('MULTIPLY', msk, .4)))
    base = g.mix(base, g.mix(C('#a49888'), C('#ece6da'), g.ss(pb, .2, .04)), peb)
    # huellas de paso más oscuras en los 3 carriles
    lane = g.math('MAXIMUM', g.math('SUBTRACT', 1.0, g.ss(g.math('ABSOLUTE', g.math('SUBTRACT', ax, 2.4)), .0, .9)), g.math('SUBTRACT', 1.0, g.ss(ax, 0, .9)))
    base = g.mix(base, C('#bd8c62'), g.math('MULTIPLY', lane, .3))
    # borde: tierra oscura y luego pasto con orilla irregular
    edge = g.math('ADD', 5.15, g.math('MULTIPLY', g.math('SUBTRACT', g.noise(P, 1.8, 3, .6), .5), .9))
    rim = g.ss(ax, g.math('SUBTRACT', edge, .0) if False else 4.6, 5.3)
    base = g.mix(base, C('#9c7650'), g.math('MULTIPLY', rim, .45))
    gr = g.ss(g.math('SUBTRACT', ax, edge), -.05, .12)
    grass = g.mix(C('#3f9a33'), C('#79cf45'), g.ss(g.noise(P, 6.0, 4, .7), .35, .7))
    grass = g.mix(grass, C('#2e7a2a'), g.math('MULTIPLY', g.ss(g.noise(P, 22.0, 2, .5), .55, .75), .6))
    return g.mix(base, grass, gr)

def pasto(g, u, v):
    """Pasto: 4 × 4 m, se repite en ambos sentidos (toro en ruido 4D)."""
    cu, su = ring(g, u, 4.0); cv, sv = ring(g, v, 4.0); P = g.comb(cu, su, cv)
    n1 = g.noise(P, .45, 3, .5, w=sv); n2 = g.noise(P, 2.2, 5, .65, w=sv, dist=.6)
    # hojitas de pasto: ruido muy fino y estirado (círculo de u más grande que el de v)
    cu2, su2 = ring(g, u, 4.0, R=4.0 / TAU * 6); cv2, sv2 = ring(g, v, 4.0, R=4.0 / TAU); Pb = g.comb(cu2, su2, cv2)
    bl = g.noise(Pb, 7.0, 3, .5, w=sv2)
    c = g.mix(C('#5aae3e'), C('#8ccc52'), g.ss(n1, .35, .68))
    c = g.mix(c, C('#2f8a30'), g.math('MULTIPLY', g.ss(n2, .55, .78), .55))
    c = g.mix(c, C('#2b7a2a'), g.math('MULTIPLY', g.ss(bl, .5, .7), .55))
    c = g.mix(c, C('#b4ee66'), g.math('MULTIPLY', g.ss(bl, .38, .3), .45))
    fl = g.voro(P, 1.6, 'F1', w=sv); f = g.math('SUBTRACT', 1.0, g.ss(fl, .05, .07))
    fsel = g.noise(P, 1.3, 1, .5, w=g.math('ADD', sv, 7.0))
    fcol = g.mix(C('#ffe04a'), C('#ffffff'), g.ss(fsel, .45, .55))
    fcol = g.mix(fcol, C('#ff6fb0'), g.ss(fsel, .6, .64))
    return g.mix(c, fcol, g.math('MULTIPLY', f, .9))

def roca(g, u, v):
    """Roca estratificada para cerros, acantilado, arco y tótems: 8 × 8 m, se repite."""
    cu, su = ring(g, u, 8.0); cv, sv = ring(g, v, 8.0); P = g.comb(cu, su, cv)
    n1 = g.noise(P, .5, 4, .6, w=sv); n2 = g.noise(P, 3.0, 5, .6, w=sv)
    vv = g.math('MULTIPLY', v, 8.0); strata = g.math('SINE', g.math('ADD', g.math('MULTIPLY', vv, 4.0), g.math('MULTIPLY', n1, 6.0)))
    c = g.mix(C('#a89282'), C('#c9b4a0'), g.ss(strata, -.3, .5))
    c = g.mix(c, C('#7c6a5e'), g.math('MULTIPLY', g.ss(n2, .55, .75), .6))
    cr = g.voro(P, .55, 'DISTANCE_TO_EDGE', w=sv)
    c = g.mix(c, C('#6a5a50'), g.math('MULTIPLY', g.math('SUBTRACT', 1.0, g.ss(cr, 0, .03)), g.math('MULTIPLY', g.ss(n2, .45, .6), .6)))
    return c

def agua(g, u, v):
    """Agua de cascada: franjas verticales espumosas; se repite en ambos sentidos."""
    cu, su = ring(g, u, 1.0, R=.6); cv, sv = ring(g, v, 1.0, R=2.0); P = g.comb(cu, su, cv)
    n = g.noise(P, 1.4, 4, .6, w=sv, dist=.5)
    c = g.mix(C('#3fb6e8'), C('#bfefff'), g.ss(n, .45, .62))
    return g.mix(c, C('#ffffff'), g.ss(n, .66, .74))

TEXTURAS = (('tierra', 1024, 1536, tierra), ('pasto', 512, 512, pasto), ('roca', 512, 512, roca), ('agua', 256, 512, agua))
def all_textures(out_dir, fast=False):
    os.makedirs(out_dir, exist_ok=True); r = {}
    for name, w, h, fn in TEXTURAS:
        if fast: w, h = w // 4, h // 4
        r[name] = bake(name, w, h, fn, out_dir, samples=2 if fast else 6)
    return r
