# Texturas del kit Cerro Guido 2.0, horneadas en Blender (Cycles, bake EMIT) desde nodos procedurales.
# Reutiliza el ayudante de nodos de Aysén 2.0 y el detalle de roca de Toqui 2.0, sin modificarlos.
import os, sys
_D = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(_D, '..', '..', 'mundo2', 'blender'))
sys.path.insert(0, os.path.join(_D, '..', '..', 'mundo4', 'blender'))
from kit_texturas import C, bake, ring
from tex_toqui import roca_t

def suelo_col(g, P, w=None):
    """Estepa de coirón en otoño: pasto dorado, manchas verde oliva, matas oscuras y hojas rojas de lenga caídas."""
    n1 = g.noise(P, .26, 3, .5, w=w); n2 = g.noise(P, 1.7, 4, .6, w=w)
    c = g.mix(C('#bfa56e'), C('#d6c292'), g.ss(n1, .35, .68))
    c = g.mix(c, C('#8c8a5a'), g.math('MULTIPLY', g.ss(g.noise(P, .45, 3, .55, w=w), .56, .72), .7))    # claros verde oliva
    c = g.mix(c, C('#94784a'), g.math('MULTIPLY', g.ss(n2, .55, .78), .6))                              # matas oscuras
    tf = g.voro(P, 9.0, 'F1', w=w)
    c = g.mix(c, C('#ebdcb0'), g.math('MULTIPLY', g.math('SUBTRACT', 1.0, g.ss(tf, .08, .18)), g.math('MULTIPLY', g.ss(n2, .3, .6), .5)))
    fl = g.voro(P, 5.0, 'F1', w=w); fm = g.ss(g.noise(P, .9, 2, .5, w=w), .54, .64)
    return g.mix(c, C('#c0431f'), g.math('MULTIPLY', g.math('SUBTRACT', 1.0, g.ss(fl, .06, .1)), fm))   # hojas rojas

def pista(g, u, v):
    """Sendero de lutita gris azulada oscura con lajas partidas (la roca de la Formación Dorotea) y hojas caídas en los bordes. 16 × 24 m."""
    x = g.math('MULTIPLY', g.math('SUBTRACT', u, .5), 16.0); ax = g.math('ABSOLUTE', x)
    cy, sy = ring(g, v, 24.0); P = g.comb(x, cy, sy)
    n1 = g.noise(P, .32, 3, .5); n2 = g.noise(P, 2.0, 4, .6); n3 = g.noise(P, 8.0, 3, .5)
    base = g.mix(C('#8f8a90'), C('#7b767e'), g.ss(n1, .32, .7))
    base = g.mix(base, C('#a39a98'), g.math('MULTIPLY', g.ss(n2, .5, .8), .5))
    lj = g.voro(P, .62, 'DISTANCE_TO_EDGE'); cel = g.voro(P, .62, 'F1')
    base = g.mix(base, C('#9d99a6'), g.math('MULTIPLY', g.ss(cel, .25, .7), .45))                        # tono de cada laja
    base = g.mix(base, C('#4d4a58'), g.math('MULTIPLY', g.math('SUBTRACT', 1.0, g.ss(lj, .008, .035)), .5))   # juntas entre lajas
    base = g.mix(base, C('#b5b1bc'), g.math('MULTIPLY', g.math('MULTIPLY', g.ss(lj, .05, .07), g.math('SUBTRACT', 1.0, g.ss(lj, .08, .13))), .18))
    base = g.mix(base, C('#c4bfc4'), g.math('MULTIPLY', g.ss(n3, .64, .84), .3))
    hj = g.voro(P, 2.6, 'F1'); hm = g.math('MULTIPLY', g.ss(g.noise(P, 1.2, 2, .5), .5, .6), g.ss(ax, 2.5, 5.2))
    base = g.mix(base, C('#c8512a'), g.math('MULTIPLY', g.math('SUBTRACT', 1.0, g.ss(hj, .06, .1)), hm))      # hojas rojas hacia los bordes
    h2 = g.voro(P, 3.1, 'F1')
    base = g.mix(base, C('#e2a336'), g.math('MULTIPLY', g.math('SUBTRACT', 1.0, g.ss(h2, .05, .085)), hm))    # hojas amarillas
    edge = g.math('ADD', 5.6, g.math('MULTIPLY', g.math('SUBTRACT', g.noise(P, 1.6, 3, .6), .5), .5))
    d = g.math('SUBTRACT', ax, edge)
    band = g.math('MULTIPLY', g.ss(d, -1.0, -.55), g.math('SUBTRACT', 1.0, g.ss(d, -.1, .15)))
    base = g.mix(base, C('#4a3f3c'), g.math('MULTIPLY', band, .75))
    return g.mix(base, suelo_col(g, P), g.ss(d, -.05, .3))

def suelo(g, u, v):
    """Costados: 8 × 8 m, se repite en los dos sentidos."""
    cu, su = ring(g, u, 8.0); cv, sv = ring(g, v, 8.0); P = g.comb(cu, su, cv)
    return suelo_col(g, P, w=sv)

def follaje(g, u, v):
    """Detalle de hojas casi blanco y sin tinte verde, para que los rojos y amarillos del otoño queden limpios. 4 × 4 m."""
    cu, su = ring(g, u, 4.0); cv, sv = ring(g, v, 4.0); P = g.comb(cu, su, cv)
    n2 = g.noise(P, 6.0, 4, .6, w=sv); cl = g.voro(P, 4.0, 'F1', w=sv); cl2 = g.voro(P, 11.0, 'F1', w=sv)
    c = g.mix(C('#f2ece2'), C('#ffffff'), g.ss(cl, .1, .4))
    c = g.mix(c, C('#a89a90'), g.math('MULTIPLY', g.ss(cl, .32, .5), .75))
    c = g.mix(c, C('#ffffff'), g.math('MULTIPLY', g.math('SUBTRACT', 1.0, g.ss(cl2, .05, .17)), .25))
    return g.mix(c, C('#b8a99c'), g.math('MULTIPLY', g.ss(n2, .55, .8), .45))

TEXTURAS = (('pista', 1024, 1536, pista), ('suelo', 512, 512, suelo), ('roca_t', 512, 512, roca_t), ('follaje', 512, 512, follaje))
def all_textures(out_dir, fast=False):
    os.makedirs(out_dir, exist_ok=True); r = {}
    for name, w, h, fn in TEXTURAS:
        if fast: w, h = w // 4, h // 4
        r[name] = bake(name, w, h, fn, out_dir, samples=2 if fast else 6)
    return r
