"""Temporada 1, El Explorador: tres cofres fosilizados (cuerpo y tapa por separado, para abrirlos en 3D) y 16 objetos de explorador.
   python kit_explorador.py explorador_kit.glb carpeta_iconos [solo]      → después: python empaca.py carpeta_iconos ../iconos.js
   Frente del modelo = +Y; arriba = +Z. La tapa (nombre_t) gira en el eje X sobre la bisagra (0, BIS, 0)."""
import bpy, math, os, random, sys
from mathutils import Vector, Matrix, Euler, noise
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(AQUI, '..', '..', 'comun')); sys.path.insert(0, os.path.join(AQUI, '..', '..', 'poderes', 'blender'))
from modela import *
from kit_poderes import iconos, liso, xz, V
TAU = math.tau
HUESO, HUESO2, AMBAR = 0xf0dfb8, 0xb98f58, 0xffa41c
BW, BD, BH = .98, .64, .66     # medio ancho, medio fondo y alto del cuerpo
BIS = -BD + .15                # eje de la bisagra (el mismo número está en explorador.js)

# ---------- materiales por vértice ----------
def piedra(a, b, grieta, f=15):
    """capas de sedimento con grietas"""
    a, b, g = lin(a), lin(b), lin(grieta)
    def c(co):
        n = noise.noise(co * 2.1); t = .5 + .5 * math.sin(co.z * f + n * 4 + co.x * .8)
        r = a.lerp(b, t); k = abs(noise.noise(co * 2.7 + Vector((7, 3, 1))))
        return r.lerp(g, max(0, 1 - k / .05) * .8)
    return c
def hueso(o=0):
    a, b = lin(HUESO), lin(HUESO2)
    return lambda co: a.lerp(b, min(1, max(0, .32 + noise.noise(co * 5 + Vector((o, 0, 0))) * .9)))
def tela(a, b, f=6):
    a, b = lin(a), lin(b); return lambda co: a.lerp(b, min(1, max(0, .5 + noise.noise(co * f) * .9)))

# ---------- piezas de fósil ----------
def ammonite(c, r, y0=0, vueltas=2.6, gros=.42):
    """concha en espiral, plana, mirando al frente (+Y); las costillas van en el grosor"""
    P, R = [], []; N = 150
    for i in range(N):
        t = i / (N - 1); a = .5 + t * TAU * vueltas; q = r * (1 - t) ** .92 + r * .03
        P.append(V(c[0] + math.cos(a) * q, c[1] + r * .16 * t, c[2] + math.sin(a) * q)); R.append(max(.012, q * gros * (1 + .13 * math.sin(a * 13))))
    return tubo(P, R, 10)
def col_ammonite(c, r, a, b, pro):
    a, b, pro = lin(a), lin(b), lin(pro)
    def f(co):
        x, z = co.x - c[0], co.z - c[2]; an = math.atan2(z, x)
        k = .5 + .5 * math.sin(an * 13); return b.lerp(a, k).lerp(pro, .35 * (.5 + .5 * math.sin(math.hypot(x, z) / r * 9 + an)))
    return f
def largo(a, b, r, bola=1.55):
    """hueso largo con sus dos cabezas dobles"""
    a, b = V(*a), V(*b); d = (b - a).normalized(); n = d.cross(V(0, 1, 0)); n = n.normalized() if n.length > .1 else V(1, 0, 0)
    L = [tubo([a, a.lerp(b, .25), a.lerp(b, .5), a.lerp(b, .75), b], [r * 1.05, r * .85, r * .78, r * .85, r * 1.05], 10)]
    for p in (a, b):
        for s in (-1, 1): L.append(elip(p + n * s * r * .72, (r * bola * .72,) * 3, sub=2))
    return L
def diente(p, d, L, r):
    p, d = V(*p), V(*d).normalized(); return tubo([p, p + d * L * .35, p + d * L * .7, p + d * L], [r, r * .86, r * .5, .004], 8)
def garra(p, a, L, r, s=1):
    """garra curva en el plano XZ"""
    P = [V(*p)]; R = [r]
    for i in range(1, 8):
        t = i / 7; w = a + s * t * 1.25; P.append(P[-1] + V(math.cos(w), 0, math.sin(w)) * L / 7); R.append(max(.004, r * (1 - t) ** .8))
    return tubo(P, R, 10)
def hoja(p, a, L):
    d = V(math.cos(a), 0, math.sin(a)); n = V(-d.z, 0, d.x); p = V(*p); return placa([p, p + d * L * .5 + n * L * .24, p + d * L, p + d * L * .5 - n * L * .24], .03)

# ---------- cofres ----------
def cuerpo(o, roca, rug=.035, gordo=.13):
    g = gordo; h = BH / 2
    P = [caja((0, BD - g / 2, -h), (BW * 2, g, BH), bisel=.05), caja((0, -BD + g / 2, -h), (BW * 2, g, BH), bisel=.05), caja((0, 0, -BH + g / 2), (BW * 2, BD * 2, g), bisel=.05)]
    for s in (-1, 1): P.append(caja((s * (BW - g / 2), 0, -h), (g, BD * 2, BH), bisel=.05))
    o.blando([(p, roca) for p in P], voxel=.026, tris=5200, suave=2, rugoso=rug, escala_r=3)
def boveda(w, r, g, n=16, a0=0, a1=math.pi):
    """media bóveda maciza de lado a lado, con espesor g y los costados cerrados"""
    Vv, F = [], []; N = n + 1
    for x in (-w, w):
        for k in (r, r - g):
            for i in range(N):
                a = a0 + (a1 - a0) * i / n; Vv.append(Vector((x, math.cos(a) * k, math.sin(a) * k * .92)))
    A, B, C, D = 0, N, 2 * N, 3 * N
    for i in range(n):
        F += [(A + i, A + i + 1, C + i + 1, C + i), (B + i + 1, B + i, D + i, D + i + 1), (A + i + 1, A + i, B + i, B + i + 1), (C + i, C + i + 1, D + i + 1, D + i)]
    F += [(A, C, D, B), (A + n, B + n, D + n, C + n)]
    return Vv, F
def techo(o, roca, rug=.035, r=BD):
    P = [boveda(BW, r, .13)]
    for s in (-1, 1):       # costados: medio disco macizo
        P.append(boveda(.065, r, r - .02)); P[-1] = mueve(P[-1], Matrix.Translation((s * (BW - .065), 0, 0)))
    o.blando([(p, roca) for p in P], voxel=.026, tris=5200, suave=2, rugoso=rug, escala_r=3)
def arcoH(x, r, g, y=0, a0=.02, a1=math.pi - .02, n=14):
    """costilla que abraza la tapa"""
    return tubo([V(x, math.cos(a) * r, math.sin(a) * r * .95) for a in (a0 + (a1 - a0) * i / n for i in range(n + 1))], [g * (1 - .25 * abs(i / n - .5)) for i in range(n + 1)], 10)
def monton(o, piedras):
    """tesoro dentro: arena, huevos dorados y ámbar"""
    random.seed(5)
    o.blando([(elip((0, 0, -.2), (BW - .14, BD - .14, .17)), tela(0xffc648, 0xe08a1c))], voxel=.045, tris=700, suave=2, rugoso=.05)
    for i in range(22):
        x, y = random.uniform(-.72, .72), random.uniform(-.38, .4); z = -.05 - .1 * (x * x + y * y)
        t = Matrix.Translation((x, y, z)) @ Euler((random.uniform(.2, 1.3), random.uniform(-.6, .6), 0)).to_matrix().to_4x4()
        liso(o, mueve(cono((0, 0, -.018), (0, 0, .018), .1, .1, 14), t), 0xffd23a if i % 3 else 0xffe88a)
    for x, y, c, k in piedras: liso(o, elip((x, y, -.02), (.13 * k, .13 * k, .17 * k), (0, x * .6, 0), sub=2), c)

def cof1(o):
    """arenisca clara: huesos largos en los bordes y un ammonites pequeño por cerradura"""
    cuerpo(o, piedra(0xe2b878, 0xc48d4c, 0x7a4c22)); h = hueso()
    L = []
    for s in (-1, 1): L += largo((s * (BW + .0), BD + .0, -BH + .06), (s * (BW + .0), BD + .0, -.12), .085)
    L += largo((-.7, BD + .04, -BH + .05), (.7, BD + .04, -BH + .05), .075)
    o.blando([(p, h) for p in L], voxel=.02, tris=2200, suave=1)
    for p, a in (((-.62, BD + .03, -.3), .7), ((.6, BD + .03, -.36), 2.3)):       # hojas fósiles
        for k in range(4): o.duro(hoja((p[0] + math.cos(a) * .07 * k, p[1], p[2] + math.sin(a) * .07 * k), a + (.9 if k % 2 else -.9), .15), 0x8a5a2a)
    monton(o, [(-.35, .2, 0xfff0d0, 1), (.3, .15, 0xffb03a, 1)])
def cof1_t(o):
    techo(o, piedra(0xe6be80, 0xc99452, 0x7a4c22)); h = hueso(3)
    L = [arcoH(x, BD + .02, .07) for x in (-.72, .72)]
    o.blando([(p, h) for p in L], voxel=.02, tris=1500, suave=1)
    a = ((0, BD + .02, .14), .23); o.blando([(ammonite(*a), col_ammonite(*a, 0xffe0a0, 0x8a5222, 0xc87a34))], voxel=.012, tris=2600, suave=1)

def cof2(o):
    """basalto azul con cristales y un gran ammonites nacarado"""
    cuerpo(o, piedra(0x5f7f92, 0x3f5a70, 0x1c2c3a)); h = hueso(6)
    L = []
    for s in (-1, 1):
        for y in (BD, -BD): L.append(garra((s * (BW + .02), y * 1.02, -.08), -math.pi / 2, .66, .1, s * .35))
    for x in (-.45, 0, .45): L += [elip((x, BD + .03, -BH + .09), (.1, .08, .075), sub=2), diente((x, BD + .05, -BH + .1), (0, .5, 1), .16, .05)]
    o.blando([(p, h) for p in L], voxel=.02, tris=2600, suave=1)
    for x, z, a, L2, c in ((-.66, -.36, .25, .3, 0x6fe8ff), (-.55, -.4, -.35, .22, 0x9af4ff), (.62, -.36, -.2, .32, 0x4fc8ff), (.74, -.42, .4, .2, 0x9af4ff), (.5, -.44, -.6, .19, 0x6fe8ff)):
        p = V(x, BD - .02, z); d = V(math.sin(a), .55, math.cos(a)).normalized(); o.duro(cono(p, p + d * L2 * .7, .07, .062, 6), c); o.duro(cono(p + d * L2 * .7, p + d * L2, .062, .004, 6), 0xe0fcff)
    monton(o, [(-.36, .2, 0x7fd0ff, 1.05), (.05, .24, 0xfff0d0, 1.15), (.44, .14, 0xffb03a, 1)])
def cof2_t(o):
    techo(o, piedra(0x6a8b9e, 0x456178, 0x1c2c3a)); h = hueso(9)
    L = [arcoH(x, BD + .02, .062) for x in (-.82, -.55, .55, .82)]
    for i in range(7): L.append(elip((-.84 + i * .28, -.05, BD * .95 + .05), (.1, .085, .085), sub=2)); L.append(diente((-.84 + i * .28, -.05, BD * .95 + .08), (0, -.35, 1), .17, .05))
    o.blando([(p, h) for p in L], voxel=.02, tris=3000, suave=1)
    a = ((0, BD + .05, .2), .37); o.blando([(ammonite(*a), col_ammonite(*a, 0xd8fbf2, 0x2f8c9c, 0xe6a8ff))], voxel=.015, tris=3400, suave=1)

def cof3(o):
    """cráneo de depredador: la caja es la mandíbula y la tapa el cráneo, con ojos de ámbar"""
    cuerpo(o, piedra(0x7a5238, 0x553420, 0x2a140a)); h = hueso(12)
    L = [tubo([V(-BW - .02, -BD * .7, -.16), V(-BW - .04, BD * .6, -.21), V(-BW * .72, BD + .05, -.24), V(0, BD + .08, -.26), V(BW * .72, BD + .05, -.24), V(BW + .04, BD * .6, -.21), V(BW + .02, -BD * .7, -.16)], [.09, .1, .105, .11, .105, .1, .09], 12)]
    for s in (-1, 1):
        for i, x in enumerate((.23, .47, .7)): L.append(diente((s * x, BD + .08, -.2), (0, .1, 1), .21 - .02 * i, .06))
        L += largo((s * (BW + .02), BD - .02, -BH + .05), (s * (BW + .02), BD - .02, -.22), .085)
        L.append(garra((s * .5, BD + .04, -BH + .1), math.pi / 2 + s * 1.1, .34, .07, s))
    o.blando([(p, h) for p in L], voxel=.02, tris=4600, suave=1)
    liso(o, elip((0, BD + .05, -.48), (.135, .1, .145)), AMBAR); liso(o, toro((0, BD + .05, -.48), .17, .035, (math.pi / 2, 0, 0), n=24), 0xffd75a)
    monton(o, [(-.42, .18, 0xff8a3a, 1.15), (.02, .26, 0xffd23a, 1.35), (.46, .16, 0x9a6af0, 1.15)])
def cof3_t(o):
    techo(o, piedra(0x86593c, 0x5d3a24, 0x2a140a)); h = hueso(15); osc = 0x2a140a
    # hocico, cejas y mejillas en hueso
    L = [(tubo([V(-BW - .02, -.1, .08), V(-BW * .95, BD * .72, .1), V(-BW * .6, BD + .07, .12), V(0, BD + .12, .13), V(BW * .6, BD + .07, .12), V(BW * .95, BD * .72, .1), V(BW + .02, -.1, .08)], [.09, .1, .12, .13, .12, .1, .09], 12), h),
         (elip((0, BD * .72, .4), (.3, .26, .24)), h), (elip((0, BD * .2, .6), (.36, .4, .12)), h)]
    for s in (-1, 1):
        L += [(tubo([V(s * .22, BD * .86, .5), V(s * .46, BD * .84, .6), V(s * .74, BD * .6, .56), V(s * .92, BD * .3, .4)], [.09, .115, .11, .07], 10), h),
              (tubo([V(s * .92, BD * .35, .4), V(s * .95, BD * .62, .22), V(s * .8, BD * .86, .12)], [.07, .08, .09], 10), h), (tubo([V(s * .24, BD * .9, .46), V(s * .27, BD * .98, .28), V(s * .34, BD + .04, .14)], [.09, .085, .09], 10), h),
              (elip((s * .11, BD + .13, .34), (.045, .06, .07), (0, s * .4, 0), sub=2), osc)]
        for i, x in enumerate((.12, .34, .58, .8)): L.append((diente((s * x, BD + .19 - .09 * i * i / 6, .08), (0, .12, -1), .33 - .035 * i, .078), h))
        L.append((garra((s * .55, BD * .5, .6), math.pi / 2 - s * .5, .46, .12, s * .9), h))
    o.blando(L, voxel=.02, tris=8000, suave=1)
    for s in (-1, 1): o.brilla(elip((s * .56, BD * .82, .34), (.145, .1, .12), (0, s * -.25, 0)), 0xffb21e); o.duro(caja((s * .56, BD * .82 + .095, .34), (.035, .03, .17), bisel=.012), osc)

# ---------- objetos de explorador ----------
CUERO, CUERO2, METAL, METAL2, MADERA, KAKI, KAKI2 = 0xa35a26, 0x70380f, 0xc9d3da, 0x7e8c96, 0xb8763a, 0xc8a866, 0x9a7a40
def ex_libreta(o):
    M = Matrix.Rotation(.16, 4, 'Y')
    for p, c in ((caja((0, -.07, 0), (1.12, .05, 1.42), bisel=.05), tela(CUERO, CUERO2)), (caja((.03, 0, 0), (1.02, .13, 1.32), bisel=.03), 0xf6e8c4), (caja((0, .08, 0), (1.12, .05, 1.42), bisel=.05), tela(CUERO, CUERO2)), (caja((-.5, .0, 0), (.14, .2, 1.43), bisel=.05), CUERO2)): o.duro(mueve(p, M), c, liso=False)
    liso(o, mueve(caja((.4, .02, 0), (.1, .22, 1.45), bisel=.03), M), 0x3a6a2a)
    a = ((-.04, .13, .12), .25); o.blando([(mueve(ammonite(*a), M), col_ammonite(*a, 0xffe6a8, 0xa86a24, 0xe0a040))], voxel=.013, tris=1500, suave=1)
    p, q = V(.62, .16, -.62), V(.86, .16, .5); liso(o, cono(p, q, .055, .055, 12), 0xf2b62a); d = (q - p).normalized(); liso(o, cono(p, p - d * .15, .055, .008, 12), 0xf0d8b0); liso(o, cono(q, q + d * .1, .06, .06, 12), 0xe86a6a)
def ex_lupa(o):
    c = V(-.16, 0, .26); liso(o, toro(c, .5, .085, (math.pi / 2, 0, 0), n=40), 0xe0a63a); liso(o, elip(c, (.47, .07, .47), sub=4), lambda co: lin(0xe8fbff).lerp(lin(0x7cc8e8), min(1, math.hypot(co.x - c.x, co.z - c.z) / .5)))
    d = V(.62, 0, -.78).normalized(); liso(o, cono(c + d * .56, c + d * .7, .1, .085, 16), METAL); o.blando([(tubo([c + d * q for q in (.68, .85, 1.05, 1.25, 1.34)], [.085, .1, .115, .12, .06], 14), tela(0x8a4a20, 0x5c2c0e))], voxel=.02, tris=900, suave=1)
    for i, (x, z, l) in enumerate(((-.36, .42, .16), (-.28, .52, .09))): o.brilla(mueve(caja((0, 0, 0), (.05, .02, l), bisel=.008), Matrix.Translation((x, .085, z)) @ Matrix.Rotation(.7, 4, 'Y')), 0xffffff)
def ex_brocha(o):
    M = Matrix.Rotation(.6, 4, 'Y')
    o.blando([(mueve(tubo([V(0, 0, z) for z in (.02, .2, .5, .8, .95)], [.13, .1, .085, .11, .05], 14), M), tela(0xd0843a, 0xa85c1e))], voxel=.02, tris=900, suave=1)
    liso(o, mueve(caja((0, 0, -.1), (.5, .2, .3), bisel=.05), M), METAL)
    for i in range(3): liso(o, mueve(elip((-.14 + i * .14, .11, -.1), (.025, .015, .025), sub=2), M), METAL2)
    random.seed(2)
    for i in range(46):
        x, y = random.uniform(-.21, .21), random.uniform(-.07, .07); o.duro(mueve(tubo([V(x, y, -.22), V(x * 1.12, y, -.5), V(x * 1.3, y * 1.4, -.82 - random.uniform(0, .1))], [.03, .03, .008], 5), M), random.choice((0xf4dca8, 0xe8c684, 0xd8ae66)))
def ex_brujula(o):
    liso(o, cono((0, -.12, 0), (0, .06, 0), .72, .72, 44), ORO3); liso(o, toro((0, .06, 0), .68, .085, (math.pi / 2, 0, 0), n=44), 0xffd766); liso(o, cono((0, .06, 0), (0, .11, 0), .63, .63, 44), 0xfff8e0)
    for i in range(16):
        a = i * TAU / 16; r = .1 if i % 4 == 0 else .05; o.duro(mueve(caja((0, .118, .54 - r / 2), (.035, .02, r), bisel=.005), Matrix.Rotation(a, 4, 'Y')), 0x5a3010)
    M = Matrix.Rotation(.5, 4, 'Y')
    for s, c in ((1, 0xe0301e), (-1, 0x3c4e5c)): o.duro(mueve(xz([(-.1, 0), (0, .46 * s), (.1, 0)], .13, .18), M), c)
    liso(o, elip((0, .17, 0), (.075, .05, .075), sub=2), ORO3); liso(o, toro((0, -.03, .86), .13, .045, (math.pi / 2, 0, 0), n=20), ORO3); liso(o, cono((0, -.03, .66), (0, -.03, .78), .09, .08, 14), 0xffd766)
ORO3 = 0xd9962a
def ex_sombrero(o):
    def ala(t):
        a = t; return V(math.cos(a) * .98, math.sin(a) * .74, -.22 + .11 * math.cos(2 * a))
    disco = elip((0, 0, 0), (.95, .71, .045), sub=5); disco = ([V(v.x, v.y, v.z - .22 + .11 * math.cos(2 * math.atan2(v.y / .71, v.x / .95)) * ((v.x / .95) ** 2 + (v.y / .71) ** 2)) for v in disco[0]], disco[1])
    P = [(disco, tela(0xd8b26a, 0xb88c44)), (tubo([ala(i * TAU / 40) for i in range(41)], [.045] * 41, 8), 0xa87a38), (elip((0, 0, .08), (.52, .45, .42), sub=4), tela(0xe0bc76, 0xc09450))]
    o.blando(P, voxel=.024, tris=3400, suave=2)
    o.blando([(tubo([V(math.cos(i * TAU / 30) * .525, math.sin(i * TAU / 30) * .455, -.07) for i in range(31)], [.06] * 31, 8), CUERO2)], voxel=.02, tris=900, suave=1)
    for i, a in enumerate((-.5, 0, .5)): liso(o, cono((a * .22, .5, .0), (a * .42, .52, .24), .05, .005, 8), HUESO)
    liso(o, elip((0, .53, -.05), (.1, .05, .08), sub=3), AMBAR)
def ex_martillo(o):
    M = Matrix.Rotation(.5, 4, 'Y')
    o.blando([(mueve(tubo([V(0, 0, z) for z in (-.9, -.6, -.3, .2, .5)], [.1, .115, .1, .07, .07], 14), M), tela(0x2f6ea8, 0x1f4c7c))], voxel=.022, tris=800, suave=1)
    for z in (-.75, -.6, -.45): liso(o, mueve(toro((0, 0, z), .112, .02, n=16), M), 0xf2b62a)
    P = [mueve(p, M) for p in (caja((-.24, 0, .6), (.34, .26, .27), bisel=.05), caja((0, 0, .6), (.28, .22, .24), bisel=.04), tubo([V(.1, 0, .6), V(.32, 0, .62), V(.52, 0, .56), V(.7, 0, .42)], [.13, .11, .075, .012], 10))]
    o.blando([(p, tela(METAL, METAL2, 3)) for p in P], voxel=.018, tris=1500, suave=1)
def ex_cantimplora(o):
    o.blando([(elip((0, 0, -.08), (.66, .3, .64), sub=4), tela(0x5f8a48, 0x3f6430))], voxel=.026, tris=1600, suave=1)
    liso(o, toro((0, 0, -.08), .655, .04, (math.pi / 2, 0, 0), n=40), CUERO2); liso(o, cono((0, 0, .5), (0, 0, .68), .17, .15, 18), METAL); liso(o, cono((0, 0, .68), (0, 0, .84), .19, .19, 18), CUERO)
    liso(o, tubo(curva([(-.6, 0, .1), (-.72, -.05, .6), (-.3, -.1, 1.0), (.3, -.1, 1.0), (.72, -.05, .6), (.6, 0, .1)], 24), [.04] * 24, 8), CUERO)
    from kit_poderes import huella; huella(o, (0, .28, -.08), 1.0, 0xf6e8c4)
def ex_pantalon(o):
    t = tela(KAKI, KAKI2, 5); P = [(caja((0, 0, .52), (.86, .38, .36), bisel=.1), t)]
    for s in (-1, 1): P += [(tubo([V(s * .22, 0, .4), V(s * .27, .02, 0), V(s * .3, 0, -.5), V(s * .31, 0, -.7)], [.235, .225, .205, .215], 16), t), (caja((s * .5, .06, -.12), (.13, .3, .32), bisel=.05), KAKI2)]
    o.blando(P, voxel=.026, tris=3000, suave=2)
    liso(o, caja((0, 0, .7), (.9, .42, .13), bisel=.04), CUERO2); liso(o, caja((0, .21, .7), (.19, .05, .17), bisel=.03), 0xffcf4a)
    for s in (-1, 1): o.duro(caja((s * .51, .22, -.01), (.16, .03, .1), bisel=.02), 0x7e6230); liso(o, caja((s * .29, .21, -.1), (.26, .04, .26), bisel=.05), 0x8a6a36); liso(o, cono((s * .31, 0, -.96), (s * .31, 0, -.72), .25, .235, 24), 0x8a6a36)
def ex_mochila(o):
    t = tela(0xd0722a, 0xa24e16, 5)
    o.blando([(caja((0, 0, -.05), (1.02, .56, 1.12), bisel=.2, seg=4), t), (caja((0, .34, -.3), (.66, .22, .5), bisel=.1, seg=3), tela(0xbc6220, 0x8e4210)), (caja((-.58, .04, -.32), (.2, .36, .46), bisel=.08, seg=3), 0x9a4a14), (caja((.58, .04, -.32), (.2, .36, .46), bisel=.08, seg=3), 0x9a4a14)], voxel=.028, tris=2600, suave=2)
    o.blando([(caja((0, .06, .42), (1.04, .6, .3), bisel=.12, seg=4), tela(0x8e4612, 0x6a300a))], voxel=.028, tris=900, suave=2)
    for s in (-1, 1): liso(o, caja((s * .27, .38, .2), (.1, .05, .5), bisel=.02), CUERO2); liso(o, caja((s * .27, .41, .04), (.16, .04, .13), bisel=.02), 0xffcf4a)
    liso(o, caja((0, .46, -.16), (.5, .05, .07), bisel=.02), CUERO2); liso(o, mueve(cono((-.56, 0, 0), (.56, 0, 0), .17, .17, 20), Matrix.Translation((0, 0, .74))), 0x5f8a48)
    for s in (-1, 1): liso(o, toro((s * .34, 0, .74), .175, .03, (0, math.pi / 2, 0), n=20), CUERO2)
    liso(o, toro((0, -.05, .62), .14, .035, (math.pi / 2, 0, 0), n=18), CUERO2)
def ex_pala(o):
    M = Matrix.Rotation(-.5, 4, 'Y')
    liso(o, mueve(cono((0, 0, -.2), (0, 0, .72), .062, .062, 14), M), tela(0xc88a48, 0x9a5e26)); liso(o, mueve(cono((-.21, 0, .86), (.21, 0, .86), .07, .07, 14), M), 0xd23a22)
    for s in (-1, 1): liso(o, mueve(tubo([V(0, 0, .66), V(s * .1, 0, .72), V(s * .19, 0, .86)], [.05] * 3, 8), M), METAL2)
    Q = [(-.3, -.24), (.3, -.24), (.31, -.62), (.2, -.86), (0, -1.0), (-.2, -.86), (-.31, -.62)]
    o.blando([(mueve(xz(Q, -.03, .05), M), tela(METAL, METAL2, 3)), (mueve(cono((0, 0, -.55), (0, 0, -.1), .05, .085, 12), M), METAL2)], voxel=.018, tris=1300, suave=1)
def ex_cuerda(o):
    a, b = lin(0xe8c488), lin(0xa87838); f = lambda co: a.lerp(b, .5 + .5 * math.sin(math.atan2(co.z, co.x) * 30 + math.hypot(co.x, co.z) * 40))
    for i, (r, y) in enumerate(((.62, -.12), (.56, .02), (.64, .14))): o.blando([(toro((.02 * i, y, .03 * i - .02), r, .1, (math.pi / 2, .05 * i, 0), n=48, m=10), f)], voxel=.022, tris=1500, suave=0)
    o.blando([(tubo(curva([(.1, .16, .56), (.4, .24, .86), (.8, .2, .74), (.94, .12, .3), (.86, .1, -.12)], 20), [.085] * 20, 10), f)], voxel=.022, tris=700, suave=0)
    for z in (.4, .56, .72): liso(o, toro((.0, .02, z), .2, .065, (0, 0, 0), n=20), 0xc89850)
def ex_mapa(o):
    N = 18; Vv = []; W = .84
    def y(t): return .07 * math.sin(t * TAU * 1.5)
    for g in (.02, -.02):
        for i in range(N + 1):
            t = i / N
            for z in (-.56, .56): Vv.append(V(-W + 2 * W * t, y(t) + g, z + .05 * math.sin(t * 7)))
    F = []; k = 2 * (N + 1)
    for i in range(N): a = 2 * i; F += [(a, a + 1, a + 3, a + 2), (k + a + 2, k + a + 3, k + a + 1, k + a), (a, a + 2, k + a + 2, k + a), (a + 1, k + a + 1, k + a + 3, a + 3)]
    F += [(0, k, k + 1, 1), (2 * N, 2 * N + 1, k + 2 * N + 1, k + 2 * N)]
    # se subdivide para poder pintar el papel, los bordes tostados y los cerros
    bm = bmesh.new(); vs = [bm.verts.new(v) for v in Vv]; [bm.faces.new([vs[i] for i in f]) for f in F]; bmesh.ops.triangulate(bm, faces=bm.faces); bmesh.ops.subdivide_edges(bm, edges=bm.edges, cuts=5, use_grid_fill=True); bm.verts.index_update()
    parte = ([v.co.copy() for v in bm.verts], [[v.index for v in f.verts] for f in bm.faces]); bm.free()
    def c(co):
        p = lin(0xf6e2b0).lerp(lin(0xe0bc78), .5 + .5 * noise.noise(co * 3)); d = max(abs(co.x) / W, abs(co.z) / .6); p = p.lerp(lin(0x9a5c24), max(0, (d - .8) / .2) * .8)
        if noise.noise(co * 2 + V(4, 0, 0)) > .22: p = p.lerp(lin(0x8ab860), .75)
        return p.lerp(lin(0x4aa0c8), .85) if abs(co.x + .45 - .12 * math.sin(co.z * 6)) < .06 else p
    liso(o, parte, c)
    pts = [(-.62, -.3), (-.42, -.12), (-.2, -.2), (0, .04), (.22, -.04), (.38, .16)]
    for (x, z) in pts: liso(o, elip((x, y((x + W) / 2 / W) + .03, z), (.045, .02, .045), sub=2), 0xc8301c)
    for s in (-1, 1): o.duro(mueve(caja((0, 0, 0), (.3, .04, .075), bisel=.012), Matrix.Translation((.56, y((.56 + W) / 2 / W) + .04, .3)) @ Matrix.Rotation(s * math.pi / 4, 4, 'Y')), 0xd8281a)
    for s in (-1, 1): liso(o, mueve(cono((0, 0, -.62), (0, 0, .62), .085, .085, 18), Matrix.Translation((s * (W + .02), 0, .0))), 0xe6c888); liso(o, mueve(cono((0, 0, -.63), (0, 0, .63), .045, .045, 12), Matrix.Translation((s * (W + .02), 0, .0))), 0x9a5c24)
def ex_botas(o):
    for k, (dx, dy) in enumerate(((-.42, -.16), (.34, .14))):
        t = tela(CUERO, CUERO2, 5); q = lambda *a: V(a[0] + dx, a[1] + dy, a[2])
        o.blando([(tubo([q(-.1, 0, -.42), q(-.1, 0, 0), q(-.12, 0, .56)], [.23, .22, .25], 16), t), (elip(q(.14, 0, -.46), (.36, .22, .21), sub=4), t)], voxel=.026, tris=1700, suave=2)
        liso(o, caja(q(.05, 0, -.67), (.86, .46, .11), bisel=.04), 0x3a2414); liso(o, caja(q(-.24, 0, -.75), (.24, .42, .09), bisel=.02), 0x3a2414); liso(o, cono(q(-.12, 0, .5), q(-.12, 0, .8), .25, .285, 24), 0xc88a4a); liso(o, toro(q(-.12, 0, .8), .25, .045, n=24), 0xe0b878); liso(o, cono(q(-.12, 0, .79), q(-.12, 0, .815), .24, .24, 22), 0x2a160a)
        for z in (-.18, .02, .22, .42): liso(o, mueve(cono((-.14, 0, 0), (.14, 0, 0), .025, .025, 8), Matrix.Translation(q(.1, .1, z)) @ Matrix.Rotation(.9, 4, 'Z')), 0xf6e8c4)
def ex_binoculares(o):
    for s in (-1, 1):
        o.blando([(tubo([V(s * .36, 0, -.62), V(s * .36, 0, -.2), V(s * .33, 0, .15), V(s * .28, 0, .55)], [.31, .29, .2, .17], 20), tela(0x46603a, 0x2c4224, 4))], voxel=.026, tris=1300, suave=1)
        for z, r, c in ((-.62, .31, 0xd9962a), (.55, .175, 0xd9962a), (-.16, .285, 0x20281a)): liso(o, toro((s * (.36 if z < 0 else .28), 0, z), r, .045, n=28), c)
        liso(o, elip((s * .36, 0, -.62), (.27, .27, .06)), 0x7fd0f0); liso(o, cono((s * .28, 0, .5), (s * .27, 0, .76), .17, .19, 20), 0x20281a)
    liso(o, caja((0, 0, .1), (.4, .16, .2), bisel=.05), 0x20281a); liso(o, cono((0, 0, .2), (0, 0, .42), .09, .09, 16), 0xd9962a)
    liso(o, tubo(curva([(-.5, -.1, .3), (-.8, -.16, -.1), (-.7, -.2, -.7), (0, -.22, -.98), (.7, -.2, -.7), (.8, -.16, -.1), (.5, -.1, .3)], 28), [.035] * 28, 8), CUERO)
def ex_cincel(o):
    M = Matrix.Rotation(-.55, 4, 'Y')
    o.duro(mueve(cono((0, 0, -.45), (0, 0, .5), .115, .115, 8), M), tela(METAL, METAL2, 3)); liso(o, mueve(cono((0, 0, .5), (0, 0, .62), .17, .15, 16), M), METAL2); o.duro(mueve(xz([(-.12, -.42), (.12, -.42), (.17, -.86), (-.17, -.86)], -.045, .045), M), 0xe6eef2)
    liso(o, mueve(cono((0, 0, .0), (0, 0, .34), .145, .145, 18), M), 0xe0641c)
    for z in (.06, .17, .28): liso(o, mueve(toro((0, 0, z), .145, .022, n=20), M), 0xa83c0c)
    o.blando([(elip((-.5, -.04, -.72), (.3, .24, .2), sub=4), piedra(0xd8a868, 0xb07c40, 0x6a4018)), (elip((-.74, .02, -.82), (.17, .16, .12), sub=3), 0xc08a4c)], voxel=.024, tris=1100, suave=1, rugoso=.04)
    a = ((-.52, .17, -.66), .13); o.blando([(ammonite(*a), col_ammonite(*a, 0xffe6a8, 0x8a5222, 0xc87a34))], voxel=.01, tris=700, suave=1)
def ex_farol(o):
    liso(o, cono((0, 0, -.8), (0, 0, -.66), .44, .4, 28), 0xc0392b); liso(o, cono((0, 0, -.66), (0, 0, -.5), .4, .27, 28), 0xe04a34); liso(o, cono((0, 0, .32), (0, 0, .48), .3, .24, 28), 0xe04a34); liso(o, cono((0, 0, .48), (0, 0, .64), .24, .1, 28), 0xc0392b)
    o.brilla(elip((0, 0, -.1), (.27, .27, .38), sub=3), 0xffc43a); o.brilla(elip((0, .2, -.16), (.1, .1, .2), sub=2), 0xfff6c8)
    for i in range(6): a = i * TAU / 6 + .5; liso(o, tubo([V(math.cos(a) * .3, math.sin(a) * .3, -.52), V(math.cos(a) * .36, math.sin(a) * .36, -.1), V(math.cos(a) * .3, math.sin(a) * .3, .34)], [.025] * 3, 8), METAL2)
    liso(o, tubo([V(math.cos(a) * .31, 0, math.sin(a) * .62 + .4) for a in (i * math.pi / 20 for i in range(21))], [.03] * 21, 8), METAL2)

COFRES = [cof1, cof1_t, cof2, cof2_t, cof3, cof3_t]
OBJETOS = [ex_libreta, ex_lupa, ex_brocha, ex_brujula, ex_sombrero, ex_martillo, ex_cantimplora, ex_pantalon, ex_mochila, ex_pala, ex_cuerda, ex_mapa, ex_botas, ex_binoculares, ex_cincel, ex_farol]

if __name__ == '__main__':
    out, ico = sys.argv[1], sys.argv[2]; solo = sys.argv[3].split(',') if len(sys.argv) > 3 else None
    limpia(); H = {}
    for f in COFRES + OBJETOS:
        if solo and f.__name__.split('_t')[0] not in solo and f.__name__ not in solo: continue
        random.seed(f.__name__); o = Modelo(f.__name__); f(o); c = f in COFRES
        r = construye(o, ao=.85, alto_grad=.0, moteado=.05 if c else .03, suelo=False, dist_ao=.35)
        if r[0]: reduce(r[0], 9000 if c else 3200)
        H[f.__name__] = r; print(f.__name__, sum(len(p.vertices) - 2 for x in r if x for p in x.data.polygons), flush=True)
    if not solo: exporta(out)
    for k, v in H.items():
        for ob in v:
            if ob and k[:3] == 'cof': ob.hide_render = True
    g = [(k, v) for k, v in H.items() if k[:3] == 'ex_']
    if g: iconos(g, ico, 200, 1.1)
    # íconos de los cofres: cerrados y abiertos (la tapa se gira sobre su bisagra)
    for k in ('cof1', 'cof2', 'cof3'):
        if k not in H: continue
        for v in H.values():
            for ob in v:
                if ob: ob.hide_render = True
        g = tuple(H[k]) + tuple(H[k + '_t']); iconos([(k, g)], ico, 300, 1.26)
        M = Matrix.Translation((0, BIS, 0)) @ Matrix.Rotation(math.radians(74), 4, 'X') @ Matrix.Translation((0, -BIS, 0))
        for ob in H[k + '_t']:
            if ob: ob.data.transform(M)
        iconos([(k + 'a', g)], ico, 300, 1.26)
