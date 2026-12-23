# Obstáculos de la pista de los 5 mundos y el esqueleto fósil del dinosaurio de cada mundo (reemplaza al bulto "anky").
# Uso:  python kit_obstaculos.py salida.glb [--lamina lamina.jpg] [--solo nombre,nombre]
# Ejes: Z arriba, +Y es la cara que ve el jugador. Medidas = caja de choque del juego (no se cambian).
import bpy, math, os, random, sys
from mathutils import Vector, Matrix, Euler, noise
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'comun'))
from modela import *

TAU = math.tau
def R(a, b): return random.uniform(a, b)
def V(*a): return Vector(a)

def manchas(c1, c2, esc=2.5, corte=.05):
    a, b = lin(c1), lin(c2)
    def f(co):
        t = min(1, max(0, (noise.noise(co * esc) - corte) * 4 + .5)); return a.lerp(b, t)
    return f
def estratos(cols, alto=.22, onda=.06):
    L = [lin(c) for c in cols]
    def f(co): return L[int((co.z + noise.noise(co * 1.7) * onda) / alto) % len(L)]
    return f

def roca(c, r, n=9, lumpy=.35, sem=0):
    """racimo de elipsoides que, fundido, da una piedra irregular"""
    rnd = random.Random(sem); P = [elip(c, r)]
    for i in range(n):
        a = rnd.uniform(0, TAU); e = rnd.uniform(-.4, 1.2)
        d = V(math.cos(a) * math.cos(e) * r[0], math.sin(a) * math.cos(e) * r[1], math.sin(e) * r[2]) * (1 - lumpy * .7)
        k = rnd.uniform(.35, .6)
        P.append(elip(V(*c) + d, (r[0] * k, r[1] * k, r[2] * k), sub=2))
    return une(*P)

def canto(c, d, rot=(0, 0, 0), sem=0, desorden=.08):
    """piedra facetada (lajas, bloques)"""
    v, f = caja((0, 0, 0), d, bisel=min(d) * .22, seg=1)
    rnd = random.Random(sem)
    M = Matrix.Translation(c) @ Euler(rot).to_matrix().to_4x4()
    return [M @ (p + V(noise.noise(p * 2.1 + V(sem, 0, 0)), noise.noise(p * 2.1 + V(0, sem, 3)), noise.noise(p * 2.1 + V(5, 0, sem))) * desorden) for p in v], f

def grieta(o, pts, r, col):
    for i in range(len(pts) - 1):
        m = pts[i].lerp(pts[i + 1], .5); m = m + V(random.uniform(-.06, .06), 0, random.uniform(-.06, .06))
        o.brilla(cono(pts[i], m, r * .75, r * .9, 4), col); o.brilla(cono(m, pts[i + 1], r * .9, r * .45, 4), col)

# =============== 0 · HORNITOS: basalto y lava ===============
BAS, BAS2, BAS3 = 0x45414a, 0x35323a, 0x57505a
def lava(co): return lin(0xff5a0a).lerp(lin(0xffc62a), min(1, max(0, noise.noise(co * 5) * 2 + .5)))

def w0_log(o):
    # haz de columnas hexagonales quebradas, cada una girada y de largo distinto
    for i, (dy, dz, r, c, x0, x1) in enumerate([(-.34, .4, .4, BAS, -1.75, 1.45), (.34, .38, .38, BAS2, -1.45, 1.75), (.02, .82, .37, BAS3, -1.6, 1.2), (.36, .86, .2, BAS2, -.4, 1.0), (-.42, .82, .17, BAS, -1.1, .3)]):
        x = x0; k = 0
        while x < x1 - .2:
            L = min(R(.6, 1.15), x1 - x); giro = R(0, 1.0)
            v, f = cono((x + .03, 0, 0), (x + L - .03, 0, 0), r, r * R(.9, 1.0), 6)
            M = Matrix.Translation((0, dy + R(-.04, .04), dz + R(-.05, .05))) @ Euler((giro, R(-.06, .06), R(-.06, .06))).to_matrix().to_4x4()
            cen = V(x + L / 2, 0, 0)
            o.duro(([M @ (q - cen) + cen for q in v], f), manchas(c, 0x6e646e, 3.5))
            o.brilla(cono((x + L - .045, dy, dz), (x + L + .035, dy, dz), r * .6, r * .6, 6), lava)
            x += L; k += 1
    grieta(o, [V(-1.4, .12, 1.2), V(-1.0, .24, 1.17), V(-.6, .16, 1.22), V(-.2, .27, 1.16), V(.2, .14, 1.21), V(.7, .25, 1.17), V(1.05, .14, 1.19)], .022, lava)
    for i in range(7):
        o.duro(canto((R(-1.7, 1.7), R(.5, .72), .1), (.26, .2, .18), (R(0, 1), R(0, 1), R(0, 3)), i), BAS2)

def w0_boulder(o):
    o.blando([(roca((0, 0, .9), (1.08, .98, .95), 14, .3, 4), manchas(0x3a3338, 0x55464a, 2))], voxel=.05, tris=4200, suave=2, rugoso=.07, escala_r=3)
    # grietas de lava que siguen la superficie
    rnd = random.Random(11)
    for k in range(8):
        a = k / 8 * TAU + rnd.uniform(-.3, .3); e = rnd.uniform(-.1, .5); pts = []
        for s in range(5):
            d = V(math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e))
            pts.append(V(d.x * 1.13, d.y * 1.03, .9 + d.z * 1.0))
            a += rnd.uniform(-.22, .22); e += rnd.uniform(.08, .26)
        grieta(o, pts, .045, lava)
    for i in range(5):
        a = i * 1.3 + .3; o.blando([(roca((math.cos(a) * 1.05, math.sin(a) * .95, .14), (.22, .2, .17), 5, .4, i), BAS2)], voxel=.04, tris=220, suave=1)

def w0_stump(o):
    o.blando([(cono((0, 0, 0), (0, 0, 1.75), 1.02, .42, 14), manchas(0x4b4046, 0x6b4a44, 2)), (toro((0, 0, 1.76), .4, .16), 0x5d4038)]
             + [(roca((math.cos(a) * r, math.sin(a) * r, z), (.3, .3, .26), 5, .4, int(a * 9 + z * 7)), manchas(0x3f373d, 0x5a454a, 3))
                for z, r, n in [(.18, .86, 9), (.6, .7, 7), (1.05, .56, 6), (1.48, .45, 5)] for a in [i / n * TAU + z for i in range(n)]],
             voxel=.048, tris=4600, suave=2, rugoso=.045, escala_r=4)
    o.brilla(elip((0, 0, 1.78), (.36, .36, .09)), lava)
    for i, a in enumerate((1.2, 2.3, .2, 4.4)):
        pts = [V(math.cos(a) * .52, math.sin(a) * .52, 1.82)]
        z = 1.62
        while z > (.35 if i < 2 else .9):
            a += R(-.12, .12); r = .46 + (1.75 - z) * .345 + .12; pts.append(V(math.cos(a) * r, math.sin(a) * r, z)); z -= .25
        grieta(o, pts, .06, lava); o.brilla(elip(pts[-1], (.09, .09, .11), sub=2), lava)

def arco_piedra(o, colfn, ancho_poste=.46, sem=0):
    """dos postes de bloques y un dintel; el hueco para agacharse queda igual que antes"""
    rnd = random.Random(sem)
    for x in (-1.55, 1.55):
        z = 0; i = 0
        while z < 3.9:
            h = rnd.uniform(.55, .8); w = ancho_poste * 2 * rnd.uniform(.85, 1.12) * (1.12 if z == 0 else 1)
            o.duro(canto((x + rnd.uniform(-.08, .08), rnd.uniform(-.04, .04), z + h / 2), (w, w * .98, h + .06), (rnd.uniform(-.05, .05), rnd.uniform(-.07, .07), rnd.uniform(-.35, .35)), sem + i + int(x * 9), .14), colfn)
            z += h; i += 1
    for i, x in enumerate((-1.45, -.5, .5, 1.45)):
        o.duro(canto((x, 0, 4.3 + rnd.uniform(-.09, .09)), (1.12, 1.05, rnd.uniform(.68, .86)), (0, rnd.uniform(-.09, .09), rnd.uniform(-.15, .15)), sem + 60 + i, .15), colfn)

def colgantes(o, colfn, base=3.95, punta=None, n=11, lados=6, largo=(1.2, 2.3), r=.17, sem=3, luz_punta=None, brillo=False):
    rnd = random.Random(sem)
    for i in range(n):
        x = -1.15 + i * 2.3 / (n - 1) + rnd.uniform(-.05, .05); y = (i % 3 - 1) * .2; L = rnd.uniform(*largo)
        a = V(x, y, base); b = V(x + rnd.uniform(-.06, .06), y, base - L); m = a.lerp(b, .55)
        P = une(cono(a, m, r, r * .72, lados), cono(m, b, r * .72, .015, lados))
        if brillo: o.brilla(P, colfn)
        else: o.duro(P, colfn)
        if luz_punta: o.brilla(une(cono(a.lerp(b, .84), b + V(0, 0, -.02), r * .3, .005, lados)), luz_punta)

def w0_vine(o):
    arco_piedra(o, manchas(0x3b3640, 0x574d55, 2), sem=2)
    colgantes(o, manchas(0x403a48, 0x6a5f75, 4), luz_punta=lava, n=10)
    grieta(o, [V(-1.3, .56, 4.2), V(-.6, .58, 4.35), V(.1, .57, 4.15), V(.7, .58, 4.33), V(1.35, .55, 4.2)], .04, lava)
    for x in (-1.55, 1.55):
        grieta(o, [V(x, .52, .3), V(x + .14, .54, 1.0), V(x - .08, .53, 1.6), V(x + .06, .52, 2.3)], .035, lava)

# =============== 1 · ATACAMA ===============
def w1_log(o):
    # cardón seco caído: tronco de madera clara acanalada y con los rombos huecos típicos
    eje = curva([(-1.72, 0, .5), (-.6, .06, .55), (.55, -.05, .48), (1.66, .02, .52)], 16)
    rad = [.4, .45, .47, .46, .44, .45, .48, .47, .45, .44, .43, .45, .46, .44, .42, .4]
    a_, b_ = lin(0xdab884), lin(0x8c6a44)
    def madera(co):
        ang = math.atan2(co.z - .52, co.y)
        t = min(1, max(0, .5 + math.cos(ang * 13 + noise.noise(co * 2) * 2) * 1.4))
        return b_.lerp(a_, t)
    o.blando([(tubo(eje, rad, 26), madera)], voxel=.03, tris=4200, suave=1, rugoso=.022, escala_r=6)
    for i in range(16):
        x = -1.5 + i * .2; ang = [.5, 1.5, 2.5, 1.0][i % 4]; j = int((x + 1.72) / 3.38 * 15)
        c = eje[j]; r = rad[j]
        p = V(x, c.y + math.cos(ang) * r * .97, c.z + math.sin(ang) * r * .97)
        o.duro(elip(p, (.1, .035, .045), (ang - math.pi / 2, 0, 0), sub=2), 0x3e2b1b, liso=True)
        q = p + V(.11, math.cos(ang) * .12, math.sin(ang) * .12)
        o.duro(cono(p + V(.11, 0, 0), q, .016, .002, 5), 0xf3e6c4)
    for x, s_ in ((-1.74, -1), (1.68, 1)):
        o.duro(toro((x, 0, .51), .29, .1, rot=(0, math.pi / 2, 0), n=20, m=7), 0xe4cd9c, liso=True)
        o.duro(cono((x - s_ * .05, 0, .51), (x, 0, .51), .24, .24, 14), 0x4a321f)

def cactus_brazo(o, pts, r, sem):
    """columna de cardón acanalada con espinas"""
    P = curva(pts, 14); n = len(P)
    rad = [r * (1 if i < n - 2 else (.86 if i == n - 2 else .5)) for i in range(n)]
    g, g2 = lin(0x4f9a45), lin(0x2f6e33)
    def col(co):
        p = min(P, key=lambda q: (q - co).length_squared); d = co - p
        return g2.lerp(g, min(1, max(0, .5 + math.cos(math.atan2(d.y, d.x + d.z * .7) * 9) * .9)))
    piezas = [(tubo(P, rad, 14), col)]
    for k in range(9):
        a = k / 9 * TAU
        piezas.append((tubo([p + V(math.cos(a), math.sin(a), 0) * rr * .93 for p, rr in zip(P[:-2], rad[:-2])], [rr * .2 for rr in rad[:-2]], 6), col))
        for p, rr in zip(P[1:-1:2], rad[1:-1:2]):
            d = V(math.cos(a), math.sin(a), 0); b = p + d * rr * 1.1
            o.duro(cono(b, b + d * .13 + V(0, 0, .05), .016, .001, 4), 0xf6edc0)
    o.blando(piezas, voxel=.03, tris=2400, suave=1)

def flor(o, p, col, r=.14):
    for i in range(7):
        a = i / 7 * TAU
        o.duro(elip(V(*p) + V(math.cos(a) * r, math.sin(a) * r, .03), (r * .75, r * .38, r * .2), (0, -.35, a), sub=2), col, liso=True)
    o.brilla(elip(V(*p) + V(0, 0, .08), (r * .4, r * .4, r * .3), sub=2), 0xffd23a)

def w1_boulder(o):
    cactus_brazo(o, [(0, 0, 0), (0, 0, .9), (0, 0, 1.95)], .42, 1)
    cactus_brazo(o, [(.25, 0, .75), (.82, 0, .92), (.88, 0, 1.35), (.88, 0, 1.75)], .23, 2)
    cactus_brazo(o, [(-.25, 0, 1.0), (-.78, 0, 1.12), (-.84, 0, 1.45), (-.84, 0, 1.72)], .21, 3)
    for p in [(0, 0, 2.08), (.88, 0, 1.86), (-.84, 0, 1.82)]: flor(o, p, 0xff6f9c)
    for i in range(7):
        a = i * .95; o.blando([(roca((math.cos(a) * .78, math.sin(a) * .6, .08), (.2, .18, .13), 4, .4, i + 20), 0xb98a5e)], voxel=.035, tris=180, suave=1)

def w1_stump(o):
    col = estratos([0xc4673a, 0xe0a367, 0xa9542f, 0xd48a50, 0xeec084], .2)
    o.blando([(roca((0, 0, .14), (.92, .85, .28), 8, .3, 5), col), (cono((0, 0, .1), (0, 0, .75), .68, .42, 16), col),
              (cono((0, 0, .7), (.03, 0, 1.3), .4, .52, 16), col), (roca((.04, 0, 1.6), (1.08, .95, .4), 12, .22, 8), col),
              (roca((-.12, .05, 1.9), (.62, .58, .24), 7, .3, 9), col)], voxel=.045, tris=5200, suave=3, rugoso=.04)
    for i in range(6):
        a = i * 1.1; o.blando([(roca((math.cos(a) * .95, math.sin(a) * .82, .07), (.17, .15, .11), 4, .4, i + 30), 0xbd7442)], voxel=.035, tris=160, suave=1)

def w1_vine(o):
    # arco natural de arenisca: una sola pieza continua, con capas de sedimento bien marcadas
    col = estratos([0xc4673a, 0xe0a367, 0xa9542f, 0xd48a50, 0xeec084], .24, .07)
    c = curva([(-1.72, 0, -.15), (-1.55, 0, 1.6), (-1.52, 0, 3.0), (-1.05, 0, 3.86), (0, 0, 4.02), (1.05, 0, 3.9), (1.52, 0, 3.05), (1.56, 0, 1.6), (1.72, 0, -.15)], 33)
    R = [.64, .46, .36, .5, .56, .52, .5, .36, .42, .66]
    radios = []
    for k in range(33):
        t = k / 32 * (len(R) - 1); i = min(len(R) - 2, int(t)); f = t - i
        radios.append(R[i] * (1 - f) + R[i + 1] * f)
    P = [(tubo(c, radios, 12), col)]
    P += [(roca((s * 1.85, .05, .12), (.55, .6, .34), 6, .3, s + 41), col) for s in (-1, 1)]
    o.blando(P, voxel=.05, tris=5600, suave=1, rugoso=.075, escala_r=3.2)
    colgantes(o, col, base=3.55, n=7, lados=6, largo=(.3, .95), r=.17, sem=8)

# =============== 2 · TOQUI ===============
def corteza(co):
    a = math.atan2(co.z - .52, co.y)
    t = noise.noise(V(co.x * 3.2, a * 5.5, 0)); return lin(0x6b4d36).lerp(lin(0x3d2a1e), min(1, max(0, t * 3 + .35)))

def escamas_cil(o, a, b, r, paso=.22, col=0x7a5a40, sem=0):
    a, b = V(*a), V(*b); d = (b - a); L = d.length; d.normalize(); u = d.orthogonal().normalized(); w = d.cross(u)
    n = int(TAU * r / paso); rnd = random.Random(sem); P = []
    for k in range(int(L / paso)):
        for i in range(n):
            ang = (i + .5 * (k % 2)) / n * TAU
            nor = u * math.cos(ang) + w * math.sin(ang); c = a + d * (k + .5) * paso + nor * r
            tg = nor.cross(d)
            pts = [c + d * paso * .62, c + tg * paso * .5, c - d * paso * .62, c - tg * paso * .5]
            top = c + nor * paso * .28 + d * paso * .15
            P.append((pts + [top], [[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4], [3, 2, 1, 0]]))
    o.duro(une(*P), manchas(col, 0x4a3426, 5))

def anillos(o, x, r, z=.52, s=1):
    for i, k in enumerate((1, .78, .56, .34, .14)):
        o.duro(cono((x, 0, z), (x + s * (.02 + i * .008), 0, z), r * k, r * k, 16), 0xd9b47e if i % 2 == 0 else 0xa87c4e)

def w2_log(o):
    o.blando([(cono((-1.72, 0, .52), (1.72, 0, .52), .5, .47, 18), corteza)], voxel=.05, tris=1800, suave=2, rugoso=.03)
    escamas_cil(o, (-1.62, 0, .52), (1.62, 0, .52), .47, .26, 0x80603f, 4)
    anillos(o, 1.72, .47, s=1); anillos(o, -1.72, .49, s=-1)
    for x, a in [(-.7, .2), (.6, -.35)]:
        o.blando([(tubo([V(x, 0, .9), V(x + a * .6, .05, 1.3)], [.13, .08], 9), corteza)], voxel=.035, tris=300, suave=1)
        ramillete(o, V(x + a * .6, .05, 1.34), .34, sem=int(x * 9))
    musgo(o, [(-1.1, .15, 1.0), (.1, -.1, 1.02), (1.1, .1, .98)])

def musgo(o, pts, r=.22):
    for i, p in enumerate(pts):
        o.blando([(roca(p, (r * 1.3, r, r * .35), 7, .5, i + 40), manchas(0x5e9a3c, 0x86bd4e, 8))], voxel=.028, tris=240, suave=1)

def hoja(p, d, L, ancho, comba=.0, eje_up=(0, 0, 1)):
    p, d = V(*p), V(*d).normalized(); s = d.cross(V(*eje_up))
    if s.length < .1: s = d.cross(V(1, 0, 0))
    s.normalize(); n = s.cross(d).normalized()
    m = p + d * L * .45 + n * comba * L; t = p + d * L - n * comba * L * .4
    return ([p, m + s * ancho, t, m - s * ancho, m + n * ancho * .45], [[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4], [0, 3, 2, 1]])

def ramillete(o, c, L, n=14, sem=0, col=0x3f8f3a):
    rnd = random.Random(sem); P = []
    for i in range(n):
        a = i * 2.4; e = rnd.uniform(.1, 1.35)
        P.append(hoja(c, (math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e)), L * rnd.uniform(.7, 1.15), L * .12, .12))
    o.duro(une(*P), manchas(col, 0x6fb344, 6))

def w2_boulder(o):
    # piña gigante de araucaria: escamas en espiral
    c = V(0, 0, 1.02); rx, rz = .86, .98
    o.blando([(elip(c, (rx, rx, rz)), 0x5a4020)], voxel=.06, tris=900, suave=1)
    N = 130; P = [[], []]
    for i in range(N):
        t = (i + .5) / N; z = 1 - 2 * t; r = (1 - z * z) ** .5; a = i * 2.39996
        p = c + V(math.cos(a) * r * rx, math.sin(a) * r * rx, z * rz)
        n = V(math.cos(a) * r / rx, math.sin(a) * r / rx, z / rz).normalized()
        u = (V(0, 0, 1) - n * n.z)
        u = u.normalized() if u.length > .05 else V(1, 0, 0)
        s = n.cross(u); k = .145 + .03 * r
        base = [p + u * k, p + s * k * .95, p - u * k, p - s * k * .95]
        punta = p + n * .24 + u * .09
        P[i % 3 == 0].append((base + [punta], [[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4], [3, 2, 1, 0]]))
    o.duro(une(*P[0]), manchas(0x9a7c34, 0x6f7f2e, 3)); o.duro(une(*P[1]), manchas(0x7a5a26, 0x9a7c34, 3))
    o.duro(cono((0, 0, 1.95), (.12, 0, 2.18), .12, .06, 8), 0x5a4020)
    ramillete(o, V(.35, .5, .06), .5, 9, 5); ramillete(o, V(-.55, .4, .05), .42, 8, 9)

def w2_stump(o):
    o.blando([(cono((0, 0, 0), (0, 0, 1.25), .56, .46, 16), 0x6b4a30)], voxel=.05, tris=900, suave=1)
    escamas_cil(o, (0, 0, 0), (0, 0, 1.3), .5, .24, 0x8a6a44, 9)
    P = []; Q = []
    for i in range(13):
        a = i / 13 * TAU + .2; alto = 1.0 if i % 2 else .62
        d = V(math.cos(a), math.sin(a), 0)
        raq = curva([V(0, 0, 1.25), V(0, 0, 1.25) + d * .45 + V(0, 0, .55 * alto + .2), d * .95 + V(0, 0, 1.45 + .5 * alto), d * 1.22 + V(0, 0, 1.15 + .4 * alto)], 10)
        P.append(tubo(raq, [.035 - .003 * k for k in range(10)], 5))
        for k in range(2, 10):
            tg = (raq[k] - raq[k - 1]).normalized(); lat = tg.cross(V(0, 0, 1)).normalized()
            for s in (-1, 1):
                Q.append(hoja(raq[k], lat * s + tg * .8, .3 * (1 - abs(k - 5) / 12), .04, .1))
    o.duro(une(*P), 0x3f7a2a, liso=True); o.duro(une(*Q), manchas(0x3f9a38, 0x78bc3e, 3))
    o.blando([(elip((0, 0, 1.38), (.26, .26, .36)), manchas(0xd9a63a, 0xb8782a, 12))], voxel=.03, tris=600, suave=0, rugoso=.035, escala_r=14)

def w2_vine(o):
    o.blando([(cono((-1.6, 0, 0), (-1.55, 0, 4.7), .5, .34, 16), corteza)] + [(tubo([V(-1.6, 0, .25), V(-1.6 + math.cos(a) * .75, math.sin(a) * .6, .04)], [.24, .1]), corteza) for a in (0, 1.7, 3.3, 4.8)], voxel=.06, tris=1600, suave=2, rugoso=.035)
    escamas_cil(o, (-1.59, 0, .35), (-1.55, 0, 4.6), .42, .3, 0x80603f, 2)
    rama = curva([(-1.55, 0, 4.15), (-.5, 0, 4.42), (.6, 0, 4.3), (1.55, 0, 4.0)], 14)
    o.blando([(tubo(rama, [.3 - .013 * k for k in range(14)], 12), corteza)], voxel=.045, tris=1100, suave=1, rugoso=.025)
    Q = []; rnd = random.Random(6)
    for i in range(9):
        x = -.98 + i * .29; y = (i % 3 - 1) * .22; top = V(x, y, 4.3 - abs(x) * .08); L = rnd.uniform(1.3, 2.35)
        eje = curva([top, top + V(.05, 0, -L * .5), top + V(rnd.uniform(-.1, .1), 0, -L)], 11)
        Q.append(tubo(eje, [.05] * 11, 5))
        hojas = []
        for k, p in enumerate(eje[1:]):
            for j in range(6):
                a = j / 6 * TAU + k * .7
                hojas.append(hoja(p, (math.cos(a) * .7, math.sin(a) * .7, -.72), .26 * (1 - k / 22), .055, .05))
        o.duro(une(*hojas), manchas(0x2f7a34, 0x5ea63e, 4))
    o.duro(une(*Q), 0x4a5a26, liso=True)

# =============== 3 · LOMA KOKEN ===============
def veta(c1, c2):
    a, b = lin(c1), lin(c2)
    def f(co): t = noise.noise(V(co.x * .9, co.y * 9, co.z * 9)); return a.lerp(b, min(1, max(0, t * 3 + .4)))
    return f
def percebes(o, pts):
    for i, p in enumerate(pts):
        p = V(*p); o.duro(cono(p, p + V(0, .02, .09), .1, .055, 9), 0xece5d2); o.duro(cono(p + V(0, .02, .085), p + V(0, .02, .1), .032, .02, 7), 0x5a5048)

def w3_log(o):
    mad = veta(0xcbbfa6, 0x8f806a)
    eje = curva([(-1.7, .02, .5), (-.6, -.05, .46), (.5, .04, .52), (1.6, 0, .5)], 12)
    o.blando([(tubo(eje, [.38, .46, .48, .46, .43, .45, .48, .46, .42, .43, .46, .5], 16), mad),
              (tubo([V(.6, 0, .7), V(.95, .12, 1.2), V(.85, .2, 1.5)], [.2, .13, .07]), mad),
              (tubo([V(-.8, 0, .7), V(-1.05, -.1, 1.12), V(-1.38, -.12, 1.28)], [.18, .12, .06]), mad)]
             + [(tubo([V(1.55, 0, .5), V(1.82, math.cos(a) * .55, .55 + math.sin(a) * .5), V(1.84, math.cos(a) * .8, .55 + math.sin(a) * .66)], [.2, .11, .05]), mad) for a in (.3, 1.4, 2.6, 3.9, 5.3)],
             voxel=.035, tris=5000, suave=2, rugoso=.025, escala_r=5)
    anillos(o, -1.72, .34, .5, s=-1)
    percebes(o, [(-.5, .42, .68), (-.36, .45, .52), (-.62, .44, .46), (.25, .3, .92), (1.05, .43, .6)])
    for i in range(14):
        x = R(-1.5, 1.4); p = V(x, R(.42, .5), R(.2, .7))
        o.duro(hoja(p, (R(-.3, .3), .3, -1), R(.3, .55), .06, .12, (0, 1, 0)), manchas(0x3d7a48, 0x6aa04a, 7))

def w3_boulder(o):
    z = 0
    for i, (rx, rz, c) in enumerate([(1.12, .42, 0x7f929c), (.88, .34, 0x93a1a0), (.64, .28, 0x6d828e), (.42, .22, 0x9fb0b4), (.25, .17, 0x7f929c)]):
        o.blando([(roca(((i % 2) * .08 - .04, 0, z + rz * .9), (rx, rx * .82, rz), 7, .18, i + 60), manchas(c, 0x55666f, 4.5, .18))], voxel=.035, tris=1300 - i * 180, suave=3, rugoso=.022)
        z += rz * 1.68
    musgo(o, [(.45, .38, .72), (-.5, .2, .75), (.1, .25, 1.22)], .2)
    percebes(o, [(-.7, .7, .45), (-.52, .78, .36), (.6, .66, .5)])
    for i in range(6):
        a = i * 1.05 + .4; o.blando([(roca((math.cos(a) * 1.02, math.sin(a) * .8, .08), (.19, .17, .12), 3, .2, i + 70), 0xb9bfb4)], voxel=.03, tris=180, suave=2)

def w3_stump(o):
    # amonite gigante de pie: espiral que crece, con costillas
    c = V(0, 0, 1.08); vueltas = 2.9; N = 150
    pts, rad = [], []
    for i in range(N):
        t = i / (N - 1); a = t * vueltas * TAU - 1.9; k = math.exp(-(1 - t) * 1.95)
        pts.append(c + V(math.cos(a) * .72 * k, 0, math.sin(a) * .72 * k)); rad.append(.37 * k)
    def col(co):
        d = co - c; rr = math.hypot(d.x, d.z); a = math.atan2(d.z, d.x)
        return lin(0xe9cf9a).lerp(lin(0xa9743f), min(1, max(0, math.sin(a * 17 + rr * 7) * 1.6)))
    o.blando([(tubo(pts, rad, 14), col)], voxel=.028, tris=5200, suave=1)
    for i in range(26, N - 3, 4):
        t = (pts[i + 1] - pts[i - 1]).normalized(); u = V(0, 1, 0); s = t.cross(u).normalized(); r = rad[i]
        arco = [pts[i] + (u * math.cos(b) * r * 1.02 + s * math.sin(b) * r * 1.02) for b in [(-.75 + 1.5 * k / 9) * math.pi for k in range(10)]]
        o.duro(une(*[cono(arco[k], arco[k + 1], r * .12, r * .12, 5, tapa=False) for k in range(9)]), 0xf3e2b8, liso=True)
    o.blando([(roca((0, 0, .1), (1.02, .7, .26), 10, .35, 80), manchas(0x6f8791, 0x8fa4a8, 3))], voxel=.04, tris=900, suave=2, rugoso=.03)
    percebes(o, [(-.75, .5, .25), (.8, .45, .24), (.66, .56, .2)])

def w3_vine(o):
    pie = manchas(0x6a818d, 0x8aa2aa, 2)
    arco_piedra(o, pie, sem=12)
    hielo = lambda co: lin(0x3fb8d8).lerp(lin(0xc8fbff), min(1, max(0, (3.6 - co.z) / 2 + noise.noise(co * 6) * .5)))
    colgantes(o, hielo, n=11, lados=6, largo=(1.2, 2.3), r=.18, sem=5, luz_punta=0xd8ffff)
    musgo(o, [(-1.3, .3, 4.62), (.2, .2, 4.68), (1.35, .3, 4.6)], .26)
    for x in (-1.55, 1.55): percebes(o, [(x - .1, .5, .6), (x + .12, .53, .44), (x, .52, .3)])

# =============== 4 · CERRO GUIDO ===============
def w4_log(o):
    bandas = [lin(c) for c in (0xb4804e, 0x7d5540, 0xd1a86a, 0x93684a, 0x5e4a48, 0xc08a4c)]
    def col(co):
        k = co.x * 3.3 + noise.noise(V(co.x * 2, co.y * 3, co.z * 3)) * 1.8
        return bandas[int(k) % 6]
    x = -1.75
    for i, L in enumerate((.95, .8, 1.02, .68)):
        r = .5 - .015 * i
        o.blando([(cono((x + .03, 0, .52 + (i % 2) * .03), (x + L - .03, 0, .52 - (i % 2) * .02), r, r * .97, 14), col)], voxel=.038, tris=900, suave=1, rugoso=.03, escala_r=5)
        x += L
    anillos(o, x - .02, .42, s=1); anillos(o, -1.73, .44, s=-1)
    for i in range(9):
        a = i * .8; o.duro(canto((R(-1.5, 1.5), .55 + R(-.05, .12), .08), (.2, .16, .14), (R(0, 1), R(0, 1), a), i), [0xc99a5e, 0x8a6248, 0xdcc08a][i % 3])

def liquen(o, pts, r=.16, col=0xe0a030):
    for i, p in enumerate(pts):
        o.blando([(roca(p, (r, r * .4, r * .8), 6, .6, i + 90), manchas(col, 0xf0c850, 12))], voxel=.022, tris=140, suave=0)

def matas(o, pts, col=0xd2ae4c, L=.55, n=16):
    P = []; rnd = random.Random(len(pts) * 7)
    for p in pts:
        for i in range(n):
            a = i * 2.4; e = rnd.uniform(.7, 1.45)
            P.append(hoja(p, (math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e)), L * rnd.uniform(.6, 1.1), L * .045, .14))
    o.duro(une(*P), manchas(col, 0x9a7a2e, 6))

def w4_boulder(o):
    z = 0
    for i, (w, h, c) in enumerate([(2.3, .46, 0x8d8272), (2.02, .38, 0xb59a70), (1.72, .4, 0x7b7266), (1.3, .33, 0xc0a47a), (.86, .3, 0x93877a)]):
        o.duro(canto(((i % 2) * .14 - .07, (i % 2) * .08 - .04, z + h / 2), (w, 1.5 - i * .14, h), (0, 0, R(-.2, .2)), i + 3, .09), manchas(c, 0x6c6258, 4, .2))
        z += h - .015
    liquen(o, [(-.7, .72, .3), (.45, .6, .95), (-.2, .52, 1.45)])
    matas(o, [(-1.05, .55, 0), (1.08, .4, 0)])

def w4_stump(o):
    P = [V(0, 0, 0), V(.05, 0, .8), V(-.02, 0, 1.55), V(.08, 0, 2.15)]
    o.blando([(tubo(P, [.72, .62, .5, .26], 7), manchas(0x8f8d86, 0x6e6a66, 3)), (canto((.35, 0, .4), (.7, .8, 1.0), (0, .12, .3), 4), 0x7d7a74),
              (canto((-.34, .05, .85), (.55, .7, 1.2), (0, -.1, -.2), 7), 0x9a968c)], voxel=.045, tris=3200, suave=1, rugoso=.07, escala_r=2.4)
    liquen(o, [(.3, .55, 1.1), (-.35, .5, .65), (.02, .42, 1.75), (.45, .45, .5)], .2)
    matas(o, [(-.75, .3, 0), (.7, .42, 0), (.05, .72, 0)])

def w4_vine(o):
    for x in (-1.55, 1.55):
        z = 0
        for i in range(6):
            h = .7
            o.duro(canto((x + (i % 2) * .08 - .04, 0, z + h / 2), (1.02 - i * .045, 1.08 - (i % 2) * .08, h), (0, 0, R(-.12, .12)), i + int(x * 5), .08), manchas(0x9a8f7e if i % 2 else 0x847a6c, 0x665e54, 3.5, .2))
            z += h - .012
    o.duro(canto((0, 0, 4.4), (4.0, 1.15, .62), (0, .012, 0), 31, .1), manchas(0x8f877a, 0x6c655c, 3, .2))
    o.duro(canto((-.05, 0, 3.92), (3.0, 1.0, .34), (0, -.01, 0), 33, .08), manchas(0xb59a72, 0x8a7458, 3, .2))
    Q = []; rnd = random.Random(2)
    for i in range(120):
        x = rnd.uniform(-1.05, 1.05); y = rnd.uniform(-.35, .35); L = rnd.uniform(.7, 2.3)
        Q.append(hoja((x, y, 3.8), (rnd.uniform(-.1, .1), rnd.uniform(-.06, .06), -1), L, .035, .03, (0, 1, 0)))
    o.duro(une(*Q), manchas(0xcfae50, 0x8f7228, 5))
    liquen(o, [(-1.2, .6, 4.45), (.6, .6, 4.5), (1.55, .56, 1.6)], .22)

# =============== piezas de los peligros ===============
def h_roca(o):
    o.blando([(roca((0, 0, 0), (1.05, 1.0, .9), 13, .3, 101), manchas(0x8f8070, 0xb5a184, 2))], voxel=.055, tris=3200, suave=1, rugoso=.09, escala_r=2.6)

def h_raiz(o):
    for i in range(8):
        a = i / 8 * TAU; h = 1.05 + .45 * ((i * 5) % 4) / 3; s = .35 + .15 * (i % 3)
        c = curva([(math.cos(a) * 1.05, math.sin(a) * .62, -.3), (math.cos(a) * .78, math.sin(a) * .42, h * .55),
                   (math.cos(a + .8) * s, math.sin(a + .8) * s * .6, h), (math.cos(a + 1.8) * .5, math.sin(a + 1.8) * .35, h * .72)], 14)
        o.blando([(tubo(c, [(.16 - .012 * (i % 3)) * (1 - .8 * k / 13) for k in range(14)], 9), manchas(0x7a5030, 0x4f321e, 6))], voxel=.028, tris=520, suave=1, rugoso=.02, escala_r=7)

# nombre → (función, voxel/AO)
NIVELES = {}
for p, fs in enumerate([(w0_log, w0_boulder, w0_stump, w0_vine), (w1_log, w1_boulder, w1_stump, w1_vine), (w2_log, w2_boulder, w2_stump, w2_vine),
                        (w3_log, w3_boulder, w3_stump, w3_vine), (w4_log, w4_boulder, w4_stump, w4_vine)]):
    for k, f in zip(('log', 'boulder', 'stump', 'vine'), fs): NIVELES['o%d_%s' % (p, k)] = f
NIVELES['h_roca'] = h_roca; NIVELES['h_raiz'] = h_raiz

from fosiles_pista import FOSILES
for p, f in enumerate(FOSILES): NIVELES['o%d_fosil' % p] = f

if __name__ == '__main__':
    out = sys.argv[1]
    lam = sys.argv[sys.argv.index('--lamina') + 1] if '--lamina' in sys.argv else None
    solo = sys.argv[sys.argv.index('--solo') + 1].split(',') if '--solo' in sys.argv else list(NIVELES)
    limpia(); hechos = []
    for n in solo:
        random.seed(n); o = Modelo(n); NIVELES[n](o)
        r = construye(o, alto_grad=.22); hechos.append(r)
        for x in r:
            if x: reduce(x, 9000 if n.endswith('fosil') else 4600)
        print(n, sum(len(p.vertices) - 2 for x in r if x for p in x.data.polygons), flush=True)
    if out != '-': exporta(out)
    if lam:
        cols = 5 if len(hechos) > 5 else len(hechos)
        lamina(hechos, lam, cols=cols, paso=(4.3, 5.4), res=2000, cam_el=16)
