# Las 12 mascotas de la tienda hechas en Blender, con huesos (los nombres que mueve el juego al correr) y un baile ("dino").
# Uso:  python kit_mascotas.py carpeta_salida [m1,m2...]      → carpeta/m1.glb ... y carpeta/m1.png (vista previa)
# Frente = -Y (miran hacia donde corre el jugador). Z arriba.
import bpy, math, os, random, sys
from mathutils import Vector, Matrix, Euler, noise
from mathutils.bvhtree import BVHTree
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'comun'))
import modela as M
from modela import elip, caja, cono, tubo, curva, placa, toro, une, lin

TAU = math.tau
def V(*a): return Vector(a)
BLANCO, NEGRO = 0xffffff, 0x1c120c

class Bicho:
    def __init__(s, nombre, piel, panza, raya=None, frec=7.0):
        s.nombre = nombre; s.blandas = []; s.duras = []; s.huesos = {}
        s.c, s.cp, s.cr = lin(piel), lin(panza), lin(raya if raya is not None else piel); s.frec = frec; s.hay_raya = raya is not None
    def hueso(s, n, cabeza, padre=None): s.huesos[n] = (V(*cabeza), padre)
    def carne(s, parte, bone, col=None): s.blandas.append((parte, bone, None if col is None else lin(col)))
    def pieza(s, parte, bone, col, liso=True): s.duras.append((parte, bone, lin(col), liso))

    def piel_en(s, co, nor, zmin, zmax):
        c = s.c.copy()
        if s.hay_raya:
            t = math.sin(co.y * s.frec + noise.noise(co * 2) * 1.5)
            if t > .45 and nor.z > .15: c = c.lerp(s.cr, min(1, (t - .45) * 4))
        # panza clara: caras que miran abajo o adelante y abajo
        k = min(1, max(0, (-nor.z - nor.y * .55 - .15) * 2.6))
        return c.lerp(s.cp, k)

# ---------- piezas comunes ----------
def ojo(b, p, r, mira, bone='Head'):
    p = V(*p); d = V(*mira).normalized(); u = V(0, 0, 1) - d * d.z; u.normalize(); lado = d.cross(u)
    b.pieza(elip(p, (r, r, r), sub=3), bone, BLANCO)
    ir = p + d * r * .62
    b.pieza(elip(ir, (r * .56, r * .56, r * .62), sub=3), bone, 0x6a3a10)
    b.pieza(elip(p + d * r * .93, (r * .36, r * .36, r * .42), sub=2), bone, NEGRO)
    b.pieza(elip(p + d * r * 1.2 + u * r * .25 + lado * r * .18, (r * .15,) * 3, sub=2), bone, BLANCO)

def cabeza(b, c, r, hocico=.6, ancho=.8, boca=True, col_boca=0xb8433a, ojo_r=.34, nariz=True, dientes=False):
    """cabeza redondeada con hocico, ojos grandes, mandíbula que se abre y sonrisa"""
    c = V(*c)
    b.carne(elip(c, (r, r * .95, r * .92)), 'Head')
    m = c + V(0, -r * (.6 + hocico * .5), -r * .2)
    b.carne(elip(m, (r * ancho * .78, r * (.45 + hocico * .5), r * .46)), 'Head')
    for s in (-1, 1):
        ojo(b, c + V(s * r * .58, -r * .56, r * .3), r * ojo_r, (s * .5, -.85, .1))
        b.carne(elip(c + V(s * r * .58, -r * .48, r * .66), (r * .38, r * .34, r * .2), (0, s * .25, 0)), 'Head')   # ceja
        if nariz:
            b.pieza(elip(m + V(s * r * ancho * .32, -r * (.4 + hocico * .46), r * .22), (r * .065, r * .05, r * .05), sub=2), 'Head', 0x3a2015)
    if boca:
        j = m + V(0, r * .18, -r * .36)
        b.carne(elip(j + V(0, -r * .02, -r * .07), (r * ancho * .66, r * (.38 + hocico * .44), r * .19)), 'Mouth')
        b.pieza(elip(j + V(0, -r * .1, r * .085), (r * ancho * .5, r * (.3 + hocico * .36), r * .07)), 'Mouth', col_boca)
        for i in range(4 if dientes else 0):
            for s in (-1, 1):
                x = s * r * ancho * (.56 - i * .06); y = -r * (.02 + i * (.14 + hocico * .08))
                b.pieza(cono(m + V(x, y, -r * .28), m + V(x, y, -r * .47), r * .055, .002, 6), 'Head', 0xfffbe8)

def pata(b, bone, cadera, pie, r, garras=True, col_u=0xfff2d0, muslo=1.35):
    a, z = V(*cadera), V(*pie)
    rod = a.lerp(z, .55) + V(0, -r * .35, 0)
    b.carne(tubo([a, rod, z + V(0, 0, r * .55)], [r * muslo, r * .9, r * .72], 12), bone)
    b.carne(elip(z + V(0, -r * .4, r * .45), (r * .95, r * 1.25, r * .55)), bone)
    if garras:
        for k in (-1, 0, 1):
            p = z + V(k * r * .48, -r * 1.5, r * .3)
            b.pieza(elip(p, (r * .2, r * .26, r * .2), sub=2), bone, col_u)

def cola(b, pts, radios): b.carne(tubo(curva(pts, 12), [radios[0] + (radios[1] - radios[0]) * (i / 11) for i in range(12)], 14), 'Tail')

def esqueleto(b, cad, pecho, cab, col, bip):
    b.hueso('Root', (0, 0, 0)); b.hueso('Hips', cad, 'Root'); b.hueso('Spine', pecho, 'Hips')
    b.hueso('Head', cab, 'Spine'); b.hueso('Mouth', (0, cab[1] - .2, cab[2] - .2), 'Head'); b.hueso('Tail', col, 'Hips')

def cuadrupedo(b, cab_c, cab_r, cuerpo=(.5, .68, .46), z=.72, cuello=.3, pata_r=.14, **kw):
    ex, ey, ez = cuerpo
    esqueleto(b, (0, ey * .5, z), (0, -ey * .35, z + .04), (0, cab_c[1] + cab_r * .5, cab_c[2]), (0, ey * .85, z), False)
    b.carne(elip((0, .14, z), (ex, ey * .8, ez)), 'Hips'); b.carne(elip((0, -ey * .36, z + .02), (ex * .92, ey * .62, ez * .94)), 'Spine')
    b.carne(tubo([V(0, -ey * .55, z + .08), V(0, cab_c[1] + cab_r * .3, cab_c[2] - cab_r * .15)], [cuello, cuello * .86], 14), 'Spine')
    for s, lado in ((1, 'Left'), (-1, 'Right')):
        for suf, y, padre in (('F', -ey * .5, 'Spine'), ('B', ey * .55, 'Hips')):
            b.hueso(lado + 'Leg' + suf, (s * ex * .66, y, z - .06), padre)
            pata(b, lado + 'Leg' + suf, (s * ex * .66, y, z - .08), (s * ex * .76, y, 0), pata_r)
    cabeza(b, cab_c, cab_r, **kw)

def bipedo(b, cab_c, cab_r, z=.78, cuerpo=(.36, .46, .44), pata_r=.13, brazo=1.0, **kw):
    ex, ey, ez = cuerpo
    esqueleto(b, (0, .12, z), (0, -.12, z + .18), (0, cab_c[1] + cab_r * .35, cab_c[2] - cab_r * .4), (0, ey * .9, z), True)
    b.carne(elip((0, .1, z), (ex, ey, ez), (-.25, 0, 0)), 'Hips'); b.carne(elip((0, -.14, z + .24), (ex * .88, ey * .72, ez * .84), (-.4, 0, 0)), 'Spine')
    b.carne(tubo([V(0, -.16, z + .34), V(0, cab_c[1] + cab_r * .25, cab_c[2] - cab_r * .45)], [cab_r * .6, cab_r * .52], 14), 'Spine')
    for s, lado in ((1, 'Left'), (-1, 'Right')):
        b.hueso(lado + 'LegB', (s * ex * .7, .14, z - .1), 'Hips')
        pata(b, lado + 'LegB', (s * ex * .68, .14, z - .1), (s * ex * .9, .02, 0), pata_r, muslo=1.6)
        b.hueso(lado + 'Hand', (s * ex * .78, -.26, z + .2), 'Spine')
        a = V(s * ex * .78, -.26, z + .2); c = a + V(s * .12, -.08, -.2) * brazo; m = c + V(-s * .02, -.2, -.02) * brazo
        b.carne(tubo([a, c, m], [.095, .072, .055], 10), lado + 'Hand')
        for k in (-1, 0, 1): b.pieza(cono(m + V(k * .038, -.02, 0), m + V(k * .06, -.11, -.05), .022, .002, 6), lado + 'Hand', 0xfff2d0)
    cabeza(b, cab_c, cab_r, **kw)

def puntos_en_cola(pts, n):
    P = curva(pts, 30); return [P[int(i)] for i in [3 + k * 26 / max(1, n - 1) for k in range(n)]]

# ---------- las 12 ----------
def m1():  # Pteranodón: volador, alas en V, cresta larga y pico
    b = Bicho('m1', 0xf07a2a, 0xffe2ae, 0xc84a18, 9)
    esqueleto(b, (0, .12, .75), (0, -.08, .9), (0, -.2, 1.18), (0, .34, .7), False)
    b.carne(elip((0, .08, .76), (.27, .34, .32), (-.3, 0, 0)), 'Hips'); b.carne(elip((0, -.08, .96), (.23, .25, .27)), 'Spine')
    b.carne(tubo([V(0, -.1, 1.05), V(0, -.24, 1.32)], [.15, .14], 12), 'Spine')
    c = V(0, -.3, 1.45); b.carne(elip(c, (.27, .27, .26)), 'Head')
    for s in (-1, 1):
        ojo(b, c + V(s * .17, -.17, .07), .095, (s * .5, -.85, .1))
        b.carne(elip(c + V(s * .17, -.13, .17), (.11, .1, .06)), 'Head')
    b.pieza(tubo([c + V(0, -.2, -.05), c + V(0, -.48, -.1), c + V(0, -.72, -.2)], [.13, .07, .012], 12), 'Head', 0xffc02a)
    b.pieza(tubo([c + V(0, -.18, -.15), c + V(0, -.42, -.21), c + V(0, -.6, -.25)], [.08, .045, .01], 10), 'Mouth', 0xe8920f)
    b.carne(tubo([c + V(0, .05, .16), c + V(0, .35, .34), c + V(0, .66, .42)], [.13, .09, .025], 12), 'Head', 0xd8321c)
    for s, lado in ((1, 'Left'), (-1, 'Right')):
        hom = V(s * .2, -.04, .98); codo = V(s * .72, -.12, 1.3); mano = V(s * 1.12, -.02, 1.34); punta = V(s * 1.55, .16, 1.66)
        b.hueso(lado + 'Hand', hom, 'Spine')
        b.carne(tubo([hom, codo, mano, punta], [.085, .062, .045, .012], 10), lado + 'Hand')
        mem = [hom, codo, mano, punta, V(s * 1.12, .26, 1.18), V(s * .76, .24, .92), V(s * .46, .34, .82), V(s * .16, .26, .66)]
        b.pieza(placa(mem, .035, (0, 1, -.4)), lado + 'Hand', 0xffa044, False)
        for fin in (mem[4], mem[5]): b.pieza(cono(mano if fin is mem[4] else codo, fin, .022, .006, 6), lado + 'Hand', 0xd85a18)
        b.hueso(lado + 'LegB', (s * .13, .2, .58), 'Hips')
        b.carne(tubo([V(s * .13, .18, .6), V(s * .16, .12, .34), V(s * .17, .02, .14)], [.1, .065, .05], 10), lado + 'LegB')
        for k in (-1, 0, 1): b.pieza(cono(V(s * .17 + k * .05, .0, .13), V(s * .17 + k * .09, -.14, .07), .03, .004, 6), lado + 'LegB', 0xffc02a)
    cola(b, [(0, .3, .66), (0, .52, .56), (0, .7, .56)], (.11, .03))
    return b

def m2():  # Triceratops
    b = Bicho('m2', 0x7cab3e, 0xf3e2b0, 0x4f7f2c, 8)
    cuadrupedo(b, (0, -.82, 1.02), .39, hocico=.45, ancho=.85, nariz=False)
    c = V(0, -.82, 1.02)
    pts = [V(math.cos(a) * .6, -.58 - .03 * math.sin(a), 1.12 + math.sin(a) * .55) for a in [(-.15 + 1.3 * i / 12) * math.pi for i in range(13)]]
    b.carne(tubo(pts, [.1] * 13, 10), 'Head', 0xe86a2c)
    b.pieza(placa(pts, .09, (0, 1, 0)), 'Head', 0x8cbc48, False)
    for i, p in enumerate(pts[1:12:2]): b.pieza(cono(p, p + (p - V(0, -.58, 1.12)).normalized() * .15, .07, .006, 8), 'Head', 0xfff0c8)
    for s in (-1, 1):
        b.pieza(tubo([c + V(s * .2, -.2, .3), c + V(s * .28, -.45, .52), c + V(s * .3, -.68, .62)], [.085, .05, .008], 10), 'Head', 0xfff0c8)
    b.pieza(tubo([c + V(0, -.56, .0), c + V(0, -.66, .18), c + V(0, -.68, .3)], [.07, .04, .008], 10), 'Head', 0xfff0c8)
    b.pieza(tubo([c + V(0, -.54, -.05), c + V(0, -.68, -.16)], [.13, .04], 10), 'Head', 0xe8b23a)
    cola(b, [(0, .55, .72), (0, .95, .55), (0, 1.3, .3)], (.25, .03))
    return b

def m3():  # Velociraptor con plumas
    b = Bicho('m3', 0xd9822a, 0xfbe6b8, 0x8a4416, 11)
    bipedo(b, (0, -.42, 1.5), .34, hocico=.8, ancho=.68, dientes=True)
    for s, lado in ((1, 'Left'), (-1, 'Right')):
        for i in range(5):
            a = V(s * (.34 + i * .025), -.3 - i * .015, .96 - i * .06)
            b.pieza(M.placa([a, a + V(s * .14, .2, -.02), a + V(s * .2, .42, -.14), a + V(s * .08, .2, -.14)], .02, (1, 0, 0)), lado + 'Hand', 0x2fa8a0 if i % 2 else 0xe85a22, False)
    for i in range(6):
        p = V(0, -.34 + i * .05, 1.83 - i * .045)
        b.pieza(cono(p, p + V(0, .16 + i * .015, .2 - i * .015), .045, .004, 6), 'Head', 0xe8481e if i % 2 else 0x2fa8a0)
    pts = [(0, .42, .8), (0, .9, .86), (0, 1.42, 1.02)]
    cola(b, pts, (.2, .04))
    for i in range(7):
        a = (i - 3) * .3
        b.pieza(M.placa([V(0, 1.34, .99), V(math.sin(a) * .2, 1.58, 1.08), V(math.sin(a) * .34, 1.78, 1.12), V(math.sin(a) * .1, 1.6, 1.04)], .02, (0, 0, 1)), 'Tail', 0x2fa8a0 if i % 2 else 0xe85a22, False)
    return b

def m4():  # Dilofosaurio: dos crestas y collar
    b = Bicho('m4', 0x35a24c, 0xf2e39a, 0x1f6e3a, 10)
    bipedo(b, (0, -.42, 1.52), .34, hocico=.68, ancho=.72, dientes=True)
    c = V(0, -.42, 1.52)
    for s in (-1, 1):
        pts = [c + V(s * .13, -.32, .18), c + V(s * .16, -.24, .5), c + V(s * .17, -.02, .58), c + V(s * .16, .16, .44), c + V(s * .14, .14, .2)]
        b.pieza(placa(pts, .07, (1, 0, 0)), 'Head', 0xf25a1c, False)
        b.pieza(tubo(pts[:4], [.035] * 4, 8), 'Head', 0xffd23a)
        for i in range(6):
            a = -.9 + i * .36; o_ = V(s * .2, -.24, 1.3); f = V(s * (.25 + math.cos(a) * .34), -.2 + .06, 1.3 + math.sin(a) * .34)
            b.pieza(placa([o_, f + V(0, 0, .07), f + V(s * .05, 0, 0), f - V(0, 0, .07)], .025, (0, 1, 0)), 'Spine', 0xffb02a if i % 2 else 0xf25a1c, False)
    cola(b, [(0, .42, .8), (0, .9, .72), (0, 1.4, .82)], (.2, .03))
    return b

def m5():  # Iguanodón: pulgares con púa
    b = Bicho('m5', 0x86c23a, 0xf4eab0, 0x4f8f2a, 7)
    bipedo(b, (0, -.44, 1.48), .34, z=.8, cuerpo=(.42, .54, .48), pata_r=.15, brazo=1.3, hocico=.75, ancho=.82)
    for s, lado in ((1, 'Left'), (-1, 'Right')):
        m = V(s * .46, -.62, .72)
        b.pieza(cono(m + V(-s * .02, 0, .03), m + V(-s * .06, -.08, .26), .065, .004, 8), lado + 'Hand', 0xfff2d0)
    for i, p in enumerate(puntos_en_cola([(0, -.2, 1.42), (0, .14, 1.3), (0, .5, 1.1), (0, 1.0, .86)], 8)):
        b.pieza(elip(p + V(0, 0, .03), (.055, .08, .085), (-.5, 0, 0), sub=2), 'Hips' if i < 5 else 'Tail', 0x3f7a22)
    cola(b, [(0, .46, .82), (0, .95, .7), (0, 1.45, .55)], (.25, .04))
    return b

def m6():  # Estegosaurio
    b = Bicho('m6', 0x56ac3c, 0xeee0a6, 0x2f7a2c, 8)
    cuadrupedo(b, (0, -.92, .72), .3, cuerpo=(.46, .72, .5), cuello=.24, hocico=.55, ancho=.72, ojo_r=.38)
    camino = curva([(0, -.66, .98), (0, -.3, 1.2), (0, .16, 1.3), (0, .6, 1.14), (0, .98, .82), (0, 1.26, .62)], 60)
    for i in range(10):
        p = camino[int(i * 5.9)]; s = 1 if i % 2 else -1; k = .12 + .19 * math.sin(math.pi * (i + .8) / 10.6)
        q = p + V(s * .09, 0, -.03)
        b.pieza(placa([q + V(0, -k * .8, 0), q + V(s * k * .24, -k * .55, k * .9), q + V(s * k * .4, 0, k * 1.5), q + V(s * k * .24, k * .55, k * .9), q + V(0, k * .8, 0)], .07, (1, 0, -s * .3)),
                'Spine' if i < 3 else ('Hips' if i < 7 else 'Tail'), 0xf0702a if i % 3 else 0xffb22a, False)
    cola(b, [(0, .6, .76), (0, 1.05, .62), (0, 1.55, .5)], (.26, .06))
    for s in (-1, 1):
        for y in (1.38, 1.56): b.pieza(cono((s * .05, y, .52), (s * .36, y + .14, .74), .06, .004, 8), 'Tail', 0xfff0c8)
    return b

def m7():  # Parasaurolofus: cresta larga hacia atrás
    b = Bicho('m7', 0xf3b52e, 0xfff0b8, 0xd07a1a, 9)
    bipedo(b, (0, -.44, 1.46), .34, hocico=.78, ancho=.86)
    c = V(0, -.44, 1.46)
    b.carne(tubo(curva([c + V(0, -.1, .2), c + V(0, .16, .48), c + V(0, .5, .6), c + V(0, .86, .52)], 12), [.14 - .004 * i for i in range(12)], 14), 'Head', 0xd42c55)
    b.pieza(elip(c + V(0, .86, .52), (.1, .12, .1)), 'Head', 0xd42c55)
    b.pieza(placa([c + V(0, -.04, .22), c + V(0, .5, .52), c + V(0, .8, .44), c + V(0, .2, .14)], .03, (1, 0, 0)), 'Head', 0xf2788c, False)
    cola(b, [(0, .42, .8), (0, .9, .72), (0, 1.42, .66)], (.24, .04))
    return b

def m8():  # Paquicefalosaurio: cúpula y púas
    b = Bicho('m8', 0xd8812c, 0xf6dea6, 0x9a4e18, 9)
    bipedo(b, (0, -.42, 1.46), .35, hocico=.5, ancho=.75)
    c = V(0, -.42, 1.46)
    b.pieza(elip(c + V(0, .02, .25), (.29, .3, .25)), 'Head', 0xf2d29a)
    for i in range(11):
        a = -.25 + i / 10 * (math.pi + .5)
        p = c + V(math.cos(a) * .31, .05 + math.sin(a) * .26, .2)
        b.pieza(cono(p, p + V(math.cos(a) * .11, math.sin(a) * .11, .05), .055, .006, 8), 'Head', 0xfff0c8)
    cola(b, [(0, .42, .8), (0, .88, .72), (0, 1.36, .7)], (.21, .04))
    return b

def m9():  # Anquilosaurio: coraza y mazo
    b = Bicho('m9', 0x2f86c8, 0xf0dca8, 0x1c5c96, 7)
    cuadrupedo(b, (0, -.92, .7), .33, cuerpo=(.62, .74, .4), z=.62, cuello=.27, pata_r=.14, hocico=.4, ancho=.9, ojo_r=.36)
    for j, y in enumerate((-.5, -.22, .08, .38, .66)):
        for i, x in enumerate((-.42, -.16, .16, .42)):
            z = .62 + .4 * math.sqrt(max(0, 1 - (x / .66) ** 2 - ((y - .1) / .82) ** 2 * .7))
            b.pieza(elip((x, y, z), (.11, .11, .085), sub=2), 'Spine' if y < -.1 else 'Hips', 0x55b4e8)
            if i in (0, 3): b.pieza(cono((x * 1.28, y, z - .16), (x * 1.86, y + .05, z - .12), .085, .005, 8), 'Spine' if y < -.1 else 'Hips', 0xfff6e0)
    for s in (-1, 1): b.pieza(cono(V(s * .25, -.82, .92), V(s * .5, -.68, 1.08), .09, .006, 8), 'Head', 0xfff6e0)
    cola(b, [(0, .68, .62), (0, 1.05, .6), (0, 1.42, .66)], (.22, .08))
    for x in (-.14, .14): b.pieza(elip((x, 1.55, .68), (.18, .2, .17)), 'Tail', 0x55b4e8)
    return b

def m10():  # Apatosaurio: cuello largo
    b = Bicho('m10', 0x4fb0e2, 0xe4f1ee, 0x2f86c0, 6)
    cuadrupedo(b, (0, -1.02, 1.88), .3, cuerpo=(.5, .68, .48), cuello=.24, pata_r=.16, hocico=.5, ancho=.78, ojo_r=.38)
    b.carne(tubo(curva([(0, -.36, .84), (0, -.72, 1.14), (0, -.82, 1.5), (0, -.94, 1.82)], 12), [.3 - .0135 * i for i in range(12)], 14), 'Spine')
    cola(b, [(0, .6, .72), (0, 1.12, .52), (0, 1.62, .34)], (.26, .025))
    for i, (x, y, z) in enumerate([(.2, -.1, 1.17), (-.24, .12, 1.15), (.12, .42, 1.13), (-.12, -.32, 1.14), (.3, .24, 1.08)]):
        b.pieza(elip((x, y, z), (.09, .11, .04), sub=2), 'Hips' if y > -.1 else 'Spine', 0x2f86c0)
    return b

def m11():  # Espinosaurio: vela y hocico largo
    b = Bicho('m11', 0x2e8fae, 0xe8dcae, 0x1b607e, 9)
    bipedo(b, (0, -.5, 1.42), .32, z=.76, cuerpo=(.38, .54, .42), brazo=1.2, hocico=1.05, ancho=.6, dientes=True)
    base = curva([(0, -.3, 1.14), (0, .1, 1.14), (0, .5, 1.0), (0, .84, .86)], 9)
    alt = [.1, .42, .66, .78, .8, .7, .54, .32, .08]
    top = [p + V(0, .06, h) for p, h in zip(base, alt)]
    for i in range(8):
        h = 'Spine' if i < 3 else ('Hips' if i < 6 else 'Tail')
        b.pieza(placa([base[i] - V(0, 0, .06), top[i], top[i + 1], base[i + 1] - V(0, 0, .06)], .06, (1, 0, 0)), h, 0xf2762c if i % 2 else 0xffa22a, False)
        b.pieza(cono(base[i], top[i] + V(0, 0, .03), .035, .018, 7), h, 0xc8401c)
    cola(b, [(0, .44, .76), (0, .96, .68), (0, 1.55, .6)], (.23, .04))
    return b

def m12():  # T-Rex mini: cabezón, brazos cortos
    b = Bicho('m12', 0xe2501f, 0xf8d488, 0xa02c10, 9)
    bipedo(b, (0, -.46, 1.46), .45, z=.76, cuerpo=(.42, .5, .46), pata_r=.17, brazo=.7, hocico=.66, ancho=.92, ojo_r=.3, dientes=True)
    for i, p in enumerate(puntos_en_cola([(0, -.02, 1.5), (0, .26, 1.24), (0, .62, 1.0), (0, 1.14, .84)], 9)):
        b.pieza(cono(p - V(0, 0, .04), p + V(0, .07, .12), .06, .005, 6), 'Hips' if i < 6 else 'Tail', 0xffc02a)
    cola(b, [(0, .46, .78), (0, .9, .7), (0, 1.4, .78)], (.27, .04))
    return b

MASCOTAS = [m1, m2, m3, m4, m5, m6, m7, m8, m9, m10, m11, m12]

# ---------- armado: malla + colores + pesos + huesos + baile ----------
def arma(b):
    # piel fundida
    Vt, Ft = une(*[p for p, _, _ in b.blandas])
    ob = M._obj(b.nombre, Vt, Ft)
    m = ob.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = .03; M._aplica(ob)
    m = ob.modifiers.new('s', 'SMOOTH'); m.iterations = 4; m.factor = .6; M._aplica(ob)
    n = sum(len(p.vertices) - 2 for p in ob.data.polygons)
    M.reduce(ob, 5200)
    for p in ob.data.polygons: p.use_smooth = True
    arboles = [(BVHTree.FromPolygons(p[0], p[1]), bone, col) for p, bone, col in b.blandas]
    me = ob.data; me.update()
    zs = [v.co.z for v in me.vertices]; zmin, zmax = min(zs), max(zs)
    pesos, cols = [], []
    for v in me.vertices:
        d = {}; mejor, col = 1e9, None
        for t, bone, c in arboles:
            h = t.find_nearest(v.co); dist = h[3]
            d[bone] = min(dist, d.get(bone, 1e9))
            if c is not None: dist = dist - .012
            if dist < mejor: mejor, col = dist, c
        m0 = min(d.values()); w = {k: math.exp(-(x - m0) / .045) for k, x in d.items()}
        top = sorted(w.items(), key=lambda t: -t[1])[:3]; s = sum(x for _, x in top)
        pesos.append([(k, x / s) for k, x in top])
        cols.append(col.copy() if col is not None else b.piel_en(v.co, v.normal, zmin, zmax))
    objs = [(ob, cols, pesos)]
    for i, (p, bone, col, liso) in enumerate(b.duras):
        o = M._obj('%s_%d' % (b.nombre, i), p[0], p[1])
        import bmesh
        bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()
        if not liso:
            e = o.modifiers.new('e', 'EDGE_SPLIT'); e.split_angle = math.radians(40); M._aplica(o)
        for f in o.data.polygons: f.use_smooth = True
        objs.append((o, [col] * len(o.data.vertices), [[(bone, 1.0)]] * len(o.data.vertices)))
    # sombra de rincones horneada
    VV, FF = [], []
    for o, _, _ in objs:
        k = len(VV); VV += [v.co.copy() for v in o.data.vertices]; FF += [[i + k for i in p.vertices] for p in o.data.polygons]
    bvh = BVHTree.FromPolygons(VV, FF)
    dirs = M._direcciones(20)
    for o, cols, pesos in objs:
        me = o.data; me.update(); att = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
        for v, c, w in zip(me.vertices, cols, pesos):
            nn = v.normal; p = v.co + nn * .008; a = nn.orthogonal().normalized(); bb = nn.cross(a); libre = 0
            for d in dirs:
                h = bvh.ray_cast(p, a * d.x + bb * d.y + nn * d.z, .35); libre += 1 if h[0] is None else (h[3] / .35) ** 2
            oc = 1 - (1 - libre / len(dirs)) * .55
            k = oc * (.86 + .14 * min(1, max(0, (v.co.z - zmin) / (zmax - zmin)))) * (1 + .05 * noise.noise(v.co * 9))
            att.data[v.index].color = (min(1, c[0] * k), min(1, c[1] * k), min(1, c[2] * k), 1)
        grupos = {n: o.vertex_groups.new(name=n) for n in b.huesos}
        for v, w in zip(me.vertices, pesos):
            for bone, x in w: grupos[bone if bone in grupos else 'Spine'].add([v.index], x, 'REPLACE')
    todo = M._junta(b.nombre, [o for o, _, _ in objs])
    # huesos (todos verticales: X del hueso = X del mundo, Y del hueso = arriba)
    arm = bpy.data.armatures.new('Armature'); ao = bpy.data.objects.new('Armature', arm); bpy.context.scene.collection.objects.link(ao)
    bpy.context.view_layer.objects.active = ao; bpy.ops.object.mode_set(mode='EDIT')
    for n, (head, padre) in b.huesos.items():
        e = arm.edit_bones.new(n); e.head = head; e.tail = head + V(0, 0, .16); e.roll = 0
        if padre: e.parent = arm.edit_bones[padre]
    bpy.ops.object.mode_set(mode='OBJECT')
    todo.parent = ao; md = todo.modifiers.new('a', 'ARMATURE'); md.object = ao
    baile(ao, b)
    return ao, todo

def baile(ao, b):
    sc = bpy.context.scene; sc.render.fps = 24; ac = bpy.data.actions.new('dino'); ao.animation_data_create(); ao.animation_data.action = ac
    for f in range(0, 49, 4):
        t = f / 48; s = math.sin(t * TAU); s2 = math.sin(t * TAU * 2)
        for n, pb in ((n, ao.pose.bones[n]) for n in b.huesos):
            pb.rotation_mode = 'XYZ'; r = [0, 0, 0]; loc = [0, 0, 0]
            if n == 'Hips': loc[1] = abs(s2) * .2; r[1] = s * .22
            elif n == 'Spine': r[0] = s2 * .08
            elif n == 'Head': r[0] = s2 * .16; r[2] = s * .14
            elif n == 'Mouth': r[0] = max(0, s2) * .28
            elif n == 'Tail': r[1] = 0; r[2] = math.sin(t * TAU * 3) * .42
            elif n.endswith('Hand'): r[2] = (1 if n.startswith('Left') else -1) * (.2 + .55 * abs(s2))
            elif 'Leg' in n: r[0] = -abs(s2) * .28
            pb.rotation_euler = r; pb.location = loc
            pb.keyframe_insert('rotation_euler', frame=f)
            if n == 'Hips': pb.keyframe_insert('location', frame=f)
    sc.frame_start = 0; sc.frame_end = 48
    for pb in ao.pose.bones: pb.rotation_euler = (0, 0, 0); pb.location = (0, 0, 0)

def foto(todo, ao, ruta, px=256):
    sc = bpy.context.scene; ao.animation_data.action = None
    for pb in ao.pose.bones: pb.rotation_euler = (0, 0, 0); pb.location = (0, 0, 0)
    bpy.context.view_layer.update()
    w = bpy.data.worlds.new('f'); sc.world = w; w.use_nodes = True
    bg = w.node_tree.nodes['Background']; bg.inputs['Color'].default_value = (.9, .93, 1, 1); bg.inputs['Strength'].default_value = .8
    l = bpy.data.lights.new('s', 'SUN'); l.energy = 2.6; l.angle = .3; s = bpy.data.objects.new('s', l); sc.collection.objects.link(s); s.rotation_euler = (math.radians(48), math.radians(30), 0)
    cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; c = bpy.data.objects.new('c', cam); sc.collection.objects.link(c); sc.camera = c
    d = V(.72, -1, .34).normalized(); c.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    R = c.rotation_euler.to_matrix().inverted()
    pts = [R @ v.co for v in todo.data.vertices]
    lo = [min(p[i] for p in pts) for i in range(3)]; hi = [max(p[i] for p in pts) for i in range(3)]
    cen = c.rotation_euler.to_matrix() @ V((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2)
    cam.ortho_scale = max(hi[0] - lo[0], hi[1] - lo[1]) * 1.06; c.location = cen + d * 20
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 32; sc.cycles.use_denoising = True
    sc.render.film_transparent = True; sc.view_settings.view_transform = 'Standard'
    sc.render.resolution_x = sc.render.resolution_y = px; sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
    sc.render.filepath = ruta; bpy.ops.render.render(write_still=True)

if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    solo = sys.argv[2].split(',') if len(sys.argv) > 2 else None
    for f in MASCOTAS:
        if solo and f.__name__ not in solo: continue
        M.limpia(); random.seed(f.__name__)
        b = f(); ao, todo = arma(b)
        M.exporta(os.path.join(out, f.__name__ + '.glb'), export_animations=True, export_skins=True, export_apply=False, export_force_sampling=True)
        foto(todo, ao, os.path.join(out, f.__name__ + '.png'))
        print(f.__name__, sum(len(p.vertices) - 2 for p in todo.data.polygons), flush=True)
