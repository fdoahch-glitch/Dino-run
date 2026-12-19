# Kit 3D "Magallanes 2.0" (Dino Run) — Mundo 5 (Llanura de Magallanes) rehecho entero en Blender, con identidad propia.
# Ciencia (Formación Dorotea, Campaniano–Maastrichtiano ~72-66 Ma, Región de Magallanes, cerca de Cerro Guido):
#   ambiente fluvial y de estuario, cerca del mar; areniscas y arcillas; allí se hallaron Stegouros elengassen
#   (anquilosaurio pequeño con la cola en forma de "macuahuitl") y Gonkoken nanoi (pariente temprano de los pico de pato).
#   De ahí salen: camino de arena de río con ondas y conchitas, un estuario ancho a la izquierda con Gonkoken en el agua,
#   Stegouros pastando en la pradera, areniscas redondeadas grises verdosas y amonites.
#   Plantas (Nothofagus/coigües, araucarias, helechos arborescentes, arbustos con frutos rojos): suposición razonable para
#   el sur de Sudamérica a fines del Cretácico; no hay fuente directa sobre la flora de la Formación Dorotea.
# Obstáculos: tronco de coigüe con musgo y hongos (se salta), canto de arenisca con amonite, tocón con helecho.
# Misma calidad que Aysén 2.0 / Toqui 2.0 / Hornitos 2.0: formas redondeadas, luz horneada en colores de vértice
# (AO + sombra del sol) y texturas horneadas en Cycles. Nada de facetas ni conos apilados.
# Uso:  python kit_magallanes2.py <salida_dir> [--fast]   (bpy por pip)  → magallanes2_kit.glb + magallanes2_kit.blend
import time
import bpy, bmesh, math, random, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import tex_magallanes
from mathutils import Vector, Matrix, Euler, noise
from mathutils.bvhtree import BVHTree

OUT = sys.argv[-1] if len(sys.argv) > 1 and not sys.argv[-1].endswith('.py') and not sys.argv[-1].startswith('--') else '/tmp/m6'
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

def grid(xs, ny, uv, col):
    P = Part(col, uv=uv); g = []
    for j in range(ny + 1):
        y = -TL / 2 + j * TL / ny; g.append([P.add_v((x, y, ground_h(x, y))) for x in xs])
    for j in range(ny):
        for i in range(len(xs) - 1): P.f.append((g[j][i], g[j][i + 1], g[j + 1][i + 1], g[j + 1][i]))
    return P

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

# ======================= SUELO EN LOOP (misma fórmula que gH() de magallanes2.js: mantener iguales) =======================
TL = 24.0   # largo del tramo (m) — se repite sin costuras
PW = 5.4    # medio ancho de la pista
RX = 20.5   # eje del estuario: +x del juego = izquierda de la pantalla
def lago_cx(y):
    per = TAU / TL
    return RX + 1.8 * math.sin(per * y + 1.1) + .7 * math.sin(per * 2 * y + .4)
def lago_hw(y):
    per = TAU / TL
    return 6.5 + 1.0 * math.sin(per * 2 * y + 2.0)
def ground_h(x, y):
    ax = abs(x); per = TAU / TL
    if ax < PW: return .03 * (1 - (ax / PW) ** 2)
    bank = sstep(PW, PW + 1.2, ax) * .2
    und = (.35 * math.sin(y * per * 2 + x * .27) + .2 * math.sin(y * per * 3 - x * .19 + 1)) * sstep(PW + 1, PW + 6, ax)
    if x > 0:
        d = abs(x - lago_cx(y)) - lago_hw(y)
        und *= sstep(1.0, 5.0, d)
    s0 = 40 if x > 0 else 18
    far = sstep(s0, s0 + 40, ax) * (2.4 + 1.4 * math.sin(y * per + ax * .05 + (2 if x > 0 else 0)) + .7 * math.sin(y * per * 2 - ax * .08))
    h = bank + und + far
    if x > 0: h -= .7 * (1 - sstep(-.5, 2.5, d))
    return h
WATER_Z = -.16

def suelo_pista():
    """Camino de arena de río (16 m de ancho, textura 'pista')."""
    xs = sorted(set([round(i * .4, 3) for i in range(-20, 21)] + [s * (PW + d) for s in (-1, 1) for d in (.2, .5, .9, 1.3)]))
    return [grid(xs, int(TL / .8), lambda p: ((p.x + 8) / 16, (p.y + TL / 2) / TL), white)]

def suelo_costado(far=False):
    """Pradera a los lados (textura 'suelo' de 8 m); lejos se enfría un poco."""
    def col(p, n, i):
        t = sstep(22, 60, abs(p.x)); c = mix(WHITE, Vector((.88, .96, 1.0)), t)
        return mix(c, c * .8, sstep(.8, .4, n.z))
    parts = []; st = 1.0 if not far else 2.0
    for s in (-1, 1):
        n1 = 24 if s > 0 else 13
        xs = sorted(s * x for x in [7.9 + i * st for i in range(int(n1 / st) + 1)] + [n1 + 8 + i * 3.2 for i in range(17)])
        parts.append(grid(xs, int(TL / (1.0 if not far else 2.4)), lambda p: (p.x / 8, p.y / 8), col))
    return parts

def estuario():
    """Estuario ancho y tranquilo: azul verdoso en el centro, claro sobre los bancos de arena, con reflejos suaves."""
    def wc(p, n, i):
        d = abs(p.x - lago_cx(p.y)) / lago_hw(p.y); t = sstep(.3, 1.0, d)
        c = mix(srgb('#2a7d98'), srgb('#8ccfd2'), t) * (.94 + .1 * hsh(Vector((p.x * .4, p.y * .4, 1))))
        return mix(c, srgb('#d9f2f2'), sstep(.6, .8, hsh(Vector((p.x * .9, p.y * .25, 7)))) * .35 * (1 - t))   # brillos
    fr = [(-1, .4), (-1, -.4), (-1, -1.8), (0, -2.4), (0, -1.0), (0, 0), (0, 1.0), (0, 2.4), (1, -1.8), (1, -.4), (1, .4)]
    parts = [cinta(fr, lambda x, y, d: WATER_Z, wc, 32)]
    rnd = random.Random(31)
    def bar(p, n, i): return mix(srgb('#b9a682'), srgb('#e2d4b0'), sstep(-.2, .9, n.z))
    for k in range(3):   # bancos de arena dentro del agua
        y = -TL / 2 + (k + rnd.uniform(.2, .8)) * TL / 3; s = rnd.choice((-1, 1)); x = lago_cx(y) + s * lago_hw(y) * rnd.uniform(.35, .6)
        parts.append(blob((x, y, WATER_Z - .02), (rnd.uniform(.9, 1.6), rnd.uniform(1.6, 2.6), .1), 1, bar, amp=.25, seed=k + 3))
    return parts

def orilla():
    """Orilla de arena húmeda y guijarros alrededor del estuario, que pasa a pradera hacia afuera."""
    def sc(p, n, i):
        d = abs(p.x - lago_cx(p.y)) - lago_hw(p.y); t = sstep(.4, 2.8, d)
        c = mix(srgb('#a89573'), srgb('#d8c8a4'), .5 + .5 * hsh(Vector((p.x * .4, p.y * .4, 2))))
        c = mix(srgb('#7d6c55'), c, sstep(-.4, .5, d))
        return mix(c, srgb('#6fa458'), t * .65)
    fr = [(-1, 3.0), (-1, 2.0), (-1, 1.0), (-1, .3), (-1, -.7), (1, -.7), (1, .3), (1, 1.0), (1, 2.0), (1, 3.0)]
    def zf(x, y, d):
        if d < 0: return WATER_Z - .08
        return ground_h(x, y) + .05
    parts = [cinta(fr, zf, sc, 32)]
    rnd = random.Random(44)
    for k in range(26):   # guijarros redondos en la orilla
        y = rnd.uniform(-TL / 2 + .3, TL / 2 - .3); s = rnd.choice((-1, 1)); d = rnd.uniform(-.2, 1.2); x = lago_cx(y) + s * (lago_hw(y) + d)
        r = rnd.uniform(.1, .26); z = max(WATER_Z, ground_h(x, y)) if d > 0 else WATER_Z
        parts.append(blob((x, y, z + r * .25), (r * 1.3, r, r * .7), 1, lambda p, n, i, k=k: mix(srgb('#5f6866'), srgb('#b9bfb8'), sstep(-.2, .9, n.z)) * (.9 + .15 * hsh(p * 3, k)), amp=.18, seed=k))
    return parts

# ======================= ROCAS (areniscas y lutitas de la Formación Dorotea) =======================
def arenisca_col(seed, moss=.7):
    """Arenisca gris verdosa (con glauconita), capas finas y musgo arriba."""
    def f(p, n, i):
        w = p.z * 2.0 + 1.0 * hsh(p * .5, seed); fr = w - math.floor(w)
        c = mix(srgb('#8f9488'), srgb('#c4c3b0'), .5 + .5 * hsh(p * .8, seed))
        c = mix(c, c * .82, sstep(.0, .06, fr) * sstep(.16, .06, fr))
        c = mix(c * .74, c * 1.06, sstep(-.4, .9, n.z)) * (.95 + .1 * hsh(p * 2.2, seed + 2))
        m = sstep(.55, .9, n.z) * sstep(.35, .55, hsh(p * .9, seed + 7) * .5 + .5) * moss
        return mix(c, mix(srgb('#4f8a34'), srgb('#93c95a'), .5 + .5 * hsh(p * 3, seed)), m)
    return f

def amonite(c, R, rot, seed=0):
    """Amonite en espiral (concha enrollada con costillas), de forma redonda."""
    def am(p, n, i, c=Vector(c)):
        q = p - c; a = math.atan2(q.z, q.x); r = q.length
        return mix(srgb('#8b6a45'), srgb('#f0d3a0'), .5 + .5 * math.sin(a * 14 + r / R * 30)) * mix(.8, 1.08, sstep(-.4, .9, n.z))
    P = lathe([(.0, .0), (R * .55, R * .05), (R * .95, R * .18), (R, R * .3), (R * .8, R * .42), (0, R * .45)], 20, am)
    xform(P, c, rot); return P

def roca(kind, seed):
    if kind == 0:   # canto de arenisca redondeado
        return [superblob((0, 0, .7), (1.25, 1.05, .85), 3, arenisca_col(seed), e=.6, amp=.1, seed=seed, flat=.6)]
    if kind == 1:   # dos cantos juntos
        return [superblob((0, 0, .5), (1.2, 1.0, .65), 3, arenisca_col(seed), e=.6, amp=.1, seed=seed, flat=.6),
                superblob((1.1, .3, .35), (.7, .6, .45), 2, arenisca_col(seed + 1), e=.6, seed=seed + 1, flat=.5)]
    if kind == 2:   # cantos rodados de río (grises y cafés, muy redondos)
        rr = random.Random(seed); P = []
        for k in range(4):
            r = rr.uniform(.3, .55); x, y = rr.uniform(-.8, .8), rr.uniform(-.6, .6)
            def rc(p, n, i, k=k): return mix(srgb(('#6c6a66', '#8a7a66', '#77807a', '#9b8e7c')[k]) * .8, srgb(('#bdb7ae', '#cdb89a', '#b8c2bb', '#e0d4bf')[k]), sstep(-.3, .9, n.z))
            P.append(blob((x, y, r * .6), (r * 1.3, r, r * .8), 2, rc, amp=.08, seed=seed + k, flat=.5))
        return P
    if kind == 3:   # laja plana con musgo
        return [superblob((0, 0, .22), (1.7, 1.3, .3), 2, arenisca_col(seed, 1.0), e=.5, seed=seed, flat=.7)]
    # roca con amonite grande a la vista (fósil típico de Magallanes)
    return [superblob((0, 0, .65), (1.2, 1.0, .8), 3, arenisca_col(seed, .5), e=.6, amp=.08, seed=seed, flat=.6), amonite((.15, .92, .75), .55, (-math.pi / 2, 0, 0), seed)]

# ======================= PLANTAS =======================
def coigue(seed, H=7.5):
    """Coigüe (Nothofagus): tronco gris con ramas abiertas y copa en pisos horizontales de nubes verdes redondeadas."""
    rnd = random.Random(seed)
    def bk(p, n, i): return mix(srgb('#5e5650'), srgb('#9a9088'), .5 + .5 * math.sin(p.z * 7 + 2 * hsh(p * .8, seed)))
    parts = [tube(lambda t: (.25 * math.sin(t * 2.2 + seed), .12 * math.sin(t * 1.4), t * H * .8), lambda t, a: .42 * (1 - .45 * t) * (1 + .8 * math.exp(-t * 9)), 12, 9, bk, cap1=False)]
    def fol(p, n, i, z0=0):
        g = mix(srgb('#2d7a3c'), srgb('#56b04a'), sstep(-.4, .7, n.z))
        return mix(g, srgb('#b2e470'), sstep(.6, 1, n.z) * .55) * (.94 + .12 * hsh(p * .9, seed))
    for k, (z, R, nb) in enumerate(((H * .5, 2.9, 5), (H * .72, 2.4, 4), (H * .92, 1.6, 3))):
        a0 = rnd.uniform(0, TAU)
        for b in range(nb):
            a = a0 + b * TAU / nb + rnd.uniform(-.3, .3); r = R * rnd.uniform(.45, .75)
            parts.append(tube(lambda t, a=a, r=r, z=z: (math.cos(a) * r * t, math.sin(a) * r * t, z - .9 + .9 * t), lambda t, a2: .14 * (1 - .5 * t), 4, 5, bk, cap1=True))
            parts.append(blob((math.cos(a) * r, math.sin(a) * r, z + .1), (R * .62, R * .62, R * .3), 1, fol, amp=.14, seed=seed * 10 + k * 5 + b, freq=1.3, flat=.3))
        parts.append(blob((0, 0, z + .25), (R * .55, R * .55, R * .3), 1, fol, amp=.12, seed=seed * 7 + k, freq=1.3, flat=.3))
    return parts

def araucaria_paraguas(seed, H=10.0):
    """Araucaria del Cretácico: tronco recto alto y copa en paraguas, abultada y redonda (sin capas de conos)."""
    rnd = random.Random(seed)
    def bk(p, n, i): return mix(srgb('#6e4c3a'), srgb('#a07a5c'), .5 + .5 * math.sin(p.z * 11 + 2 * hsh(p * .8, seed)))
    parts = [tube(lambda t: (.12 * math.sin(t * 2), 0, t * H * .86), lambda t, a: .38 * (1 - .4 * t) * (1 + .7 * math.exp(-t * 10)), 12, 8, bk, cap1=False)]
    def cc(p, n, i):
        g = mix(srgb('#1f7a3e'), srgb('#46a64a'), sstep(-.3, .8, n.z))
        return mix(g, srgb('#a6e06a'), sstep(.6, 1, n.z) * .5) * (.95 + .1 * hsh(p * 1.2, seed))
    parts.append(copa((0, 0, H * .78), 3.4, 2.2, cc, seed, segs=20, lobes=8, droop=.5, wob=.12))
    for k in range(6):
        a = k / 6 * TAU + rnd.uniform(-.2, .2)
        parts.append(blob((math.cos(a) * 2.3, math.sin(a) * 2.3, H * .78 + .2), (1.3, 1.3, .8), 1, cc, amp=.15, seed=seed + k, flat=.4))
    parts.append(blob((0, 0, H * .78 + 1.3), (1.9, 1.9, 1.0), 1, cc, amp=.12, seed=seed + 20))
    return parts

def helecho_arb(seed, H=3.6):
    """Helecho arborescente: tronco fibroso café y corona de frondas largas y arqueadas."""
    rnd = random.Random(seed)
    def bk(p, n, i): return mix(srgb('#4a3426'), srgb('#7a5a40'), .5 + .5 * math.sin(p.z * 20 + 3 * hsh(p * 2, seed)))
    parts = [tube(lambda t: (.15 * math.sin(t * 2), 0, t * H), lambda t, a: .26 * (1 + .25 * math.sin(a * 6 + t * 30) * .3) * (1 + .4 * math.exp(-t * 8)), 10, 8, bk, cap1=True)]
    def fc(p, n, i): return mix(srgb('#2f7c34'), srgb('#8fd05a'), sstep(H - .5, H + 1.2, p.z) * .6 + sstep(-.2, .9, n.z) * .4)
    for k in range(11):
        a = k / 11 * TAU + rnd.uniform(-.15, .15)
        parts.append(frond((.15 * math.sin(2), 0, H), a, rnd.uniform(2.2, 2.9), .42, 1.0, 2.2, fc, segs=12))
    return parts

def helecho(seed):
    """Helecho bajo: roseta de frondas verdes."""
    rnd = random.Random(seed)
    def fc(p, n, i): return mix(srgb('#357e36'), srgb('#9ad65e'), sstep(0, 1.0, p.z) * .6 + sstep(-.2, .9, n.z) * .4)
    return [frond((0, 0, .05), k / 9 * TAU + rnd.uniform(-.2, .2), rnd.uniform(.9, 1.3), .2, .7, .8, fc, segs=9) for k in range(9)]

def arbusto_bayas(seed):
    """Arbusto redondo de hojas oscuras con frutitos rojos brillantes (como un mañío/podocarpo)."""
    rnd = random.Random(seed)
    def lc(p, n, i): return mix(srgb('#2c5f34'), srgb('#64a24c'), sstep(-.2, .9, n.z)) * (.9 + .2 * hsh(p * 2.2, seed))
    parts = [blob((rnd.uniform(-.4, .4), rnd.uniform(-.3, .3), .45), (rnd.uniform(.6, .85), rnd.uniform(.55, .8), rnd.uniform(.45, .6)), 1, lc, amp=.22, seed=seed + k, flat=.4) for k in range(4)]
    def bc(p, n, i): return mix(srgb('#a3101a'), srgb('#ff5a4a'), sstep(-.2, .9, n.z))
    for k in range(14):
        a = rnd.uniform(0, TAU); z = rnd.uniform(.5, 1.0); r = .75 * math.sqrt(max(0, 1 - ((z - .45) / .6) ** 2)) + .05
        parts.append(blob((math.cos(a) * r, math.sin(a) * r, z), .075, 0, bc, amp=0))
    return parts

# ======================= DINOS DE LA FORMACIÓN DOROTEA =======================
def stegouros(seed=5):
    """Stegouros elengassen: anquilosaurio pequeño y bajo, lomo con placas redondas y cola terminada en una "hoja"
    ancha y plana de placas pareadas (el macuahuitl). Mira hacia -x (hacia la pista)."""
    def sk(p, n, i):
        c = mix(srgb('#6f6a3e'), srgb('#a89c5a'), sstep(-.6, .7, n.z))
        c = mix(c, srgb('#d8c896'), sstep(-.2, -.8, n.z) * .7)
        return mix(c, srgb('#4f4a2c'), sstep(.6, .78, hsh(p * 1.3, seed)) * .4) * (.95 + .08 * hsh(p * 3, seed + 1))
    def pl(p, n, i): return mix(srgb('#8a6a3c'), srgb('#e2c27e'), sstep(-.2, .9, n.z))
    parts = [blob((0, 0, .95), (1.3, .85, .62), 2, sk, amp=.04, seed=seed), blob((-1.3, 0, .92), (.5, .42, .36), 2, sk, amp=.03, seed=seed + 1)]
    for (lx, ly) in ((-.7, .5), (-.7, -.5), (.65, .55), (.65, -.55)):
        parts.append(tube(lambda t, lx=lx, ly=ly: (lx, ly, .7 * (1 - t) - .02), lambda t, a: .2 * (1 + .25 * t), 4, 7, sk, cap1=True))
    for k in range(9):   # placas redondas del lomo
        u = (k / 8 - .5) * 2.0; s = 1 if k % 2 else -1
        parts.append(blob((u, s * .32, 1.42 - .25 * u * u), (.2, .14, .12), 1, pl, amp=.05))
    parts.append(tube(lambda t: (1.2 + 1.5 * t, .15 * math.sin(t * 2), .9 - .35 * t), lambda t, a: .34 * (1 - .7 * t) + .04, 10, 8, sk, cap1=False))   # cola
    for k in range(7):   # el macuahuitl: hojas planas pareadas a los lados de la punta de la cola
        t = .5 + k * .08; x = 1.2 + 1.5 * t + .1; w = .32 * math.sin(math.pi * (k + 1) / 8) + .12
        for s in (-1, 1):
            parts.append(blob((x, s * (.1 + w * .8), .9 - .35 * t), (.12, w, .05), 1, pl, amp=.05))
    def ey(p, n, i): return srgb('#1d1712')
    for s in (-1, 1): parts.append(blob((-1.5, s * .24, .98), (.06, .04, .06), 0, ey, amp=0))
    return parts

def gonkoken(seed=8):
    """Gonkoken nanoi: herbívoro de pico ancho y plano (como un pato), cuerpo robusto, cola larga y gruesa.
    Mira hacia -x (hacia la pista), de pie en el agua del estuario."""
    def sk(p, n, i):
        c = mix(srgb('#4f6f6a'), srgb('#86a89a'), sstep(-.6, .7, n.z))
        c = mix(c, srgb('#e2dcc2'), sstep(-.2, -.8, n.z) * .7)
        st = .5 + .5 * math.sin(p.x * 3.2 + 1.5 * hsh(p * .5, seed))
        return mix(c, c * .72, sstep(.6, .9, st) * sstep(0, .6, n.z) * .6) * (.95 + .08 * hsh(p * 2.4, seed + 1))
    parts = [blob((0, 0, 2.2), (1.7, .95, 1.05), 2, sk, amp=.04, seed=seed), blob((.6, 0, 2.5), (.9, .8, .7), 2, sk, amp=.04, seed=seed + 3)]
    for s in (-1, 1):   # patas traseras gruesas y delanteras finas
        parts.append(tube(lambda t, s=s: (.55 - .1 * t, s * .55, 1.9 * (1 - t) - .1), lambda t, a: .42 * (1 - .35 * t), 6, 8, sk, cap1=True))
        parts.append(tube(lambda t, s=s: (-.9 - .15 * t, s * .42, 1.8 * (1 - t) - .1), lambda t, a: .2 * (1 - .2 * t), 6, 7, sk, cap1=True))
    NX = lambda t: -1.3 - .9 * t
    NZ = lambda t: 2.5 + .95 * math.sin(t * 1.5)
    parts.append(tube(lambda t: (NX(t), 0, NZ(t)), lambda t, a: .62 * (1 - .3 * t), 10, 9, sk, cap1=False))
    hx, hz = NX(1), NZ(1)
    parts.append(blob((hx - .3, 0, hz + .1), (.68, .42, .44), 2, sk, amp=.03, seed=seed + 2))
    def bill(p, n, i): return mix(srgb('#8a7a54'), srgb('#e6d29a'), sstep(-.3, .9, n.z))
    parts.append(blob((hx - 1.0, 0, hz - .02), (.48, .38, .15), 2, bill, amp=.02))   # pico ancho y plano
    def ey(p, n, i): return srgb('#1d1712')
    def ew(p, n, i): return srgb('#fffaf0')
    for s in (-1, 1):
        parts.append(blob((hx - .42, s * .36, hz + .26), (.12, .07, .12), 1, ew, amp=0))
        parts.append(blob((hx - .5, s * .41, hz + .27), (.065, .04, .075), 0, ey, amp=0))
    parts.append(tube(lambda t: (1.5 + 3.2 * t, .5 * math.sin(t * 2.0), 2.3 - .6 * t + .2 * math.sin(t * 3)), lambda t, a: .8 * (1 - .85 * t ** .9) + .05, 12, 9, sk, cap1=True))
    def wt(p, n, i): return mix(srgb('#a6dbe0'), srgb('#eef9fa'), .5 + .5 * hsh(p * 3, 4))
    for (lx, ly) in ((.5, .55), (.5, -.55), (-1.0, .42), (-1.0, -.42)):
        parts.append(lathe([(.4, .0), (.52, .02), (.6, 0)], 12, wt, c=(lx, ly, .1)))
    return parts

# ======================= FONDO: LOMAS, CERRO GUIDO Y CORDILLERA (redondos, sin facetas) =======================
def loma(seed, R, H, nk, N, mesa=False):
    """Lomas suaves y redondeadas: pradera verde con manchas de bosque oscuro y, en las partes empinadas,
    areniscas en capas gris-ocre (como los cerros de Cerro Guido). Con mesa=True la cima es plana."""
    rnd = random.Random(seed); pk = [(0, 0, H)] + [(rnd.uniform(-.6, .6) * R, rnd.uniform(-.25, .25) * R, rnd.uniform(.55, .85) * H) for _ in range(nk - 1)]
    def h(x, y):
        v = 0
        for (px, py, ph) in pk:
            d2 = ((x - px) ** 2 + ((y - py) * 1.25) ** 2) / (R * .5) ** 2
            v = max(v, ph * math.exp(-d2 * 1.6))
        if mesa: v = H * .92 * (1 - math.exp(-(v / (H * .55)) ** 2.2)) if v > 0 else 0
        return v + .9 * noise.noise(Vector((x * .06, y * .06, seed))) * min(1, v / 3)
    P = Part(None); idx = {}
    for j in range(N + 1):
        for i in range(N + 1):
            x = (i / N - .5) * 2 * R; y = (j / N - .5) * 2 * R * .7
            edge = sstep(1, .82, max(abs(i / N - .5) * 2, abs(j / N - .5) * 2)); z = h(x, y)
            idx[i, j] = P.add_v((x, y, z * edge - 3 * (1 - edge)))
    for j in range(N):
        for i in range(N): P.f.append((idx[i, j], idx[i + 1, j], idx[i + 1, j + 1], idx[i, j + 1]))
    BAND = [srgb(c) for c in ('#b8b09a', '#8f8a7a', '#cfc3a4', '#a39a84', '#7d7a70')]
    def mc(p, n, i):
        lit = max(0.0, n.dot(SUN)); steep = sstep(.86, .6, n.z)
        g = mix(srgb('#4f8c46'), srgb('#8cc266'), sstep(0, .9, lit)) * (.93 + .14 * hsh(p * .2, seed))
        fo = sstep(.15, .4, noise.noise(Vector((p.x * .05, p.y * .05, seed + 5)))) * sstep(H * .75, H * .3, p.z)
        g = mix(g, mix(srgb('#1f5a33'), srgb('#3f7f45'), lit), fo * .85)                       # manchas de bosque
        w = p.z + 1.2 * noise.noise(Vector((p.x * .04, p.y * .04, seed + 3))); k = w / 2.6; f = k - math.floor(k); ki = int(math.floor(k))
        rk = mix(BAND[ki % 5], BAND[(ki + 1) % 5], sstep(.86, .98, f)) * (.78 + .34 * sstep(0, .9, lit))
        return mix(g, rk, steep * .9)
    P.col = mc; return [P]

def cordillera(seed=4, W=420, H=60, N=70):
    """Cordillera lejana azulada: cumbres redondas y suaves (los Andes empezaban a levantarse), sin picos de triángulo ni nieve."""
    rnd = random.Random(seed); pk = [(rnd.uniform(-.9, .9) * W / 2, rnd.uniform(-8, 8), rnd.uniform(.55, 1.0) * H, rnd.uniform(30, 55)) for _ in range(9)]
    P = Part(None); idx = {}; NY = 14
    for j in range(NY + 1):
        for i in range(N + 1):
            x = (i / N - .5) * W; y = (j / NY - .5) * 60
            v = 0
            for (px, py, ph, pr) in pk: v = max(v, ph * math.exp(-((x - px) ** 2 + ((y - py) * 1.6) ** 2) / pr ** 2))
            v += 1.6 * noise.noise(Vector((x * .03, y * .03, seed))) * min(1, v / 6)
            edge = sstep(1, .85, abs(j / NY - .5) * 2)
            idx[i, j] = P.add_v((x, y, v * edge - 4 * (1 - edge)))
    for j in range(NY):
        for i in range(N): P.f.append((idx[i, j], idx[i + 1, j], idx[i + 1, j + 1], idx[i, j + 1]))
    def cc(p, n, i):
        lit = max(0.0, n.dot(SUN))
        c = mix(srgb('#5d7f9a'), srgb('#a9c4d6'), sstep(0, .9, lit) * .7 + sstep(H * .3, H, p.z) * .3)
        return mix(c, srgb('#6f9a7a'), sstep(H * .25, 0, p.z) * .6)
    P.col = cc; return [P]

def vega():
    """Llanura verde al pie de las lomas (franja baja y ancha; queda quieta al fondo)."""
    P = Part(None); NX, NY = 96, 30; idx = {}
    for j in range(NY + 1):
        for i in range(NX + 1):
            x = (i / NX - .5) * 560; y = (j / NY) * 90 - 45
            z = 1.2 * math.sin(x * .03 + j) + .8 * noise.noise(Vector((x * .02, y * .03, 4))) - 1.5 * sstep(-30, -45, y) + 3.2 * sstep(-25, 45, y)
            idx[i, j] = P.add_v((x, y, z))
    for j in range(NY):
        for i in range(NX): P.f.append((idx[i, j], idx[i + 1, j], idx[i + 1, j + 1], idx[i, j + 1]))
    def gc(p, n, i):
        g = mix(srgb('#4f8a48'), srgb('#86b860'), .5 + .5 * noise.noise(Vector((p.x * .05, p.y * .08, 9))))
        return mix(g, srgb('#a9c0b2'), sstep(-35, 40, p.y) * .85)      # se pierde en la bruma azulada hacia el fondo: sin franja verde dura
    P.col = gc; return [P]

# ======================= DETALLES DEL TRAMO =======================
def suelo_deco():
    """Detalles del tramo: conchitas y guijarros en la pista, hileras de helechos y juncos y piedras en los bordes."""
    parts = []; rnd = random.Random(8)
    def fc(p, n, i): return mix(srgb('#357e36'), srgb('#9ad65e'), sstep(-.2, .9, n.z))
    for s in (-1, 1):
        y = -TL / 2 + rnd.uniform(.3, 1.0)
        while y < TL / 2 - .5:    # hilera de helechitos pegada al borde
            x = s * (PW + .6 + rnd.uniform(-.2, .3)); z0 = ground_h(x, y)
            for k in range(4):
                parts.append(frond((x, y, z0), k / 4 * TAU + rnd.uniform(-.3, .3), rnd.uniform(.45, .7), .13, .4, .45, fc, segs=5))
            y += rnd.uniform(2.4, 3.4)
        y = -TL / 2 + rnd.uniform(.5, 2)
        while y < TL / 2 - .5:    # juncos más afuera
            x = s * (PW + 2.3 + rnd.uniform(-.3, .5)); parts += junco(x, y, rnd, n=7, h=(.6, 1.1), cat=1)
            y += rnd.uniform(3.5, 5)
    for s in (-1, 1):     # hilera de cantos rodados grises que marcan el borde de la pista
        y = -TL / 2 + .5
        while y < TL / 2 - .3:
            x = s * (PW + .05 + rnd.uniform(-.1, .1)); r = rnd.uniform(.16, .26)
            parts.append(blob((x, y, ground_h(x, y) + r * .25), (r * 1.3, r, r * .75), 1, lambda p, n, i: mix(srgb('#6d706a'), srgb('#d2d0c4'), sstep(-.2, .9, n.z)) * (.92 + .14 * hsh(p * 3, 2)), amp=.15, seed=int(y * 5)))
            y += rnd.uniform(.8, 1.3)
    def shc(p, n, i): return mix(srgb('#d9c7a6'), srgb('#fff8ec'), sstep(-.2, .9, n.z))
    for k in range(10):   # conchas de almeja en la pista
        x = rnd.uniform(-PW + .5, PW - .5); y = rnd.uniform(-TL / 2 + .4, TL / 2 - .4); r = rnd.uniform(.08, .13)
        P = lathe([(0, 0), (r, r * .1), (r * .95, r * .3), (r * .5, r * .45), (0, r * .5)], 10, shc, c=(x, y, ground_h(x, y) - .01), wob=.12, seed=k)
        parts.append(P)
    def stc(seed): return lambda p, n, i: mix(srgb('#55534e'), srgb('#a8a49a'), sstep(-.2, .9, n.z) * .8 + .2 * hsh(p * 1.7, seed))
    for k in range(14):   # guijarros en la pista
        x = rnd.uniform(-PW + .4, PW - .4); y = rnd.uniform(-TL / 2 + .4, TL / 2 - .4); r = rnd.uniform(.05, .11)
        parts.append(blob((x, y, ground_h(x, y)), (r * 1.4, r, r * .55), 1, stc(k), amp=.2, seed=k))
    return parts

# ======================= OBSTÁCULOS =======================
def tronco():
    """Tronco de coigüe caído (se salta): corteza gris con surcos, musgo arriba, hongos naranjas y anillos claros en las puntas."""
    L, R = 3.6, .38
    def bk(p, n, i):
        r = math.hypot(p.y, p.z - R)
        if abs(p.x) > L / 2 - .02 and r < R * .92:
            return mix(srgb('#c79a62'), srgb('#f0d49c'), .5 + .5 * math.sin(r * 55)) * (.9 + .1 * sstep(R, 0, r))
        ang = math.atan2(p.z - R, p.y); c = mix(srgb('#5b534c'), srgb('#948a80'), .5 + .5 * math.sin(ang * 9 + 2.5 * hsh(p * 1.3, 2)))
        c = mix(c * .7, c * 1.08, sstep(-.6, .8, n.z))
        return mix(c, mix(srgb('#4f8a34'), srgb('#a3d460'), .5 + .5 * hsh(p * 3, 5)), sstep(.55, .9, n.z) * sstep(.4, .58, hsh(p * .9, 7)) * .95)
    parts = [tube(lambda t: (-L / 2 + L * t, .04 * math.sin(t * 5), R + .03 * math.sin(t * 3)), lambda t, a: R * (1 + .06 * math.sin(a * 9) + .05 * math.sin(t * 7)), 18, 18, bk, cap0=True, cap1=True)]
    for (x0, a, l) in ((-.7, .9, .55), (.9, -1.1, .45)):
        parts.append(tube(lambda t, x0=x0, a=a, l=l: (x0 + .1 * t, math.cos(a) * (R * .8 + l * t), R + math.sin(a) * (R * .8 + l * t) + .25 * t), lambda t, a2: .11 * (1 - .3 * t), 4, 7, bk, cap1=True))
    def hc(p, n, i): return mix(srgb('#c2501a'), srgb('#ffb44a'), sstep(-.3, .9, n.z))
    for (x, s) in ((-1.1, 1), (-.85, 1), (.3, -1), (1.2, 1)):   # hongos de repisa (dihueñes) naranjas
        parts.append(blob((x, s * (R + .02), R + .08), (.17, .12, .05), 1, hc, amp=.1, seed=int(x * 10)))
    def mc(p, n, i): return mix(srgb('#4f8a34'), srgb('#9fd060'), sstep(-.2, .9, n.z))
    rr = random.Random(4)
    for k in range(5):
        parts.append(blob((rr.uniform(-1.4, 1.4), rr.uniform(-.1, .1), 2 * R - .04), (rr.uniform(.18, .3), rr.uniform(.14, .22), .07), 1, mc, amp=.25, seed=k))
    return parts

def canto():
    """Canto de arenisca (se esquiva): redondo, gris verdoso con musgo arriba y un amonite grande incrustado de frente."""
    parts = [superblob((0, 0, .85), (1.1, 1.0, 1.0), 3, arenisca_col(17, .8), e=.62, amp=.07, seed=17, flat=.75),
             amonite((.05, .96, .95), .5, (-math.pi / 2, 0, 0), 2)]
    rr = random.Random(6)
    for k in range(4):
        a = rr.uniform(0, TAU); r = rr.uniform(.12, .2)
        parts.append(blob((math.cos(a) * 1.25, math.sin(a) * 1.1, r * .4), (r * 1.3, r, r * .8), 1, lambda p, n, i: mix(srgb('#6d706a'), srgb('#d2d0c4'), sstep(-.2, .9, n.z)), amp=.15, seed=30 + k))
    return parts

def tocon():
    """Tocón de araucaria (se esquiva): tronco ancho y cortado, con anillos, musgo, un helecho arriba y hongos."""
    R, H = .95, 1.5
    def bk(p, n, i):
        r = math.hypot(p.x, p.y)
        if p.z > H - .05 and n.z > .7:
            return mix(srgb('#b98a56'), srgb('#ecc88e'), .5 + .5 * math.sin(r * 30)) * (.9 + .1 * sstep(R, 0, r))
        ang = math.atan2(p.y, p.x); c = mix(srgb('#5e3e2a'), srgb('#9a6e4c'), .5 + .5 * math.sin(ang * 12 + 2 * hsh(p * 1.2, 3)))
        c = c * mix(.75, 1.05, sstep(-.3, .6, n.z))
        return mix(c, mix(srgb('#4f8a34'), srgb('#9fd060'), .5 + .5 * hsh(p * 3, 5)), sstep(.0, .5, .6 - p.z / H) * sstep(.35, .55, hsh(p * 1.1, 8)) * .8)
    parts = [lathe([(R * 1.35, 0), (R * 1.15, .15), (R, .45), (R * .97, H * .8), (R * .98, H), (R * .9, H + .03), (0, H + .04)], 22, bk, wob=.06, seed=3)]
    def fc(p, n, i): return mix(srgb('#357e36'), srgb('#9ad65e'), sstep(H, H + 1.0, p.z) * .6 + sstep(-.2, .9, n.z) * .4)
    for k in range(7):
        parts.append(frond((.25, .1, H), k / 7 * TAU, .95, .19, .6, .7, fc, segs=8))
    def hc(p, n, i): return mix(srgb('#c2501a'), srgb('#ffb44a'), sstep(-.3, .9, n.z))
    for (a, z) in ((.4, .7), (2.0, 1.0), (3.9, .5)):
        parts.append(blob((math.cos(a) * R * 1.02, math.sin(a) * R * 1.02, z), (.2, .2, .06), 1, hc, amp=.1, seed=int(a * 10)))
    return parts

# ======================= ARMADO =======================
def clear():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
    for m in list(bpy.data.meshes): bpy.data.meshes.remove(m)
clear()

R_ = 8 if FAST else 24
ASSETS = [
    ('pista_arena', suelo_pista, dict(dist=3.0, ground=False, rays=R_, mat='pista')),
    ('pista_costado', suelo_costado, dict(dist=3.0, ground=False, rays=R_, mat='suelo')),
    ('pista_costado_far', lambda: suelo_costado(True), dict(dist=3.0, ground=False, rays=(8 if FAST else 16), mat='suelo')),
    ('pista_deco', suelo_deco, dict(dist=1.2, rays=(8 if FAST else 20))),
    ('estuario', estuario, dict(dist=2.0, ground=False, rays=4, sunmin=1.0)),
    ('orilla', orilla, dict(dist=2.0, ground=False, rays=(4 if FAST else 8), sunmin=.8)),
    ('loma_1', lambda: loma(1, 60, 26, 3, 52), dict(dist=25, ground=False, rays=R_, sunmin=.75)),
    ('loma_2', lambda: loma(2, 50, 20, 2, 44), dict(dist=25, ground=False, rays=R_, sunmin=.75)),
    ('cerro_guido', lambda: loma(3, 72, 40, 3, 56, mesa=True), dict(dist=25, ground=False, rays=R_, sunmin=.75)),
    ('cordillera', cordillera, dict(dist=25, ground=False, rays=(8 if FAST else 12), sunmin=.85)),
    ('vega', vega, dict(dist=4, ground=False, rays=(6 if FAST else 12), sunmin=.8)),
    ('pino_1', lambda: pino(8.0, 4, 2.6, 1), dict(dist=2.5)),
    ('arbol_1', lambda: coigue(3), dict(dist=3.0)), ('arbol_2', lambda: coigue(8, 6.4), dict(dist=3.0)),
    ('araucaria', lambda: araucaria_paraguas(5), dict(dist=3.0)),
    ('helecho_arb', lambda: helecho_arb(4), dict(dist=2.0)),
    ('helecho', lambda: helecho(2), dict(dist=.8)),
    ('arbusto', lambda: arbusto_bayas(6), dict(dist=1.0)),
    ('junco', lambda: junco(0, 0, random.Random(2), z0=0, n=12, h=(.8, 1.5), cat=2), dict(dist=.8)),
    ('roca_1', lambda: roca(0, 1), dict(dist=1.5)), ('roca_2', lambda: roca(1, 5), dict(dist=1.5)),
    ('roca_3', lambda: roca(2, 9), dict(dist=1.5)), ('roca_laja', lambda: roca(3, 11), dict(dist=1.5)),
    ('roca_amonite', lambda: roca(4, 13), dict(dist=1.5)),
    ('stegouros', stegouros, dict(dist=1.5)), ('gonkoken', gonkoken, dict(dist=2.0)),
    ('obst_tronco', tronco, dict(dist=1.5)), ('obst_roca', canto, dict(dist=1.5)), ('obst_tocon', tocon, dict(dist=1.5)),
    ('moneda_dino', moneda, dict(dist=.3, ground=False, sunmin=1.0)),
]
only = [a for a in sys.argv if a.startswith('--only=')]
if only: keep = only[0][7:].split(','); ASSETS = [a for a in ASSETS if a[0] in keep]

TEX = tex_magallanes.all_textures(os.path.join(OUT, 'tex'), fast=FAST)
def tex_mat(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; bs = t.nodes.get('Principled BSDF')
    im = t.nodes.new('ShaderNodeTexImage'); im.image = TEX[name]; t.links.new(im.outputs['Color'], bs.inputs['Base Color']); bs.inputs['Roughness'].default_value = .8
    return m
MATS = {k: tex_mat(k) for k in TEX}
MATK = {n: 'roca_t' for n in ('loma_1', 'loma_2', 'cerro_guido', 'roca_1', 'roca_2', 'roca_3', 'roca_laja', 'roca_amonite', 'obst_tronco', 'obst_roca', 'obst_tocon')}
MATK['vega'] = 'suelo'
MATK.update({n: 'follaje' for n in ('pino_1', 'arbol_1', 'arbol_2', 'araucaria', 'arbusto')})
UVL = {'vega': 8, 'loma_1': 18, 'loma_2': 18, 'cerro_guido': 18, 'obst_tronco': 2.4, 'pino_1': 3.4, 'arbol_1': 3.4, 'arbol_2': 3.4, 'araucaria': 3.4}
mat = bpy.data.materials.new('magallanes2'); mat.use_nodes = True
nt = mat.node_tree; bsdf = nt.nodes.get('Principled BSDF'); vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'
nt.links.new(vc.outputs['Color'], bsdf.inputs['Base Color']); bsdf.inputs['Roughness'].default_value = .6
for name, fn, kw in ASSETS:
    t0 = time.time(); mk = kw.pop('mat', None) or MATK.get(name); parts = fn()
    if mk in ('roca_t', 'follaje', 'suelo'): uvs(parts, UVL.get(name, 3.0))
    ob = to_object(name, parts); bake(ob, **kw); ob.data.materials.append(MATS[mk] if mk else mat)
    print('%-18s %6d tris  %.1fs' % (name, sum(len(p.vertices) - 2 for p in ob.data.polygons), time.time() - t0), flush=True)
for ob in bpy.data.objects: ob['dr_kit'] = 1
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'magallanes2_kit.blend'))
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, 'magallanes2_kit.glb'), export_format='GLB', export_apply=True, export_vertex_color='ACTIVE',
                          export_normals=True, export_texcoords=True, export_materials='EXPORT', export_image_format='JPEG', export_jpeg_quality=88, export_extras=False, export_yup=True)
print('ok', os.path.getsize(os.path.join(OUT, 'magallanes2_kit.glb')))
