# Kit 3D "Aysén 2.0 · Mundo de prueba" (Dino Run)
# Modela en Blender todo el mundo: árboles, arbustos, rocas, troncos, obstáculos, tramo de pista en loop,
# cordillera y nubes. Estilo juguete/plástico (formas redondas, colores vivos) con luz horneada en los
# colores de vértice (oclusión ambiental + sombra propia del sol + degradado cálido/frío). Sin texturas.
# Uso:  python kit_aysen2.py <salida_dir>   (bpy 5.0.1 por pip)   → aysen2_kit.glb + aysen2_kit.blend
import bpy, bmesh, math, random, sys, os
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
    def __init__(s, col, kind='solid'):
        s.v = []; s.f = []; s.col = col; s.kind = kind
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

def nube(seed):
    rnd = random.Random(seed); parts = []
    def cc(p, n, i): return mix(C['cloudS'], C['cloud'], sstep(-.5, .45, n.z))
    for k in range(6):
        x = (k / 5 - .5) * 9 + rnd.uniform(-.6, .6); r = 2.2 + 1.6 * math.sin(k / 5 * math.pi) + rnd.uniform(-.3, .3)
        parts.append(blob((x, rnd.uniform(-.8, .8), r * .4), (r, r * .9, r * .8), 1, cc, amp=.08, seed=seed + k, flat=.35))
    return parts

# ======================= ARMADO =======================
def clear():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
    for m in list(bpy.data.meshes): bpy.data.meshes.remove(m)
clear()

ASSETS = [
    ('arbol_araucaria', araucaria, dict(dist=4.0), True), ('arbol_coihue', coihue, dict(dist=4.0), True),
    ('arbol_cipres', cipres, dict(dist=3.0), True), ('arbol_helecho', helecho_arb, dict(dist=2.5), True),
    ('arbusto_nalca', nalca, dict(dist=1.5), False), ('arbusto_helechos', helechos, dict(dist=1.2), False),
    ('arbusto_calafate', calafate, dict(dist=1.2), False), ('arbusto_equiseto', equiseto, dict(dist=1.0), False),
    ('roca_1', lambda: roca(0, 1), dict(dist=1.5), False), ('roca_2', lambda: roca(1, 5), dict(dist=1.5), False), ('roca_3', lambda: roca(2, 9), dict(dist=1.5), False),
    ('deco_tronco', lambda: log_parts(4.2, .48), dict(dist=1.5), False), ('deco_tocon', lambda: tocon(.7, 1.0), dict(dist=1.5), False),
    ('obst_tronco', lambda: log_parts(3.6, .5, mush=False, moss=.86), dict(dist=1.5), False), ('obst_roca', lambda: roca(0, 13), dict(dist=1.5), False), ('obst_tocon', lambda: tocon(.62, 1.25), dict(dist=1.5), False),
    ('pista_tramo', pista, dict(dist=3.0, ground=False, rays=(8 if FAST else 24)), False),
    ('pista_tramo_far', lambda: pista(False), dict(dist=3.0, ground=False, rays=(8 if FAST else 24)), False),
    ('cerro_1', lambda: cerro(1, 60, 58, 3), dict(dist=25, ground=False, rays=(8 if FAST else 24), sunmin=.35), False),
    ('cerro_2', lambda: cerro(2, 55, 46, 2), dict(dist=25, ground=False, rays=(8 if FAST else 24), sunmin=.35), False),
    ('cerro_3', lambda: cerro(3, 70, 66, 4), dict(dist=25, ground=False, rays=(8 if FAST else 24), sunmin=.35), False),
    ('nube_1', lambda: nube(1), dict(dist=3, ground=False, sunmin=.6), False), ('nube_2', lambda: nube(7), dict(dist=3, ground=False, sunmin=.6), False),
]
only = [a for a in sys.argv if a.startswith('--only=')]
if only: keep = only[0][7:].split(','); ASSETS = [a for a in ASSETS if a[0] in keep]

import time
mat = bpy.data.materials.new('aysen2'); mat.use_nodes = True
nt = mat.node_tree; bsdf = nt.nodes.get('Principled BSDF'); vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'
nt.links.new(vc.outputs['Color'], bsdf.inputs['Base Color']); bsdf.inputs['Roughness'].default_value = .5
objs = []
for name, fn, kw, lod in ASSETS:
    t0 = time.time(); ob = to_object(name, fn()); bake(ob, **kw); ob.data.materials.append(mat)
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
                          export_normals=True, export_texcoords=False, export_materials='EXPORT', export_extras=False, export_yup=True)
print('ok', os.path.getsize(os.path.join(OUT, 'aysen2_kit.glb')))
