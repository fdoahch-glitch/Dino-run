# Texturas del kit Toqui 2.0, horneadas en Blender (Cycles, bake EMIT) desde nodos procedurales.
# Reutiliza el ayudante de nodos de Aysén 2.0 (mundo2/blender/kit_texturas.py) sin modificarlo.
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'mundo2', 'blender'))
from kit_texturas import C, bake, ring

def suelo_col(g, P, w=None):
    """Llanura de inundación: pasto bajo oliva con manchas de grava y arena."""
    n1 = g.noise(P, .30, 3, .5, w=w); n2 = g.noise(P, 1.7, 4, .6, w=w)
    c = g.mix(C('#6d8a45'), C('#86a255'), g.ss(n1, .35, .68))
    c = g.mix(c, C('#4f6c37'), g.math('MULTIPLY', g.ss(n2, .55, .78), .55))
    c = g.mix(c, C('#b7a97f'), g.math('MULTIPLY', g.ss(g.noise(P, .45, 3, .55, w=w), .56, .7), .75))   # manchas de arena y grava
    pb = g.voro(P, 3.2, 'F1', w=w); msk = g.ss(g.noise(P, 2.6, 2, .5, w=w), .5, .6)
    c = g.mix(c, C('#8a7e66'), g.math('MULTIPLY', g.math('SUBTRACT', 1.0, g.ss(pb, .07, .11)), msk))   # piedritas
    tf = g.voro(P, 9.0, 'F1', w=w)
    return g.mix(c, C('#3f5a2c'), g.math('MULTIPLY', g.math('SUBTRACT', 1.0, g.ss(tf, .1, .2)), g.math('MULTIPLY', g.ss(n2, .3, .6), .45)))   # matitas

def pista(g, u, v):
    """Pista de arenisca en capas (16 m de ancho, x de -8 a 8) × 24 m; las capas corren a lo largo y se repiten sin costura."""
    x = g.math('MULTIPLY', g.math('SUBTRACT', u, .5), 16.0); ax = g.math('ABSOLUTE', x)
    cy, sy = ring(g, v, 24.0); P = g.comb(x, cy, sy)
    dn = g.math('MULTIPLY', g.math('SUBTRACT', g.noise(P, .32, 3, .5), .5), 2.4)       # las capas ondulan suavemente
    b = g.math('ADD', g.math('MULTIPLY', x, 2.3), dn)
    s1 = g.math('SINE', b); s2 = g.math('SINE', g.math('ADD', g.math('MULTIPLY', b, 2.6), g.math('MULTIPLY', g.noise(P, .8, 2, .5), 3.0)))
    base = g.mix(C('#d4c19b'), C('#bfa57c'), g.ss(s1, -.35, .55))
    base = g.mix(base, C('#b9b1a3'), g.math('MULTIPLY', g.ss(s2, .15, .75), .55))       # capas grises de ceniza
    base = g.mix(base, C('#a98763'), g.math('MULTIPLY', g.ss(g.math('SINE', g.math('ADD', g.math('MULTIPLY', b, 1.1), 2.0)), .55, .95), .6))   # capas rojizas
    base = g.mix(base, C('#8f7656'), g.math('MULTIPLY', g.math('SUBTRACT', 1.0, g.ss(g.math('ABSOLUTE', g.math('SINE', g.math('MULTIPLY', b, 4.1))), .0, .07)), .5))  # líneas finas entre capas
    n3 = g.noise(P, 8.0, 3, .5)
    base = g.mix(base, C('#efe6d2'), g.math('MULTIPLY', g.ss(n3, .6, .82), .35))
    cr = g.voro(P, .5, 'DISTANCE_TO_EDGE')                                              # grietas de secado, pocas
    crack = g.math('MULTIPLY', g.math('SUBTRACT', 1.0, g.ss(cr, .0, .03)), g.ss(g.noise(P, .9, 2, .5), .55, .68))
    base = g.mix(base, C('#7d6849'), g.math('MULTIPLY', crack, .55))
    lane = g.math('MAXIMUM', g.math('SUBTRACT', 1.0, g.ss(g.math('ABSOLUTE', g.math('SUBTRACT', ax, 3.0)), .0, .9)), g.math('SUBTRACT', 1.0, g.ss(ax, 0, .9)))
    base = g.mix(base, C('#c9b58d'), g.math('MULTIPLY', lane, .22))
    edge = g.math('ADD', 5.6, g.math('MULTIPLY', g.math('SUBTRACT', g.noise(P, 1.6, 3, .6), .5), .5))
    # borde de la pista bien marcado: franja oscura de arenisca mojada con un labio claro hacia adentro
    d = g.math('SUBTRACT', ax, edge)
    band = g.math('MULTIPLY', g.ss(d, -1.0, -.55), g.math('SUBTRACT', 1.0, g.ss(d, -.1, .15)))
    base = g.mix(base, C('#5e442c'), g.math('MULTIPLY', band, .92))
    lip = g.math('MULTIPLY', g.ss(d, -1.35, -1.05), g.math('SUBTRACT', 1.0, g.ss(d, -1.05, -.8)))
    base = g.mix(base, C('#f1e6c8'), g.math('MULTIPLY', lip, .7))
    return g.mix(base, suelo_col(g, P), g.ss(d, -.05, .3))

def suelo(g, u, v):
    """Costados: 8 × 8 m, se repite en los dos sentidos (toro en ruido 4D)."""
    cu, su = ring(g, u, 8.0); cv, sv = ring(g, v, 8.0); P = g.comb(cu, su, cv)
    return suelo_col(g, P, w=sv)

def roca_t(g, u, v):
    """Detalle de roca (casi blanco: el color lo pone la luz de vértice): vetas de estrato, grano, picaduras y grietas. 8 × 8 m, se repite."""
    cu, su = ring(g, u, 8.0); cv, sv = ring(g, v, 8.0); P = g.comb(cu, su, cv)
    n1 = g.noise(P, .6, 4, .6, w=sv); n2 = g.noise(P, 3.4, 5, .6, w=sv); n3 = g.noise(P, 14.0, 3, .55, w=sv)
    vv = g.math('MULTIPLY', v, 8.0)
    st = g.math('SINE', g.math('ADD', g.math('MULTIPLY', vv, 5.0), g.math('MULTIPLY', n1, 7.0)))
    c = g.mix(C('#f4eee4'), C('#dfd5c7'), g.ss(st, -.2, .7))
    c = g.mix(c, C('#b3a595'), g.math('MULTIPLY', g.ss(n2, .52, .78), .55))
    c = g.mix(c, C('#ffffff'), g.math('MULTIPLY', g.ss(n3, .58, .8), .5))
    cr = g.voro(P, .7, 'DISTANCE_TO_EDGE', w=sv)
    c = g.mix(c, C('#8e8070'), g.math('MULTIPLY', g.math('SUBTRACT', 1.0, g.ss(cr, 0, .035)), g.math('MULTIPLY', g.ss(n2, .35, .6), .85)))
    pit = g.voro(P, 6.0, 'F1', w=sv)
    return g.mix(c, C('#9b8d7e'), g.math('MULTIPLY', g.math('SUBTRACT', 1.0, g.ss(pit, .05, .1)), g.math('MULTIPLY', g.ss(n1, .5, .7), .6)))

def follaje(g, u, v):
    """Detalle de follaje (casi blanco, ligeramente verde): matas, agujas y huecos oscuros. 4 × 4 m, se repite."""
    cu, su = ring(g, u, 4.0); cv, sv = ring(g, v, 4.0); P = g.comb(cu, su, cv)
    n1 = g.noise(P, 1.2, 4, .6, w=sv); n2 = g.noise(P, 6.0, 4, .6, w=sv)
    cl = g.voro(P, 4.0, 'F1', w=sv); cl2 = g.voro(P, 11.0, 'F1', w=sv)
    c = g.mix(C('#e9efd8'), C('#ffffff'), g.ss(cl, .1, .4))
    c = g.mix(c, C('#9aa985'), g.math('MULTIPLY', g.ss(cl, .32, .5), .75))                   # huecos entre matas
    c = g.mix(c, C('#c5d3a3'), g.math('MULTIPLY', g.ss(n1, .4, .7), .5))
    c = g.mix(c, C('#ffffff'), g.math('MULTIPLY', g.math('SUBTRACT', 1.0, g.ss(cl2, .05, .17)), .18))   # puntas claras
    return g.mix(c, C('#a6b48c'), g.math('MULTIPLY', g.ss(n2, .55, .8), .45))

TEXTURAS = (('pista', 1024, 1536, pista), ('suelo', 512, 512, suelo), ('roca_t', 512, 512, roca_t), ('follaje', 512, 512, follaje))
def all_textures(out_dir, fast=False):
    os.makedirs(out_dir, exist_ok=True); r = {}
    for name, w, h, fn in TEXTURAS:
        if fast: w, h = w // 4, h // 4
        r[name] = bake(name, w, h, fn, out_dir, samples=2 if fast else 6)
    return r
