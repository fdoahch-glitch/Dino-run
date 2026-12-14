# Texturas del kit Atacama 2.0, horneadas en Blender (Cycles, bake EMIT) desde nodos procedurales.
# Reutiliza el ayudante de nodos de Aysén 2.0 (mundo2/blender/kit_texturas.py) sin modificarlo.
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'mundo2', 'blender'))
from kit_texturas import C, bake, ring

def arena(g, u, v):
    """Pista de arena agrietada del mundo 2: 16 m de ancho (x de -8 a 8) × 24 m; se repite a lo largo."""
    x = g.math('MULTIPLY', g.math('SUBTRACT', u, .5), 16.0); ax = g.math('ABSOLUTE', x)
    cy, sy = ring(g, v, 24.0); P = g.comb(x, cy, sy)
    n1 = g.noise(P, .3, 3, .5); n2 = g.noise(P, 1.4, 5, .6); n3 = g.noise(P, 7.0, 3, .5)
    base = g.mix(C('#e2b47c'), C('#efc893'), g.ss(n1, .38, .66))
    base = g.mix(base, C('#d29a68'), g.math('MULTIPLY', g.ss(n2, .55, .75), .5))
    base = g.mix(base, C('#f6dcae'), g.math('MULTIPLY', g.ss(n3, .55, .8), .35))
    # grietas rojizas (red de barro seco): borde de celdas de Voronoi a dos escalas
    cr = g.voro(P, .62, 'DISTANCE_TO_EDGE'); cr2 = g.voro(P, 1.6, 'DISTANCE_TO_EDGE')
    big = g.math('MULTIPLY', g.math('SUBTRACT', 1.0, g.ss(cr, .0, .03)), g.ss(g.noise(P, .8, 2, .5), .42, .55))
    small = g.math('MULTIPLY', g.math('SUBTRACT', 1.0, g.ss(cr2, .0, .022)), g.math('MULTIPLY', g.ss(g.noise(P, 1.1, 2, .5), .5, .6), .6))
    crack = g.math('MAXIMUM', big, small)
    base = g.mix(base, C('#b8683e'), g.math('MULTIPLY', crack, .55))
    # bordes de cada placa un poco más claros (levantados)
    base = g.mix(base, C('#f8e2b8'), g.math('MULTIPLY', g.math('SUBTRACT', g.ss(cr, .03, .07), g.ss(cr, .07, .14)), .25))
    # leve desgaste en los 3 carriles
    lane = g.math('MAXIMUM', g.math('SUBTRACT', 1.0, g.ss(g.math('ABSOLUTE', g.math('SUBTRACT', ax, 2.4)), .0, .9)), g.math('SUBTRACT', 1.0, g.ss(ax, 0, .9)))
    base = g.mix(base, C('#d6a26e'), g.math('MULTIPLY', lane, .22))
    # orilla: pasa a la arena clara de las dunas sin corte
    edge = g.math('ADD', 5.6, g.math('MULTIPLY', g.math('SUBTRACT', g.noise(P, 1.6, 3, .6), .5), 1.0))
    return g.mix(base, duna_col(g, P), g.ss(g.math('SUBTRACT', ax, edge), -.4, .6))

def duna_col(g, P, w=None):
    n1 = g.noise(P, .35, 3, .5, w=w); n2 = g.noise(P, 2.0, 4, .6, w=w)
    c = g.mix(C('#e8c48a'), C('#f1d6a0'), g.ss(n1, .35, .68))
    c = g.mix(c, C('#f8e6bb'), g.math('MULTIPLY', g.ss(n1, .62, .72), .7))        # manchas claras
    c = g.mix(c, C('#d7a873'), g.math('MULTIPLY', g.ss(n2, .58, .76), .45))
    pb = g.voro(P, 3.0, 'F1', w=w); msk = g.ss(g.noise(P, 2.4, 2, .5, w=w), .55, .62)
    return g.mix(c, C('#a77a52'), g.math('MULTIPLY', g.math('SUBTRACT', 1.0, g.ss(pb, .08, .12)), msk))

def duna(g, u, v):
    """Arena de los costados: 8 × 8 m, se repite en ambos sentidos (toro en ruido 4D), con ondas de viento."""
    cu, su = ring(g, u, 8.0); cv, sv = ring(g, v, 8.0); P = g.comb(cu, su, cv)
    c = duna_col(g, P, w=sv)
    # ondas de viento: franjas finas a lo largo, deformadas por ruido
    rip = g.math('SINE', g.math('ADD', g.math('MULTIPLY', v, 8.0 * 9.0), g.math('MULTIPLY', g.noise(P, .8, 2, .5, w=sv), 7.0)))
    return g.mix(c, C('#d9ae78'), g.math('MULTIPLY', g.ss(rip, .55, .95), .28))

TEXTURAS = (('arena', 1024, 1536, arena), ('duna', 512, 512, duna))
def all_textures(out_dir, fast=False):
    os.makedirs(out_dir, exist_ok=True); r = {}
    for name, w, h, fn in TEXTURAS:
        if fast: w, h = w // 4, h // 4
        r[name] = bake(name, w, h, fn, out_dir, samples=2 if fast else 6)
    return r
