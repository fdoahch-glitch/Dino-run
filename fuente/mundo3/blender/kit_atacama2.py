# Kit 3D "Atacama 2.0" (Dino Run) — clon del Mundo 2 (Desierto de Atacama) reconstruido entero en Blender.
# Fiel al mundo 2 original: cerros puntiagudos con franjas de arenisca y gorro de arena, pradera verde al pie,
# arena agrietada en la pista con matas de pasto seco en hilera, rocas cafés redondas, matorral seco,
# brotes verdes y flores del desierto florido. Obstáculos: tronco seco, roca y fósil real. Moneda dorada con dino.
# Luz horneada en colores de vértice (oclusión ambiental + sombra del sol), texturas horneadas en Cycles.
# Uso:  python kit_atacama2.py <salida_dir> [--fast]   (bpy 5.0.1 por pip, Python 3.11)
#       → atacama2_kit.glb + atacama2_kit.blend
import time
import bpy, bmesh, math, random, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import tex_atacama
from mathutils import Vector, Matrix, Euler, noise
from mathutils.bvhtree import BVHTree

OUT = sys.argv[-1] if len(sys.argv) > 1 and not sys.argv[-1].endswith('.py') and not sys.argv[-1].startswith('--') else '/tmp/m3'
os.makedirs(OUT, exist_ok=True)
FAST = '--fast' in sys.argv
TAU = math.tau

def srgb(h):
    h = h.lstrip('#'); c = [int(h[i:i+2], 16) / 255 for i in (0, 2, 4)]
    return Vector([x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c])
def mix(a, b, t): t = max(0.0, min(1.0, t)); return a * (1 - t) + b * t
def sstep(a, b, x): t = max(0.0, min(1.0, (x - a) / (b - a))); return t * t * (3 - 2 * t)

# ---------- geometría: cada pieza = (verts, faces, color_fn) ----------
class Part:
    def __init__(s, col, kind='solid', uv=None):
        s.v = []; s.f = []; s.col = col; s.kind = kind; s.uv = uv
    def add_v(s, p): s.v.append(Vector(p)); return len(s.v) - 1

def tube(path, rad, rings, sides, col, cap0=False, cap1=True, kind='solid', squash=1.0):
    P = Part(col, kind); idx = []
    for j in range(rings + 1):
        t = j / rings; c = Vector(path(t)); c2 = Vector(path(min(1, t + .01))); c0 = Vector(path(max(0, t - .01)))
        tg = (c2 - c0).normalized(); up = Vector((0, 0, 1)) if abs(tg.z) < .9 else Vector((1, 0, 0))
        b = tg.cross(up).normalized(); n = b.cross(tg).normalized(); row = []
        for k in range(sides):
            a = k / sides * TAU; r = rad(t, a)
            row.append(P.add_v(c + b * math.cos(a) * r + n * math.sin(a) * r * squash))
        idx.append(row)
    for j in range(rings):
        for k in range(sides):
            a, b2 = idx[j][k], idx[j][(k + 1) % sides]; c, d = idx[j + 1][(k + 1) % sides], idx[j + 1][k]
            P.f.append((a, d, c, b2))   # normales hacia afuera
    for cap, row, t in ((cap0, idx[0], 0), (cap1, idx[-1], 1)):
        if not cap: continue
        c = Vector(path(t)); c2 = Vector(path(max(0, min(1, t + (.02 if t == 0 else -.02)))))
        ctr = P.add_v(c + (c - c2).normalized() * rad(t, 0) * .55)
        for k in range(sides):
            a, b2 = row[k], row[(k + 1) % sides]
            P.f.append((a, b2, ctr) if t == 0 else (b2, a, ctr))
    return P

def ico(sub):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub + 1, radius=1.0)
    v = [x.co.copy() for x in bm.verts]; f = [tuple(x.index for x in fc.verts) for fc in bm.faces]; bm.free(); return v, f

def blob(c, r, sub, col, amp=.12, seed=0, freq=1.6, flat=None, kind='solid'):
    P = Part(col, kind); v, f = ico(sub); c = Vector(c); r = Vector(r) if hasattr(r, '__len__') else Vector((r, r, r))
    off = Vector((seed * 7.3, seed * 3.1, seed * 5.7))
    for p in v:
        d = 1 + amp * noise.noise(p * freq + off)
        q = Vector((p.x * r.x * d, p.y * r.y * d, p.z * r.z * d))
        if flat is not None and q.z < -flat * r.z: q.z = -flat * r.z + (q.z + flat * r.z) * .15
        P.add_v(c + q)
    P.f = f; return P

def lathe(profile, segs, col, c=(0, 0, 0), wob=0.0, seed=0, kind='solid'):
    P = Part(col, kind); c = Vector(c); rows = []
    for (r, z) in profile:
        row = []
        for k in range(segs):
            a = k / segs * TAU; rr = r * (1 + wob * math.sin(a * 5 + seed + z) )
            row.append(P.add_v(c + Vector((math.cos(a) * rr, math.sin(a) * rr, z))))
        rows.append(row)
    for j in range(len(rows) - 1):
        for k in range(segs):
            P.f.append((rows[j][k], rows[j][(k + 1) % segs], rows[j + 1][(k + 1) % segs], rows[j + 1][k]))
    if profile[-1][0] < 1e-4 or True:
        top = P.add_v(c + Vector((0, 0, profile[-1][1] + .02)))
        for k in range(segs): P.f.append((rows[-1][k], rows[-1][(k + 1) % segs], top))
    return P

def frond(base, ang, length, width, rise, droop, col, segs=12, tw=0.0, lobes=True):
    """Hoja de helecho: lámina en V con borde de foliolos (zigzag), con grosor."""
    P = Part(col, 'leaf'); ca, sa = math.cos(ang), math.sin(ang); base = Vector(base)
    def spine(u): return base + Vector((ca * length * u, sa * length * u, rise * u - droop * u * u * u))
    rows = []
    for j in range(segs + 1):
        u = j / segs; c = spine(u); c2 = spine(min(1, u + .02)); c0 = spine(max(0, u - .02))
        tg = (c2 - c0).normalized(); side = Vector((-sa, ca, 0)); n = side.cross(tg).normalized()
        w = width * (math.sin(math.pi * min(1, u * 1.05)) ** .6) * ((1.28 if j % 2 else .78) if (lobes and 0 < j < segs) else 1)
        rows.append([P.add_v(c - side * w - n * w * .28), P.add_v(c + n * .03 * width), P.add_v(c + side * w - n * w * .28),
                     P.add_v(c - side * w - n * (w * .28 + .035 * width)), P.add_v(c - n * .02 * width), P.add_v(c + side * w - n * (w * .28 + .035 * width))])
    for j in range(segs):
        a, b = rows[j], rows[j + 1]
        P.f += [(a[0], a[1], b[1], b[0]), (a[1], a[2], b[2], b[1]), (a[4], a[3], b[3], b[4]), (a[5], a[4], b[4], b[5]),
                (a[3], a[0], b[0], b[3]), (a[2], a[5], b[5], b[2])]
    return P

# ---------- creación de objetos ----------
def to_object(name, parts):
    me = bpy.data.meshes.new(name); verts = []; faces = []; cols = []; kinds = []
    for P in parts:
        o = len(verts); verts += [tuple(v) for v in P.v]; faces += [tuple(i + o for i in f) for f in P.f]
        cols.append((o, len(P.v), P)); kinds.append(P.kind)
    me.from_pydata(verts, [], faces); me.validate(); me.update()
    if any(P.uv for P in parts):   # UV por vértice (textura horneada)
        uvv = [(0.0, 0.0)] * len(verts)
        for (o, n, P) in cols:
            if P.uv:
                for i in range(o, o + n): uvv[i] = P.uv(Vector(verts[i]))
        ul = me.uv_layers.new(name='UV')
        for lp in me.loops: ul.data[lp.index].uv = uvv[lp.vertex_index]
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
    for p in me.polygons: p.use_smooth = True
    ob['parts'] = [(o, n) for (o, n, P) in cols]
    ob['_P'] = len(cols)
    PARTS[name] = cols
    return ob
PARTS = {}

SUN = Vector((0.35, 0.55, 0.76)).normalized()   # sol de la escena (del lado de la cámara, alto)

def hemi(n, rnd):
    u1, u2 = rnd.random(), rnd.random(); r = math.sqrt(u1); th = TAU * u2
    x, y, z = r * math.cos(th), r * math.sin(th), math.sqrt(max(0, 1 - u1))
    t = Vector((1, 0, 0)) if abs(n.x) < .9 else Vector((0, 1, 0)); b = n.cross(t).normalized(); t = b.cross(n)
    return (t * x + b * y + n * z).normalized()

def bake(ob, ground=True, dist=3.0, rays=None, sunrays=None, extra=None, sunmin=.0):
    """Hornea luz en los colores de vértice: color base × AO × sombra propia del sol × tinte cálido/frío."""
    rays = rays or (10 if FAST else 40); sunrays = sunrays or (2 if FAST else 6)
    me = ob.data; me.calc_loop_triangles() if hasattr(me, 'calc_loop_triangles') else None
    vs = [v.co.copy() for v in me.vertices]; fs = [tuple(p.vertices) for p in me.polygons]
    if ground:
        o = len(vs); S = 400; vs += [Vector((-S, -S, -0.002)), Vector((S, -S, -0.002)), Vector((S, S, -0.002)), Vector((-S, S, -0.002))]; fs.append((o, o + 1, o + 2, o + 3))
    if extra:
        for (ev, ef) in extra:
            o = len(vs); vs += ev; fs += [tuple(i + o for i in f) for f in ef]
    bvh = BVHTree.FromPolygons(vs, fs, epsilon=0.0)
    rnd = random.Random(7)
    ca = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    nrm = [v.normal.copy() for v in me.vertices]
    for (o, n, P) in PARTS[ob.name]:
        for i in range(o, o + n):
            p = vs[i]; nn = nrm[i]
            if nn.length < .5: nn = Vector((0, 0, 1))
            org = p + nn * 0.015; occ = 0
            for _ in range(rays):
                d = hemi(nn, rnd); hit = bvh.ray_cast(org, d, dist)
                if hit[0] is not None: occ += 1 - (hit[3] / dist) ** 1.5 * .6
            ao = 1 - occ / rays
            sv = 0
            for _ in range(sunrays):
                d = (SUN + Vector((rnd.uniform(-.12, .12), rnd.uniform(-.12, .12), rnd.uniform(-.06, .06)))).normalized()
                if bvh.ray_cast(org, d, 80)[0] is None: sv += 1
            sv /= sunrays; ndl = max(0, nn.dot(SUN))
            base = P.col(p, nn, i - o)
            light = (0.38 + 0.62 * ao ** 1.25) * (0.80 + 0.32 * max(sunmin, sv) * ndl)
            warm = Vector((1.06, 1.0, 0.9)); cool = Vector((0.9, 0.97, 1.1))
            tint = mix(cool, warm, max(sunmin, sv) * (0.3 + 0.7 * ndl))
            c = Vector((base.x * tint.x, base.y * tint.y, base.z * tint.z)) * light
            ca.data[i].color = (c.x, c.y, c.z, 1.0)
    me.color_attributes.active_color = ca
    return ob

def hsh(p, s=0): return noise.noise(Vector(p) * 1.7 + Vector((s, s * .3, s * .7)))

# ======================= ÁRBOLES =======================
def hsh(p, s=0): return noise.noise(Vector(p) * 1.7 + Vector((s, s * .3, s * .7)))
def xform(P, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1)):
    M = Matrix.LocRotScale(Vector(loc), Euler(rot), Vector(scale))
    P.v = [M @ v for v in P.v]; return P
WHITE = Vector((1, 1, 1))
def white(p, n, i): return WHITE
def K(h): return lambda p, n, i, c=srgb(h): c

# ======================= SUELO EN LOOP (misma fórmula que gH() de atacama2.js: mantener iguales) =======================
TL = 24.0   # largo del tramo (m) — se repite sin costuras
PW = 5.4    # medio ancho de la pista
def ground_h(x, y):
    ax = abs(x); per = TAU / TL
    if ax < PW: return .03 * (1 - (ax / PW) ** 2)
    bank = sstep(PW, PW + 1.2, ax) * .18
    dune = (.34 * math.sin(y * per * 2 + x * .3) + .2 * math.sin(y * per * 3 - x * .17 + 1)) * sstep(PW + 1, PW + 6, ax)
    far = sstep(18, 60, ax) * (2.0 + 1.2 * math.sin(y * per + ax * .05 + (0 if x > 0 else 2)) + .6 * math.sin(y * per * 2 - ax * .09))
    return bank + dune + far

def grid(xs, ny, uv, col):
    P = Part(col, uv=uv); g = []
    for j in range(ny + 1):
        y = -TL / 2 + j * TL / ny; g.append([P.add_v((x, y, ground_h(x, y))) for x in xs])
    for j in range(ny):
        for i in range(len(xs) - 1): P.f.append((g[j][i], g[j][i + 1], g[j + 1][i + 1], g[j + 1][i]))
    return P

def suelo_pista():
    """Pista de arena agrietada (16 m de ancho, textura 'arena')."""
    xs = sorted(set([round(i * .4, 3) for i in range(-20, 21)] + [s * (PW + d) for s in (-1, 1) for d in (.2, .5, .9, 1.3)]))
    return [grid(xs, int(TL / .8), lambda p: ((p.x + 8) / 16, (p.y + TL / 2) / TL), white)]

def suelo_dunas(far=False):
    """Costados: dunas de arena clara (textura 'duna' de 8 m que se repite); lejos se oscurece un poco."""
    def col(p, n, i):
        t = sstep(20, 58, abs(p.x)); c = mix(WHITE, Vector((.93, .88, .8)), t)
        return mix(c, c * .8, sstep(.8, .4, n.z))
    parts = []
    st = 1.0 if not far else 2.0
    for s in (-1, 1):
        xs = sorted(s * x for x in [7.9 + i * st for i in range(int(13 / st) + 1)] + [21 + i * 3.2 for i in range(19)])
        parts.append(grid(xs, int(TL / (1.0 if not far else 2.4)), lambda p: (p.x / 8, p.y / 8), col))
    return parts

def mata_seca(x, y, rnd, z0=None, h=(.35, .7), nb=6):
    """Mata de pasto seco (hojas finas amarillo verdosas)."""
    z0 = ground_h(x, y) if z0 is None else z0; parts = []
    def tc(p, n, i, z0=z0): return mix(srgb('#7d8a3a'), srgb('#e6d68a'), sstep(0, .6, p.z - z0))
    for b in range(nb):
        a = rnd.uniform(0, TAU); hh = rnd.uniform(*h)
        P = lathe([(.05, -.02), (.03, hh * .55), (0, hh)], 3, tc); xform(P, (x + math.cos(a) * .08, y + math.sin(a) * .08, z0), (math.cos(a) * .45, math.sin(a) * .45, 0)); parts.append(P)
    return parts

def suelo_deco():
    """Detalles del tramo: hileras de matas secas en los bordes (como el original), piedritas y guijarros."""
    parts = []; rnd = random.Random(5)
    for s in (-1, 1):
        for row, (x0, gap) in enumerate(((PW - .15, 1.6), (PW + 2.0, 2.1))):
            y = -TL / 2 + rnd.uniform(.3, 1.0)
            while y < TL / 2 - .5:
                x = s * (x0 + rnd.uniform(-.15, .15)); parts += mata_seca(x, y, rnd, nb=5 if row == 0 else 6)
                y += gap * rnd.uniform(.8, 1.2)
    def stc(seed):
        return lambda p, n, i: mix(srgb('#8f6a48'), srgb('#d9b385'), sstep(-.2, .9, n.z) * .8 + .2 * hsh(p * 1.7, seed))
    for k in range(18):   # guijarros sobre la pista
        x = rnd.uniform(-PW + .4, PW - .4); y = rnd.uniform(-TL / 2 + .4, TL / 2 - .4); r = rnd.uniform(.06, .13)
        parts.append(blob((x, y, ground_h(x, y)), (r * 1.4, r, r * .55), 1, stc(k), amp=.2, seed=k))
    for s in (-1, 1):      # piedras chicas del borde
        y = -TL / 2 + 1.3
        while y < TL / 2 - 1:
            x = s * (PW + .9 + rnd.uniform(0, 1.2)); r = rnd.uniform(.16, .3)
            parts.append(blob((x, y, ground_h(x, y) + r * .2), (r * 1.35, r, r * .7), 1, stc(int(y * 9)), amp=.15, seed=int(y * 7 + s)))
            y += rnd.uniform(3.0, 5.0)
    return parts

# ======================= CERROS RAYADOS CON GORRO DE ARENA =======================
def cerro(seed, R=60, H=58, peaks=3):
    """Cerro puntiagudo como los del mundo 2: franjas horizontales de arenisca (café y oliva),
    gorro de arena amarilla que chorrea por las laderas y pradera verde al pie."""
    rnd = random.Random(seed); N = 44 if not FAST else 24
    pk = [(0, 0, H)] + [(rnd.uniform(-.55, .55) * R, rnd.uniform(-.2, .2) * R, rnd.uniform(.5, .82) * H) for _ in range(peaks - 1)]
    def h(x, y):
        v = 0
        for (px, py, ph) in pk:
            d = math.hypot(x - px, (y - py) * 1.25) / (R * .6); t = max(0, 1 - d); v = max(v, ph * (t ** 1.25) * (1 + .12 * math.sin(t * 3)))
        rid = noise.noise(Vector((math.atan2(y, x) * 2.2, seed, 0))) * .07 + noise.noise(Vector((x * .05, y * .05, seed))) * .06
        return v * (1 + rid)
    P = Part(None); idx = {}
    for j in range(N + 1):
        for i in range(N + 1):
            x = (i / N - .5) * 2 * R; y = (j / N - .5) * 2 * R * .7
            edge = sstep(1, .82, max(abs(i / N - .5) * 2, abs(j / N - .5) * 2))
            idx[i, j] = P.add_v((x, y, h(x, y) * edge - 3 * (1 - edge)))
    for j in range(N):
        for i in range(N): P.f.append((idx[i, j], idx[i + 1, j], idx[i + 1, j + 1], idx[i, j + 1]))
    BAND = [srgb(c) for c in ('#7a583a', '#a07c52', '#684a30', '#ad8a5e', '#86623f', '#b89668')]
    def mc(p, n, i):
        lit = max(0.0, n.dot(SUN))
        w = p.z + .55 * noise.noise(Vector((p.x * .03, p.y * .03, seed + 3))) + .2 * math.sin(p.x * .07 + seed)
        bh = 5.6; k = w / bh; f = k - math.floor(k); b0 = BAND[int(math.floor(k)) % len(BAND)]; b1 = BAND[(int(math.floor(k)) + 1) % len(BAND)]
        c = mix(b0, b1, sstep(.93, .985, f))
        c = mix(c, c * .72, sstep(.0, .04, f) * sstep(.1, .04, f))    # línea fina oscura entre franjas
        c = mix(c, c * 1.12, sstep(.45, .55, f) * sstep(.75, .6, f) * .6)   # veta clara al medio de la franja
        c = c * (.82 + .3 * sstep(0, .9, lit)) * (.94 + .1 * hsh(p * .2, seed))
        ang = math.atan2(p.y, p.x)
        drip = H * (.68 + .07 * abs(math.sin(ang * 6 + seed)) ** .6 - .05 * max(0, math.sin(ang * 17 + seed * 3)) ** 3 + .03 * noise.noise(Vector((p.x * .15, p.y * .15, seed + 7))))
        cap = sstep(drip - .5, drip + .3, p.z) * sstep(-.2, .2, n.z)
        c = mix(c, mix(srgb('#d6ae55'), srgb('#f8dc8a'), sstep(.1, .8, lit)) * (.95 + .08 * hsh(p * .3, seed + 1)), cap)
        c = mix(c, c * .7, sstep(drip - 1.4, drip - .5, p.z) * (1 - cap) * .6)   # sombra bajo el borde del gorro
        foot = sstep(11.5, 8.5, p.z + 2.0 * noise.noise(Vector((p.x * .08, p.y * .08, 2))))
        return mix(c, mix(srgb('#5f8a2c'), srgb('#93b43e'), lit), foot)
    P.col = mc; return [P]

def vega():
    """Pradera verde al pie de los cerros (franja ancha y baja con ondulaciones; queda quieta al fondo)."""
    P = Part(None); NX, NY = 64, 8; idx = {}
    for j in range(NY + 1):
        for i in range(NX + 1):
            x = (i / NX - .5) * 560; y = (j / NY) * 90 - 45
            z = 1.2 * math.sin(x * .03 + j) + .8 * noise.noise(Vector((x * .02, y * .03, 4))) - 1.5 * sstep(-30, -45, y) + 8.0 * sstep(-25, 45, y)
            idx[i, j] = P.add_v((x, y, z))
    for j in range(NY):
        for i in range(NX): P.f.append((idx[i, j], idx[i + 1, j], idx[i + 1, j + 1], idx[i, j + 1]))
    def gc(p, n, i):
        g = mix(srgb('#5f8a2c'), srgb('#93b43e'), .5 + .5 * noise.noise(Vector((p.x * .05, p.y * .08, 9))))
        return mix(g, srgb('#d9c27a'), sstep(-30, -44, p.y) * .9)   # se funde con la arena hacia la cámara
    P.col = gc; return [P]

# ======================= ROCAS =======================
def roca_col(seed, dark='#7a5536', light='#c9996a'):
    def f(p, n, i):
        g = mix(srgb(dark), srgb(light), sstep(-.5, .9, n.z) * .85 + .15 * hsh(p * 1.2, seed))
        return mix(g, srgb('#5e4029'), sstep(.55, .75, hsh(p * 2.3, seed + 4)) * .35)
    return f
def roca(kind, seed):
    c = roca_col(seed)
    if kind == 0: return [blob((0, 0, .7), (1.25, 1.05, .95), 2, c, amp=.2, seed=seed, freq=1.1, flat=.6)]
    if kind == 1: return [blob((0, 0, .32), (1.6, 1.2, .45), 2, c, amp=.14, seed=seed, freq=1.3, flat=.7), blob((.3, .1, .78), (.85, .7, .35), 2, roca_col(seed + 1), amp=.16, seed=seed + 1, flat=.6)]
    if kind == 2: return [blob((0, 0, .9), (.95, .85, 1.1), 2, c, amp=.18, seed=seed, freq=1.2, flat=.7), blob((.9, .3, .35), (.5, .45, .4), 1, roca_col(seed + 2), amp=.15, seed=seed + 2, flat=.6)]
    return [blob((0, 0, .25), (1.8, 1.3, .34), 2, c, amp=.1, seed=seed, freq=1.0, flat=.7)]   # laja plana

# ======================= PLANTAS DEL DESIERTO =======================
def matorral():
    """Matorral seco: ramitas enmarañadas café rojizo con hojitas oscuras (como los del mundo 2)."""
    parts = []; rnd = random.Random(12)
    def bc(p, n, i): return mix(srgb('#4a2c28'), srgb('#8a5a46'), sstep(0, 1.2, p.z))
    for k in range(13):
        a = rnd.uniform(0, TAU); L = rnd.uniform(.7, 1.25); up = rnd.uniform(.55, 1.0); bend = rnd.uniform(-.3, .3)
        def path(t, a=a, L=L, up=up, bend=bend): return (math.cos(a + bend * t) * L * t * .75, math.sin(a + bend * t) * L * t * .75, up * L * t - .15 * t * t)
        parts.append(tube(path, lambda t, a2: .045 * (1 - .7 * t), 5, 4, bc))
        for q in range(2):   # ramitas laterales
            t0 = rnd.uniform(.35, .75); b = Vector(path(t0)); a3 = a + rnd.uniform(-1.2, 1.2); l2 = rnd.uniform(.25, .45)
            parts.append(tube(lambda t, b=b, a3=a3, l2=l2: (b.x + math.cos(a3) * l2 * t, b.y + math.sin(a3) * l2 * t, b.z + .3 * l2 * t), lambda t, a2: .022 * (1 - .6 * t), 3, 3, bc))
    def lc(p, n, i): return mix(srgb('#5a3a4a'), srgb('#9a6a5a'), sstep(-.3, .8, n.z))
    for k in range(34):   # hojitas secas diminutas
        a = rnd.uniform(0, TAU); r = rnd.uniform(.2, .8); z = rnd.uniform(.25, 1.0)
        parts.append(blob((math.cos(a) * r, math.sin(a) * r, z), (.06, .04, .035), 0, lc, amp=.2, seed=k))
    return parts

def brote():
    """Brote verde: hojas largas en punta que salen del suelo (los conos verdes del mundo 2)."""
    parts = []; rnd = random.Random(4)
    def lc(p, n, i): return mix(srgb('#2f7a2e'), srgb('#9ad24e'), sstep(0, .9, p.z))
    for k in range(6):
        a = k / 6 * TAU + rnd.uniform(-.2, .2); L = rnd.uniform(.55, .9); lean = rnd.uniform(.25, .45)
        P = Part(lc); w = .09
        def sp(u, a=a, L=L, lean=lean): return Vector((math.cos(a) * lean * L * u, math.sin(a) * lean * L * u, L * u))
        side = Vector((-math.sin(a), math.cos(a), 0)); rows = []
        for j in range(6):
            u = j / 5; c = sp(u); ww = w * (1 - u) ** .8 * (1 if j else .7)
            rows.append((P.add_v(c - side * ww), P.add_v(c + Vector((math.cos(a), math.sin(a), 0)) * .015), P.add_v(c + side * ww)))
        for j in range(5):
            a0, b0 = rows[j], rows[j + 1]; P.f += [(a0[0], a0[1], b0[1], b0[0]), (a0[1], a0[2], b0[2], b0[1]), (b0[0], b0[1], a0[1], a0[0]), (b0[1], b0[2], a0[2], a0[1])]
        parts.append(P)
    return parts

def flores_desierto(seed, cols):
    """Mata baja del desierto florido: hojitas verdes y flores de 5 pétalos (añañuca, pata de guanaco)."""
    rnd = random.Random(seed); parts = []
    def lc(p, n, i): return mix(srgb('#3f7f34'), srgb('#8cc550'), sstep(-.2, .9, n.z))
    for k in range(7):
        a = rnd.uniform(0, TAU); r = rnd.uniform(0, .35)
        parts.append(blob((math.cos(a) * r, math.sin(a) * r, .08), (.2, .14, .08), 1, lc, amp=.2, seed=seed + k))
    for k in range(6):
        a = rnd.uniform(0, TAU); r = rnd.uniform(.05, .4); z = rnd.uniform(.16, .32); col = srgb(cols[k % len(cols)]); R = rnd.uniform(.1, .15)
        cx, cy = math.cos(a) * r, math.sin(a) * r
        parts.append(lathe([(.018, 0), (.014, z)], 4, lambda p, n, i: srgb('#4f8a3a'), c=(cx, cy, 0)))
        for q in range(5):
            b = q / 5 * TAU + a
            pe = blob((R * .55, 0, 0), (R * .55, R * .32, .022), 0, lambda p, n, i, col=col: col, amp=0)
            parts.append(xform(pe, (cx, cy, z + .015), (0, -.25, b)))
        parts.append(blob((cx, cy, z + .035), (.035, .035, .025), 0, lambda p, n, i: srgb('#ffd23a'), amp=0))
    return parts

# ======================= OBSTÁCULOS =======================
def tronco_seco(L=3.6, R=.5):
    """Tronco seco y blanqueado por el sol (sin musgo)."""
    def bc(p, n, i):
        a = math.atan2(p.z - R, p.y); st = .5 + .5 * math.sin(a * 9 + p.x * .8 + 2 * hsh(p * .6))
        return mix(srgb('#a88a68'), srgb('#6e5440'), st * .6) * (.92 + .16 * sstep(-.2, .9, n.z))
    def cc(p, n, i):
        if abs(n.x) > .6:
            r = math.hypot(p.y, p.z - R) / R; return mix(srgb('#e8cf9e'), srgb('#b08a5a'), .5 + .5 * math.sin(r * 18)) if r < .86 else srgb('#6e5440')
        return bc(p, n, i)
    P = tube(lambda t: (-L / 2 + L * t, 0, R * (1 + .04 * math.sin(t * 6))), lambda t, a: R * (1 + .05 * math.sin(a * 6 + t * 5)), 12, 12, cc, cap0=True, cap1=True)
    parts = [P]
    def bc2(p, n, i): return srgb('#7e6248')
    for (x, a, l) in ((-.6, 1.0, .7), (.9, -.8, .55)):   # muñones de rama
        y0, z0 = math.sin(a) * R, R + math.cos(a) * R
        parts.append(tube(lambda t, x=x, a=a, l=l, y0=y0, z0=z0: (x + .1 * t, y0 + math.sin(a) * l * t, z0 + math.cos(a) * l * t), lambda t, a2: .14 * (1 - .5 * t), 4, 7, bc2))
    return parts

def fosil():
    """Fósil real: montículo de arenisca con costillas, columna y un amonite en espiral."""
    bone = lambda p, n, i: mix(srgb('#e9dcc0'), srgb('#fff7e0'), sstep(-.2, .9, n.z))
    boneD = lambda p, n, i: mix(srgb('#c9b78f'), srgb('#e9dcc0'), sstep(-.3, .8, n.z))
    def sand(p, n, i):
        g = mix(srgb('#b07a4a'), srgb('#e2b67c'), sstep(-.5, .8, n.z)); return mix(g, srgb('#8a5a36'), .3 * hsh(p * 1.7, 5))
    parts = [blob((0, 0, .38), (1.05, 1.0, .5), 2, sand, amp=.1, seed=21, freq=1.4, flat=.75)]
    for k in range(5):
        y = -.62 + k * .31; hh = 1.0 - .12 * abs(k - 2); w = .78 - .08 * abs(k - 2)
        parts.append(tube(lambda t, y=y, hh=hh, w=w: (-w * math.cos(t * math.pi), y, .3 + hh * math.sin(t * math.pi) ** .9), lambda t, a: .075 * (.55 + .45 * math.sin(t * math.pi) ** .5), 12, 7, bone))
    parts.append(tube(lambda t: (0, -.8 + 1.7 * t, .78 + .1 * math.sin(t * 8)), lambda t, a: .06, 12, 7, boneD))
    def spir(t):
        a = t * 3.3 * math.pi; r = .06 + .42 * (t ** 1.1)
        return (-.15 + r * math.cos(a), .98, .78 + r * math.sin(a))
    def amc(p, n, i): return mix(srgb('#c79a5a'), srgb('#f2d9a0'), .5 + .5 * math.sin(i * 1.3))
    parts.append(tube(spir, lambda t, a: .04 + .13 * t * (1 + .12 * math.sin(a * 2)), 40, 8, amc, cap1=True))
    return parts

# ======================= MONEDA (la misma moneda dorada con dino de cuello largo de Aysén 2.0) =======================
def moneda():
    R, T_ = .4, .14
    def gold(p, n, i): return mix(srgb('#f0a800'), srgb('#ffd23a'), sstep(-.3, .9, abs(n.y)))
    def rimc(p, n, i): return srgb('#ffe066')
    def groove(p, n, i): return srgb('#b36a00')
    def dino(p, n, i): return srgb('#fff0a6')
    def spike(p, n, i): return srgb('#9a4a10')
    def dark(p, n, i): return srgb('#4a2000')
    parts = []
    disc = lathe([(0, T_ / 2), (R * .86, T_ / 2), (R * .86, T_ / 2 + .02), (R * .97, T_ / 2 + .02), (R, T_ / 2 - .02), (R, -T_ / 2 + .02), (R * .97, -T_ / 2 - .02), (R * .86, -T_ / 2 - .02), (R * .86, -T_ / 2), (0, -T_ / 2)], 16, gold)
    xform(disc, (0, 0, 0), (math.pi / 2, 0, 0)); parts.append(disc)
    for side in (-1, 1):
        y0 = side * (T_ / 2 + .004); sx = 1 if side < 0 else -1
        def at(x, z, r, sq=.5, col=dino): return blob((sx * x, y0, z), (r, r * sq, r), 0, col, amp=0)
        g = lathe([(R * .66, 0), (R * .68, .012), (R * .70, 0)], 16, groove); xform(g, (0, y0, 0), (math.pi / 2, 0, 0)); parts.append(g)
        for k in range(10):
            ang = k * TAU / 10; parts.append(at(.79 * R * math.cos(ang) * -sx * -1, .79 * R * math.sin(ang), .028, .8, rimc))
        parts += [at(.05, -.14, .13, .45), at(.12, -.2, .07, .45), at(.04, -.04, .075), at(.02, .03, .07), at(0, .09, .065), at(-.03, .14, .065),
                  at(-.08, .18, .09), at(-.17, .16, .06), at(-.1, .21, .02, .6, dark),
                  at(.085, .0, .03, .6, spike), at(.07, .07, .03, .6, spike), at(.04, .13, .028, .6, spike), at(.13, -.13, .03, .6, spike), at(.17, -.19, .025, .6, spike)]
    for P in parts: xform(P, (0, 0, 0), (0, 0, 0), (1.6, 1.6, 1.6))
    return parts

# ======================= ARMADO =======================
def clear():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
    for m in list(bpy.data.meshes): bpy.data.meshes.remove(m)
clear()

R_ = 8 if FAST else 24
ASSETS = [
    ('pista_arena', suelo_pista, dict(dist=3.0, ground=False, rays=R_, mat='arena')),
    ('pista_dunas', suelo_dunas, dict(dist=3.0, ground=False, rays=R_, mat='duna')),
    ('pista_dunas_far', lambda: suelo_dunas(True), dict(dist=3.0, ground=False, rays=(8 if FAST else 16), mat='duna')),
    ('pista_deco', suelo_deco, dict(dist=1.2, rays=(8 if FAST else 20))),
    ('cerro_1', lambda: cerro(1, 60, 62, 3), dict(dist=25, ground=False, rays=R_, sunmin=.75)),
    ('cerro_2', lambda: cerro(2, 52, 50, 2), dict(dist=25, ground=False, rays=R_, sunmin=.75)),
    ('cerro_3', lambda: cerro(3, 72, 72, 4), dict(dist=25, ground=False, rays=R_, sunmin=.75)),
    ('vega', vega, dict(dist=4, ground=False, rays=(6 if FAST else 12), sunmin=.8)),
    ('roca_1', lambda: roca(0, 1), dict(dist=1.5)), ('roca_2', lambda: roca(1, 5), dict(dist=1.5)),
    ('roca_3', lambda: roca(2, 9), dict(dist=1.5)), ('roca_laja', lambda: roca(3, 11), dict(dist=1.5)),
    ('matorral', matorral, dict(dist=1.0)), ('brote', brote, dict(dist=.8)),
    ('mata_seca', lambda: mata_seca(0, 0, random.Random(2), z0=0, h=(.45, .85), nb=9), dict(dist=.8)),
    ('flores_1', lambda: flores_desierto(1, ('#ff4f8a', '#ff7ab8', '#ffffff')), dict(dist=.8)),
    ('flores_2', lambda: flores_desierto(2, ('#ffd23a', '#ff9a2a', '#c86cff')), dict(dist=.8)),
    ('obst_tronco', tronco_seco, dict(dist=1.5)), ('obst_roca', lambda: roca(0, 13), dict(dist=1.5)), ('obst_tocon', fosil, dict(dist=1.5)),
    ('moneda_dino', moneda, dict(dist=.3, ground=False, sunmin=1.0)),
]
only = [a for a in sys.argv if a.startswith('--only=')]
if only: keep = only[0][7:].split(','); ASSETS = [a for a in ASSETS if a[0] in keep]

TEX = tex_atacama.all_textures(os.path.join(OUT, 'tex'), fast=FAST)
def tex_mat(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; bs = t.nodes.get('Principled BSDF')
    im = t.nodes.new('ShaderNodeTexImage'); im.image = TEX[name]; t.links.new(im.outputs['Color'], bs.inputs['Base Color']); bs.inputs['Roughness'].default_value = .8
    return m
MATS = {k: tex_mat(k) for k in TEX}
mat = bpy.data.materials.new('atacama2'); mat.use_nodes = True
nt = mat.node_tree; bsdf = nt.nodes.get('Principled BSDF'); vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'
nt.links.new(vc.outputs['Color'], bsdf.inputs['Base Color']); bsdf.inputs['Roughness'].default_value = .6
for name, fn, kw in ASSETS:
    t0 = time.time(); mk = kw.pop('mat', None); ob = to_object(name, fn()); bake(ob, **kw); ob.data.materials.append(MATS[mk] if mk else mat)
    print('%-18s %6d tris  %.1fs' % (name, sum(len(p.vertices) - 2 for p in ob.data.polygons), time.time() - t0), flush=True)
for ob in bpy.data.objects: ob['dr_kit'] = 1
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'atacama2_kit.blend'))
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, 'atacama2_kit.glb'), export_format='GLB', export_apply=True, export_vertex_color='ACTIVE',
                          export_normals=True, export_texcoords=True, export_materials='EXPORT', export_image_format='JPEG', export_jpeg_quality=88, export_extras=False, export_yup=True)
print('ok', os.path.getsize(os.path.join(OUT, 'atacama2_kit.glb')))
