# Texturas del kit Hornitos 2.0, horneadas en Blender (Cycles, bake EMIT) desde nodos procedurales.
# Reutiliza el ayudante de nodos de Aysén 2.0 (mundo2/blender/kit_texturas.py) y el detalle de roca y follaje de Toqui 2.0,
# sin modificarlos.
import os, sys
_D = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(_D, '..', '..', 'mundo2', 'blender'))
sys.path.insert(0, os.path.join(_D, '..', '..', 'mundo4', 'blender'))
from kit_texturas import C, bake, ring
from tex_toqui import roca_t, follaje

def suelo_col(g, P, w=None):
    """Pradera del humedal: pasto verde vivo con manchas de marga clara y costras blancas de caliche."""
    n1 = g.noise(P, .28, 3, .5, w=w); n2 = g.noise(P, 1.8, 4, .6, w=w)
    c = g.mix(C('#7fa64e'), C('#9cbf5c'), g.ss(n1, .35, .68))
    c = g.mix(c, C('#5d8a3c'), g.math('MULTIPLY', g.ss(n2, .55, .78), .5))
    c = g.mix(c, C('#d9cfa8'), g.math('MULTIPLY', g.ss(g.noise(P, .42, 3, .55, w=w), .6, .72), .7))     # manchas de marga
    cr = g.voro(P, 2.4, 'F1', w=w); msk = g.ss(g.noise(P, 2.2, 2, .5, w=w), .52, .62)
    c = g.mix(c, C('#f1ead6'), g.math('MULTIPLY', g.math('SUBTRACT', 1.0, g.ss(cr, .06, .12)), msk))    # nódulos de caliche
    tf = g.voro(P, 9.0, 'F1', w=w)
    return g.mix(c, C('#4c7a32'), g.math('MULTIPLY', g.math('SUBTRACT', 1.0, g.ss(tf, .1, .2)), g.math('MULTIPLY', g.ss(n2, .3, .6), .45)))   # matitas

def pista(g, u, v):
    """Camino de caliche (costra de cal blanca-crema) de 16 m de ancho (x de -8 a 8) × 24 m; se repite a lo largo sin costura."""
    x = g.math('MULTIPLY', g.math('SUBTRACT', u, .5), 16.0); ax = g.math('ABSOLUTE', x)
    cy, sy = ring(g, v, 24.0); P = g.comb(x, cy, sy)
    n1 = g.noise(P, .35, 3, .5); n2 = g.noise(P, 2.2, 4, .6); n3 = g.noise(P, 9.0, 3, .5)
    base = g.mix(C('#e8d9b4'), C('#d6c095'), g.ss(n1, .32, .7))
    base = g.mix(base, C('#c9ad80'), g.math('MULTIPLY', g.ss(n2, .55, .8), .5))                        # tierra ocre
    nod = g.voro(P, 2.6, 'F1'); nm = g.ss(g.noise(P, 1.3, 2, .5), .45, .6)
    base = g.mix(base, C('#fbf6ea'), g.math('MULTIPLY', g.math('SUBTRACT', 1.0, g.ss(nod, .05, .12)), g.math('MULTIPLY', nm, .85)))   # nódulos blancos
    base = g.mix(base, C('#fffaf0'), g.math('MULTIPLY', g.ss(n3, .62, .82), .35))
    cr = g.voro(P, .55, 'DISTANCE_TO_EDGE')                                              # grietas poligonales de la costra
    crack = g.math('MULTIPLY', g.math('SUBTRACT', 1.0, g.ss(cr, .0, .028)), g.ss(g.noise(P, .8, 2, .5), .5, .62))
    base = g.mix(base, C('#a88a60'), g.math('MULTIPLY', crack, .6))
    lane = g.math('MAXIMUM', g.math('SUBTRACT', 1.0, g.ss(g.math('ABSOLUTE', g.math('SUBTRACT', ax, 3.0)), .0, .9)), g.math('SUBTRACT', 1.0, g.ss(ax, 0, .9)))
    base = g.mix(base, C('#dcc79c'), g.math('MULTIPLY', lane, .25))
    edge = g.math('ADD', 5.6, g.math('MULTIPLY', g.math('SUBTRACT', g.noise(P, 1.6, 3, .6), .5), .5))
    d = g.math('SUBTRACT', ax, edge)
    band = g.math('MULTIPLY', g.ss(d, -1.0, -.55), g.math('SUBTRACT', 1.0, g.ss(d, -.1, .15)))      # borde húmedo oscuro
    base = g.mix(base, C('#7a6142'), g.math('MULTIPLY', band, .85))
    lip = g.math('MULTIPLY', g.ss(d, -1.35, -1.05), g.math('SUBTRACT', 1.0, g.ss(d, -1.05, -.8)))
    base = g.mix(base, C('#fff6dc'), g.math('MULTIPLY', lip, .75))
    return g.mix(base, suelo_col(g, P), g.ss(d, -.05, .3))

def suelo(g, u, v):
    """Costados: 8 × 8 m, se repite en los dos sentidos (toro en ruido 4D)."""
    cu, su = ring(g, u, 8.0); cv, sv = ring(g, v, 8.0); P = g.comb(cu, su, cv)
    return suelo_col(g, P, w=sv)

TEXTURAS = (('pista', 1024, 1536, pista), ('suelo', 512, 512, suelo), ('roca_t', 512, 512, roca_t), ('follaje', 512, 512, follaje))
def all_textures(out_dir, fast=False):
    os.makedirs(out_dir, exist_ok=True); r = {}
    for name, w, h, fn in TEXTURAS:
        if fast: w, h = w // 4, h // 4
        r[name] = bake(name, w, h, fn, out_dir, samples=2 if fast else 6)
    return r
