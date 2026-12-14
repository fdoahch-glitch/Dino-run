# Kit 3D "Aysén 2.0 · Mundo de prueba" (Dino Run)
# Modela en Blender todo el mundo: árboles, arbustos, rocas, troncos, obstáculos, tramo de pista en loop,
# cordillera y nubes. Estilo juguete/plástico (formas redondas, colores vivos) con luz horneada en los
# colores de vértice (oclusión ambiental + sombra propia del sol + degradado cálido/frío). Sin texturas.
# Uso:  python kit_aysen2.py <salida_dir>   (bpy 5.0.1 por pip)   → aysen2_kit.glb + aysen2_kit.blend
import time
import bpy, bmesh, math, random, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit_texturas
from mathutils import Vector, noise
from mathutils.bvhtree import BVHTree

OUT = sys.argv[-1] if len(sys.argv) > 1 and not sys.argv[-1].endswith('.py') else '/tmp/m2'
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

# ---------- colores (sRGB → lineal) ----------
C = {k: srgb(v) for k, v in dict(
    bark='#a8703f', bark2='#7a4a2a', barkG='#9a8670', barkL='#b07a48',
    leaf='#5cc23f', leafL='#a6ea4c', leafD='#1f7a3c', arau='#3aa04c', arauL='#8ee070', arauD='#1b6a36',
    cip='#25936a', cipL='#6fd48e', cipD='#0f5a40', fern='#58c43a', fernL='#b5f05e', fernD='#24783a',
    nalca='#4fb43a', nalcaL='#9fe05a', stalk='#b5462e', berry='#6a2ca8',
    rock='#8d97ad', rockL='#c9d1e0', rockD='#56607a', moss='#6cc63c', mossD='#3a8f30',
    cut='#f2c784', cutD='#c98a4a', mush='#ff5a3c', mushL='#ffe6c4',
    path='#d2a585', pathD='#a9785a', pathL='#e6c9a8', step='#9fa3a8', stepL='#d8dade', print_='#9a6644', grass='#63c94a', grassL='#a8e85a', grassD='#2f9a44', hill='#3fae4e', hillD='#1f7a46',
    snow='#f7fbff', snowS='#bcd3f2', mrock='#7486a8', mrockD='#4f5f86', forest='#2f9a52',
    flowerY='#ffd23a', flowerW='#ffffff', flowerP='#ff6fae', cloud='#ffffff', cloudS='#c4dcf7',
    horse='#7fc94a', horseD='#3f8a3a').items()}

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
    for p in me.polygons: p.use_smooth = not name.startswith('cerro')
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
def bark_col(cA, cB):
    def f(p, n, i):
        a = math.atan2(p.y, p.x)
        st = .5 + .5 * math.sin(a * 7 + p.z * 1.3 + 3 * hsh(p * .5))
        return mix(C[cA], C[cB], st * .7) * (0.9 + 0.2 * sstep(0, 2, p.z) * 0 + .1)
    return f

def araucaria():
    parts = []; H = 12.0
    parts.append(tube(lambda t: (0.06 * math.sin(t * 3), 0.04 * math.cos(t * 2), t * H), lambda t, a: .5 * (1 - .5 * t) * (1 + .7 * math.exp(-t * 14)) * (1 + .05 * math.sin(a * 6)), 14, 9, bark_col('barkG', 'bark2'), cap1=False))
    def fol(p, n, i):
        g = mix(C['arauD'], C['arau'], sstep(-.6, .5, n.z)); return mix(g, C['arauL'], sstep(.55, 1, n.z) * .8 + .15 * hsh(p * 2))
    tiers = [(8.1, 6, 3.2, .0), (9.3, 6, 2.7, .5), (10.4, 5, 2.1, .2), (11.4, 4, 1.4, .7)]
    for (z0, nb, L, ph) in tiers:
        for k in range(nb):
            a = (k + ph) / nb * TAU + .3 * math.sin(k * 2.3 + z0)
            ca, sa = math.cos(a), math.sin(a)
            path = lambda t, ca=ca, sa=sa, z0=z0, L=L: (ca * L * t, sa * L * t, z0 - .55 * L * t * t + .95 * L * t ** 3 * .55)
            parts.append(tube(path, lambda t, a2, L=L: (.44 if L > 2 else .36) * (1 - .3 * t) * (1 + .07 * math.sin(a2 * 3 + t * 9)), 7, 7, fol, cap0=True, cap1=True))
    parts.append(blob((0, 0, H + .1), (.7, .7, .55), 2, fol, amp=.1, seed=3))
    return parts

def coihue():
    parts = []
    tr = tube(lambda t: (.35 * math.sin(t * 2.2) , .15 * math.sin(t * 1.3), t * 7.2), lambda t, a: .5 * (1 - .45 * t) * (1 + 1.0 * math.exp(-t * 10)) * (1 + .06 * math.sin(a * 5 + t * 4)), 12, 9, bark_col('bark', 'bark2'), cap1=False)
    parts.append(tr)
    for (a, L, z) in ((.6, 2.6, 5.2), (2.8, 2.3, 5.8), (4.6, 2.0, 6.3)):
        parts.append(tube(lambda t, a=a, L=L, z=z: (.3 + math.cos(a) * L * t, math.sin(a) * L * t, z + 1.6 * t), lambda t, a2: .22 * (1 - .6 * t), 6, 6, bark_col('bark', 'bark2')))
    def fol(p, n, i):
        g = mix(C['leafD'], C['leaf'], sstep(5.5, 9.0, p.z) * .6 + sstep(-.4, .6, n.z) * .5)
        return mix(g, C['leafL'], sstep(.6, 1, n.z) * .55 + .12 * hsh(p * .8, 2))
    rnd = random.Random(11)
    blobs = [((0.3, 0, 8.6), (2.6, 2.4, 1.5)), ((2.2, .4, 7.6), (2.0, 1.9, 1.3)), ((-1.6, .9, 7.8), (2.0, 2.0, 1.3)), ((.6, -1.9, 7.4), (1.9, 1.7, 1.2)),
             ((-.4, 1.8, 9.6), (1.7, 1.6, 1.1)), ((1.4, -.6, 9.9), (1.6, 1.5, 1.0)), ((-1.2, -1.2, 9.2), (1.5, 1.5, 1.0))]
    for k, (c, r) in enumerate(blobs):
        parts.append(blob(c, r, 2, fol, amp=.16, seed=k * 3 + 1, freq=1.1, flat=.55))
    return parts

def cipres():
    parts = [tube(lambda t: (0, 0, t * 3.0), lambda t, a: .32 * (1 - .3 * t) * (1 + .6 * math.exp(-t * 8)), 5, 8, bark_col('bark', 'bark2'), cap1=False)]
    def fol(p, n, i):
        g = mix(C['cipD'], C['cip'], sstep(-.5, .4, n.z) * .8 + sstep(2, 12, p.z) * .3)
        return mix(g, C['cipL'], sstep(.5, .95, n.z) * .6)
    tiers = [(1.6, 3.0, 2.8), (3.5, 2.6, 2.6), (5.2, 2.15, 2.4), (6.8, 1.7, 2.2), (8.3, 1.2, 2.0), (9.6, .7, 1.7)]
    for k, (z, R, h) in enumerate(tiers):
        prof = [(.15, z), (R * .98, z + .05), (R * 1.04, z + .22), (R * .82, z + .42), (R * .45, z + h * .6), (R * .12, z + h * .92), (0, z + h)]
        parts.append(lathe(prof, 14, fol, wob=.06, seed=k * 1.7))
    return parts

def helecho_arb():
    parts = []
    def trunk_col(p, n, i):
        ring = .5 + .5 * math.sin(p.z * 9); return mix(C['bark2'], C['barkL'], ring * .55)
    parts.append(tube(lambda t: (.12 * math.sin(t * 2), 0, t * 4.6), lambda t, a: .36 * (1 + .12 * math.sin(t * 60)) * (1 + .4 * math.exp(-t * 8)), 16, 8, trunk_col, cap1=True))
    def fc(p, n, i):
        g = mix(C['fernD'], C['fern'], sstep(-.3, .5, n.z)); return mix(g, C['fernL'], sstep(.6, 1, n.z) * .6 + .1 * hsh(p, 5))
    for k in range(11):
        a = k / 11 * TAU + .2 * math.sin(k * 3.1)
        parts.append(frond((0.12, 0, 4.55), a, 3.6 + .5 * math.sin(k * 1.7), .55, 1.6, 2.6 + .4 * math.cos(k), fc, segs=12))
    for k in range(3):  # brotes en espiral (báculos)
        a = k / 3 * TAU + .5
        parts.append(tube(lambda t, a=a: (.12 + math.cos(a) * (.25 + .35 * math.sin(t * 4.2)), math.sin(a) * (.25 + .35 * math.sin(t * 4.2)), 4.6 + .9 * math.sin(min(t, .6) * 2.6)), lambda t, a2: .09 * (1 - .5 * t), 8, 5, fc))
    return parts

# ======================= ARBUSTOS =======================
def nalca():
    parts = []
    def stalk_col(p, n, i): return mix(C['stalk'], C['nalca'], sstep(.5, 1.6, p.z) * .5)
    def leaf_col(p, n, i):
        a = math.atan2(p.y - leaf_col.c.y, p.x - leaf_col.c.x); rib = sstep(.75, 1, math.cos(a * 7)) * .55
        g = mix(C['fernD'], C['nalca'], sstep(-.4, .5, n.z)); return mix(g, C['nalcaL'], rib + .15 * sstep(.7, 1, n.z))
    for k, (a, L, h, R) in enumerate(((0.3, .5, 1.6, 1.15), (2.2, .7, 1.25, 1.0), (4.1, .6, 1.85, 1.25), (5.4, .9, 1.0, .85))):
        top = Vector((math.cos(a) * L, math.sin(a) * L, h))
        parts.append(tube(lambda t, top=top: (top.x * t * t, top.y * t * t, top.z * t), lambda t, a2: .09 * (1 - .3 * t), 6, 6, stalk_col))
        lc = Part(None, 'leaf'); rows = []
        tilt = Vector((math.cos(a), math.sin(a), 0)) * .35
        for j in range(5):
            r = (j + .2) / 4.2 * R; row = []
            for s in range(18):
                th = s / 18 * TAU; rr = r * (1 + .14 * math.sin(th * 7) * (j / 4))
                z = .06 * math.cos(th * 14) * (j / 4) + .18 * (j / 4) ** 2 * R
                q = Vector((math.cos(th) * rr, math.sin(th) * rr, z)); q.z += q.x * tilt.x + q.y * tilt.y
                row.append(lc.add_v(top + q))
            rows.append(row)
        ctr = lc.add_v(top + Vector((0, 0, -.05)))
        for s in range(18): lc.f.append((ctr, rows[0][s], rows[0][(s + 1) % 18]))
        for j in range(4):
            for s in range(18): lc.f.append((rows[j][s], rows[j + 1][s], rows[j + 1][(s + 1) % 18], rows[j][(s + 1) % 18]))
        # cara inferior (grosor)
        n0 = len(lc.v); under = [lc.add_v(v + Vector((0, 0, -.06))) for v in lc.v[:n0]]
        for f in list(lc.f): lc.f.append(tuple(under[i] for i in reversed(f)))
        for s in range(18): lc.f.append((rows[4][s], under[rows[4][s]], under[rows[4][(s + 1) % 18]], rows[4][(s + 1) % 18]))
        lcc = Vector(top)
        def lcol(p, n, i, c=lcc): leaf_col.c = c; return leaf_col(p, n, i)
        lc.col = lcol; parts.append(lc)
    return parts

def helechos():
    def fc(p, n, i):
        g = mix(C['fernD'], C['fern'], sstep(-.3, .5, n.z)); return mix(g, C['fernL'], sstep(.6, 1, n.z) * .6 + .12 * hsh(p * 2, 9))
    return [frond((0, 0, .05), k / 9 * TAU + .3 * math.sin(k * 2), 1.7 + .3 * math.sin(k * 2.7), .32, 1.5, 1.4, fc, segs=10) for k in range(9)]

def calafate():
    parts = []
    def fol(p, n, i):
        g = mix(C['leafD'], C['grassD'], .5); g = mix(g, C['leaf'], sstep(-.3, .7, n.z) * .7); return mix(g, C['leafL'], sstep(.75, 1, n.z) * .4)
    for k, (c, r) in enumerate((((0, 0, .8), (1.1, 1.0, .85)), ((.8, .3, .6), (.8, .8, .6)), ((-.7, .4, .6), (.8, .75, .6)), ((.1, -.7, .6), (.75, .7, .55)), ((0, .2, 1.4), (.7, .7, .5)))):
        parts.append(blob(c, r, 2, fol, amp=.15, seed=k + 20, freq=2, flat=.7))
    rnd = random.Random(4)
    def bc(p, n, i): return mix(C['berry'], srgb('#b06ae0'), sstep(.4, 1, n.z) * .6)
    for k in range(9):
        th = rnd.uniform(0, TAU); ph = rnd.uniform(.25, 1.2)
        q = Vector((math.cos(th) * math.cos(ph) * 1.05, math.sin(th) * math.cos(ph) * 1.0, .75 + math.sin(ph) * .85))
        parts.append(blob(q, .11, 0, bc, amp=0))
    return parts

def equiseto():
    parts = []
    def hc(p, n, i): return mix(C['horseD'], C['horse'], .5 + .5 * math.sin(p.z * 9))
    rnd = random.Random(8)
    for k in range(9):
        a = rnd.uniform(0, TAU); r = rnd.uniform(0, .45); h = rnd.uniform(1.4, 2.4); lean = rnd.uniform(.05, .25)
        parts.append(tube(lambda t, a=a, r=r, h=h, lean=lean: (math.cos(a) * (r + lean * t * h), math.sin(a) * (r + lean * t * h), t * h), lambda t, a2: .07 * (1 - .6 * t ** 3) * (1.15 if (t * 10) % 1 < .12 else 1), 10, 5, hc))
    return parts

# ======================= ROCAS / TRONCOS =======================
def rock_col(seed):
    def f(p, n, i):
        g = mix(C['rockD'], C['rock'], sstep(-.6, .4, n.z)); g = mix(g, C['rockL'], sstep(.45, 1, n.z) * .5 + .15 * hsh(p * 1.3, seed))
        m = sstep(.5, .75, n.z + .25 * hsh(p * 1.1, seed + 3))
        return mix(g, mix(C['mossD'], C['moss'], sstep(.7, 1, n.z)), m)
    return f
def roca(kind, seed):
    if kind == 0: return [blob((0, 0, .7), (1.25, 1.05, .95), 2, rock_col(seed), amp=.18, seed=seed, freq=1.1, flat=.6)]
    if kind == 1: return [blob((0, 0, .38), (1.5, 1.15, .5), 2, rock_col(seed), amp=.14, seed=seed, freq=1.3, flat=.7), blob((.25, .1, .95), (.9, .75, .38), 2, rock_col(seed + 1), amp=.16, seed=seed + 1, flat=.6)]
    return [blob((0, 0, 1.15), (.75, .65, 1.45), 2, rock_col(seed), amp=.16, seed=seed, freq=1.3, flat=.75)]

def log_parts(L=4.0, R=.45, mush=True, moss=.55):
    def bc(p, n, i):
        a = math.atan2(p.z - R, p.y); st = .5 + .5 * math.sin(a * 9 + p.x * .8 + 2 * hsh(p * .6))
        g = mix(C['bark'], C['bark2'], st * .65); m = sstep(moss, moss + .25, n.z + .2 * hsh(p * 1.4, 2))
        return mix(g, C['moss'], m)
    def cc(p, n, i):
        if abs(n.x) > .6:
            r = math.hypot(p.y, p.z - R) / R; return mix(C['cut'], C['cutD'], .5 + .5 * math.sin(r * 18)) if r < .86 else C['bark2']
        return bc(p, n, i)
    P = tube(lambda t: (-L / 2 + L * t, 0, R * (1 + .04 * math.sin(t * 6))), lambda t, a: R * (1 + .05 * math.sin(a * 6 + t * 5)), 12, 12, cc, cap0=True, cap1=True)
    parts = [P]
    if mush:
        def mc(p, n, i): return mix(C['mushL'], C['mush'], sstep(-.2, .4, n.z))
        for (x, a, s) in ((-.9, .9, .22), (-.6, 1.2, .16), (1.1, -1.0, .2)):
            y, z = math.sin(a) * R, R + math.cos(a) * R
            parts.append(lathe([(.05 * s / .2, 0), (.05 * s / .2, .18 * s / .2), (s, .2 * s / .2), (s * .8, .3 * s / .2), (0, .36 * s / .2)], 10, mc, c=(x, y * 1.02, z - .02)))
    return parts

def tocon(R=.65, H=1.1):
    def cc(p, n, i):
        if n.z > .8 and p.z > H * .9:
            r = math.hypot(p.x, p.y) / R; return mix(C['cut'], C['cutD'], .5 + .5 * math.sin(r * 16)) if r < .84 else C['bark2']
        a = math.atan2(p.y, p.x); st = .5 + .5 * math.sin(a * 8 + p.z * 2)
        return mix(mix(C['bark'], C['bark2'], st * .6), C['moss'], sstep(.6, .9, n.z) * .8)
    P = tube(lambda t: (0, 0, t * H), lambda t, a: R * (1 + .45 * math.exp(-t * 7) * (1 + .3 * math.sin(a * 5))) * (1 + .04 * math.sin(a * 7)), 9, 14, cc, cap1=True)
    # tapa plana
    return [P]


# ---- fósil real: montículo de arenisca con costillas de esqueleto y un amonite en espiral ----
def fosil():
    bone = lambda p, n, i: mix(srgb('#e9dcc0'), srgb('#fff7e0'), sstep(-.2, .9, n.z))
    boneD = lambda p, n, i: mix(srgb('#c9b78f'), srgb('#e9dcc0'), sstep(-.3, .8, n.z))
    def sand(p, n, i):
        g = mix(srgb('#a98c62'), srgb('#d9bf8c'), sstep(-.5, .8, n.z)); return mix(g, srgb('#8a6e49'), .3 * hsh(p * 1.7, 5))
    parts = [blob((0, 0, .38), (1.05, 1.0, .5), 2, sand, amp=.1, seed=21, freq=1.4, flat=.75)]
    for k in range(5):   # costillas en arco que salen del montículo
        y = -.62 + k * .31; hh = 1.0 - .12 * abs(k - 2); w = .78 - .08 * abs(k - 2)
        parts.append(tube(lambda t, y=y, hh=hh, w=w: (-w * math.cos(t * math.pi) , y, .3 + hh * math.sin(t * math.pi) ** .9), lambda t, a: .075 * (.55 + .45 * math.sin(t * math.pi) ** .5), 12, 7, bone))
    parts.append(tube(lambda t: (0, -.8 + 1.7 * t, .78 + .1 * math.sin(t * 8)), lambda t, a: .06, 12, 7, boneD))   # columna
    # amonite: espiral logarítmica con costillas, de pie en la cara frontal
    def spir(t):
        a = t * 3.3 * math.pi; r = .06 + .42 * (t ** 1.1) * 1.0
        return (-.15 + r * math.cos(a), .98, .78 + r * math.sin(a))
    def amc(p, n, i): return mix(srgb('#c79a5a'), srgb('#f2d9a0'), .5 + .5 * math.sin(i * 1.3))
    parts.append(tube(spir, lambda t, a: .04 + .13 * t * (1 + .12 * math.sin(a * 2)), 40, 8, amc, cap1=True))
    return parts

# ======================= PISTA EN LOOP =======================
TL = 24.0   # largo del tramo (m) — se repite sin costuras
PW = 5.4    # medio ancho de la pista (la pista del juego mide 10,8)
def ground_h(x, y):
    ax = abs(x); per = TAU / TL
    if ax < PW: return .035 * (1 - (ax / PW) ** 2)
    bank = sstep(PW, PW + .9, ax) * .32
    bump = (.22 * math.sin(y * per * 2 + x * .35) + .14 * math.sin(y * per * 3 - x * .21 + 1)) * sstep(PW + 1, PW + 5, ax)
    hill = sstep(20, 62, ax) * (7.5 + 3.5 * math.sin(y * per + ax * .06 + (0 if x > 0 else 2)) + 2 * math.sin(y * per * 2 - ax * .1))
    return bank + bump + hill

def pista(detail=True):
    P = Part(None); xs = []
    x = 0.0
    xs = sorted(set([round(v, 3) for v in
        [i * .45 for i in range(-12, 13)] + [s * (PW + d) for s in (-1, 1) for d in (.15, .35, .6, .9)] +
        [s * (PW + 1.3 + i * 1.0) for s in (-1, 1) for i in range(15)] + [s * (21 + i * 3.2) for s in (-1, 1) for i in range(19)]]))
    ny = int(TL / .8); grid = []
    for j in range(ny + 1):
        y = -TL / 2 + j * TL / ny; row = []
        for x in xs: row.append(P.add_v((x, y, ground_h(x, y))))
        grid.append(row)
    for j in range(ny):
        for i in range(len(xs) - 1): P.f.append((grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]))
    def gc(p, n, i):
        ax = abs(p.x); per = TAU / TL
        if ax < PW + .05:
            st = .5 + .5 * math.sin(p.x * 1.6 + 1.1 * math.sin(p.y * per * 3)) ; sp = hsh((p.x * 1.3, p.y * 1.3 + 0, 0), 4)
            lane = math.exp(-((ax - 2.4) ** 2) * 1.2) * .35 + math.exp(-(ax ** 2) * 1.2) * .35
            g = mix(C['path'], C['pathL'], .35 * st); g = mix(g, C['pathD'], lane * .55 + .25 * max(0, sp))
            return mix(g, C['pathD'], sstep(PW - .6, PW, ax) * .6)
        t = sstep(18, 50, ax)
        g = mix(C['grass'], C['grassL'], .45 + .45 * math.sin(p.y * per * 2 + p.x * .5) * (1 - t))
        g = mix(g, C['hill'], t); g = mix(g, C['hillD'], sstep(.6, .2, n.z) * .5)
        return mix(g, C['grassL'], sstep(.92, 1, n.z) * .25 * (1 - t))
    P.col = gc; parts = [P]
    if not detail: return parts
    # piedritas del borde (redondas, se repiten dentro del tramo)
    rnd = random.Random(3)
    for s in (-1, 1):
        y = -TL / 2 + .9
        while y < TL / 2 - .9:
            x = s * (PW + .25 + rnd.uniform(-.1, .2)); r = rnd.uniform(.22, .36)
            parts.append(blob((x, y, ground_h(x, y) + r * .25), (r * 1.3, r, r * .75), 1, rock_col(int(y * 10)), amp=.15, seed=int(y * 7 + s)))
            y += rnd.uniform(1.3, 2.2)
    # huellas de dinosaurio (3 dedos, hundidas) y piedritas planas sobre la pista
    def pc(p, n, i): return C['print_']
    for k in range(4):
        x = (-1.2 if k % 2 else 1.2) + rnd.uniform(-.3, .3); y = -TL / 2 + 3 + k * 5.2 + rnd.uniform(-.5, .5); rot = rnd.uniform(-.25, .25)
        for (dx, dy, L, w) in ((0, 0, .0, .55), (-.45, .7, .75, .17), (0, .9, .85, .18), (.45, .7, .75, .17)):
            fp = Part(pc); ca, sa = math.cos(rot), math.sin(rot)
            def T2(px, py): return (x + px * ca - py * sa, y + px * sa + py * ca)
            zz = ground_h(x, y) + .006
            if L == 0:
                zz = ground_h(x, y) + .006; ctr = fp.add_v(T2(0, 0) + (zz,)); ring = [fp.add_v(T2(math.cos(a / 10 * TAU) * w, math.sin(a / 10 * TAU) * w * .8) + (zz,)) for a in range(10)]
                for a in range(10): fp.f.append((ctr, ring[a], ring[(a + 1) % 10]))
            else:
                ang = math.atan2(dy, dx); ux, uy = math.cos(ang), math.sin(ang); vx, vy = -uy, ux; pts = []
                for t in range(7):
                    u = t / 6; ww = w * math.sin(math.pi * min(1, u * 1.15 + .05)); px0 = dx * .4 + ux * L * u; py0 = dy * .4 + uy * L * u
                    pts.append((fp.add_v(T2(px0 + vx * ww, py0 + vy * ww) + (zz,)), fp.add_v(T2(px0 - vx * ww, py0 - vy * ww) + (zz,))))
                for t in range(6): fp.f.append((pts[t][0], pts[t][1], pts[t + 1][1], pts[t + 1][0]))
            parts.append(fp)
    def stc(p, n, i): return mix(C['step'], C['stepL'], sstep(.3, 1, n.z) * .7)
    for k in range(16):
        x = rnd.uniform(-PW + .5, PW - .5); y = rnd.uniform(-TL / 2 + .5, TL / 2 - .5); r = rnd.uniform(.06, .14)
        parts.append(blob((x, y, ground_h(x, y)), (r * 1.4, r, r * .45), 1, stc, amp=.2, seed=k))
    # matas de pasto y flores de juguete
    def tc(p, n, i): return mix(C['grassD'], C['grassL'], sstep(0, .55, p.z - ground_h(p.x, p.y)))
    for k in range(44):
        s = rnd.choice((-1, 1)); x = s * rnd.uniform(PW + 1.0, 15); y = rnd.uniform(-TL / 2 + .6, TL / 2 - .6); z0 = ground_h(x, y)
        for b in range(3):
            a = rnd.uniform(0, TAU); h = rnd.uniform(.35, .6)
            parts.append(lathe([(.09, z0 - .02), (.05, z0 + h * .5), (0, z0 + h)], 4, tc, c=(x + math.cos(a) * .1, y + math.sin(a) * .1, 0)))
    for k in range(34):
        s = rnd.choice((-1, 1)); x = s * rnd.uniform(PW + 1.2, 15); y = rnd.uniform(-TL / 2 + .6, TL / 2 - .6); z0 = ground_h(x, y) + .12
        col = C[rnd.choice(('flowerY', 'flowerW', 'flowerP', 'flowerY'))]
        def fcol(p, n, i, col=col, z0=z0): return mix(C['flowerY'], col, sstep(0, .03, math.hypot(p.x - fcol.cx, p.y - fcol.cy) - .06)) if False else col
        fp = Part(lambda p, n, i, col=col: col)
        ctr = fp.add_v((x, y, z0 + .03)); ring = [fp.add_v((x + math.cos(a / 10 * TAU) * (.16 if a % 2 == 0 else .07), y + math.sin(a / 10 * TAU) * (.16 if a % 2 == 0 else .07), z0)) for a in range(10)]
        for a in range(10): fp.f.append((ctr, ring[a], ring[(a + 1) % 10]))
        parts.append(fp)
        parts.append(lathe([(.025, z0 - .14), (.02, z0)], 4, lambda p, n, i: C['grassD'], c=(x, y, 0)))
    return parts

# ======================= CORDILLERA Y NUBES =======================
def cerro(seed, R=60, H=55, peaks=3):
    P = Part(None); rnd = random.Random(seed); N = 32 if not FAST else 24; idx = {}
    pk = [(rnd.uniform(-.35, .35) * R, rnd.uniform(-.25, .25) * R, rnd.uniform(.6, 1.0) * H) for _ in range(peaks)]
    pk[0] = (0, 0, H)
    def h(x, y):
        v = 0
        for (px, py, ph) in pk:
            d = math.hypot(x - px, (y - py) * 1.3) / (R * .62); v = max(v, ph * max(0, 1 - d) ** 1.35)
        rid = abs(noise.noise(Vector((x * .045, y * .045, seed))))
        return v * (1 + .18 * rid) + 2.5 * noise.noise(Vector((x * .08, y * .08, seed + 2))) * min(1, v / 8)
    for j in range(N + 1):
        for i in range(N + 1):
            x = (i / N - .5) * 2 * R; y = (j / N - .5) * 2 * R * .7
            edge = sstep(1, .82, max(abs(i / N - .5) * 2, abs(j / N - .5) * 2))
            idx[i, j] = P.add_v((x, y, h(x, y) * edge - 3 * (1 - edge)))
    for j in range(N):
        for i in range(N): P.f.append((idx[i, j], idx[i + 1, j], idx[i + 1, j + 1], idx[i, j + 1]))
    def mc(p, n, i):
        sl = n.z; sn = sstep(H * .48, H * .6, p.z + 7 * noise.noise(Vector((p.x * .09, p.y * .09, 1)))) * sstep(.25, .55, sl)
        g = mix(C['forest'], C['hill'], sstep(.5, .9, sl) * .5) if p.z < H * .28 else mix(C['mrockD'], C['mrock'], sstep(.2, .8, sl))
        g = mix(g, mix(C['mrockD'], C['forest'], .5), sstep(H * .34, H * .22, p.z) * (1 - (1 if p.z < H * .22 else 0)))
        return mix(g, mix(C['snowS'], C['snow'], sstep(.3, .8, n.dot(SUN))), sn)
    P.col = mc; return [P]

def cerro_roca(seed, R=60, H=55, peaks=3):
    """Montaña de picos afilados y facetas planas como en la imagen de referencia: caras claras color arena,
    caras en sombra azul grisáceo, parches de musgo verde y bosque al pie."""
    rnd = random.Random(seed); N = 28 if not FAST else 18
    pk = [(0, 0, H)] + [(rnd.uniform(-.5, .5) * R, rnd.uniform(-.25, .25) * R, rnd.uniform(.55, .85) * H) for _ in range(peaks - 1)]
    def h(x, y):
        v = 0
        for (px, py, ph) in pk:
            d = math.hypot(x - px, (y - py) * 1.3) / (R * .58); v = max(v, ph * max(0, 1 - d) ** 1.18)
        rid = 1 - abs(noise.noise(Vector((x * .06, y * .06, seed))))
        j = noise.noise(Vector((x * .16, y * .16, seed + 4))) * 4.5 + noise.noise(Vector((x * .37, y * .37, seed + 9))) * 1.6
        return v * (.72 + .45 * rid * rid) + j * min(1, v / (H * .25))
    G = {}
    for j in range(N + 1):
        for i in range(N + 1):
            x = (i / N - .5) * 2 * R; y = (j / N - .5) * 2 * R * .7
            edge = sstep(1, .8, max(abs(i / N - .5) * 2, abs(j / N - .5) * 2))
            G[i, j] = Vector((x, y, h(x, y) * edge - 3 * (1 - edge)))
    def mc(p, n, i):
        lit = max(0.0, n.dot(SUN)); jit = .9 + .2 * hsh(p * .5, seed)
        sand = mix(srgb('#b69267'), srgb('#ffe9c2'), sstep(.15, .85, lit)) * jit
        slate = mix(srgb('#4d6190'), srgb('#93a6c9'), sstep(0, .5, lit))
        c = mix(slate, sand, sstep(.2, .5, lit))
        moss = sstep(.3, .6, n.z) * sstep(H * .12, H * .22, p.z) * sstep(H * .85, H * .6, p.z) * sstep(.25, .5, hsh(p * .12, seed + 3))
        c = mix(c, mix(srgb('#4f9a3c'), srgb('#a6dc62'), lit), moss)
        forest = sstep(H * .22, H * .07, p.z + 4 * noise.noise(Vector((p.x * .1, p.y * .1, 2))))
        c = mix(c, mix(srgb('#2f7a3a'), srgb('#6bb84a'), lit), forest)
        return c
    P = Part(mc)
    def tri(a, b, c):
        k = len(P.v); P.v += [G[a].copy(), G[b].copy(), G[c].copy()]; P.f.append((k, k + 1, k + 2))
    for j in range(N):
        for i in range(N):
            a, b, c, d = (i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)
            if (i + j) % 2: tri(a, b, c); tri(a, c, d)
            else: tri(a, b, d); tri(b, c, d)
    return [P]

# ---- árboles como los de la imagen de referencia: pino por pisos y árbol de copa redonda con tronco ----
def pino():
    parts = [tube(lambda t: (0, 0, t * 13.0), lambda t, a: .38 * (1 - .6 * t) * (1 + .6 * math.exp(-t * 12)), 10, 8, bark_col('bark', 'bark2'), cap1=False)]
    def fol(p, n, i):
        g = mix(srgb('#1f6f35'), srgb('#46a844'), sstep(-.6, .5, n.z) * .8 + .2 * hsh(p * 1.4, 4))
        return mix(g, srgb('#8fe06a'), sstep(.55, 1, n.z) * .6)
    z0 = 3.4; k = 0
    while z0 < 12.2:
        r = 3.3 * (1 - (z0 - 3.4) / 10.5) + .55; hh = 2.7
        parts.append(lathe([(r, 0), (r * .8, hh * .28), (r * .45, hh * .62), (0, hh)], 10, fol, c=(0, 0, z0), wob=.12, seed=k)); z0 += 1.75; k += 1
    return parts

def arbol_copa():
    parts = [tube(lambda t: (.3 * math.sin(t * 2.4), .12 * math.sin(t * 1.5), t * 8.2), lambda t, a: .52 * (1 - .4 * t) * (1 + .9 * math.exp(-t * 9)) * (1 + .05 * math.sin(a * 5 + t * 4)), 12, 9, bark_col('bark', 'bark2'), cap1=False)]
    for (a, L, z) in ((.6, 2.4, 5.6), (2.9, 2.2, 6.2), (4.7, 2.0, 6.7)):
        parts.append(tube(lambda t, a=a, L=L, z=z: (.3 + math.cos(a) * L * t, math.sin(a) * L * t, z + 1.5 * t), lambda t, a2: .21 * (1 - .6 * t), 6, 6, bark_col('bark', 'bark2')))
    def fol(p, n, i):
        g = mix(srgb('#2a7f36'), srgb('#4fb343'), sstep(6.5, 11, p.z) * .7 + sstep(-.4, .6, n.z) * .4)
        return mix(g, srgb('#a8ec62'), sstep(.55, 1, n.z) * .65 + .1 * hsh(p * .9, 2))
    rnd = random.Random(21)
    for k in range(8):
        a = k / 8 * TAU + rnd.uniform(-.2, .2); r = 2.6 + rnd.uniform(-.3, .4)
        parts.append(blob((.3 + math.cos(a) * r, math.sin(a) * r, 8.6 + rnd.uniform(-.5, 1.2)), (2.0, 2.0, 1.7), 2, fol, amp=.12, seed=k + 5, freq=1.4))
    for k in range(3):
        parts.append(blob((.3 + rnd.uniform(-.8, .8), rnd.uniform(-.8, .8), 10.6 + k * .4), (2.4 - k * .5, 2.4 - k * .5, 1.8), 2, fol, amp=.1, seed=k + 30, freq=1.4))
    return parts

def nube(seed):
    rnd = random.Random(seed); parts = []
    def cc(p, n, i): return mix(srgb('#c4d3e6'), mix(srgb('#f1f6fc'), srgb('#ffffff'), sstep(.2, 1, n.z)), sstep(-.55, .35, n.z))
    n_ = 9
    for k in range(n_):
        u = k / (n_ - 1); x = (u - .5) * 11 + rnd.uniform(-.5, .5); r = 1.6 + 2.4 * math.sin(u * math.pi) ** .8 + rnd.uniform(-.3, .5)
        parts.append(blob((x, rnd.uniform(-1, 1), r * .5), (r, r * .85, r * .72), 2, cc, amp=.14, seed=seed + k * 3, freq=1.1, flat=.5))
    for k in range(4):   # bultos chicos arriba
        x = rnd.uniform(-3.5, 3.5); parts.append(blob((x, rnd.uniform(-.6, .6), 2.9 + rnd.uniform(0, 1.2)), (1.3, 1.2, 1.0), 2, cc, amp=.14, seed=seed + 50 + k, freq=1.2))
    return parts

# ======================= v2 (referencia del usuario, 13-dic): más detalle y texturas horneadas =======================
from mathutils import Matrix, Euler
def xform(P, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1)):
    M = Matrix.LocRotScale(Vector(loc), Euler(rot), Vector(scale))
    P.v = [M @ v for v in P.v]; return P

def box(c, size, col, bevel=.12, seg=2, uv=None):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts: v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
    bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bevel, segments=seg, affect='EDGES', profile=.5)
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
    P = Part(col, uv=uv); P.v = [v.co + Vector(c) for v in bm.verts]; P.f = [tuple(v.index for v in f.verts) for f in bm.faces]; bm.free(); return P

WHITE = Vector((1, 1, 1))
def white(p, n, i): return WHITE

# ---- suelo con texturas: tierra (pista + orilla), pasto (costados y cerros) y detalles ----
def suelo_tierra():
    P = Part(white, uv=lambda p: ((p.x + 8) / 16, (p.y + TL / 2) / TL))
    xs = sorted(set([round(i * .4, 3) for i in range(-20, 21)] + [s * (PW + d) for s in (-1, 1) for d in (.2, .45, .7, 1.0)]))
    ny = int(TL / .8); g = []
    for j in range(ny + 1):
        y = -TL / 2 + j * TL / ny; g.append([P.add_v((x, y, ground_h(x, y))) for x in xs])
    for j in range(ny):
        for i in range(len(xs) - 1): P.f.append((g[j][i], g[j][i + 1], g[j + 1][i + 1], g[j + 1][i]))
    return [P]

def suelo_pasto(far=False):
    def col(p, n, i):
        t = sstep(18, 55, abs(p.x)); c = mix(WHITE, Vector((.72, .86, .74)), t)
        return mix(c, c * .78, sstep(.75, .35, n.z))
    parts = []
    for s in (-1, 1):
        P = Part(col, uv=lambda p: (p.x / 4, p.y / 4))
        xs = [8.0 + i * (1.0 if not far else 2.0) for i in range(int(13 / (1.0 if not far else 2.0)) + 1)] + [21 + i * 3.2 for i in range(19)]
        xs = [s * x for x in xs]; xs = sorted(xs)
        ny = int(TL / (1.0 if not far else 2.4)); g = []
        for j in range(ny + 1):
            y = -TL / 2 + j * TL / ny; g.append([P.add_v((x, y, ground_h(x, y))) for x in xs])
        for j in range(ny):
            for i in range(len(xs) - 1): P.f.append((g[j][i], g[j][i + 1], g[j + 1][i + 1], g[j + 1][i]))
        parts.append(P)
    return parts

def piedra_cafe(seed):
    def f(p, n, i):
        return mix(srgb('#8a6140'), srgb('#d1ab80'), sstep(-.2, .9, n.z) * .8 + .2 * hsh(p * 1.7, seed))
    return f

def suelo_deco():
    parts = []; rnd = random.Random(3)
    for s in (-1, 1):   # piedras del borde
        y = -TL / 2 + .9
        while y < TL / 2 - .9:
            x = s * (PW + .3 + rnd.uniform(-.1, .25)); r = rnd.uniform(.2, .34)
            parts.append(blob((x, y, ground_h(x, y) + r * .25), (r * 1.3, r, r * .7), 1, piedra_cafe(int(y * 10)), amp=.15, seed=int(y * 7 + s)))
            y += rnd.uniform(1.6, 2.6)
    def tc(p, n, i): return mix(C['grassD'], srgb('#b6f060'), sstep(0, .7, p.z - ground_h(p.x, p.y)))
    for k in range(46):   # matas de pasto alto, sobre todo en la orilla
        s = rnd.choice((-1, 1)); x = s * (PW + .6 + abs(rnd.gauss(0, 2.2))); y = rnd.uniform(-TL / 2 + .6, TL / 2 - .6); z0 = ground_h(x, y)
        for b in range(5):
            a = rnd.uniform(0, TAU); h = rnd.uniform(.4, .85); lx, ly = math.cos(a) * .16, math.sin(a) * .16
            P = lathe([(.07, -.02), (.04, h * .55), (0, h)], 4, tc, c=(0, 0, 0)); xform(P, (x + lx * .6, y + ly * .6, z0), (rnd.uniform(-.35, .35), rnd.uniform(-.35, .35), 0)); parts.append(P)
    def pc(p, n, i): return srgb('#a8825c')
    for k in range(3):    # huellas grandes de dinosaurio
        x = (-1.3 if k % 2 else 1.3) + rnd.uniform(-.3, .3); y = -TL / 2 + 4 + k * 7.5 + rnd.uniform(-.5, .5); rot = rnd.uniform(-.25, .25)
        zz = ground_h(x, y) + .006; ca, sa = math.cos(rot), math.sin(rot)
        def T2(px, py): return (x + px * ca - py * sa, y + px * sa + py * ca, zz)
        for (dx, dy, L, w) in ((0, 0, 0, .55), (-.45, .7, .75, .17), (0, .9, .85, .18), (.45, .7, .75, .17)):
            fp = Part(pc)
            if L == 0:
                ctr = fp.add_v(T2(0, 0)); ring = [fp.add_v(T2(math.cos(a / 12 * TAU) * w, math.sin(a / 12 * TAU) * w * .8)) for a in range(12)]
                for a in range(12): fp.f.append((ctr, ring[a], ring[(a + 1) % 12]))
            else:
                ang = math.atan2(dy, dx); ux, uy = math.cos(ang), math.sin(ang); vx, vy = -uy, ux; pts = []
                for t in range(7):
                    u = t / 6; ww = w * math.sin(math.pi * min(1, u * 1.15 + .05)); px0 = dx * .4 + ux * L * u; py0 = dy * .4 + uy * L * u
                    pts.append((fp.add_v(T2(px0 + vx * ww, py0 + vy * ww)), fp.add_v(T2(px0 - vx * ww, py0 - vy * ww))))
                for t in range(6): fp.f.append((pts[t][0], pts[t][1], pts[t + 1][1], pts[t + 1][0]))
            parts.append(fp)
    def stc(p, n, i): return mix(srgb('#9a9286'), srgb('#e2dccf'), sstep(.3, 1, n.z))
    for k in range(14):   # piedritas sueltas sobre la tierra
        x = rnd.uniform(-PW + .5, PW - .5); y = rnd.uniform(-TL / 2 + .5, TL / 2 - .5); r = rnd.uniform(.07, .15)
        parts.append(blob((x, y, ground_h(x, y)), (r * 1.4, r, r * .6), 1, stc, amp=.2, seed=k))
    return parts

# ---- flores grandes, hojas tropicales, hongos ----
def petal_flower(c, R, col, up=.55, n=5, seed=0):
    parts = []
    for k in range(n):
        a = k / n * TAU + seed
        P = blob((0, 0, 0), (R * .55, R * .3, R * .06), 1, lambda p, nn, i, col=col: mix(col * .7, col, sstep(-.2, .6, nn.z)), amp=.05, seed=k)
        xform(P, (0, 0, 0), (0, -up, 0)); xform(P, (math.cos(a) * R * .45, math.sin(a) * R * .45, 0), (0, 0, a)); xform(P, c); parts.append(P)
    parts.append(blob(c, R * .18, 1, lambda p, nn, i: srgb('#ffe066'), amp=0))
    parts.append(tube(lambda t, c=c: (c[0], c[1], c[2] + t * R * .45), lambda t, a: R * .04, 3, 4, lambda p, nn, i: srgb('#ffd02a')))
    return parts

def flores(seed, cols):
    rnd = random.Random(seed); parts = []
    def lc(p, n, i): return mix(srgb('#1f7a33'), srgb('#5ccf4a'), sstep(-.3, .7, n.z))
    for k in range(7):
        a = k / 7 * TAU + rnd.uniform(-.2, .2)
        parts.append(frond((0, 0, .05), a, rnd.uniform(.8, 1.1), .26, .55, .7, lc, segs=6, lobes=False))
    for k, col in enumerate(cols):
        a = k / len(cols) * TAU + .4; r = .35; h = rnd.uniform(.6, .95)
        top = (math.cos(a) * r, math.sin(a) * r, h)
        parts.append(tube(lambda t, top=top: (top[0] * t, top[1] * t, top[2] * t), lambda t, a2: .035, 4, 4, lc))
        parts += petal_flower(top, rnd.uniform(.32, .42), srgb(col), seed=k)
    return parts

def hojas_tropicales():
    parts = []; rnd = random.Random(21)
    def stalk(p, n, i): return srgb('#3b8a3a')
    for k in range(6):
        a = k / 6 * TAU + rnd.uniform(-.25, .25); L = rnd.uniform(.9, 1.3); R = rnd.uniform(.55, .75)
        top = Vector((math.cos(a) * L, math.sin(a) * L, rnd.uniform(.7, 1.1)))
        parts.append(tube(lambda t, top=top: (top.x * t, top.y * t, top.z * (1 - (1 - t) ** 2)), lambda t, a2: .04, 5, 4, stalk))
        lc = Part(None, 'leaf'); rows = []; segs = 16
        for j in range(5):
            r0 = (j + .25) / 4.25 * R; row = []
            for s2 in range(segs):
                th = s2 / segs * TAU; heart = 1 - .25 * max(0, math.cos(th)) ** 8
                rr = r0 * heart * (1.0 if (j < 3 or s2 % 4 != 0) else .72)   # cortes de la hoja
                q = Vector((math.cos(th) * rr * 1.25, math.sin(th) * rr, -.18 * (rr / R) ** 2 + .04 * math.cos(th * 2)))
                row.append(lc.add_v(q))
            rows.append(row)
        ctr = lc.add_v(Vector((0, 0, .02)))
        for s2 in range(segs): lc.f.append((ctr, rows[0][s2], rows[0][(s2 + 1) % segs]))
        for j in range(4):
            for s2 in range(segs): lc.f.append((rows[j][s2], rows[j + 1][s2], rows[j + 1][(s2 + 1) % segs], rows[j][(s2 + 1) % segs]))
        def lcol(p, n, i, R=R):
            return mix(srgb('#17703a'), srgb('#3fb453'), sstep(-.3, .6, n.z)) * (1 + .25 * sstep(.92, 1, abs(math.cos(math.atan2(p.y, p.x) * 6))))
        lc.col = lcol; xform(lc, (0, 0, 0), (0, .55, 0)); xform(lc, tuple(top), (0, 0, a)); parts.append(lc)
    return parts

SPOTS = [Vector((math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e))) for a, e in ((0, .5), (1.3, .9), (2.4, .4), (3.5, .75), (4.6, .45), (5.5, .95), (.7, 1.35), (2.9, 1.2), (4.2, 1.1), (6.0, .3))]
def hongo(R=.6, H=.8, c=(0, 0, 0), spots=True):
    parts = []
    def sc(p, n, i): return mix(srgb('#e9dcc2'), srgb('#fff5e2'), sstep(0, H, p.z - c[2]))
    parts.append(lathe([(R * .28, 0), (R * .22, H * .5), (R * .2, H), (0, H + .01)], 12, sc, c=c))
    cz = Vector(c) + Vector((0, 0, H * .95))
    def cc(p, n, i, cz=cz):
        d = (p - cz); d.normalize() if d.length > 1e-6 else None
        g = mix(srgb('#c4281e'), srgb('#ff4a30'), sstep(-.2, .8, n.z))
        if spots and any(d.dot(s2) > .96 for s2 in SPOTS): return srgb('#fff8ee')
        return g if n.z > -.2 else srgb('#f0dcc0')
    prof = [(R * .3, -.05)] + [(R * math.cos(t), R * .62 * math.sin(t)) for t in [i / 8 * math.pi / 2 for i in range(9)]]
    prof = [(R * .3, -.05), (R * .95, -.02)] + prof[1:]
    parts.append(lathe(prof, 22, cc, c=tuple(cz)))
    return parts

def hongos():
    return hongo(.65, .85) + hongo(.32, .45, (.75, .35, 0)) + hongo(.22, .3, (-.5, .55, 0))


# ---- moneda con cara de dinosaurio (relieve en las dos caras; eje del disco = eje y de Blender) ----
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
        for k in range(10):   # remaches
            ang = k * TAU / 10; parts.append(at(.79 * R * math.cos(ang) * -sx * -1, .79 * R * math.sin(ang), .028, .8, rimc))
        parts += [at(.05, -.14, .13, .45), at(.12, -.2, .07, .45),                      # cuerpo y cola
                  at(.04, -.04, .075), at(.02, .03, .07), at(0, .09, .065), at(-.03, .14, .065),   # cuello
                  at(-.08, .18, .09), at(-.17, .16, .06),                               # cabeza y hocico
                  at(-.1, .21, .02, .6, dark),                                           # ojo
                  at(.085, .0, .03, .6, spike), at(.07, .07, .03, .6, spike), at(.04, .13, .028, .6, spike), at(.13, -.13, .03, .6, spike), at(.17, -.19, .025, .6, spike)]
    for P in parts: xform(P, (0, 0, 0), (0, 0, 0), (1.6, 1.6, 1.6))
    return parts

# ---- tótem de piedra con cara de dinosaurio ----
def stone_col(seed, moss=.72):
    def f(p, n, i):
        g = mix(srgb('#9aa79a'), srgb('#d8dccd'), sstep(-.4, .8, n.z) * .6 + .2 * hsh(p * 1.5, seed))
        return mix(g, mix(srgb('#3f9a35'), srgb('#7fd04a'), sstep(.8, 1, n.z)), sstep(moss, moss + .15, n.z + .25 * hsh(p * 1.2, seed + 2)))
    return f
def totem():
    uvf = lambda p: (p.x / 2 + p.y / 2, p.z / 2)
    sc = stone_col(3); dark = lambda p, n, i: srgb('#2a3028'); parts = []
    parts.append(box((0, 0, .55), (1.5, 1.3, 1.1), sc, .15, 2, uvf))
    parts.append(box((0, 0, 1.55), (1.3, 1.15, 1.0), sc, .15, 2, uvf))
    parts.append(box((0, -.15, 2.45), (1.25, 1.35, .95), sc, .18, 2, uvf))   # cabeza
    parts.append(box((0, -.95, 2.25), (.9, .6, .55), sc, .14, 2, uvf))       # hocico
    parts.append(box((0, -.25, 2.98), (1.35, .55, .22), sc, .08, 1, uvf))    # ceja
    for sx in (-1, 1):
        e = blob((sx * .34, -.84, 2.62), (.17, .08, .14), 1, dark, amp=0); e.uv = uvf; parts.append(e)
        n_ = blob((sx * .18, -1.26, 2.36), (.07, .05, .05), 1, dark, amp=0); n_.uv = uvf; parts.append(n_)
        for k in range(3):
            t = lathe([(.06, 0), (0, -.14)], 4, lambda p, n, i: srgb('#f3eedc'), c=(sx * (.12 + k * .12), -1.2 + k * .07, 2.02)); t.uv = uvf; parts.append(t)
    for k in range(4):   # líneas talladas en el cuerpo
        parts.append(box((0, -.66, .35 + k * .45), (1.2, .06, .08), dark, .02, 1, uvf))
    return parts

# ---- arco de piedra con musgo y lianas (cruza la pista) ----
def arco():
    uvf = lambda p: (p.x / 3 + p.y / 3, p.z / 3); sc = stone_col(7, moss=.6); parts = []
    W = 7.6; H0 = 6.4; R = W
    for sx in (-1, 1):
        for k in range(5):
            w = 1.9 - k * .05
            parts.append(box((sx * W, 0, .65 + k * 1.28), (w, 1.9, 1.2), sc, .2, 2, uvf))
        parts.append(box((sx * W, 0, .18), (2.5, 2.5, .4), sc, .12, 1, uvf))
    nb = 13
    for k in range(nb):
        a = math.pi * (k + .5) / nb; cx = math.cos(a) * R; cz = H0 + math.sin(a) * R * .62
        P = box((0, 0, 0), (1.35 if k != nb // 2 else 1.7, 1.9, 1.15 if k != nb // 2 else 1.6), sc, .2, 2, uvf)
        tang = math.atan2(math.sin(a) * .62, math.cos(a)); xform(P, (cx, 0, cz), (0, -(a - math.pi / 2) * .9, 0)); parts.append(P)
    def vc(p, n, i): return mix(srgb('#2d7a2c'), srgb('#62c445'), .5 + .5 * math.sin(p.z * 3))
    rnd = random.Random(5)
    for k in range(9):   # lianas colgando
        a = math.pi * rnd.uniform(.12, .88); x0 = math.cos(a) * R; z0 = H0 + math.sin(a) * R * .62 - .6; L = rnd.uniform(1.5, 3.4)
        parts.append(tube(lambda t, x0=x0, z0=z0, L=L: (x0 + .15 * math.sin(t * 5), -.7 + rnd.uniform(-.01, .01) * 0, z0 - L * t), lambda t, a2: .06, 7, 4, vc))
        for j in range(3):
            parts.append(blob((x0 + .15 * math.sin(j * 1.7), -.75, z0 - L * (j + 1) / 3.5), (.16, .06, .1), 0, lambda p, n, i: srgb('#4cb83f'), amp=0))
    return parts

# ---- acantilado con cascada ----
def acantilado():
    """Pared de roca en bloques (mismo estilo que el arco y los tótems) con musgo arriba y una abertura al centro para la cascada."""
    uvf = lambda p: (p.x / 4 + p.y / 4, p.z / 4); sc = stone_col(11, moss=.6); rnd = random.Random(17); parts = []
    for i, x in enumerate((-8.2, -5.6, -3.2, 3.2, 5.6, 8.2)):
        hgt = (9.5, 12.5, 14.5, 14.0, 11.5, 8.5)[i]; z = 0
        while z < hgt - .5:
            hh = rnd.uniform(1.8, 2.8); w = rnd.uniform(2.4, 3.0) * (1 - z / hgt * .25)
            P = box((0, 0, 0), (w, rnd.uniform(3.4, 4.4), hh), sc, .3, 2, uvf)
            xform(P, (x + rnd.uniform(-.2, .2), rnd.uniform(-.2, .3), z + hh / 2), (0, rnd.uniform(-.06, .06), rnd.uniform(-.12, .12))); parts.append(P); z += hh * .92
    for (x, w, z0, hh) in ((0, 4.2, 12.6, 2.4), (0, 3.6, 14.4, 1.6)):   # dintel sobre la caída
        parts.append(box((x, .8, z0 + hh / 2), (w, 3.8, hh), sc, .3, 2, uvf))
    parts.append(box((0, 1.6, 6.5), (3.8, 2.2, 13), sc, .25, 1, uvf))   # fondo detrás del agua
    def lc(p, n, i): return mix(srgb('#2f8f3a'), srgb('#8ee052'), sstep(-.3, .8, n.z))
    for k in range(9):   # matas verdes arriba
        x = rnd.uniform(-9, 9); top = 14.8 if abs(x) < 4.5 else 13 - abs(x) * .4
        parts.append(blob((x, rnd.uniform(-1, 1.5), top + .2), (rnd.uniform(1.2, 2), rnd.uniform(1.2, 1.8), rnd.uniform(.7, 1.1)), 1, lc, amp=.2, seed=k + 70))
    return parts

def cascada_agua():
    P = Part(white, uv=lambda p: (p.x / 3, p.z / 6)); rows = []
    for j in range(13):
        t = j / 12; z = 13.0 * (1 - t) + .1; y = -1.2 - 1.0 * t * t - .6 * math.sin(t * math.pi) * (1 - t); row = []
        for i in range(5): x = (i / 4 - .5) * (2.8 + t * 1.2); row.append(P.add_v((x, y, z)))
        rows.append(row)
    for j in range(12):
        for i in range(4): P.f.append((rows[j][i], rows[j + 1][i], rows[j + 1][i + 1], rows[j][i + 1]))
    pool = Part(white, uv=lambda p: (p.x / 3, p.y / 3)); ctr = pool.add_v((0, -4.2, .18)); ring = [pool.add_v((math.cos(a / 20 * TAU) * 4.6, -4.2 + math.sin(a / 20 * TAU) * 2.6, .16)) for a in range(20)]
    for a in range(20): pool.f.append((ctr, ring[(a + 1) % 20], ring[a]))
    return [P, pool]

# ---- saurópodo de fondo ----
def sauropodo():
    def bc(p, n, i):
        g = mix(srgb('#5aa83a'), srgb('#9ed65a'), sstep(-.5, .6, n.z))
        stripe = sstep(.55, .8, math.sin(p.x * 1.6 + p.z * .4)) * sstep(.2, .6, n.z)
        return mix(mix(g, srgb('#e8f0b0'), sstep(-.3, -.8, n.z) * .6), srgb('#3c7a2a'), stripe * .6)
    parts = [blob((0, 0, 3.4), (3.3, 1.7, 1.75), 3, bc, amp=.05, seed=2)]
    parts.append(tube(lambda t: (2.6 + 2.2 * t, 0, 3.8 + 5.0 * math.sin(t * 1.4) ), lambda t, a: .95 * (1 - .62 * t), 12, 10, bc, cap1=False))
    parts.append(blob((5.1, 0, 8.75), (.85, .55, .5), 2, bc, amp=.04, seed=5))
    for sx, sy in ((1.6, .9), (1.6, -.9), (-1.7, .9), (-1.7, -.9)):
        parts.append(tube(lambda t, sx=sx, sy=sy: (sx, sy, 3.0 * (1 - t)), lambda t, a: .55 * (1 + .25 * t), 5, 9, bc, cap1=True))
    parts.append(tube(lambda t: (-2.8 - 5.0 * t, .4 * math.sin(t * 3), 3.4 - 2.4 * t + .8 * t * t), lambda t, a: 1.05 * (1 - .92 * t), 14, 9, bc))
    def ec(p, n, i): return srgb('#1b1b1b')
    for sy in (.42, -.42): parts.append(blob((5.5, sy, 8.95), .1, 1, ec, amp=0))
    return parts

# ---- mariposa y pajarito (se animan en el juego) ----
def mariposa(c1, c2):
    parts = []
    def wc(p, n, i, c1=c1, c2=c2): return mix(srgb(c2), srgb(c1), sstep(.05, .2, abs(p.x)))
    for sx in (-1, 1):
        P = Part(wc); a = P.add_v((0, 0, 0)); pts = [P.add_v((sx * math.cos(t) * r, math.sin(t) * r * .9, 0)) for t, r in ((-.9, .18), (-.3, .26), (.4, .3), (1.1, .22), (1.6, .1))]
        for k in range(4): P.f.append((a, pts[k], pts[k + 1]) if sx > 0 else (a, pts[k + 1], pts[k]))
        parts.append(P)
    parts.append(tube(lambda t: (0, -.12 + .26 * t, 0), lambda t, a: .025, 3, 4, lambda p, n, i: srgb('#2a1a10')))
    return parts
def pajaro():
    def bc(p, n, i): return mix(srgb('#2f6fd0'), srgb('#9fd0ff'), sstep(-.5, .6, n.z))
    parts = [blob((0, 0, 0), (.12, .28, .12), 1, bc, amp=0), blob((0, .28, .05), .09, 1, bc, amp=0),
             lathe([(.035, 0), (0, .09)], 4, lambda p, n, i: srgb('#ffb020'), c=(0, .37, .05))]
    parts[-1].v = [Vector((v.x, .37 + (v.z - .05), .05 + (v.y - .37) * 0)) for v in parts[-1].v]
    for sx in (-1, 1):
        P = Part(lambda p, n, i: srgb('#3b7fe0')); a = P.add_v((0, .08, .05)); b = P.add_v((0, -.1, .05)); c = P.add_v((sx * .42, -.08, .12)); d = P.add_v((sx * .3, .1, .1))
        P.f += [(a, b, c, d) if sx > 0 else (d, c, b, a)]; parts.append(P)
    return parts

# ---- árbol frondoso con lianas (como la referencia) ----
def arbol_frondoso():
    parts = []
    parts.append(tube(lambda t: (.25 * math.sin(t * 2), 0, t * 6.2), lambda t, a: .55 * (1 - .45 * t) * (1 + .8 * math.exp(-t * 10)) * (1 + .06 * math.sin(a * 5 + t * 4)), 12, 10, bark_col('bark', 'bark2'), cap1=False))
    for (a, L, z) in ((.4, 2.4, 4.6), (2.5, 2.2, 5.0), (4.4, 2.0, 5.4)):
        parts.append(tube(lambda t, a=a, L=L, z=z: (math.cos(a) * L * t, math.sin(a) * L * t, z + 1.8 * t), lambda t, a2: .24 * (1 - .6 * t), 6, 6, bark_col('bark', 'bark2')))
    def fol(p, n, i):
        g = mix(srgb('#1f8a3a'), srgb('#4fc244'), sstep(-.4, .5, n.z)); return mix(g, srgb('#a8ec5c'), sstep(.6, 1, n.z) * .6 + .1 * hsh(p * .9, 3))
    rnd = random.Random(31); cl = []
    for k in range(10):
        a = rnd.uniform(0, TAU); r = rnd.uniform(0, 2.4); c = (math.cos(a) * r, math.sin(a) * r, 7.2 + rnd.uniform(-.8, 1.6) - r * .25)
        rr = rnd.uniform(1.4, 2.1); cl.append((c, rr)); parts.append(blob(c, (rr, rr, rr * .72), 2, fol, amp=.14, seed=k + 40, freq=1.2, flat=.5))
    def vc(p, n, i): return mix(srgb('#2a7a2c'), srgb('#5cc243'), .5 + .5 * math.sin(p.z * 4))
    for k in range(8):
        c, rr = cl[k]; a = rnd.uniform(0, TAU); x0, y0 = c[0] + math.cos(a) * rr * .8, c[1] + math.sin(a) * rr * .8; L = rnd.uniform(1.8, 3.4)
        parts.append(tube(lambda t, x0=x0, y0=y0, z0=c[2] - rr * .3, L=L: (x0 + .12 * math.sin(t * 6), y0, z0 - L * t), lambda t, a2: .05, 6, 4, vc))
    return parts

def cerro2(seed, R=60, H=55, peaks=3):
    """Cerro redondeado con quebradas y crestas (no pirámide): bosque verde abajo, roca gris azulada arriba y nieve en la cumbre."""
    P = Part(None, uv=lambda p: (p.x / 14 + p.y / 14, p.z / 14)); rnd = random.Random(seed); N = 48 if not FAST else 28; idx = {}
    pk = [(rnd.uniform(-.38, .38) * R, rnd.uniform(-.2, .2) * R, rnd.uniform(.55, .9) * H) for _ in range(peaks)]; pk[0] = (0, 0, H)
    def h(x, y):
        v = 0
        for (px, py, ph) in pk:
            d = min(1, math.hypot(x - px, (y - py) * 1.25) / (R * .66)); t = 1 - d; v = max(v, ph * t * t * (3 - 2 * t) * (.55 + .45 * t))
        rid = 1 - abs(noise.noise(Vector((x * .05, y * .05, seed))))
        gul = noise.noise(Vector((math.atan2(y, x) * 3.2, seed + 5, 0)))
        return v * (.82 + .3 * rid * rid + .1 * gul) + 1.6 * noise.noise(Vector((x * .11, y * .11, seed + 2))) * min(1, v / 8)
    for j in range(N + 1):
        for i in range(N + 1):
            x = (i / N - .5) * 2 * R; y = (j / N - .5) * 2 * R * .7
            edge = sstep(1, .8, max(abs(i / N - .5) * 2, abs(j / N - .5) * 2))
            idx[i, j] = P.add_v((x, y, h(x, y) * edge - 3 * (1 - edge)))
    for j in range(N):
        for i in range(N): P.f.append((idx[i, j], idx[i + 1, j], idx[i + 1, j + 1], idx[i, j + 1]))
    def mc(p, n, i):
        nz = noise.noise(Vector((p.x * .07, p.y * .07, 3)))
        forest = sstep(H * .62, H * .42, p.z + 9 * nz) * sstep(.25, .55, n.z + .15)
        rock = mix(srgb('#7d8fa6'), srgb('#c3d0dc'), sstep(.2, .9, n.dot(SUN)))
        g = mix(rock, mix(srgb('#2f7d3a'), srgb('#79c94e'), sstep(.3, .95, n.dot(SUN))), forest)
        snow = sstep(H * .8, H * .9, p.z + 4 * nz) * sstep(.3, .6, n.z)
        return mix(g, mix(srgb('#dfe9f5'), srgb('#ffffff'), sstep(.3, .8, n.dot(SUN))), snow)
    P.col = mc; return [P]

# ======================= ARMADO =======================
def clear():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
    for m in list(bpy.data.meshes): bpy.data.meshes.remove(m)
clear()

ASSETS = [
    ('arbol_pino', pino, dict(dist=4.0), True), ('arbol_copa', arbol_copa, dict(dist=4.0), True),
    ('arbol_helecho', helecho_arb, dict(dist=2.5), True), ('arbol_coihue', coihue, dict(dist=4.0), True),
    ('arbusto_nalca', nalca, dict(dist=1.5), False), ('arbusto_helechos', helechos, dict(dist=1.2), False),
    ('arbusto_calafate', calafate, dict(dist=1.2), False), ('arbusto_equiseto', equiseto, dict(dist=1.0), False),
    ('roca_1', lambda: roca(0, 1), dict(dist=1.5), False), ('roca_2', lambda: roca(1, 5), dict(dist=1.5), False), ('roca_3', lambda: roca(2, 9), dict(dist=1.5), False),
    ('deco_tronco', lambda: log_parts(4.2, .48), dict(dist=1.5), False), ('deco_tocon', lambda: tocon(.7, 1.0), dict(dist=1.5), False),
    ('obst_tronco', lambda: log_parts(3.6, .5, mush=False, moss=.86), dict(dist=1.5), False), ('obst_roca', lambda: roca(0, 13), dict(dist=1.5), False), ('obst_tocon', fosil, dict(dist=1.5), False),
    ('pista_tierra', suelo_tierra, dict(dist=3.0, ground=False, rays=(8 if FAST else 24), mat='tierra'), False),
    ('pista_pasto', suelo_pasto, dict(dist=3.0, ground=False, rays=(8 if FAST else 20), mat='pasto'), False),
    ('pista_pasto_far', lambda: suelo_pasto(True), dict(dist=3.0, ground=False, rays=(8 if FAST else 16), mat='pasto'), False),
    ('pista_deco', suelo_deco, dict(dist=1.5, rays=(8 if FAST else 20)), False),
    ('cerro_1', lambda: cerro_roca(1, 60, 58, 3), dict(dist=25, ground=False, rays=(8 if FAST else 24), sunmin=.75), False),
    ('cerro_2', lambda: cerro_roca(2, 55, 46, 2), dict(dist=25, ground=False, rays=(8 if FAST else 24), sunmin=.75), False),
    ('cerro_3', lambda: cerro_roca(3, 70, 66, 4), dict(dist=25, ground=False, rays=(8 if FAST else 24), sunmin=.75), False),
    ('flores_1', lambda: flores(1, ('#ff5fa8', '#ff8a2a', '#ffd23a')), dict(dist=1.0), False),
    ('flores_2', lambda: flores(2, ('#ff3f6a', '#ffffff', '#c45cff')), dict(dist=1.0), False),
    ('hojas_tropicales', hojas_tropicales, dict(dist=1.5), False),
    ('hongos', hongos, dict(dist=1.2), False),
    ('totem', totem, dict(dist=2.0), False),
    ('moneda_dino', moneda, dict(dist=.3, ground=False, sunmin=1.0), False),
    ('nube_1', lambda: nube(1), dict(dist=3, ground=False, sunmin=.6), False), ('nube_2', lambda: nube(7), dict(dist=3, ground=False, sunmin=.6), False),
]
only = [a for a in sys.argv if a.startswith('--only=')]
if only: keep = only[0][7:].split(','); ASSETS = [a for a in ASSETS if a[0] in keep]

TEX = kit_texturas.all_textures(os.path.join(OUT, 'tex'), fast=FAST)
def tex_mat(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; bs = t.nodes.get('Principled BSDF')
    im = t.nodes.new('ShaderNodeTexImage'); im.image = TEX[name]; t.links.new(im.outputs['Color'], bs.inputs['Base Color']); bs.inputs['Roughness'].default_value = .7
    return m
MATS = {k: tex_mat(k) for k in TEX}
mat = bpy.data.materials.new('aysen2'); mat.use_nodes = True
nt = mat.node_tree; bsdf = nt.nodes.get('Principled BSDF'); vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'
nt.links.new(vc.outputs['Color'], bsdf.inputs['Base Color']); bsdf.inputs['Roughness'].default_value = .5
objs = []
for name, fn, kw, lod in ASSETS:
    t0 = time.time(); mk = kw.pop('mat', None); ob = to_object(name, fn()); bake(ob, **kw); ob.data.materials.append(MATS[mk] if mk else mat)
    tris = sum(len(p.vertices) - 2 for p in ob.data.polygons); objs.append(ob)
    print('%-18s %6d tris  %.1fs' % (name, tris, time.time() - t0), flush=True)
    if lod:   # versión lejana (más de 80 m) con menos triángulos, mismos colores horneados
        far = ob.copy(); far.data = ob.data.copy(); far.name = name + '_far'; bpy.context.scene.collection.objects.link(far)
        m = far.modifiers.new('dec', 'DECIMATE'); m.ratio = .22
        bpy.context.view_layer.objects.active = far; far.select_set(True)
        bpy.ops.object.modifier_apply(modifier='dec'); far.select_set(False)
        print('%-18s %6d tris' % (far.name, sum(len(p.vertices) - 2 for p in far.data.polygons)), flush=True)

# separa los objetos en una grilla para verlos en Blender (en el juego se usan por nombre, sin importar la posición)
for k, ob in enumerate([o for o in bpy.data.objects]):
    ob['dr_kit'] = 1
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'aysen2_kit.blend'))
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, 'aysen2_kit.glb'), export_format='GLB', export_apply=True, export_vertex_color='ACTIVE',
                          export_normals=True, export_texcoords=True, export_materials='EXPORT', export_image_format='JPEG', export_jpeg_quality=88, export_extras=False, export_yup=True)
print('ok', os.path.getsize(os.path.join(OUT, 'aysen2_kit.glb')))
