# Kit 3D "Toqui 2.0" (Dino Run) — Mundo 3 (Valle del Toqui) rehecho entero en Blender, con identidad propia.
# Ciencia (Formación Toqui, Tithoniano ~148 Ma, Aysén): areniscas y conglomerados con capas de tobas e ignimbritas,
# ambiente fluvio-deltaico, saurópodos y cocodrilomorfos junto a Chilesaurus. De ahí salen:
#   pista de arenisca en capas con huellas de tres dedos, río serpenteante a la izquierda, mesetas de estratos,
#   un volcán lejano con pluma de ceniza gris (sin lava ni nieve), columnas de basalto, pinos por pisos, araucarias,
#   cicadáceas, helechos arborescentes y colas de caballo. Obstáculos: fémur de saurópodo, bomba volcánica, trío de columnas.
# Luz horneada en colores de vértice (oclusión ambiental + sombra del sol), texturas horneadas en Cycles.
# Uso:  python kit_toqui2.py <salida_dir> [--fast]   (bpy 5.0.1 por pip, Python 3.11)
#       → toqui2_kit.glb + toqui2_kit.blend
import time
import bpy, bmesh, math, random, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import tex_toqui
from mathutils import Vector, Matrix, Euler, noise
from mathutils.bvhtree import BVHTree

OUT = sys.argv[-1] if len(sys.argv) > 1 and not sys.argv[-1].endswith('.py') and not sys.argv[-1].startswith('--') else '/tmp/m4'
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


# ======================= SUELO EN LOOP (misma fórmula que gH() de toqui2.js: mantener iguales) =======================
TL = 24.0   # largo del tramo (m) — se repite sin costuras
PW = 5.4    # medio ancho de la pista
RX = 15.0   # eje del río: +x del juego = izquierda de la pantalla
def rio_cx(y):
    per = TAU / TL
    return RX + 2.4 * math.sin(per * y + .6) + 1.1 * math.sin(per * 2 * y + 2.0)
def ground_h(x, y):
    ax = abs(x); per = TAU / TL
    if ax < PW: return .03 * (1 - (ax / PW) ** 2)
    bank = sstep(PW, PW + 1.2, ax) * .18
    und = (.3 * math.sin(y * per * 2 + x * .3) + .18 * math.sin(y * per * 3 - x * .17 + 1)) * sstep(PW + 1, PW + 6, ax)
    if x > 0: und *= sstep(2.5, 6, abs(x - rio_cx(y)))
    s0 = 34 if x > 0 else 20
    far = sstep(s0, s0 + 42, ax) * (2.0 + 1.2 * math.sin(y * per + ax * .05 + (2 if x > 0 else 0)) + .6 * math.sin(y * per * 2 - ax * .09))
    h = bank + und + far
    if x > 0: h -= .5 * (1 - sstep(1.4, 4.4, abs(x - rio_cx(y))))
    return h
WATER_Z = -.12

def grid(xs, ny, uv, col):
    P = Part(col, uv=uv); g = []
    for j in range(ny + 1):
        y = -TL / 2 + j * TL / ny; g.append([P.add_v((x, y, ground_h(x, y))) for x in xs])
    for j in range(ny):
        for i in range(len(xs) - 1): P.f.append((g[j][i], g[j][i + 1], g[j + 1][i + 1], g[j + 1][i]))
    return P

def suelo_pista():
    """Pista de arenisca en capas (16 m de ancho, textura 'pista')."""
    xs = sorted(set([round(i * .4, 3) for i in range(-20, 21)] + [s * (PW + d) for s in (-1, 1) for d in (.2, .5, .9, 1.3)]))
    return [grid(xs, int(TL / .8), lambda p: ((p.x + 8) / 16, (p.y + TL / 2) / TL), white)]

def suelo_costado(far=False):
    """Llanura de inundación a los lados (textura 'suelo' de 8 m); lejos se enfría hacia verde azulado."""
    def col(p, n, i):
        t = sstep(20, 58, abs(p.x)); c = mix(WHITE, Vector((.86, .96, .98)), t)
        return mix(c, c * .8, sstep(.8, .4, n.z))
    parts = []; st = 1.0 if not far else 2.0
    for s in (-1, 1):
        xs = sorted(s * x for x in [7.9 + i * st for i in range(int(13 / st) + 1)] + [21 + i * 3.2 for i in range(19)])
        parts.append(grid(xs, int(TL / (1.0 if not far else 2.4)), lambda p: (p.x / 8, p.y / 8), col))
    return parts

def cinta(offs, zf, col, ny=30, jit=0.0):
    """Cinta que sigue el cauce del río: offs = distancias al eje; zf(x, y, o) da la altura."""
    P = Part(col); g = []
    for j in range(ny + 1):
        y = -TL / 2 + j * TL / ny; cx = rio_cx(y); row = []
        for o in offs:
            oo = o * (1 + jit * noise.noise(Vector((y * .31, o, 3)))) if abs(o) > 3 else o
            row.append(P.add_v((cx + oo, y, zf(cx + oo, y, o))))
        g.append(row)
    for j in range(ny):
        for i in range(len(offs) - 1): P.f.append((g[j][i], g[j][i + 1], g[j + 1][i + 1], g[j + 1][i]))
    return P

def rio():
    """Agua del río: turquesa verdosa al centro, más clara y turbia en las orillas."""
    def wc(p, n, i):
        d = abs(p.x - rio_cx(p.y)); t = sstep(.6, 2.4, d)
        return mix(srgb('#2a8f8e'), srgb('#74b9a8'), t) * (.94 + .1 * hsh(Vector((p.x * .5, p.y * .5, 1))))
    return [cinta([-2.6, -1.7, -.6, .6, 1.7, 2.6], lambda x, y, o: WATER_Z, wc, 30)]

def orilla():
    """Bancos de arena y grava a ambos lados del cauce."""
    def sc(p, n, i):
        d = abs(p.x - rio_cx(p.y)); t = sstep(2.4, 4.4, d)
        c = mix(srgb('#bba988'), srgb('#d8c9a2'), .5 + .5 * hsh(Vector((p.x * .4, p.y * .4, 2))))
        return mix(c, srgb('#8f9a66'), t * .55)
    return [cinta([-4.6, -3.6, -2.7, -1.6, 0, 1.6, 2.7, 3.6, 4.6], lambda x, y, o: ground_h(x, y) + .05 if abs(o) > 2.6 else max(ground_h(x, y) + .05, WATER_Z - .02) if abs(o) > 2.55 else ground_h(x, y) + .02, sc, 30, .12)]

# ======================= DETALLES DEL TRAMO: huellas, colas de caballo, columnas chicas =======================
def huella(x, y, ang, s, col, z0=None):
    """Huella de dinosaurio de tres dedos (pisada sobre el barro endurecido)."""
    z0 = ground_h(x, y) + .02 if z0 is None else z0; parts = []
    for a, l in ((-.5, .85), (0, 1.0), (.5, .85)):
        toe = blob((0, .12 * s * l, 0), (.04 * s, .13 * s * l, .014), 0, col, amp=0)
        parts.append(xform(toe, (0, 0, 0), (0, 0, a)))
    parts.append(blob((0, -.05 * s, 0), (.06 * s, .05 * s, .014), 0, col, amp=0))
    for P in parts: xform(P, (x, y, z0), (0, 0, ang))
    return parts

def equiseto(x, y, rnd, z0=None, h=(.55, 1.1), n=6):
    """Cola de caballo: tallos segmentados verdes."""
    z0 = ground_h(x, y) if z0 is None else z0; parts = []
    def ec(p, nn, i, z0=z0): return mix(srgb('#4f8a3c'), srgb('#a5cf62'), sstep(0, 1.1, p.z - z0))
    for b in range(n):
        a = rnd.uniform(0, TAU); r = rnd.uniform(0, .18); hh = rnd.uniform(*h)
        P = lathe([(.034, -.02), (.03, hh * .5), (.042, hh * .52), (.026, hh * .54), (0, hh)], 3, ec)
        xform(P, (x + math.cos(a) * r, y + math.sin(a) * r, z0), (rnd.uniform(-.14, .14), rnd.uniform(-.14, .14), 0)); parts.append(P)
    return parts

def basalto_col(p, n, i):
    return mix(srgb('#3d4452'), srgb('#6a7281'), sstep(.2, .95, n.z)) * (.92 + .16 * hsh(p * 1.3, 3))
def prisma(x, y, z0, r, h, rnd, tilt=.05):
    P = lathe([(r, -.15), (r * .98, h)], 6, basalto_col, wob=0.03, seed=rnd.uniform(0, 6))
    return xform(P, (x, y, z0), (rnd.uniform(-tilt, tilt), rnd.uniform(-tilt, tilt), rnd.uniform(0, 1)))

def suelo_deco():
    """Detalles del tramo: huellas de tres dedos en la pista, hileras de colas de caballo en los bordes, columnitas y guijarros."""
    parts = []; rnd = random.Random(8)
    hc = lambda p, n, i: srgb('#7a6648')
    for k in range(7):
        lane = rnd.choice((-3.0, 0.0, 3.0)); x = lane + rnd.uniform(-.7, .7); y = -TL / 2 + (k + rnd.uniform(0, .8)) * TL / 7
        parts += huella(x, y, rnd.uniform(-.35, .35) + math.pi * 0 , rnd.uniform(1.7, 2.3), hc)
    for s in (-1, 1):
        for row, (x0, gap) in enumerate(((PW + .1, 2.6), (PW + 2.0, 3.4))):
            y = -TL / 2 + rnd.uniform(.3, 1.0)
            while y < TL / 2 - .5:
                x = s * (x0 + rnd.uniform(-.2, .2)); parts += equiseto(x, y, rnd, n=5 if row == 0 else 6)
                y += gap * rnd.uniform(.8, 1.2)
    for s in (-1, 1):     # columnitas de basalto en el borde
        y = -TL / 2 + rnd.uniform(1.5, 5)
        while y < TL / 2 - 1.5:
            x = s * (PW + 1.0 + rnd.uniform(0, 1.8)); z0 = ground_h(x, y)
            for q in range(rnd.randint(2, 4)):
                parts.append(prisma(x + rnd.uniform(-.35, .35), y + rnd.uniform(-.35, .35), z0, rnd.uniform(.14, .22), rnd.uniform(.25, .75), rnd))
            y += rnd.uniform(6, 9)
    for s in (-1, 1):     # hilera de piedras oscuras que marcan el borde de la pista
        y = -TL / 2 + .5
        while y < TL / 2 - .3:
            x = s * (PW + .05 + rnd.uniform(-.1, .1)); r = rnd.uniform(.17, .27)
            parts.append(blob((x, y, ground_h(x, y) + r * .25), (r * 1.3, r, r * .75), 0, lambda p, n, i: mix(srgb('#9b8b74'), srgb('#d9ccb0'), sstep(-.2, .9, n.z)) * (.92 + .14 * hsh(p * 3, 2)), amp=.2, seed=int(y * 5)))
            y += rnd.uniform(.8, 1.3)
    def stc(seed): return lambda p, n, i: mix(srgb('#8c7c62'), srgb('#d8c9a6'), sstep(-.2, .9, n.z) * .8 + .2 * hsh(p * 1.7, seed))
    for k in range(16):   # guijarros en la pista
        x = rnd.uniform(-PW + .4, PW - .4); y = rnd.uniform(-TL / 2 + .4, TL / 2 - .4); r = rnd.uniform(.05, .11)
        parts.append(blob((x, y, ground_h(x, y)), (r * 1.4, r, r * .55), 1, stc(k), amp=.2, seed=k))
    return parts

# ======================= PLANTAS DEL JURÁSICO =======================
BARK = lambda p, n, i: mix(srgb('#6e4c3a'), srgb('#9a7358'), .5 + .5 * math.sin(p.z * 9 + 2 * hsh(p * .8)))
def pino(H, tiers, R, seed):
    """Pino por pisos: tronco rojizo y copas cónicas apiladas, verde azulado profundo."""
    rnd = random.Random(seed); parts = [tube(lambda t: (0, 0, H * .55 * t), lambda t, a: .24 * (1 - .55 * t), 6, 6, BARK, cap1=False)]
    for k in range(tiers):
        u = k / max(1, tiers - 1); z0 = H * (.22 + .5 * u); h = H * (.34 - .1 * u); r = R * (1 - .62 * u)
        def cc(p, n, i, z0=z0, h=h):
            t = (p.z - z0) / h; return mix(srgb('#2a5742'), srgb('#4f9468'), max(0, min(1, t * .5 + n.z * .5 + .1))) * (.94 + .12 * hsh(p * 1.4, seed))
        P = lathe([(r, z0), (r * .93, z0 + h * .1), (r * .5, z0 + h * .6), (r * .1, z0 + h)], 9, cc, wob=.1, seed=seed + k)
        parts.append(xform(P, (0, 0, 0), (0, 0, rnd.uniform(0, 1))))
    return parts

def araucaria(seed):
    """Araucaria: tronco alto y desnudo con copa plana en forma de paraguas."""
    rnd = random.Random(seed); H = 7.0
    parts = [tube(lambda t: (.25 * math.sin(t * 2), 0, H * t), lambda t, a: .27 * (1 - .45 * t) * (1 + .06 * math.sin(a * 5 + t * 30)), 10, 7, BARK, cap1=False)]
    def cc(p, n, i): return mix(srgb('#2f5e3f'), srgb('#5d9b55'), sstep(-.3, .9, n.z)) * (.9 + .18 * hsh(p * 1.6, seed))
    for k, (dz, rx, rz) in enumerate(((0, 3.0, .75), (.55, 2.3, .65), (1.05, 1.5, .55))):
        parts.append(blob((.25 * math.sin(2), 0, H + dz), (rx, rx * .9, rz), 1, cc, amp=.16, seed=seed + k, freq=1.3, flat=.55))
    for k in range(5):      # ramas gruesas bajo la copa
        a = k / 5 * TAU + rnd.uniform(-.2, .2)
        parts.append(tube(lambda t, a=a: (.25 * math.sin(2) * t + math.cos(a) * 2.0 * t, math.sin(a) * 2.0 * t, H - .8 + .9 * t), lambda t, a2: .09 * (1 - .6 * t), 4, 4, BARK))
    return parts

def cicada(seed):
    """Cicadácea: tronco bajo, escamoso y grueso con corona de hojas pinnadas."""
    rnd = random.Random(seed)
    def tc(p, n, i): return mix(srgb('#5a4636'), srgb('#8b7a60'), .5 + .5 * math.sin(p.z * 22 + math.atan2(p.y, p.x) * 6))
    parts = [lathe([(.3, -.05), (.27, .35), (.31, .8), (.2, 1.0)], 7, tc, wob=.05)]
    def fc(p, n, i): return mix(srgb('#2f6a2e'), srgb('#8fc55a'), sstep(0, 1.8, (p.x * p.x + p.y * p.y) ** .5) * .8 + .2 * sstep(-.3, .8, n.z))
    for k in range(11):
        a = k / 11 * TAU + rnd.uniform(-.15, .15); ln = rnd.uniform(1.5, 1.9)
        parts.append(frond((math.cos(a) * .1, math.sin(a) * .1, .98), a, ln, .2, .75, 1.3, fc, segs=7))
    return parts

def helecho_arb(seed):
    """Helecho arborescente: tronco fibroso delgado y hojas largas que cuelgan."""
    rnd = random.Random(seed)
    def tc(p, n, i): return mix(srgb('#4a382a'), srgb('#7a634a'), .5 + .5 * math.sin(p.z * 17 + hsh(p) * 4))
    parts = [tube(lambda t: (.12 * math.sin(t * 3), 0, 2.5 * t), lambda t, a: .15 * (1 - .4 * t), 8, 6, tc, cap1=False)]
    def fc(p, n, i): return mix(srgb('#3b7a35'), srgb('#9fd067'), sstep(0, 2.0, (p.x * p.x + p.y * p.y) ** .5) * .7 + .3 * sstep(-.3, .8, n.z))
    for k in range(9):
        a = k / 9 * TAU + rnd.uniform(-.2, .2)
        parts.append(frond((.12 * math.sin(3), 0, 2.45), a, rnd.uniform(1.7, 2.1), .26, 1.0, 1.7, fc, segs=7))
    return parts

def arbusto(seed):
    """Arbusto bajo de coníferas (como las cheirolepidiáceas): montículo verde oscuro."""
    rnd = random.Random(seed)
    def lc(p, n, i): return mix(srgb('#34603a'), srgb('#6a9a4c'), sstep(-.2, .9, n.z)) * (.9 + .2 * hsh(p * 2.2, seed))
    return [blob((rnd.uniform(-.5, .5), rnd.uniform(-.4, .4), .32), (rnd.uniform(.55, .85), rnd.uniform(.5, .8), rnd.uniform(.4, .6)), 1, lc, amp=.25, seed=seed + k, flat=.4) for k in range(4)]

# ======================= ROCAS =======================
def arenisca_col(seed):
    def f(p, n, i):
        k = math.floor((p.z * 2.6 + 1.5 * hsh(p * .5, seed)) % 4)
        base = (srgb('#cdb68e'), srgb('#b49872'), srgb('#c3b9a6'), srgb('#a98660'))[int(k)]
        return mix(base * .8, base * 1.1, sstep(-.4, .9, n.z)) * (.94 + .12 * hsh(p * 2.0, seed + 2))
    return f
def roca(kind, seed):
    c = arenisca_col(seed)
    if kind == 0: return [blob((0, 0, .7), (1.25, 1.05, .95), 2, c, amp=.2, seed=seed, freq=1.1, flat=.6)]
    if kind == 1: return [blob((0, 0, .32), (1.6, 1.2, .45), 2, c, amp=.14, seed=seed, freq=1.3, flat=.7), blob((.3, .1, .78), (.85, .7, .35), 2, arenisca_col(seed + 1), amp=.16, seed=seed + 1, flat=.6)]
    if kind == 2: return [blob((0, 0, .9), (.95, .85, 1.1), 2, c, amp=.18, seed=seed, freq=1.2, flat=.7), blob((.9, .3, .35), (.5, .45, .4), 1, arenisca_col(seed + 2), amp=.15, seed=seed + 2, flat=.6)]
    return [blob((0, 0, .25), (1.8, 1.3, .34), 2, c, amp=.1, seed=seed, freq=1.0, flat=.7)]

def basalto(seed, n=5, hmax=2.3):
    """Racimo de columnas hexagonales de basalto (juntas de enfriamiento de la lava)."""
    rnd = random.Random(seed); parts = []
    for k in range(n):
        a = rnd.uniform(0, TAU); r = rnd.uniform(0, .7) * (1 if k else 0)
        parts.append(prisma(math.cos(a) * r, math.sin(a) * r, 0, rnd.uniform(.28, .46), rnd.uniform(.35, hmax) * (1 if k else .85), rnd, .07))
    return parts

def hueso(L=3.6, R=.3, seed=1, mound=True):
    """Fémur de saurópodo: caña curva con cabeza, trocánter y dos cóndilos, color marfil con manchas de óxido."""
    def bc(p, n, i):
        st = .5 + .5 * math.sin(hsh(p * 1.1, seed) * 5 + p.x * 1.3)
        c = mix(srgb('#ddcb9d'), srgb('#a98c62'), st * .6)
        return mix(c * .7, c * 1.05, sstep(-.5, .8, n.z)) * (.95 + .1 * hsh(p * 2.4, seed + 1))
    parts = [tube(lambda t: (-L / 2 + L * t, 0, R + .06 * math.sin(t * math.pi)), lambda t, a: R * (1.2 - .45 * math.sin(t * math.pi) ** .8), 14, 9, bc, cap0=True, cap1=True)]
    parts += [blob((-L / 2 + .25, .1, R + .2), (.36, .33, .33), 2, bc, amp=.06, seed=seed), blob((-L / 2 + .55, -.13, R + .08), (.26, .24, .24), 1, bc, amp=.08, seed=seed + 1),
              blob((L / 2 - .22, .21, R), (.32, .27, .3), 2, bc, amp=.06, seed=seed + 2), blob((L / 2 - .22, -.21, R), (.32, .27, .3), 2, bc, amp=.06, seed=seed + 3)]
    if mound:
        def mc(p, n, i): return mix(srgb('#b9a77f'), srgb('#d8c9a2'), sstep(-.3, .8, n.z)) * (.94 + .1 * hsh(p * 1.5, seed + 4))
        parts.append(blob((.1, 0, .06), (1.35, .75, .2), 1, mc, amp=.1, seed=seed + 5, flat=.3))
    return parts

def bomba():
    """Bomba volcánica: roca oscura de lava enfriada, vesicular, con óxido y polvo de ceniza (sin lava)."""
    def bc(p, n, i):
        c = mix(srgb('#3b3a45'), srgb('#6a6370'), sstep(-.3, .9, n.z) * .8 + .2 * hsh(p * 1.6, 4))
        c = mix(c, srgb('#7a4a3a'), sstep(.55, .72, hsh(p * 2.1, 8)) * .55)
        return mix(c, srgb('#a29c94'), sstep(.55, .95, n.z) * sstep(.1, .5, hsh(p * 3.0, 6)) * .6)
    parts = [blob((0, 0, .8), (1.2, 1.05, .95), 2, bc, amp=.24, seed=31, freq=1.4, flat=.5)]
    for k, (x, y, r) in enumerate(((1.1, .5, .28), (-1.0, -.55, .22), (.7, -.95, .2))):
        parts.append(blob((x, y, r * .6), (r * 1.2, r, r * .8), 1, bc, amp=.2, seed=40 + k, flat=.5))
    return parts

def trio_columnas():
    rnd = random.Random(5)
    return [prisma(-.55, .1, 0, .5, 1.9, rnd, .03), prisma(.5, -.1, 0, .5, 1.45, rnd, .04), prisma(-.02, .72, 0, .46, 1.05, rnd, .04)]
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


# ======================= FONDO: MESETAS DE ESTRATOS, VOLCÁN LEJANO CON CENIZA, LLANURA =======================
def facet(P):
    """Separa cada cara en vértices propios: así cada faceta tiene un solo color plano (estilo del cerro aprobado de Aysén 2.0)."""
    Q = Part(P.col, P.kind, P.uv)
    for f in P.f:
        k = len(Q.v); Q.v += [P.v[i].copy() for i in f]; Q.f.append(tuple(range(k, k + len(f))))
    return Q

def facetas(G, N, col):
    """Malla de facetas planas (triángulos) a partir de una grilla de alturas G[i, j]."""
    P = Part(col)
    def tri(a, b, c):
        k = len(P.v); P.v += [G[a].copy(), G[b].copy(), G[c].copy()]; P.f.append((k, k + 1, k + 2))
    for j in range(N):
        for i in range(N):
            a, b, c, d = (i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)
            if (i + j) % 2: tri(a, b, c); tri(a, c, d)
            else: tri(a, b, d); tri(b, c, d)
    return P

def meseta(seed, R=60, H=44, nk=2):
    """Meseta de arenisca de facetas planas y limpias: caras claras color arena, caras en sombra lila grisáceo,
    cima con matas oliva y pradera verde al pie (sin franjas)."""
    rnd = random.Random(seed); N = 26 if not FAST else 18
    pk = [(0, 0, H)] + [(rnd.uniform(-.6, .6) * R, rnd.uniform(-.25, .25) * R, rnd.uniform(.6, .9) * H) for _ in range(nk - 1)]
    def h(x, y):
        v = 0
        for (px, py, ph) in pk:
            d = math.hypot(x - px, (y - py) * 1.25) / (R * .6); t = max(0, 1 - d); v = max(v, ph * sstep(0, .55, t) ** 1.05)
        j = noise.noise(Vector((x * .13, y * .13, seed + 4))) * 3.2 * min(1, v / (H * .2)) + noise.noise(Vector((x * .35, y * .35, seed + 9))) * 1.0
        return v * (1 + .07 * noise.noise(Vector((x * .05, y * .05, seed)))) + j
    G = {}
    for j in range(N + 1):
        for i in range(N + 1):
            x = (i / N - .5) * 2 * R; y = (j / N - .5) * 2 * R * .7
            edge = sstep(1, .82, max(abs(i / N - .5) * 2, abs(j / N - .5) * 2))
            G[i, j] = Vector((x, y, h(x, y) * edge - 3 * (1 - edge) + .05 * H * x / R * sstep(0, 1, h(x, y) / H)))
    def mc(p, n, i):
        lit = max(0.0, n.dot(SUN)); jit = .92 + .16 * hsh(p * .4, seed)
        tan = mix(srgb('#b98f5f'), srgb('#f5d9a6'), sstep(.15, .85, lit)) * jit
        slate = mix(srgb('#625a78'), srgb('#a89eb6'), sstep(0, .5, lit))
        c = mix(slate, tan, sstep(.2, .5, lit))
        top = sstep(.72, .9, n.z)
        c = mix(c, mix(srgb('#9a9d58'), srgb('#cbbd7c'), .5 + .5 * hsh(p * .25, seed + 2)) * (.85 + .25 * lit), top)
        foot = sstep(9.5, 5.0, p.z + 2.0 * noise.noise(Vector((p.x * .08, p.y * .08, 2))))
        return mix(c, mix(srgb('#5f8a38'), srgb('#93b650'), lit), foot)
    return [facetas(G, N, mc)]

def volcan(seed=7, R=70, H=34):
    """Volcán lejano y bajo, de facetas grises pardas con cráter y ceniza clara arriba (sin lava, sin nieve)."""
    N = 22 if not FAST else 16; G = {}
    def h(x, y):
        r = math.hypot(x, y) / R
        if r >= 1: return 0.0
        v = H * (1 - r) ** 1.35
        return v - H * .2 * max(0, 1 - r / .12) + H * .03 * noise.noise(Vector((x * .07, y * .07, seed)))
    for j in range(N + 1):
        for i in range(N + 1):
            x = (i / N - .5) * 2 * R; y = (j / N - .5) * 2 * R
            G[i, j] = Vector((x, y, h(x, y) - 2.0 * (1 if math.hypot(x, y) > R * .98 else 0)))
    def vc(p, n, i):
        lit = max(0.0, n.dot(SUN)); r = math.hypot(p.x, p.y) / R
        c = mix(srgb('#4a5058'), srgb('#8f9498'), sstep(0, .8, lit)) * (.92 + .16 * hsh(p * .1, seed))
        c = mix(c, srgb('#c9c3c5'), sstep(.3, .12, r) * .8)
        return mix(c, mix(srgb('#56743a'), srgb('#7e9a4a'), lit), sstep(6, 1.5, p.z))
    return [facetas(G, N, vc)]

def pluma():
    """Pluma de ceniza: pocas nubes planas y claras que suben y se abren."""
    parts = []
    for k in range(6):
        t = k / 5; r = 2.4 + t ** 1.4 * 7.0
        def pc(p, n, i, t=t): return mix(srgb('#aaa4ae'), srgb('#e9e4e9'), sstep(-.3, .9, n.z) * .75 + t * .25)
        parts.append(facet(blob((t * 13, 0, t * 24), (r, r * .95, r * .75), 1, pc, amp=.18, seed=k, freq=1.2)))
    return parts

def vega():
    """Llanura verde al pie de las mesetas (franja baja y ancha; queda quieta al fondo)."""
    P = Part(None); NX, NY = 96, 30; idx = {}
    for j in range(NY + 1):
        for i in range(NX + 1):
            x = (i / NX - .5) * 560; y = (j / NY) * 90 - 45
            z = 1.2 * math.sin(x * .03 + j) + .8 * noise.noise(Vector((x * .02, y * .03, 4))) - 1.5 * sstep(-30, -45, y) + 3.2 * sstep(-25, 45, y)
            idx[i, j] = P.add_v((x, y, z))
    for j in range(NY):
        for i in range(NX): P.f.append((idx[i, j], idx[i + 1, j], idx[i + 1, j + 1], idx[i, j + 1]))
    def gc(p, n, i):
        g = mix(srgb('#5f8236'), srgb('#8aa84a'), .5 + .5 * noise.noise(Vector((p.x * .05, p.y * .08, 9))))
        return mix(g, srgb('#bba988'), sstep(-30, -44, p.y) * .9)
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

def monte(seed, R, H, nk, N, kind='meseta'):
    """Meseta de arenisca de laderas suaves y quebradas (sin facetas): estratos de colores, cima con vegetación y pradera al pie."""
    rnd = random.Random(seed); pk = [(0, 0, H)] + [(rnd.uniform(-.6, .6) * R, rnd.uniform(-.25, .25) * R, rnd.uniform(.6, .9) * H) for _ in range(nk - 1)]
    def h(x, y):
        v = 0
        for (px, py, ph) in pk:
            d = math.hypot(x - px, (y - py) * 1.25) / (R * .6); t = max(0, 1 - d); v = max(v, ph * sstep(0, .55, t) ** 1.05)
        ang = math.atan2(y, x); gul = noise.noise(Vector((ang * 3.4 + seed, math.hypot(x, y) * .03, seed * .5)))
        slope = min(1, v / (H * .25)) * (1 - sstep(.88, 1.0, v / H))
        j = noise.noise(Vector((x * .09, y * .09, seed + 4))) * 2.4 * slope + noise.noise(Vector((x * .3, y * .3, seed + 9))) * .55 * slope
        return v * (1 + .09 * gul * slope) + j
    P = Part(None); idx = {}
    for j in range(N + 1):
        for i in range(N + 1):
            x = (i / N - .5) * 2 * R; y = (j / N - .5) * 2 * R * .7
            edge = sstep(1, .82, max(abs(i / N - .5) * 2, abs(j / N - .5) * 2)); z = h(x, y)
            idx[i, j] = P.add_v((x, y, z * edge - 3 * (1 - edge) + .05 * H * x / R * sstep(0, 1, z / H)))
    for j in range(N):
        for i in range(N): P.f.append((idx[i, j], idx[i + 1, j], idx[i + 1, j + 1], idx[i, j + 1]))
    BAND = [srgb(c) for c in ('#dcc08f', '#c79c70', '#e4d2aa', '#b98a68', '#d2b48a', '#c2a07c', '#e6c8a0')]
    def mc(p, n, i):
        lit = max(0.0, n.dot(SUN)); w = p.z + 1.6 * noise.noise(Vector((p.x * .035, p.y * .035, seed + 3))) + .7 * math.sin(p.x * .06 + seed)
        k = w / 3.4; f = k - math.floor(k); ki = int(math.floor(k)); c = mix(BAND[ki % 7], BAND[(ki + 1) % 7], sstep(.88, .98, f))
        c = mix(c, c * .78, sstep(.0, .05, f) * sstep(.14, .05, f))
        c = c * (.78 + .34 * sstep(0, .9, lit)) * (.94 + .12 * hsh(p * .25, seed))
        c = mix(c, mix(srgb('#8f9d4e'), srgb('#c3c06a'), .5 + .5 * hsh(p * .22, seed + 2)) * (.8 + .3 * lit), sstep(.7, .9, n.z) * sstep(H * .3, H * .6, p.z))
        foot = sstep(10.5, 5.0, p.z + 2.2 * noise.noise(Vector((p.x * .08, p.y * .08, 2))))
        return mix(c, mix(srgb('#5f8a38'), srgb('#93b650'), lit), foot)
    P.col = mc; return [P]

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

def prisma(x, y, z0, r, h, rnd, tilt=.05):
    P = lathe([(r, -.15), (r * .985, h), (r * .88, h + .035)], 6, basalto_col, wob=0.035, seed=rnd.uniform(0, 6))
    return xform(P, (x, y, z0), (rnd.uniform(-tilt, tilt), rnd.uniform(-tilt, tilt), rnd.uniform(0, 1)))
def basalto_col(p, n, i):
    return mix(srgb('#667084'), srgb('#a9b2c0'), sstep(.1, .95, n.z)) * (.9 + .2 * hsh(p * 1.3, 3))

def bomba():
    """Bomba volcánica: roca porosa de lava enfriada, pardo cálido con óxido y polvo de ceniza (sin lava)."""
    def bc(p, n, i):
        c = mix(srgb('#76625a'), srgb('#b8a28e'), sstep(-.3, .9, n.z) * .8 + .2 * hsh(p * 1.6, 4))
        c = mix(c, srgb('#a8643f'), sstep(.55, .72, hsh(p * 2.1, 8)) * .45)
        return mix(c, srgb('#d6cfc4'), sstep(.55, .95, n.z) * sstep(.1, .5, hsh(p * 3.0, 6)) * .6)
    parts = [blob((0, 0, .8), (1.2, 1.05, .95), 3, bc, amp=.24, seed=31, freq=1.4, flat=.5)]
    for k, (x, y, r) in enumerate(((1.1, .5, .28), (-1.0, -.55, .22), (.7, -.95, .2))):
        parts.append(blob((x, y, r * .6), (r * 1.2, r, r * .8), 2, bc, amp=.2, seed=40 + k, flat=.5))
    return parts

def hueso(L=3.6, R=.3, seed=1, mound=True):
    """Fémur de saurópodo con detalle: caña curva con torsión, cabeza redonda, trocánter, dos cóndilos con surco, marfil con óxido y grano."""
    def bc(p, n, i):
        st = .5 + .5 * math.sin(hsh(p * 1.1, seed) * 5 + p.x * 1.3)
        c = mix(srgb('#f6eed6'), srgb('#d2bd92'), st * .5)
        c = mix(c, srgb('#8d6e4a'), sstep(.55, .8, hsh(p * 2.6, seed + 6)) * .4)
        return mix(c * .72, c * 1.06, sstep(-.5, .8, n.z)) * (.95 + .1 * hsh(p * 2.4, seed + 1))
    parts = [tube(lambda t: (-L / 2 + L * t, .05 * math.sin(t * 6), R + .06 * math.sin(t * math.pi)), lambda t, a: R * (1.22 - .5 * math.sin(t * math.pi) ** .8) * (1 + .05 * math.sin(a * 2 + t * 9)), (24 if L > 2 else 12), (14 if L > 2 else 8), bc, cap0=True, cap1=True)]
    parts += [blob((-L / 2 + .27, .1, R + .24), (.4, .36, .36), (3 if L > 2 else 1), bc, amp=.045, seed=seed, freq=2.2), blob((-L / 2 + .6, -.14, R + .1), (.28, .25, .25), (2 if L > 2 else 1), bc, amp=.07, seed=seed + 1),
              blob((L / 2 - .22, .21, R), (.34, .28, .31), (3 if L > 2 else 1), bc, amp=.045, seed=seed + 2, freq=2.2), blob((L / 2 - .22, -.21, R), (.34, .28, .31), (3 if L > 2 else 1), bc, amp=.045, seed=seed + 3, freq=2.2)]
    if mound:
        def mc(p, n, i): return mix(srgb('#cfbd94'), srgb('#e6d8b4'), sstep(-.3, .8, n.z)) * (.94 + .1 * hsh(p * 1.5, seed + 4))
        parts.append(blob((.1, 0, .03), (L * .42, .5, .1), 2, mc, amp=.12, seed=seed + 5, flat=.2))
        rr = random.Random(seed)
        for k in range(5): parts.append(blob((rr.uniform(-1.3, 1.3), rr.uniform(-.55, .55), .05), (.08, .07, .045), 1, bc, amp=.2, seed=k))
    return parts

# ======================= ARMADO =======================
def clear():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
    for m in list(bpy.data.meshes): bpy.data.meshes.remove(m)
clear()

R_ = 8 if FAST else 24
ASSETS = [
    ('pista_piedra', suelo_pista, dict(dist=3.0, ground=False, rays=R_, mat='pista')),
    ('pista_costado', suelo_costado, dict(dist=3.0, ground=False, rays=R_, mat='suelo')),
    ('pista_costado_far', lambda: suelo_costado(True), dict(dist=3.0, ground=False, rays=(8 if FAST else 16), mat='suelo')),
    ('pista_deco', suelo_deco, dict(dist=1.2, rays=(8 if FAST else 20))),
    ('rio', rio, dict(dist=2.0, ground=False, rays=4, sunmin=1.0)),
    ('orilla', orilla, dict(dist=2.0, ground=False, rays=(4 if FAST else 8), sunmin=.8)),
    ('meseta_1', lambda: monte(1, 60, 46, 3, 52), dict(dist=25, ground=False, rays=R_, sunmin=.75)),
    ('meseta_2', lambda: monte(2, 52, 36, 2, 44), dict(dist=25, ground=False, rays=R_, sunmin=.75)),
    ('meseta_3', lambda: monte(3, 72, 58, 3, 56), dict(dist=25, ground=False, rays=R_, sunmin=.75)),
    ('volcan', volcan, dict(dist=25, ground=False, rays=(8 if FAST else 16), sunmin=.75)),
    ('vega', vega, dict(dist=4, ground=False, rays=(6 if FAST else 12), sunmin=.8)),
    ('pino_1', lambda: pino(9.0, 5, 2.7, 1), dict(dist=2.5)), ('pino_2', lambda: pino(6.4, 4, 2.3, 2), dict(dist=2.5)),
    ('araucaria', lambda: araucaria(3), dict(dist=3.0)),
    ('cicada', lambda: cicada(4), dict(dist=1.5)), ('helecho_arb', lambda: helecho_arb(5), dict(dist=1.5)),
    ('arbusto', lambda: arbusto(6), dict(dist=1.0)),
    ('equiseto', lambda: equiseto(0, 0, random.Random(2), z0=0, h=(.8, 1.5), n=9), dict(dist=.8)),
    ('roca_1', lambda: roca(0, 1), dict(dist=1.5)), ('roca_2', lambda: roca(1, 5), dict(dist=1.5)),
    ('roca_3', lambda: roca(2, 9), dict(dist=1.5)), ('roca_laja', lambda: roca(3, 11), dict(dist=1.5)),
    ('basalto_1', lambda: basalto(1, 5, 2.4), dict(dist=1.5)), ('basalto_2', lambda: basalto(2, 4, 1.4), dict(dist=1.5)),
    ('hueso_chico', lambda: hueso(1.5, .13, 7, False), dict(dist=.8)),
    ('obst_tronco', lambda: hueso(3.6, .3, 1, False), dict(dist=1.5)), ('obst_roca', bomba, dict(dist=1.5)), ('obst_tocon', trio_columnas, dict(dist=1.5)),
    ('moneda_dino', moneda, dict(dist=.3, ground=False, sunmin=1.0)),
]
only = [a for a in sys.argv if a.startswith('--only=')]
if only: keep = only[0][7:].split(','); ASSETS = [a for a in ASSETS if a[0] in keep]

TEX = tex_toqui.all_textures(os.path.join(OUT, 'tex'), fast=FAST)
def tex_mat(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; bs = t.nodes.get('Principled BSDF')
    im = t.nodes.new('ShaderNodeTexImage'); im.image = TEX[name]; t.links.new(im.outputs['Color'], bs.inputs['Base Color']); bs.inputs['Roughness'].default_value = .8
    return m
MATS = {k: tex_mat(k) for k in TEX}
MATK = {n: 'roca_t' for n in ('meseta_1', 'meseta_2', 'meseta_3', 'volcan', 'roca_1', 'roca_2', 'roca_3', 'roca_laja', 'basalto_1', 'basalto_2', 'hueso_chico', 'obst_tronco', 'obst_roca', 'obst_tocon')}
MATK['vega'] = 'suelo'; UVL_V = 8.0
MATK.update({n: 'follaje' for n in ('pino_1', 'pino_2', 'araucaria', 'cicada', 'helecho_arb', 'arbusto', 'equiseto')})
UVL = {'vega': 8, 'meseta_1': 18, 'meseta_2': 18, 'meseta_3': 18, 'volcan': 22, 'obst_tronco': 2.4, 'hueso_chico': 2.4, 'pino_1': 3.4, 'pino_2': 3.4, 'araucaria': 3.4}
mat = bpy.data.materials.new('toqui2'); mat.use_nodes = True
nt = mat.node_tree; bsdf = nt.nodes.get('Principled BSDF'); vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'
nt.links.new(vc.outputs['Color'], bsdf.inputs['Base Color']); bsdf.inputs['Roughness'].default_value = .6
for name, fn, kw in ASSETS:
    t0 = time.time(); mk = kw.pop('mat', None) or MATK.get(name); parts = fn()
    if mk in ('roca_t', 'follaje', 'suelo'): uvs(parts, UVL.get(name, 3.0))
    ob = to_object(name, parts); bake(ob, **kw); ob.data.materials.append(MATS[mk] if mk else mat)
    print('%-18s %6d tris  %.1fs' % (name, sum(len(p.vertices) - 2 for p in ob.data.polygons), time.time() - t0), flush=True)
for ob in bpy.data.objects: ob['dr_kit'] = 1
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'toqui2_kit.blend'))
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, 'toqui2_kit.glb'), export_format='GLB', export_apply=True, export_vertex_color='ACTIVE',
                          export_normals=True, export_texcoords=True, export_materials='EXPORT', export_image_format='JPEG', export_jpeg_quality=88, export_extras=False, export_yup=True)
print('ok', os.path.getsize(os.path.join(OUT, 'toqui2_kit.glb')))
