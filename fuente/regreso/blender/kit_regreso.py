"""Objetos de los eventos con fecha (modelo 3D para la pista + ícono), hechos en Blender. Los cofres y las cosas de explorador: kit_explorador.py
   python kit_regreso.py regreso_kit.glb carpeta_iconos [solo]      → después: python empaca.py carpeta_iconos ../iconos.js
   Frente del modelo = +Y; arriba = +Z. """
import bpy, math, os, random, sys
from mathutils import Vector, Matrix
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(AQUI, '..', '..', 'comun')); sys.path.insert(0, os.path.join(AQUI, '..', '..', 'poderes', 'blender'))
from modela import *
from kit_poderes import iconos, liso, xz, estrella, V, ORO, ORO2, BLANCO, NEGRO

# ---------- objetos de los eventos ----------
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

EVENTOS = [ev_verano, ev_huella, ev_copo, ev_volantin, ev_noche]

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
