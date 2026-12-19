# Texturas del kit Magallanes 2.0, horneadas en Blender (Cycles, bake EMIT) desde nodos procedurales.
# Reutiliza el ayudante de nodos de Aysén 2.0 (mundo2/blender/kit_texturas.py) y el detalle de roca y follaje de Toqui 2.0,
# sin modificarlos.
import os, sys
_D = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(_D, '..', '..', 'mundo2', 'blender'))
sys.path.insert(0, os.path.join(_D, '..', '..', 'mundo4', 'blender'))
from kit_texturas import C, bake, ring
from tex_toqui import roca_t, follaje

def suelo_col(g, P, w=None):
    """Pradera fresca de la llanura (verde algo azulado, clima templado del sur) con cojines de musgo y florcitas."""
    n1 = g.noise(P, .26, 3, .5, w=w); n2 = g.noise(P, 1.7, 4, .6, w=w)
    c = g.mix(C('#5f9a4e'), C('#82b860'), g.ss(n1, .35, .68))
    c = g.mix(c, C('#447c3c'), g.math('MULTIPLY', g.ss(n2, .55, .78), .55))                            # matas oscuras
    c = g.mix(c, C('#a6c46a'), g.math('MULTIPLY', g.ss(g.noise(P, .45, 3, .55, w=w), .62, .74), .6))   # claros de pasto seco
    tf = g.voro(P, 9.0, 'F1', w=w)
    c = g.mix(c, C('#3a6e34'), g.math('MULTIPLY', g.math('SUBTRACT', 1.0, g.ss(tf, .1, .2)), g.math('MULTIPLY', g.ss(n2, .3, .6), .45)))
    fl = g.voro(P, 5.5, 'F1', w=w); fm = g.ss(g.noise(P, 1.1, 2, .5, w=w), .58, .66)
    return g.mix(c, C('#f4f0d8'), g.math('MULTIPLY', g.math('SUBTRACT', 1.0, g.ss(fl, .03, .06)), fm))  # florcitas blancas

def pista(g, u, v):
    """Camino de arena de río (gris tostada, húmeda) con ondas que dejó el agua, conchitas blancas y guijarros oscuros.
    Más oscura que los otros mundos para que los huevos naranjas y las monedas doradas resalten. 16 m de ancho × 24 m."""
    x = g.math('MULTIPLY', g.math('SUBTRACT', u, .5), 16.0); ax = g.math('ABSOLUTE', x)
    cy, sy = ring(g, v, 24.0); P = g.comb(x, cy, sy)
    n1 = g.noise(P, .32, 3, .5); n2 = g.noise(P, 2.0, 4, .6); n3 = g.noise(P, 8.0, 3, .5)
    base = g.mix(C('#bcae94'), C('#a3967e'), g.ss(n1, .32, .7))
    base = g.mix(base, C('#8c8170'), g.math('MULTIPLY', g.ss(n2, .55, .8), .4))
    rip = g.noise(P, .9, 2, .5)                                                     # ondas de arena (marcas de corriente)
    wav = g.math('SINE', g.math('ADD', g.math('MULTIPLY', x, 5.5), g.math('MULTIPLY', rip, 9.0)))   # crestas a lo largo, quebradas por el ruido
    base = g.mix(base, C('#d2c6ae'), g.math('MULTIPLY', g.ss(wav, .6, .95), .16))
    base = g.mix(base, C('#8f8574'), g.math('MULTIPLY', g.ss(wav, -.6, -.95), .12))
    sh = g.voro(P, 3.2, 'F1'); shm = g.ss(g.noise(P, 1.4, 2, .5), .5, .62)
    base = g.mix(base, C('#fbf6ec'), g.math('MULTIPLY', g.math('SUBTRACT', 1.0, g.ss(sh, .03, .07)), shm))     # conchitas
    pb = g.voro(P, 4.2, 'F1'); pm = g.ss(g.noise(P, 1.9, 2, .5, dist=0.0), .55, .66)
    base = g.mix(base, C('#5d5a55'), g.math('MULTIPLY', g.math('SUBTRACT', 1.0, g.ss(pb, .04, .09)), pm))      # guijarros oscuros
    base = g.mix(base, C('#d9c8a6'), g.math('MULTIPLY', g.ss(n3, .64, .84), .3))
    lane = g.math('MAXIMUM', g.math('SUBTRACT', 1.0, g.ss(g.math('ABSOLUTE', g.math('SUBTRACT', ax, 3.0)), .0, .9)), g.math('SUBTRACT', 1.0, g.ss(ax, 0, .9)))
    base = g.mix(base, C('#b29d7c'), g.math('MULTIPLY', lane, .2))
    edge = g.math('ADD', 5.6, g.math('MULTIPLY', g.math('SUBTRACT', g.noise(P, 1.6, 3, .6), .5), .5))
    d = g.math('SUBTRACT', ax, edge)
    band = g.math('MULTIPLY', g.ss(d, -1.0, -.55), g.math('SUBTRACT', 1.0, g.ss(d, -.1, .15)))      # borde húmedo oscuro
    base = g.mix(base, C('#6a5843'), g.math('MULTIPLY', band, .8))
    lip = g.math('MULTIPLY', g.ss(d, -1.35, -1.05), g.math('SUBTRACT', 1.0, g.ss(d, -1.05, -.8)))
    base = g.mix(base, C('#e6d8b8'), g.math('MULTIPLY', lip, .7))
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
