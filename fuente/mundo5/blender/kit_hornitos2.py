# Kit 3D "Hornitos 2.0" (Dino Run) — Mundo 4 (Humedal de Hornitos) rehecho entero en Blender, con identidad propia.
# Ciencia (Formación Hornitos, Campaniano ~75 Ma, Región de Atacama): calizas, margas, areniscas, conglomerados, caliche y tobas
# (ceniza volcánica); allí se halló Arackar licanantay, un titanosaurio. De ahí salen:
#   camino de caliche claro, paredes en capas crema/blanco/ocre (caliza, marga, toba), una laguna baja a la izquierda
#   con un Arackar, bloques de caliza, toba gris rosada y un volcán lejano con ceniza (sin lava ni nieve).
#   Plantas (juncos, totoras, nenúfares, árboles de copa redonda): suposición, no hay fuente sobre la flora del lugar.
# Obstáculos: tronco caído (se salta), bloque de caliza con amonite, montículo de barro con juncos.
# Misma calidad que Aysén 2.0 / Toqui 2.0: formas redondeadas, luz horneada en colores de vértice (AO + sombra del sol)
# y texturas horneadas en Cycles. Nada de facetas ni conos apilados.
# Uso:  python kit_hornitos2.py <salida_dir> [--fast]   (bpy por pip)  → hornitos2_kit.glb + hornitos2_kit.blend
import time
import bpy, bmesh, math, random, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import tex_hornitos
from mathutils import Vector, Matrix, Euler, noise
from mathutils.bvhtree import BVHTree

OUT = sys.argv[-1] if len(sys.argv) > 1 and not sys.argv[-1].endswith('.py') and not sys.argv[-1].startswith('--') else '/tmp/m5'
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

BARK = lambda p, n, i: mix(srgb('#6e4c3a'), srgb('#9a7358'), .5 + .5 * math.sin(p.z * 9 + 2 * hsh(p * .8)))
def arbusto(seed):
    """Arbusto bajo de coníferas (como las cheirolepidiáceas): montículo verde oscuro."""
    rnd = random.Random(seed)
    def lc(p, n, i): return mix(srgb('#34603a'), srgb('#6a9a4c'), sstep(-.2, .9, n.z)) * (.9 + .2 * hsh(p * 2.2, seed))
    return [blob((rnd.uniform(-.5, .5), rnd.uniform(-.4, .4), .32), (rnd.uniform(.55, .85), rnd.uniform(.5, .8), rnd.uniform(.4, .6)), 1, lc, amp=.25, seed=seed + k, flat=.4) for k in range(4)]

# ======================= MONEDA (la misma moneda dorada con dino de cuello largo de Aysén 2.0) =======================
def moneda():
    R, T_ = .42, .2
    def gold(p, n, i):
        r = math.hypot(p.x, p.z) / R; ang = math.atan2(p.z, p.x)
        face = mix(srgb('#8a2fd8'), srgb('#c47bff'), sstep(-.3, .9, abs(n.y)))
        ring = mix(srgb('#5b1c9c'), srgb('#9a4be0'), sstep(-.3, .9, abs(n.y)))
        edge = mix(srgb('#3a0f78'), srgb('#6a2cb8'), .5 + .5 * math.sin(ang * 18))     # canto acanalado oscuro: separa la moneda del fondo
        c = mix(face, ring, sstep(.84, .9, r))
        return mix(c, edge, sstep(.55, .3, abs(n.y)) * sstep(.9, .96, r))
    def rimc(p, n, i): return srgb('#f1deff')
    def groove(p, n, i): return srgb('#41108a')
    def dino(p, n, i): return srgb('#ecd6ff')
    def spike(p, n, i): return srgb('#b98af0')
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

def vega():
    """Llanura del fondo que CONTINÚA la pista: el camino de caliche sigue derecho por el medio, la laguna sigue a la
    izquierda (+x) y la pradera llega plana hasta el pie de las paredes. Queda quieta al fondo (desde z 150 del juego),
    unos centímetros bajo los tramos para no pelear con ellos. Sin textura: a esa distancia basta el color de vértice."""
    P = Part(None); idx = {}
    xs = sorted(set([-300 + i * 12 for i in range(51)] + [s * d for s in (-1, 1) for d in (0, 2.5, 4.6, 5.4, 6.2, 8, 11, 13.5, 14.5, 16, 19, 22, 23.5, 24.5, 27, 30, 34, 40, 48)]))
    NY = 44; L = 140.0
    for j in range(NY + 1):
        for i, x in enumerate(xs):
            y = -L + j * 2 * L / NY; ax = abs(x)
            z = -.06 + sstep(40, 140, ax) * (1.0 + .6 * noise.noise(Vector((x * .02, y * .02, 4)))) + .25 * noise.noise(Vector((x * .05, y * .05, 7))) * sstep(7, 14, ax)
            if x > 0: z -= .35 * (1 - sstep(4.5, 7.5, abs(x - RX)))
            idx[i, j] = P.add_v((x, y, z))
    for j in range(NY):
        for i in range(len(xs) - 1): P.f.append((idx[i, j], idx[i + 1, j], idx[i + 1, j + 1], idx[i, j + 1]))
    def gc(p, n, i):
        ax = abs(p.x); nz = noise.noise(Vector((p.x * .06, p.y * .06, 9)))
        g = mix(srgb('#7fa64e'), srgb('#9cbf5c'), .5 + .5 * nz)
        g = mix(g, srgb('#d9cfa8'), sstep(.45, .6, noise.noise(Vector((p.x * .03, p.y * .03, 3)))) * .5)
        road = mix(srgb('#e3d3ac'), srgb('#d2bc90'), .5 + .5 * noise.noise(Vector((p.x * .3, p.y * .1, 5))))
        road = mix(road, srgb('#7a6142'), sstep(4.4, 5.0, ax) * .8)
        c = mix(road, g, sstep(5.0, 5.6, ax))
        if p.x > 0:
            d = abs(p.x - RX)
            c = mix(srgb('#2f8f86'), c, sstep(4.6, 5.6, d))
            c = mix(c, srgb('#cbbd98'), (1 - sstep(5.6, 7.0, d)) * sstep(4.6, 5.6, d))
        return c
    P.col = gc; return [P]

# ======================= v3 (calidad): formas redondeadas con textura, sin facetas ni conos apilados =======================
def uvs(parts, L):
    for P in parts:
        if not P.uv: P.uv = (lambda p, L=L: ((p.x + p.y * .6) / L, p.z / L))
    return parts

def copa(c, R, Hh, col, seed, segs=18, lobes=7, droop=.45, prof=None, wob=.1):
    """Copa redondeada y abultada: cúpula con borde festoneado que cae en lóbulos (no un cono liso)."""
    prof = prof or [(0, 1.0), (.36, .96), (.7, .8), (.93, .5), (1.0, .26), (.84, .02), (.5, -.1), (0, -.14)]
    P = Part(col); c = Vector(c); rows = []; rr = random.Random(seed)
    ph = rr.uniform(0, TAU)
    for (rf, zf) in prof:
        if rf == 0:
            rows.append(P.add_v(c + Vector((0, 0, zf * Hh)))); continue
        row = []
        for k in range(segs):
            a = k / segs * TAU
            lb = .5 + .5 * math.cos(lobes * a + ph)
            r = R * rf * (1 + .2 * (lb - .5) * rf + wob * noise.noise(Vector((math.cos(a) * 1.6 + seed, math.sin(a) * 1.6, rf * 2))))
            z = zf * Hh + .16 * Hh * noise.noise(Vector((math.cos(a) * 2 + seed, math.sin(a) * 2, zf * 3))) - droop * Hh * (rf ** 3) * (.35 + .65 * lb)
            row.append(P.add_v(c + Vector((math.cos(a) * r, math.sin(a) * r, z))))
        rows.append(row)
    for j in range(len(rows) - 1):
        A, B = rows[j], rows[j + 1]
        for k in range(segs):
            k2 = (k + 1) % segs
            if isinstance(A, int): P.f.append((A, B[k2], B[k]))
            elif isinstance(B, int): P.f.append((A[k], A[k2], B))
            else: P.f.append((A[k], A[k2], B[k2], B[k]))
    return P

def pino(H, tiers, R, seed):
    """Conífera frondosa estilo Aysén 2.0: tronco rojizo y pisos de copas gruesas, redondeadas y abultadas, verde vivo con puntas claras."""
    rnd = random.Random(seed); parts = [tube(lambda t: (0, 0, H * .66 * t), lambda t, a: .3 * (1 - .5 * t) * (1 + .7 * math.exp(-t * 10)), 8, 8, BARK, cap1=False)]
    for k in range(tiers):
        u = k / max(1, tiers - 1); z0 = H * (.2 + .56 * u); h = H * (.3 - .07 * u); r = R * (1 - .64 * u ** 1.1)
        def cc(p, n, i, z0=z0, h=h):
            t = max(0, min(1, (p.z - z0) / h)); lit = sstep(-.3, .9, n.z)
            g = mix(srgb('#1f8a3a'), srgb('#4fc244'), lit * .7 + t * .3)
            return mix(g, srgb('#a8ec5c'), sstep(.55, 1, n.z) * .55) * (.95 + .1 * hsh(p * 1.5, seed))
        parts.append(copa((rnd.uniform(-.1, .1), rnd.uniform(-.1, .1), z0), r, h, cc, seed + k, segs=16, lobes=rnd.choice((6, 7, 8)), droop=.55, wob=.13))
    def tc(p, n, i): return mix(srgb('#3aa043'), srgb('#a8ec5c'), sstep(-.2, .9, n.z))
    parts.append(copa((0, 0, H * .8), R * .3, H * .2, tc, seed + 9, segs=10, lobes=5, droop=.2))
    return parts

def araucaria(seed):
    """Árbol de copa de burbujas (como el de Aysén 2.0): tronco con ramas gruesas y racimo de copas redondas verde vivo."""
    rnd = random.Random(seed); H = 8.4
    parts = [tube(lambda t: (.3 * math.sin(t * 2.4), .12 * math.sin(t * 1.5), t * H), lambda t, a: .5 * (1 - .42 * t) * (1 + .9 * math.exp(-t * 9)) * (1 + .05 * math.sin(a * 5 + t * 4)), 14, 9, BARK, cap1=False)]
    ox = .3 * math.sin(2.4)
    for (a, L, z) in ((.6, 2.4, 5.8), (2.9, 2.2, 6.4), (4.7, 2.0, 6.9)):
        parts.append(tube(lambda t, a=a, L=L, z=z: (ox + math.cos(a) * L * t, math.sin(a) * L * t, z + 1.5 * t), lambda t, a2: .2 * (1 - .6 * t), 6, 6, BARK))
    def fol(p, n, i):
        g = mix(srgb('#2a8f3a'), srgb('#4fc244'), sstep(6.5, 11.5, p.z) * .7 + sstep(-.4, .6, n.z) * .4)
        return mix(g, srgb('#a8ec5c'), sstep(.55, 1, n.z) * .6 + .1 * hsh(p * .9, 2))
    for k in range(8):
        a = k / 8 * TAU + rnd.uniform(-.2, .2); r = 2.7 + rnd.uniform(-.3, .4)
        parts.append(blob((ox + math.cos(a) * r, math.sin(a) * r, 8.9 + rnd.uniform(-.5, 1.2)), (2.05, 2.05, 1.75), 1, fol, amp=.13, seed=k + 5, freq=1.4))
    for k in range(3):
        parts.append(blob((ox + rnd.uniform(-.8, .8), rnd.uniform(-.8, .8), 10.9 + k * .4), (2.5 - k * .5, 2.5 - k * .5, 1.85), 1, fol, amp=.1, seed=k + 30, freq=1.4))
    return parts

def volcan(seed=7, R=70, H=34):
    """Volcán lejano y bajo (arco volcánico del Jurásico): laderas suaves con quebradas de ceniza y cráter; sin lava ni nieve."""
    N = 40 if not FAST else 24; P = Part(None); idx = {}
    def h(x, y):
        r = math.hypot(x, y) / R
        if r >= 1: return 0.0
        ang = math.atan2(y, x); gul = noise.noise(Vector((ang * 5.0 + seed, r * 3, seed)))
        v = H * (1 - r) ** 1.3 * (1 + .12 * gul * sstep(.05, .5, r))
        return v - H * .2 * max(0, 1 - r / .12) + H * .015 * noise.noise(Vector((x * .09, y * .09, seed)))
    for j in range(N + 1):
        for i in range(N + 1):
            x = (i / N - .5) * 2 * R; y = (j / N - .5) * 2 * R
            idx[i, j] = P.add_v((x, y, h(x, y) - 2.0 * (1 if math.hypot(x, y) > R * .98 else 0)))
    for j in range(N):
        for i in range(N): P.f.append((idx[i, j], idx[i + 1, j], idx[i + 1, j + 1], idx[i, j + 1]))
    BAND = [srgb(c) for c in ('#7a6c62', '#8e8077', '#6b5f58', '#9a8d84', '#80736a')]
    def vc(p, n, i):
        lit = max(0.0, n.dot(SUN)); r = math.hypot(p.x, p.y) / R
        w = p.z + 1.4 * noise.noise(Vector((p.x * .05, p.y * .05, seed))); k = w / 3.0; f = k - math.floor(k); ki = int(math.floor(k))
        c = mix(BAND[ki % 5], BAND[(ki + 1) % 5], sstep(.85, .98, f)) * (.74 + .4 * sstep(0, .85, lit)) * (.93 + .14 * hsh(p * .2, seed))
        c = mix(c, srgb('#d6d0cc'), sstep(.34, .12, r) * .85)
        return mix(c, mix(srgb('#56743a'), srgb('#82a04c'), lit), sstep(6, 1.5, p.z))
    P.col = vc; return [P]


# ======================= SUELO EN LOOP (misma fórmula que gH() de hornitos2.js: mantener iguales) =======================
TL = 24.0   # largo del tramo (m) — se repite sin costuras
PW = 5.4    # medio ancho de la pista
RX = 19.0   # eje de la laguna: +x del juego = izquierda de la pantalla
def lago_cx(y):
    per = TAU / TL
    return RX + 1.6 * math.sin(per * y + .6) + .8 * math.sin(per * 2 * y + 2.0)
def lago_hw(y):
    per = TAU / TL
    return 5.0 + .9 * math.sin(per * 3 * y + 1.0)
def ground_h(x, y):
    ax = abs(x); per = TAU / TL
    if ax < PW: return .03 * (1 - (ax / PW) ** 2)
    bank = sstep(PW, PW + 1.2, ax) * .18
    und = (.3 * math.sin(y * per * 2 + x * .3) + .18 * math.sin(y * per * 3 - x * .17 + 1)) * sstep(PW + 1, PW + 6, ax)
    if x > 0:
        d = abs(x - lago_cx(y)) - lago_hw(y)
        und *= sstep(1.0, 5.0, d)
    s0 = 38 if x > 0 else 20
    far = sstep(s0, s0 + 42, ax) * .3 * (2.0 + 1.2 * math.sin(y * per + ax * .05 + (2 if x > 0 else 0)) + .6 * math.sin(y * per * 2 - ax * .09))
    h = bank + und + far
    if x > 0: h -= .6 * (1 - sstep(-.5, 2.5, d))
    return h
WATER_Z = -.14

def grid(xs, ny, uv, col):
    P = Part(col, uv=uv); g = []
    for j in range(ny + 1):
        y = -TL / 2 + j * TL / ny; g.append([P.add_v((x, y, ground_h(x, y))) for x in xs])
    for j in range(ny):
        for i in range(len(xs) - 1): P.f.append((g[j][i], g[j][i + 1], g[j + 1][i + 1], g[j + 1][i]))
    return P

def suelo_pista():
    """Camino de caliche (16 m de ancho, textura 'pista')."""
    xs = sorted(set([round(i * .4, 3) for i in range(-20, 21)] + [s * (PW + d) for s in (-1, 1) for d in (.2, .5, .9, 1.3)]))
    return [grid(xs, int(TL / .8), lambda p: ((p.x + 8) / 16, (p.y + TL / 2) / TL), white)]

def suelo_costado(far=False):
    """Pradera del humedal a los lados (textura 'suelo' de 8 m); lejos se enfría hacia verde azulado."""
    def col(p, n, i):
        t = sstep(22, 60, abs(p.x)); c = mix(WHITE, Vector((.86, .96, .98)), t)
        return mix(c, c * .8, sstep(.8, .4, n.z))
    parts = []; st = 1.0 if not far else 2.0
    for s in (-1, 1):
        n1 = 23 if s > 0 else 13
        xs = sorted(s * x for x in [7.9 + i * st for i in range(int(n1 / st) + 1)] + [n1 + 8 + i * 3.2 for i in range(17)])
        parts.append(grid(xs, int(TL / (1.0 if not far else 2.4)), lambda p: (p.x / 8, p.y / 8), col))
    return parts

def cinta(fr, zf, col, ny=32, extra=0.0):
    """Cinta que sigue la orilla de la laguna: fr = lista de (lado, metros desde la orilla); zf(x, y, d) da la altura."""
    P = Part(col); g = []
    for j in range(ny + 1):
        y = -TL / 2 + j * TL / ny; cx = lago_cx(y); hw = lago_hw(y); row = []
        for (s, d) in fr:
            x = cx + s * (hw + d) if s else cx + d
            row.append(P.add_v((x, y, zf(x, y, d))))
        g.append(row)
    for j in range(ny):
        for i in range(len(fr) - 1): P.f.append((g[j][i], g[j][i + 1], g[j + 1][i + 1], g[j + 1][i]))
    return P

def laguna():
    """Laguna baja: agua verde-turquesa, más clara en la orilla, con nenúfares redondos."""
    def wc(p, n, i):
        d = abs(p.x - lago_cx(p.y)) / lago_hw(p.y); t = sstep(.35, 1.0, d)
        return mix(srgb('#2f8f86'), srgb('#86c4b0'), t) * (.94 + .1 * hsh(Vector((p.x * .5, p.y * .5, 1))))
    fr = [(-1, .4), (-1, -.4), (-1, -1.6), (0, -1.2), (0, 0), (0, 1.2), (1, -1.6), (1, -.4), (1, .4)]
    parts = [cinta(fr, lambda x, y, d: WATER_Z, wc, 32)]
    rnd = random.Random(21)
    def lc(p, n, i): return mix(srgb('#3f8a3a'), srgb('#7fc152'), .5 + .5 * hsh(p * 2.0, 3))
    for k in range(9):   # nenúfares
        y = -TL / 2 + (k + rnd.uniform(.1, .9)) * TL / 9; s = rnd.choice((-1, 1)); x = lago_cx(y) + s * lago_hw(y) * rnd.uniform(.45, .8)
        for q in range(rnd.randint(1, 3)):
            r = rnd.uniform(.28, .5)
            parts.append(blob((x + rnd.uniform(-.6, .6), y + rnd.uniform(-.6, .6), WATER_Z + .02), (r, r, .02), 1, lc, amp=0))
        if rnd.random() < .5:
            def fl(p, n, i): return mix(srgb('#f3a8c4'), srgb('#fff3f7'), sstep(0, .2, p.z - WATER_Z))
            parts.append(blob((x, y, WATER_Z + .1), (.12, .12, .08), 1, fl, amp=.2, seed=k))
    return parts

def orilla():
    """Orilla de marga clara y arena húmeda alrededor de la laguna, que pasa a pasto hacia afuera."""
    def sc(p, n, i):
        d = abs(p.x - lago_cx(p.y)) - lago_hw(p.y); t = sstep(.4, 2.6, d)
        c = mix(srgb('#b9ab88'), srgb('#e6dcc0'), .5 + .5 * hsh(Vector((p.x * .4, p.y * .4, 2))))
        c = mix(srgb('#8f8466'), c, sstep(-.4, .5, d))
        return mix(c, srgb('#8db05a'), t * .6)
    fr = [(-1, 3.0), (-1, 2.0), (-1, 1.0), (-1, .3), (-1, -.7), (1, -.7), (1, .3), (1, 1.0), (1, 2.0), (1, 3.0)]
    def zf(x, y, d):
        if d < 0: return WATER_Z - .08
        return ground_h(x, y) + .05
    # la cinta de orilla cruza por debajo del agua entre los dos lados (fondo de arena)
    return [cinta(fr, zf, sc, 32)]

# ======================= JUNCOS, CALICHE, CHARCOS =======================
def junco(x, y, rnd, z0=None, n=9, h=(.8, 1.5), cat=2):
    """Mata de juncos: hojas finas y largas que se arquean hacia afuera y algunas espigas cafés (totora)."""
    z0 = ground_h(x, y) if z0 is None else z0; parts = []
    def jc(p, nn, i, z0=z0): return mix(srgb('#3f7a2e'), srgb('#a9d468'), sstep(0, 1.3, p.z - z0))
    for b in range(n):
        a = rnd.uniform(0, TAU); hh = rnd.uniform(*h); lean = rnd.uniform(.12, .45)
        ca, sa = math.cos(a), math.sin(a)
        P = tube(lambda t, ca=ca, sa=sa, hh=hh, lean=lean: (x + ca * (.05 + lean * t * t), y + sa * (.05 + lean * t * t), z0 + hh * t),
                 lambda t, a2: .035 * (1 - .85 * t), 5, 3, jc, cap1=False)
        parts.append(P)
    def tc(p, nn, i): return srgb('#6b4a2c')
    def sc(p, nn, i, z0=z0): return mix(srgb('#4f7f34'), srgb('#9cc65c'), sstep(0, 1.4, p.z - z0))
    for c in range(cat):
        a = rnd.uniform(0, TAU); hh = rnd.uniform(h[1] * .9, h[1] * 1.15); ox, oy = math.cos(a) * .08, math.sin(a) * .08
        parts.append(tube(lambda t, ox=ox, oy=oy, hh=hh: (x + ox * (1 + t), y + oy * (1 + t), z0 + hh * t), lambda t, a2: .018, 3, 3, sc, cap1=False))
        parts.append(lathe([(.0, hh - .02), (.055, hh + .02), (.065, hh + .14), (.05, hh + .24), (0, hh + .27)], 6, tc, c=(x + ox * 2, y + oy * 2, z0)))
    return parts

def caliza_col(seed, bright=1.0):
    """Caliza en capas: crema y blanco con vetas grises finas y una capa ocre de marga."""
    BAND = [srgb(c) for c in ('#f3ead4', '#e2d2ad', '#fbf7ec', '#d6b98c', '#ece2c8')]
    def f(p, n, i):
        w = p.z * 2.4 + 1.2 * hsh(p * .5, seed); k = int(math.floor(w)) % 5; fr = w - math.floor(w)
        c = BAND[k]; c = mix(c, c * .78, sstep(.0, .06, fr) * sstep(.16, .06, fr))
        return mix(c * .76, c * 1.06, sstep(-.4, .9, n.z)) * (.95 + .1 * hsh(p * 2.0, seed + 2)) * bright
    return f

def superblob(c, r, sub, col, e=.45, amp=.08, seed=0, freq=1.4, flat=None):
    """Bloque de esquinas redondeadas (superelipsoide): ni esfera ni caja con aristas."""
    P = blob((0, 0, 0), 1.0, sub, col, amp=0)
    c = Vector(c); r = Vector(r); off = Vector((seed * 7.3, seed * 3.1, seed * 5.7))
    for k, p in enumerate(P.v):
        q = Vector([math.copysign(abs(v) ** e, v) for v in p]); q = q / max(1e-4, q.length) * min(1.6, q.length)
        q *= 1 + amp * noise.noise(p * freq + off)
        q = Vector((q.x * r.x, q.y * r.y, q.z * r.z))
        if flat is not None and q.z < -flat * r.z: q.z = -flat * r.z + (q.z + flat * r.z) * .15
        P.v[k] = c + q
    return P

def charco(x, y, rx, ry, rnd):
    """Charquito de agua sobre el caliche (solo adorno, no hace nada)."""
    def wc(p, n, i):
        return mix(srgb('#5fae9f'), srgb('#a7d8c8'), sstep(.0, .02, p.z - (ground_h(x, y) + .02)))
    z = ground_h(x, y) + .02
    rim = blob((x, y, z - .008), (rx * 1.18, ry * 1.22, .018), 1, lambda p, n, i: srgb('#b89d72'), amp=.12, seed=int(x * 7))
    water = blob((x, y, z), (rx, ry, .012), 1, wc, amp=.1, seed=int(y * 3))
    return [rim, water]

def suelo_deco():
    """Detalles del tramo: charquitos y nódulos de caliche en la pista, hileras de juncos y piedras blancas en los bordes."""
    parts = []; rnd = random.Random(8)
    for k in range(3):
        x = rnd.choice((-1, 1)) * rnd.uniform(4.2, 4.7); y = -TL / 2 + (k + rnd.uniform(.2, .8)) * TL / 3
        parts += charco(x, y, rnd.uniform(.55, .8), rnd.uniform(.35, .5), rnd)
    for s in (-1, 1):
        for row, (x0, gap) in enumerate(((PW + .5, 3.0), (PW + 2.2, 3.8))):
            y = -TL / 2 + rnd.uniform(.3, 1.0)
            while y < TL / 2 - .5:
                x = s * (x0 + rnd.uniform(-.25, .25)); parts += junco(x, y, rnd, n=7 if row == 0 else 9, h=(.6, 1.1) if row == 0 else (.8, 1.4), cat=1 if row == 0 else 2)
                y += gap * rnd.uniform(.8, 1.2)
    for s in (-1, 1):     # bancos chicos de caliza blanca en el borde
        y = -TL / 2 + rnd.uniform(1.5, 5)
        while y < TL / 2 - 1.5:
            x = s * (PW + 1.2 + rnd.uniform(0, 1.6)); z0 = ground_h(x, y)
            for q in range(rnd.randint(1, 3)):
                r = rnd.uniform(.22, .42)
                parts.append(superblob((x + rnd.uniform(-.4, .4), y + rnd.uniform(-.4, .4), z0 + r * .35), (r * 1.4, r, r * .8), 2, caliza_col(q + int(y)), seed=q + int(y * 3), flat=.4))
            y += rnd.uniform(6, 9)
    for s in (-1, 1):     # hilera de piedras claras que marcan el borde de la pista
        y = -TL / 2 + .5
        while y < TL / 2 - .3:
            x = s * (PW + .05 + rnd.uniform(-.1, .1)); r = rnd.uniform(.17, .27)
            parts.append(blob((x, y, ground_h(x, y) + r * .25), (r * 1.3, r, r * .75), 0, lambda p, n, i: mix(srgb('#b6a07a'), srgb('#f4ecd8'), sstep(-.2, .9, n.z)) * (.92 + .14 * hsh(p * 3, 2)), amp=.2, seed=int(y * 5)))
            y += rnd.uniform(.8, 1.3)
    def stc(seed): return lambda p, n, i: mix(srgb('#9a8466'), srgb('#e0d2b0'), sstep(-.2, .9, n.z) * .8 + .2 * hsh(p * 1.7, seed))
    for k in range(16):   # guijarros en la pista
        x = rnd.uniform(-PW + .4, PW - .4); y = rnd.uniform(-TL / 2 + .4, TL / 2 - .4); r = rnd.uniform(.05, .11)
        parts.append(blob((x, y, ground_h(x, y)), (r * 1.4, r, r * .55), 1, stc(k), amp=.2, seed=k))
    return parts

# ======================= ROCAS DE LA FORMACIÓN HORNITOS =======================
def roca(kind, seed):
    if kind == 0:   # bloque de caliza
        return [superblob((0, 0, .65), (1.3, 1.0, .8), 3, caliza_col(seed), e=.5, seed=seed, flat=.6)]
    if kind == 1:   # dos bloques apilados
        return [superblob((0, 0, .38), (1.6, 1.15, .5), 3, caliza_col(seed), e=.45, seed=seed, flat=.6),
                superblob((.25, .1, .98), (.9, .72, .38), 2, caliza_col(seed + 1, 1.03), e=.45, seed=seed + 1, flat=.5)]
    if kind == 2:   # marga ocre redondeada
        def mc(p, n, i):
            c = mix(srgb('#b98a5a'), srgb('#dcb27c'), .5 + .5 * math.sin(p.z * 6 + 2 * hsh(p * .7, seed)))
            return mix(c * .78, c * 1.06, sstep(-.4, .9, n.z)) * (.94 + .12 * hsh(p * 2.0, seed + 2))
        return [blob((0, 0, .7), (1.05, .95, .95), 2, mc, amp=.16, seed=seed, freq=1.2, flat=.6), blob((.95, .25, .3), (.45, .4, .35), 1, mc, amp=.15, seed=seed + 2, flat=.6)]
    if kind == 3:   # laja blanca plana
        return [superblob((0, 0, .2), (1.8, 1.3, .28), 2, caliza_col(seed, 1.04), e=.4, seed=seed, flat=.7)]
    # toba volcánica: gris rosada y porosa
    def tc(p, n, i):
        c = mix(srgb('#a69394'), srgb('#d8c6c0'), sstep(-.3, .9, n.z) * .8 + .2 * hsh(p * 1.6, seed))
        return mix(c, srgb('#8a7476'), sstep(.6, .75, hsh(p * 3.4, seed + 5)) * .5)
    return [blob((0, 0, .75), (1.1, 1.0, 1.0), 2, tc, amp=.22, seed=seed, freq=1.5, flat=.55)]

# ======================= ARACKAR (titanosaurio de Atacama) =======================
def arackar(seed=3):
    """Arackar licanantay estilizado, de formas redondas: cuerpo de barril, cuello largo, cola larga y cuatro patas columna.
    Mira hacia -x (hacia la pista) y está metido en la laguna hasta los tobillos."""
    def sk(p, n, i):
        c = mix(srgb('#8a7a6a'), srgb('#c2ab8a'), sstep(-.6, .7, n.z))
        c = mix(c, srgb('#e1cfae'), sstep(-.2, -.8, n.z) * .7)                       # panza clara
        return mix(c, srgb('#6f6052'), sstep(.55, .75, hsh(p * .9, seed)) * .35) * (.95 + .08 * hsh(p * 2.4, seed + 1))
    parts = [blob((0, 0, 2.7), (2.6, 1.45, 1.4), 2, sk, amp=.05, seed=seed), blob((-1.3, 0, 2.95), (1.3, 1.2, 1.15), 2, sk, amp=.04, seed=seed + 5)]
    for (lx, ly) in ((-1.35, .62), (-1.35, -.62), (1.25, .68), (1.25, -.68)):
        parts.append(tube(lambda t, lx=lx, ly=ly: (lx + .08 * math.sin(t * 3), ly, 2.4 * (1 - t) - .1), lambda t, a: .42 * (1 + .2 * t), 6, 8, sk, cap1=True))
    NX = lambda t: -2.1 - 2.5 * t ** .9
    NZ = lambda t: 3.2 + 3.4 * math.sin(t * 1.35)
    parts.append(tube(lambda t: (NX(t), 0, NZ(t)), lambda t, a: .95 * (1 - .55 * t ** .7), 14, 10, sk, cap1=False))   # cuello grueso
    hx, hz = NX(1), NZ(1)
    parts.append(blob((hx - .3, 0, hz + .05), (.72, .45, .42), 2, sk, amp=.03, seed=seed + 2))
    def ey(p, n, i): return srgb('#1d1712')
    def ew(p, n, i): return srgb('#fffaf0')
    for s in (-1, 1):
        parts.append(blob((hx - .42, s * .38, hz + .2), (.13, .07, .13), 1, ew, amp=0))
        parts.append(blob((hx - .5, s * .43, hz + .21), (.07, .04, .08), 0, ey, amp=0))
    parts.append(tube(lambda t: (2.2 + 4.4 * t, .7 * math.sin(t * 2.2), 2.85 - 1.5 * t + .25 * math.sin(t * 3)), lambda t, a: 1.0 * (1 - .82 * t ** .9) + .05, 14, 10, sk, cap1=True))   # cola
    def wt(p, n, i): return mix(srgb('#9fd0c0'), srgb('#e8f6f0'), .5 + .5 * hsh(p * 3, 4))
    for (lx, ly) in ((-1.35, .62), (-1.35, -.62), (1.25, .68), (1.25, -.68)):   # ondas en el agua alrededor de cada pata
        parts.append(lathe([(.5, .0), (.64, .02), (.72, 0)], 12, wt, c=(lx, ly, .08)))
    return parts

# ======================= PAREDES EN CAPAS (caliza, marga y ceniza) =======================
def pared(seed, R, H, nk, N):
    """Meseta de paredes en capas, laderas suaves (sin facetas) y cima casi plana: franjas crema, blancas y ocre."""
    rnd = random.Random(seed); pk = [(0, 0, H)] + [(rnd.uniform(-.6, .6) * R, rnd.uniform(-.25, .25) * R, rnd.uniform(.65, .9) * H) for _ in range(nk - 1)]
    def h(x, y):
        v = 0
        for (px, py, ph) in pk:
            d = math.hypot(x - px, (y - py) * 1.25) / (R * .6); t = max(0, 1 - d); v = max(v, ph * sstep(0, .42, t) ** .8)
        ang = math.atan2(y, x); gul = noise.noise(Vector((ang * 3.4 + seed, math.hypot(x, y) * .03, seed * .5)))
        slope = min(1, v / (H * .25)) * (1 - sstep(.86, 1.0, v / H))
        v = v + H * .035 * math.sin(v / H * 18) * slope                              # escalones suaves de los estratos
        j = noise.noise(Vector((x * .09, y * .09, seed + 4))) * 2.0 * slope + noise.noise(Vector((x * .3, y * .3, seed + 9))) * .45 * slope
        return v * (1 + .08 * gul * slope) + j
    P = Part(None); idx = {}
    for j in range(N + 1):
        for i in range(N + 1):
            x = (i / N - .5) * 2 * R; y = (j / N - .5) * 2 * R * .7
            edge = sstep(1, .82, max(abs(i / N - .5) * 2, abs(j / N - .5) * 2)); z = h(x, y)
            idx[i, j] = P.add_v((x, y, z * edge - 3 * (1 - edge)))
    for j in range(N):
        for i in range(N): P.f.append((idx[i, j], idx[i + 1, j], idx[i + 1, j + 1], idx[i, j + 1]))
    BAND = [srgb(c) for c in ('#f2e6cc', '#cfa676', '#fbf6ea', '#e0c394', '#b88a60', '#efe3c6', '#d9b98a', '#c9b7b0')]
    def mc(p, n, i):
        lit = max(0.0, n.dot(SUN)); w = p.z + 1.4 * noise.noise(Vector((p.x * .035, p.y * .035, seed + 3))) + .5 * math.sin(p.x * .06 + seed)
        k = w / 3.0; f = k - math.floor(k); ki = int(math.floor(k)); c = mix(BAND[ki % 8], BAND[(ki + 1) % 8], sstep(.88, .98, f))
        c = mix(c, c * .8, sstep(.0, .05, f) * sstep(.14, .05, f))
        c = c * (.8 + .32 * sstep(0, .9, lit)) * (.95 + .1 * hsh(p * .25, seed))
        c = mix(c, mix(srgb('#a3a85e'), srgb('#cfc77e'), .5 + .5 * hsh(p * .22, seed + 2)) * (.82 + .3 * lit), sstep(.78, .93, n.z) * sstep(H * .45, H * .7, p.z) * .8)
        foot = sstep(9.5, 4.5, p.z + 2.2 * noise.noise(Vector((p.x * .08, p.y * .08, 2))))
        return mix(c, mix(srgb('#679a3e'), srgb('#9cc45a'), lit), foot)
    P.col = mc; return [P]

# ======================= OBSTÁCULOS =======================
def tronco():
    """Tronco caído (se salta): corteza café con surcos, musgo arriba, ramas cortadas y anillos claros en las puntas."""
    L, R = 3.6, .36
    def bk(p, n, i):
        r = math.hypot(p.y, p.z - R)
        if abs(p.x) > L / 2 - .02 and r < R * .92:          # cara del corte: anillos
            return mix(srgb('#c79a62'), srgb('#e9c993'), .5 + .5 * math.sin(r * 55)) * (.9 + .1 * sstep(R, 0, r))
        ang = math.atan2(p.z - R, p.y); c = mix(srgb('#5a3a24'), srgb('#8d6240'), .5 + .5 * math.sin(ang * 9 + 2.5 * hsh(p * 1.3, 2)))
        c = mix(c * .7, c * 1.08, sstep(-.6, .8, n.z))
        return mix(c, mix(srgb('#5e9a3a'), srgb('#9bcb58'), .5 + .5 * hsh(p * 3, 5)), sstep(.6, .9, n.z) * sstep(.45, .6, hsh(p * .9, 7)) * .9)
    parts = [tube(lambda t: (-L / 2 + L * t, .04 * math.sin(t * 5), R + .03 * math.sin(t * 3)), lambda t, a: R * (1 + .06 * math.sin(a * 9) + .05 * math.sin(t * 7)), 18, 18, bk, cap0=True, cap1=True)]
    for (x0, a, l) in ((-.6, .9, .55), (.8, -1.1, .45)):
        parts.append(tube(lambda t, x0=x0, a=a, l=l: (x0 + .1 * t, math.cos(a) * (R * .8 + l * t), R + math.sin(a) * (R * .8 + l * t) + .25 * t), lambda t, a2: .11 * (1 - .3 * t), 4, 7, bk, cap1=True))
    def mc(p, n, i): return mix(srgb('#4f8a34'), srgb('#9fd060'), sstep(-.2, .9, n.z))
    rr = random.Random(4)
    for k in range(5):
        parts.append(blob((rr.uniform(-1.4, 1.4), rr.uniform(-.1, .1), 2 * R - .04), (rr.uniform(.18, .3), rr.uniform(.14, .22), .07), 1, mc, amp=.25, seed=k))
    return parts

def bloque():
    """Bloque de caliza (se esquiva): esquinas redondeadas, capas blancas y crema, con un amonite incrustado y piedritas al pie."""
    parts = [superblob((0, 0, .85), (1.15, 1.0, 1.0), 3, caliza_col(17), e=.5, amp=.06, seed=17, flat=.75),
             superblob((.35, -.1, 1.82), (.55, .5, .22), 2, caliza_col(18, 1.05), e=.45, seed=18, flat=.6)]
    def am(p, n, i):
        a = math.atan2(p.z - .95, p.x - .2); r = math.hypot(p.x - .2, p.z - .95)
        return mix(srgb('#8b6a45'), srgb('#d8b88a'), .5 + .5 * math.sin(a * 10 + r * 40))
    parts.append(lathe([(.0, .0), (.3, .02), (.32, .07), (0, .1)], 18, am, c=(0, 0, 0)))
    xform(parts[-1], (.2, -1.02, .95), (math.pi / 2, 0, 0))
    rr = random.Random(6)
    for k in range(4):
        a = rr.uniform(0, TAU); r = rr.uniform(.12, .2)
        parts.append(superblob((math.cos(a) * 1.3, math.sin(a) * 1.15, r * .4), (r * 1.3, r, r * .8), 1, caliza_col(30 + k), e=.5, seed=30 + k, flat=.4))
    return parts

def monticulo():
    """Montículo de barro y marga con juncos y totoras encima (se esquiva)."""
    def mc(p, n, i):
        c = mix(srgb('#8e7656'), srgb('#cdb48a'), sstep(-.3, .9, n.z))
        return mix(c, srgb('#6e9a40'), sstep(.75, .95, n.z) * .45) * (.94 + .12 * hsh(p * 1.8, 9))
    parts = [blob((0, 0, .32), (1.05, .95, .62), 2, mc, amp=.12, seed=9, flat=.5)]
    rr = random.Random(12)
    for (x, y) in ((-.3, .1), (.35, -.15), (.05, .4), (.0, -.35)):
        parts += junco(x, y, rr, z0=.72, n=7, h=(.7, 1.25), cat=1)
    return parts

# ======================= ARMADO =======================
def clear():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
    for m in list(bpy.data.meshes): bpy.data.meshes.remove(m)
clear()

R_ = 8 if FAST else 24
ASSETS = [
    ('pista_caliche', suelo_pista, dict(dist=3.0, ground=False, rays=R_, mat='pista')),
    ('pista_costado', suelo_costado, dict(dist=3.0, ground=False, rays=R_, mat='suelo')),
    ('pista_costado_far', lambda: suelo_costado(True), dict(dist=3.0, ground=False, rays=(8 if FAST else 16), mat='suelo')),
    ('pista_deco', suelo_deco, dict(dist=1.2, rays=(8 if FAST else 20))),
    ('laguna', laguna, dict(dist=2.0, ground=False, rays=4, sunmin=1.0)),
    ('orilla', orilla, dict(dist=2.0, ground=False, rays=(4 if FAST else 8), sunmin=.8)),
    ('pared_1', lambda: pared(1, 60, 40, 3, 52), dict(dist=25, ground=False, rays=R_, sunmin=.75)),
    ('pared_2', lambda: pared(2, 52, 30, 2, 44), dict(dist=25, ground=False, rays=R_, sunmin=.75)),
    ('pared_3', lambda: pared(3, 72, 50, 3, 56), dict(dist=25, ground=False, rays=R_, sunmin=.75)),
    ('volcan', volcan, dict(dist=25, ground=False, rays=(8 if FAST else 16), sunmin=.75)),
    ('vega', vega, dict(dist=4, ground=False, rays=(6 if FAST else 12), sunmin=.8)),
    ('pino_1', lambda: pino(8.0, 4, 2.6, 1), dict(dist=2.5)),
    ('arbol_1', lambda: araucaria(3), dict(dist=3.0)), ('arbol_2', lambda: araucaria(8), dict(dist=3.0)),
    ('arbusto', lambda: arbusto(6), dict(dist=1.0)),
    ('junco', lambda: junco(0, 0, random.Random(2), z0=0, n=14, h=(.9, 1.7), cat=3), dict(dist=.8)),
    ('roca_1', lambda: roca(0, 1), dict(dist=1.5)), ('roca_2', lambda: roca(1, 5), dict(dist=1.5)),
    ('roca_3', lambda: roca(2, 9), dict(dist=1.5)), ('roca_laja', lambda: roca(3, 11), dict(dist=1.5)),
    ('roca_toba', lambda: roca(4, 13), dict(dist=1.5)),
    ('arackar', arackar, dict(dist=2.0)),
    ('obst_tronco', tronco, dict(dist=1.5)), ('obst_roca', bloque, dict(dist=1.5)), ('obst_tocon', monticulo, dict(dist=1.5)),
    ('moneda_dino', moneda, dict(dist=.3, ground=False, sunmin=1.0)),
]
only = [a for a in sys.argv if a.startswith('--only=')]
if only: keep = only[0][7:].split(','); ASSETS = [a for a in ASSETS if a[0] in keep]

TEX = tex_hornitos.all_textures(os.path.join(OUT, 'tex'), fast=FAST)
def tex_mat(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; bs = t.nodes.get('Principled BSDF')
    im = t.nodes.new('ShaderNodeTexImage'); im.image = TEX[name]; t.links.new(im.outputs['Color'], bs.inputs['Base Color']); bs.inputs['Roughness'].default_value = .8
    return m
MATS = {k: tex_mat(k) for k in TEX}
MATK = {n: 'roca_t' for n in ('pared_1', 'pared_2', 'pared_3', 'volcan', 'roca_1', 'roca_2', 'roca_3', 'roca_laja', 'roca_toba', 'obst_tronco', 'obst_roca', 'obst_tocon')}
MATK.update({n: 'follaje' for n in ('pino_1', 'arbol_1', 'arbol_2', 'arbusto', 'junco')})
UVL = {'vega': 8, 'pared_1': 18, 'pared_2': 18, 'pared_3': 18, 'volcan': 22, 'obst_tronco': 2.4, 'pino_1': 3.4, 'arbol_1': 3.4, 'arbol_2': 3.4}
mat = bpy.data.materials.new('hornitos2'); mat.use_nodes = True
nt = mat.node_tree; bsdf = nt.nodes.get('Principled BSDF'); vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'
nt.links.new(vc.outputs['Color'], bsdf.inputs['Base Color']); bsdf.inputs['Roughness'].default_value = .6
for name, fn, kw in ASSETS:
    t0 = time.time(); mk = kw.pop('mat', None) or MATK.get(name); parts = fn()
    if mk in ('roca_t', 'follaje', 'suelo'): uvs(parts, UVL.get(name, 3.0))
    ob = to_object(name, parts); bake(ob, **kw); ob.data.materials.append(MATS[mk] if mk else mat)
    print('%-18s %6d tris  %.1fs' % (name, sum(len(p.vertices) - 2 for p in ob.data.polygons), time.time() - t0), flush=True)
for ob in bpy.data.objects: ob['dr_kit'] = 1
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'hornitos2_kit.blend'))
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, 'hornitos2_kit.glb'), export_format='GLB', export_apply=True, export_vertex_color='ACTIVE',
                          export_normals=True, export_texcoords=True, export_materials='EXPORT', export_image_format='JPEG', export_jpeg_quality=88, export_extras=False, export_yup=True)
print('ok', os.path.getsize(os.path.join(OUT, 'hornitos2_kit.glb')))
