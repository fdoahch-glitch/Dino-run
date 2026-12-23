"""Cofres (íconos de pantalla) y objetos de los eventos de temporada (modelo 3D para la pista + ícono), hechos en Blender.
   python kit_regreso.py regreso_kit.glb carpeta_iconos [solo]      → después: python empaca.py carpeta_iconos ../iconos.js
   Frente del modelo = +Y; arriba = +Z. Al juego solo entran en 3D los objetos de EVENTOS; los cofres van como imagen."""
import bpy, math, os, random, sys
from mathutils import Vector, Matrix
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(AQUI, '..', '..', 'comun')); sys.path.insert(0, os.path.join(AQUI, '..', '..', 'poderes', 'blender'))
from modela import *
from kit_poderes import iconos, liso, xz, estrella, V, ORO, ORO2, BLANCO, NEGRO

# ---------- cofres ----------
def arco(w0, w1, r, a0, a1, n=12, gros=.07):
    """tapa curva: medio cañón a lo ancho (eje X), con espesor"""
    Vv, F = [], []; N = n + 1
    for x in (w0, w1):
        for k in (r, r - gros):
            for i in range(N):
                a = a0 + (a1 - a0) * i / n; Vv.append(Vector((x, math.cos(a) * k, math.sin(a) * k)))
    A, B, C, D = 0, N, 2 * N, 3 * N
    for i in range(n):
        F += [(A + i, A + i + 1, C + i + 1, C + i), (B + i + 1, B + i, D + i, D + i + 1), (A + i + 1, A + i, B + i, B + i + 1), (C + i, C + i + 1, D + i + 1, D + i)]
    F += [(A, C, D, B), (A + n, B + n, D + n, C + n)]
    return Vv, F

def cofre(o, abierto, mad, mad2, met, met2, gema, tesoro):
    W, D, H = .95, .6, .62   # medio ancho, medio fondo, alto de la caja
    for i in range(4):       # tablas
        z = -.62 + (i + .5) * H / 4; c = mad if i % 2 else mad2
        o.duro(caja((0, D - .05, z), (W * 2 - .06, .1, H / 4 - .012), bisel=.02), c)
        for s in (-1, 1): o.duro(caja((s * (W - .05), 0, z), (.1, D * 2 - .06, H / 4 - .012), bisel=.02), c)
    o.duro(caja((0, -D + .05, -.31), (W * 2 - .06, .1, H), bisel=.02), mad2)
    o.duro(caja((0, 0, -.58), (W * 2 - .1, D * 2 - .1, .08), bisel=.01), mad2)
    for sx in (-1, 1):
        for sy in (-1, 1): liso(o, caja((sx * (W - .04), sy * (D - .04), -.31), (.19, .19, H + .06), bisel=.035), met)
        for z in (-.55, -.08): liso(o, elip((sx * (W - .04), D + .055, z), (.045, .035, .045), sub=2), met2)
    liso(o, caja((0, D - .01, -.03), (W * 2 - .1, .11, .09), bisel=.02), met); liso(o, caja((0, D - .01, -.59), (W * 2 - .1, .11, .09), bisel=.02), met)
    # tapa: gira sobre la bisagra de atrás
    P = []; g = math.radians(-68 if abierto else 0); M = Matrix.Translation((0, -D, .03)) @ Matrix.Rotation(-g, 4, 'X') @ Matrix.Translation((0, D, 0))
    n = 5
    for i in range(n):
        a0, a1 = math.pi * i / n, math.pi * (i + 1) / n
        P.append((arco(-W + .05, W - .05, D * .98, a0 + .012, a1 - .012, 4), mad if i % 2 else mad2, False))
    for x in (-W + .1, 0, W - .1): P.append((arco(x - .1, x + .1, D * 1.05, 0, math.pi, 14, .1), met, True))
    for s in (-1, 1): P.append((cono((s * (W - .08), 0, .0), (s * (W - .04), 0, .0), D * .93, D * .93, 28), mad2, False))
    for a in (.35, .95, 1.57, 2.2):
        for x in (-W + .1, W - .1): P.append((elip((x, math.cos(a) * D * 1.06, math.sin(a) * D * 1.06), (.04, .04, .04), sub=2), met2, True))
    P.append((caja((0, D * 1.03, .1), (.34, .1, .3), bisel=.04), met2, True)); P.append((elip((0, D * 1.1, .12), (.095, .06, .095), sub=3), gema, True))
    for p, c, l in P:
        # al abrirse, lo que queda bajo el piso de la tapa no estorba: se corta con la misma pieza
        o.duro(mueve(p, M), c, liso=l)
    if abierto:
        random.seed(4)
        o.blando([(elip((0, .02, -.02), (W - .14, D - .13, .2)), ORO)], voxel=.05, tris=900, suave=2, rugoso=.04)
        for i in range(34):
            x, y = random.uniform(-.74, .74), random.uniform(-.3, .42); z = .15 - .16 * (x * x + y * y) + random.uniform(0, .06)
            t = Matrix.Translation((x, y, z)) @ Euler((random.uniform(.5, 1.5), random.uniform(-.6, .6), 0)).to_matrix().to_4x4()
            liso(o, mueve(cono((0, 0, -.018), (0, 0, .018), .115, .115, 16), t), ORO if i % 3 else 0xffdf6a)
        for x, y, z, k, c in tesoro: liso(o, elip((x, y, z), (.17 * k, .17 * k, .23 * k), (0, x * .5, 0)), c)
        for x, z, r in ((-.55, .62, .13), (.62, .7, .16), (.1, .82, .12)): estrella(o, (x, .3, z), r)

from mathutils import Euler
TES1 = [(-.32, .2, .24, 1, 0xfff0d0), (.3, .16, .24, 1, 0xffd9a0)]
TES2 = [(-.36, .2, .26, 1.05, 0x7fd0ff), (.08, .24, .28, 1.15, 0xfff0d0), (.44, .14, .24, 1, 0xffcf3a)]
TES3 = [(-.4, .18, .28, 1.15, 0xff8a5a), (.04, .26, .34, 1.35, 0xffd23a), (.46, .16, .28, 1.15, 0x9a6af0)]
def cof1(o): cofre(o, 0, 0xa8662c, 0x8a4e1e, 0x6d5a48, 0xc9b49a, 0x5ac83a, [])
def cof1a(o): cofre(o, 1, 0xa8662c, 0x8a4e1e, 0x6d5a48, 0xc9b49a, 0x5ac83a, TES1)
def cof2(o): cofre(o, 0, 0x3d7ea6, 0x2c6288, 0xc4ced6, 0xf2f6f8, 0x38c8ff, [])
def cof2a(o): cofre(o, 1, 0x3d7ea6, 0x2c6288, 0xc4ced6, 0xf2f6f8, 0x38c8ff, TES2)
def cof3(o): cofre(o, 0, 0x8a2438, 0x6a1628, ORO, 0xffe27a, 0xb06aff, [])
def cof3a(o): cofre(o, 1, 0x8a2438, 0x6a1628, ORO, 0xffe27a, 0xb06aff, TES3)

# ---------- objetos de los eventos ----------
def ev_nido(o):
    """huevo festivo rojo y crema con cinta dorada (fiestas de fin de año)"""
    def f(co):
        z = co.z + .035 * math.sin(math.atan2(co.y, co.x) * 9)
        return lin(0xfff4dc) if (z > .16 and z < .36) or (z > -.5 and z < -.3) else lin(0xe0302a)
    o.blando([(elip((0, 0, -.08), (.56, .56, .74), sub=5), f)], voxel=.02, tris=2600, suave=1)
    liso(o, toro((0, 0, -.08), .565, .055, n=36), ORO)
    for i in range(10):
        a = i * math.tau / 10; liso(o, elip((math.cos(a) * .44, math.sin(a) * .44, .32), (.055, .055, .055), sub=2), 0x2f9a3a)
    for s in (-1, 1):
        liso(o, toro((s * .2, .06, .8), .17, .065, (math.pi / 2, s * .5, 0), n=20), ORO)
        o.duro(xz([(s * .05, .66), (s * .34, .46), (s * .26, .4), (s * .3, .32), (0, .56)], .16, .22), ORO2)
    liso(o, elip((0, .1, .7), (.11, .11, .1)), 0xffe27a)

def ev_verano(o):
    """caracola espiral con perla (expedición de verano)"""
    pts, rad = [], []
    for i in range(46):
        t = i / 45; a = -.9 + t * math.tau * 2.15; r = .62 * (1 - t) ** 1.15 + .02
        pts.append(V(math.cos(a) * r, .24 * t, math.sin(a) * r - .02)); rad.append(max(.03, .3 * (1 - t) ** .95))
    T = tubo(pts, rad, 14)
    def f(co):
        a = math.atan2(co.z + .02, co.x); r = math.hypot(co.x, co.z + .02)
        return lin(0xff8f6a).lerp(lin(0xfff0d8), .5 + .5 * math.sin(a * 15 + r * 5))
    o.blando([(T, f)], voxel=.02, tris=3200, suave=1)
    liso(o, elip((.46, .26, -.62), (.15, .15, .15), sub=3), 0xf4fbff)
    estrella(o, (-.62, .2, .6), .16); estrella(o, (.7, .2, .36), .12, 0x9ff4ff)

def ev_huella(o):
    """huella de tres dedos en una losa redonda (mes del patrimonio)"""
    liso(o, cono((0, -.1, 0), (0, .1, 0), .82, .82, 40), 0x8a5a2e); liso(o, toro((0, .1, 0), .78, .075, (math.pi / 2, 0, 0), n=40), 0xe0a24a)
    liso(o, cono((0, .06, 0), (0, .13, 0), .72, .72, 40), 0xf0d6a0)
    P = [(elip((0, .15, -.24), (.23, .07, .22)), 0x6a3412)]
    for a in (-.62, 0, .62):
        c = [V(math.sin(a) * d, .15, -.2 + math.cos(a) * d) for d in (.12, .32, .52, .68)]; P.append((tubo(c, [.13, .125, .1, .03], 12), 0x6a3412))
    o.blando(P, voxel=.022, tris=1100, suave=2)

def ev_copo(o):
    """cristal de hielo de seis puntas (invierno austral)"""
    for i in range(6):
        a = i * math.pi / 3 + math.pi / 6; d = V(math.cos(a), 0, math.sin(a)); p = V(-d.z, 0, d.x)
        liso(o, cono(d * .1, d * .8, .1, .075, 6), 0x8fdcff); liso(o, cono(d * .8, d * .96, .1, .005, 6), 0xe6fbff)
        for r, l in ((.42, .3), (.64, .2)):
            for s in (-1, 1): liso(o, cono(d * r, d * (r + l * .6) + p * s * l, .062, .02, 6), 0xc2f0ff)
    liso(o, cono((0, -.16, 0), (0, .16, 0), .27, .27, 6), 0x4ab4f0); liso(o, cono((0, .16, 0), (0, .24, 0), .27, .1, 6), 0xeafcff)
    estrella(o, (.62, .16, .74), .14, 0xffffff)

def ev_volantin(o):
    """volantín chileno: rombo de papel con cola (fiestas de septiembre)"""
    q = [((0, .92), (.62, .2), 0x1f58c8), ((0, .92), (-.62, .2), 0xffffff), ((0, -.52), (.62, .2), 0xe0261f), ((0, -.52), (-.62, .2), 0xe0261f)]
    for a, b, c in q: o.duro(xz([a, b, (0, .2)], -.03, .03), c)
    estrella(o, (-.24, .05, .4), .13, 0x2a62d8)
    liso(o, cono((0, .05, -.52), (0, .05, .92), .028, .028, 8), 0xb8803a); liso(o, tubo([V(-.62, .05, .2), V(0, .08, .24), V(.62, .05, .2)], [.026] * 3, 8), 0xb8803a)
    c = curva([(0, 0, -.52), (.16, 0, -.68), (-.1, 0, -.86), (.12, 0, -1.04)], 14); liso(o, tubo(c, [.022] * 14, 6), 0xfff4dc)
    for i, k in ((4, 0xffcf2a), (8, 0x1f58c8), (12, 0xe0261f)):
        p = c[i]
        for s in (-1, 1): o.duro(xz([(p.x, p.z), (p.x + s * .17, p.z + .085), (p.x + s * .17, p.z - .085)], -.02, .03), k)

def ev_noche(o):
    """calabaza con cara de dinosaurio (noche de los huesos)"""
    P = [(elip((math.cos(i * math.tau / 8) * .3, math.sin(i * math.tau / 8) * .26, -.1), (.36, .34, .5)), 0xf07a14 if i % 2 else 0xe0640a) for i in range(8)]
    o.blando(P, voxel=.028, tris=2400, suave=1)
    liso(o, tubo([V(0, 0, .3), V(.03, 0, .5), V(.16, 0, .68)], [.11, .085, .06], 10), 0x4f8a2a)
    for s in (-1, 1): o.brilla(xz([(s * .13, .0), (s * .42, .2), (s * .36, -.04)], .5, .64), 0xffe24a)
    b = [(-.42, -.2), (-.28, -.27), (-.21, -.2), (-.1, -.29), (0, -.2), (.1, -.29), (.21, -.2), (.28, -.27), (.42, -.2), (.24, -.44), (0, -.5), (-.24, -.44)]
    # boca con dientes: abanico para que el polígono cóncavo quede limpio
    for i in range(8): o.brilla(xz([b[i], b[i + 1], (0, -.46)], .5, .655), 0xffc02a)
    for i, (x, z) in enumerate(((-.2, .42), (0, .5), (.2, .42))): o.duro(cono((x, -.02, z - .06), (x * 1.3, -.06, z + .2), .09, .01, 8), 0x6aae3a)

EVENTOS = [ev_nido, ev_verano, ev_huella, ev_copo, ev_volantin, ev_noche]
COFRES = [cof1, cof1a, cof2, cof2a, cof3, cof3a]

if __name__ == '__main__':
    out, ico = sys.argv[1], sys.argv[2]; solo = sys.argv[3].split(',') if len(sys.argv) > 3 else None
    def hace(L):
        limpia(); H = []
        for f in L:
            if solo and f.__name__ not in solo: continue
            random.seed(f.__name__); o = Modelo(f.__name__); f(o); r = construye(o, ao=.75, alto_grad=.0, moteado=.02, suelo=False, dist_ao=.3)
            if L is EVENTOS:
                for x in r:
                    if x: reduce(x, 3500)
            H.append((f.__name__, r)); print(f.__name__, sum(len(p.vertices) - 2 for x in r if x for p in x.data.polygons), flush=True)
        return H
    H = hace(EVENTOS)
    if H:
        if not solo: exporta(out)
        iconos(H, ico, 176)
    H = hace(COFRES)
    if H: iconos(H, ico, 288, 1.24)
