# Las 12 mascotas en versión de retrato para la Tienda y Mi Colección. Miran a +X. Z arriba.
#   python dinos.py carpeta [m1,m2...] [px]      → carpeta/m1.png … con fondo transparente
import math, os, random, sys
import bpy, numpy as np
from mathutils import Vector, Matrix, noise
from mathutils.bvhtree import BVHTree
import estudio as E
from estudio import M
from modela import elip, cono, tubo, curva, placa, une, lin
def V(*a): return Vector(a)
HUESO, NEGRO, BLANCO = 0xfff0cf, 0x140a06, 0xfffaf0

class Dino:
    """lomo: puntos (x, z, radio) de la punta de la cola a la base de la cabeza"""
    def __init__(s, lomo, dorso, flanco, panza, raya, frec=9., ancho=.92, alto_raya=.0, sube=.42):
        s.sube = sube; lomo = [(*s.enrosca(x, z), r) for x, z, r in lomo]
        s.c = [np.array(lin(x)) for x in (dorso, flanco, panza, raya)]; s.frec = frec; s.alto = alto_raya
        P = curva([V(x, 0, z) for x, z, _ in lomo], 90); R = curva([V(r, 0, 0) for _, _, r in lomo], 90)
        s.eje = P; s.rad = [max(.012, r.x) for r in R]; s.carne = []; s.mand = []; s.duro = []; s.aparte = []
        for p, r in zip(P, s.rad): s.carne.append(elip(p, (r, r * ancho, r), sub=2 if r > .05 else 1))
        s.carne.append(tubo(P, s.rad if ancho > .97 else [r * .9 for r in s.rad], 12))
    def enrosca(s, x, z):
        """acorta y levanta la cola: el retrato es cuadrado"""
        k = max(0, -.25 - x); return (x + k * .52, z + k * k * s.sube)
    def pon(s, parte, col, rug=.35): s.duro.append((parte, col, rug))
    def lomo(s, t):
        i = min(88, max(0, t * 89)); k = int(i); f = i - k; return s.eje[k].lerp(s.eje[k + 1], f), s.rad[k] * (1 - f) + s.rad[k + 1] * f
    # ----- cabeza: x adelante, y al lado, z arriba, en unidades de R
    def cabeza(s, c, R, giro=0., hocico=1.35, alto=.5, punta=.34, ancho=.82, abre=.16, ojo=.3, iris=0xf2a01c, dientes=0, pico=None, ceja=.2, cachete=.55):
        c = V(*c) + V(R * .12, 0, R * .2); R *= 1.6; T = Matrix.Translation(c) @ Matrix.Rotation(-giro, 4, 'Y'); s.T, s.R = T, R
        def q(x, y, z): return T @ (V(x, y, z) * R)
        s.q = q; rot = (0, -giro, 0)
        def e(x, y, z, a, b, d): return elip(q(x, y, z), (a * R, b * R, d * R), rot)
        A = s.carne
        A += [e(0, 0, 0, .98, .82, .84), e(.15, 0, -.2, .8, cachete + .2, .5)]
        n = 9
        for i in range(n):
            k = i / (n - 1); r = alto + (punta - alto) * k; A.append(e(.35 + (hocico - .35) * k, 0, .02 - .1 * k, .34, r * (1.35 - .25 * k) * ancho, r * .9))
        for l in (-1, 1): A.append(e(hocico * .93, l * punta * .42, .1 + punta * .35, .12, .1, .09))
        J = s.mand
        for i in range(n):
            k = i / (n - 1); r = (alto * .62) * (1 - k) + punta * .55 * k; J.append(e(-.05 + (hocico * .93 + .05) * k, 0, -.36 - abre * k * 1.5 - .06 * (1 - k), .3, r * (1.55 - .3 * k) * ancho, r * .62))
        boca = [q(.05, 0, -.22), q(hocico * .55, 0, -.24 - abre * .7), q(hocico * .88, 0, -.2 - abre * 1.1)]
        s.pon(tubo(boca, [.36 * R * ancho, .3 * R * ancho, .18 * R * ancho], 14), 0x5a0f14, .6)
        s.pon(elip(q(hocico * .6, 0, -.24 - abre * .95), (.42 * R, .2 * R * ancho, .07 * R), (0, -giro + abre, 0)), 0xe8606a, .3)
        for i in range(dientes):
            k = (i + .4) / dientes; x = .42 + (hocico - .42) * k
            for l in (-1, 1):
                r = alto + (punta - alto) * k; y = l * r * (1.35 - .25 * k) * ancho * (.86 if k < .85 else .5); z = -.02 - .1 * k - r * .62; g = .17 - .05 * k
                s.pon(cono(q(x, y, z), q(x + .03, y * .98, z - g), .06 * R, .006 * R, 8), HUESO, .15)
                if i % 2 == 0: s.pon(cono(q(x + .1, y * .84, -.38 - abre * k * 1.5 + .02), q(x + .12, y * .84, -.38 - abre * k * 1.5 + g * .95 + .04), .05 * R, .006 * R, 8), HUESO, .15)
        for l in (-1, 1):
            o = V(.3, l * .62, .3); r = ojo * 1.14; d = V(.42, l * .86, .12).normalized()
            A.append(e(o.x - .02, o.y - l * r * .42, o.z, r * 1.28, r * .95, r * 1.24))
            oj = lambda h, rr, dx=0, dz=0: elip(T @ ((o + d * h + V(dx, 0, dz)) * R), (rr * R,) * 3, sub=4)
            s.pon(oj(0, r), BLANCO, .08)
            for h, rr, col in ((.40 * r, .66 * r, 0x3a1a08), (.425 * r, .645 * r, iris), (.655 * r, .425 * r, NEGRO)): s.pon(oj(h, rr), col, .05)
            s.pon(oj(.97 * r, .13 * r, .05 * r, .3 * r), 0xffffff, .05); s.pon(oj(.98 * r, .06 * r, -.12 * r, -.22 * r), 0xffffff, .05)
            # párpado
            v, f = elip(V(0, 0, 0), (1, 1, 1), sub=4); nn = V(-.28, l * -.12, 1).normalized(); keep = [p.dot(nn) > .30 for p in v]
            f = [t for t in f if all(keep[i] for i in t)]; s.aparte.append(([T @ ((o + p * r * 1.13) * R) for p in v], f, 'dorso'))
            if ceja: A.append(e(o.x - .06, o.y * .84, o.z + r * 1.02, r * 1.25, r * .75, ceja))
        if pico is not None:
            s.pon(une(elip(q(hocico * .97, 0, -.1), (.3 * R, punta * 1.12 * ancho * R, punta * .95 * R), rot), cono(q(hocico, 0, -.1), q(hocico + .24, 0, -.36), .2 * R, .03 * R, 14)), pico, .25)
            s.pon(elip(q(hocico * .92, 0, -.46 - abre * 1.3), (.27 * R, punta * .75 * ancho * R, punta * .42 * R), rot), pico, .25)
        else:
            for l in (-1, 1): s.pon(elip(q(hocico * .99, l * punta * .48, .1 + punta * .33), (.045 * R, .035 * R, .035 * R)), 0x2a1008, .6)
    def pata(s, cad, rod, tob, pie, r, col=HUESO, dedos=3, largo=1.):
        a, b, c, d = (V(*p) for p in (cad, rod, tob, pie)); l = 1 if a.y > 0 else -1
        s.carne += [tubo(curva([a, a.lerp(b, .6), b], 8), [r * (1.62 - .1 * i) for i in range(8)], 14), tubo(curva([b, c, d + V(0, 0, r * .35)], 9), [r * (.92 - .035 * i) for i in range(9)], 14)]
        for k in range(dedos):
            g = (k - (dedos - 1) / 2) * .5; f = V(math.cos(g), math.sin(g), 0); p = d + f * r * .95 * largo + V(0, 0, r * .32)
            s.carne.append(tubo([d + V(0, 0, r * .38), p], [r * .55, r * .38], 10)); s.pon(cono(p + f * r * .18, p + f * r * .82 - V(0, 0, r * .26), r * .27, r * .02, 10), col, .2)
    def brazo(s, h, c, m, r, dedos=3, col=HUESO):
        a, b, d = V(*h), V(*c), V(*m); s.carne.append(tubo(curva([a, b, d], 9), [r * (1.25 - .06 * i) for i in range(9)], 12)); f = (d - b).normalized()
        for k in range(dedos):
            g = f + V(0, (k - (dedos - 1) / 2) * .55, -.25 - .1 * k); g.normalize(); p = d + g * r * 1.1; s.carne.append(tubo([d, p], [r * .55, r * .4], 8)); s.pon(cono(p, p + g * r * 1.1 - V(0, 0, r * .35), r * .3, r * .02, 8), col, .2)
    def bipedo(s, r=.13, z=.78, x=0., paso=.24, y=.2):
        for l, k in ((-1, 1), (1, -1)):  # el lado -Y mira a la cámara
            s.pata((x, l * y, z), (x + .2 + k * paso * .5, l * (y + .07), z * .62), (x - .06 + k * paso, l * (y + .07), z * .27), (x + .06 + k * paso, l * (y + .08), 0), r)
    def cuatro(s, xa, xd, z, y, r, paso=.09, dedos=3):
        for x, k0, g in ((xa, 1, 1), (xd, -1, -1)):
            for l in (-1, 1):
                k = k0 * -l * paso; s.pata((x, l * y, z), (x + g * .09 + k * .5, l * (y + .05), z * .55), (x + k * .8, l * (y + .05), z * .26), (x + k + .02, l * (y + .05), 0), r, dedos=dedos, largo=.8)

    # ----- color según la altura respecto del eje del cuerpo
    def pinta(s, co, nor, mand=False):
        E_ = np.array(s.eje); R_ = np.array(s.rad); n = len(co); C = np.zeros((n, 3)); ds, fl, pz, ry = s.c
        for i in range(0, n, 4000):
            p = co[i:i + 4000]; d = np.linalg.norm(p[:, None] - E_[None], axis=2) - R_[None] * .5; k = d.argmin(1); h = (p[:, 2] - E_[k, 2]) / np.maximum(R_[k], .05)
            t = k / 89.; nz = np.array([noise.noise(Vector(q) * 3.) for q in p]); nn = nor[i:i + 4000]
            cab = (Vector((1, 0, 0)) and ((p - np.array(s.T.translation)) @ np.array((s.T.to_3x3() @ Vector((1, 0, 0))))) / s.R > -.35) if s.R else np.zeros(len(p), bool)
            hc = ((p - np.array(s.T.translation)) @ np.array((s.T.to_3x3() @ Vector((0, 0, 1))))) / s.R
            lejos = d.min(1) > R_[k] * .75 + .05  # patas y brazos: color de flanco
            sube = np.clip((np.where(cab, hc * 1.1 + .1, h) + nz * .25 + .15) / .95, 0, 1); sube = np.where(lejos & ~cab, .35 + nz * .2 + nn[:, 2] * .25, sube).clip(0, 1)[:, None]
            c = fl * (1 - sube) + ds * sube
            on = np.sin((p[:, 0] * .8 + p[:, 2] * .35) * s.frec + nz * 2.2); ra = np.clip((on - .25) * 3, 0, 1) * np.clip((np.where(cab, hc - .35, h) - s.alto + .25) * 1.6, 0, 1) * np.where(cab, .6, 1)
            ra = np.where(lejos & ~cab, np.clip((on - .45) * 2.5, 0, 1) * .55 * (nn[:, 1] < .2), ra)[:, None]; c = c * (1 - ra) + ry * ra
            pa = np.clip((-.18 - (np.where(cab, hc * 1.5 + .28, h)) + nz * .12) * 3.2, 0, 1) * np.where(lejos & ~cab, 0, 1)
            if mand: pa = np.clip((-.42 - hc) * 5 + .35, 0, 1)
            li = .5 + .5 * np.cos(t * 2 * math.pi * 30); pz2 = pz[None] * (1 - .22 * np.where(cab, 0, np.clip(li - .55, 0, 1) * 2))[:, None]
            C[i:i + 4000] = c * (1 - pa[:, None]) + pz2 * pa[:, None]
        return C

    def arma(s, vox=.013):
        objs = []; pl = E.piel()
        def fino(nom, partes, it=10):
            o = M._obj(nom, *une(*partes)); m = o.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = vox; M._aplica(o); m = o.modifiers.new('s', 'SMOOTH'); m.iterations = it; m.factor = .6; M._aplica(o); return o
        def color(o, C, mat):
            a = o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[C, np.ones(len(C))].astype('f4').ravel()); o.data.materials.append(mat)
            for f in o.data.polygons: f.use_smooth = True
            objs.append(o)
        for nom, pp in (('piel', s.carne), ('mand', s.mand)):
            o = fino(nom, pp); me = o.data; n = len(me.vertices); co = np.zeros(n * 3); me.vertices.foreach_get('co', co); no = np.zeros(n * 3); me.vertices.foreach_get('normal', no); color(o, s.pinta(co.reshape(-1, 3), no.reshape(-1, 3), nom == 'mand'), pl)
        for i, (v, f, q) in enumerate(s.aparte): o = M._obj('p%d' % i, v, f); m = o.modifiers.new('g', 'SOLIDIFY'); m.thickness = .008; M._aplica(o); color(o, np.tile(s.c[0] * .8, (len(o.data.vertices), 1)), pl)
        mats = {}
        for i, (p, col, rug) in enumerate(s.duro):
            o = M._obj('d%d' % i, *p); import bmesh
            bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()
            k = (col, rug); mats[k] = mats.get(k) or E.mate(col, rug, .5 if rug < .3 else 0)
            for f in o.data.polygons: f.use_smooth = True
            e = o.modifiers.new('e', 'EDGE_SPLIT'); e.split_angle = math.radians(50); o.data.materials.append(mats[k]); objs.append(o)
        return objs
    def lamina(s, pts, gr, eje, c0, c1, base, alto, bisel=.02):
        """placa o vela con degradado de c0 (base) a c1 (punta)"""
        o = M._obj('l', *placa(pts, gr, eje)); m = o.modifiers.new('b', 'BEVEL'); m.width = bisel; m.segments = 3; M._aplica(o); m = o.modifiers.new('t', 'TRIANGULATE'); M._aplica(o)
        for _ in range(3): m = o.modifiers.new('u', 'SUBSURF'); m.subdivision_type = 'SIMPLE'; m.levels = 1; M._aplica(o)
        a, b = np.array(lin(c0)), np.array(lin(c1)); C = np.array([a + (b - a) * min(1, max(0, (v.co - V(*base)).length / alto)) for v in o.data.vertices]); s.extra = getattr(s, 'extra', []); s.extra.append((o, C))

# =============== los 12 ===============
def m12():
    d = Dino([(-1.55, 1.12, .02), (-1.1, .98, .1), (-.6, .88, .22), (-.1, .88, .37), (.3, 1.04, .36), (.5, 1.3, .27), (.62, 1.5, .26)], 0xc22a0c, 0xee4a18, 0xf8cf86, 0x7a1206, 11)
    d.cabeza((.78, 0, 1.62), .36, .06, hocico=1.42, alto=.62, punta=.5, ancho=.8, abre=.22, dientes=6, ojo=.25, ceja=.22); d.bipedo(.155, .78, -.05, y=.23)
    for l in (-1, 1): d.brazo((.5, l * .24, 1.08), (.52, l * .33, .9), (.68, l * .31, .84), .055, 2)
    return d, (1.08, -1, .14)
def m3():
    d = Dino([(-1.75, 1.12, .015), (-1.2, .98, .07), (-.6, .88, .15), (-.1, .88, .26), (.3, 1.0, .25), (.52, 1.24, .15), (.66, 1.46, .13)], 0xb0561a, 0xe2862c, 0xfbe6b8, 0x5a2208, 15)
    d.cabeza((.76, 0, 1.55), .25, .0, hocico=1.85, alto=.55, punta=.34, ancho=.78, abre=.2, dientes=7, ojo=.3); d.bipedo(.1, .8, -.05, .2, .17)
    for l in (-1, 1): d.brazo((.45, l * .18, 1.04), (.42, l * .27, .82), (.68, l * .25, .82), .045, 3)
    for i in range(9):
        k = i / 8; p = d.q(.15 - .95 * k, 0, .74 - .25 * k); u = V(-.75 - .3 * k, 0, 1.05 - .75 * k).normalized()
        for l in (-1, 0, 1): d.pon(tubo([p + V(0, l * .05, 0), p + u * .13 + V(0, l * .075, 0), p + u * (.3 - .1 * abs(k - .4)) + V(0, l * .09, .0)], [.03, .034, .006], 8), (0xe8481e, 0xf0a020, 0x2fa8a0)[(i + l) % 3], .5)
    return d, (1.01, -1, .12)
def m4():
    d = Dino([(-1.6, 1.36, .015), (-1.2, 1.02, .08), (-.6, .84, .17), (-.1, .86, .27), (.28, 1.02, .26), (.48, 1.3, .15), (.6, 1.52, .13)], 0x14703a, 0x2aa04c, 0xe9e29a, 0x07401f, 12)
    d.cabeza((.7, 0, 1.6), .26, .0, hocico=1.65, alto=.55, punta=.36, ancho=.8, abre=.24, dientes=6, ojo=.29, iris=0xffc81e); d.bipedo(.108, .8, -.05, .18, .18)
    for l in (-1, 1):
        d.brazo((.42, l * .19, 1.06), (.42, l * .29, .86), (.64, l * .28, .84), .048, 3)
        q = d.q; d.lamina([q(1.15, l * .3, .3), q(.95, l * .42, .95), q(.45, l * .48, 1.35), q(-.1, l * .48, 1.2), q(-.3, l * .4, .62), q(.3, l * .3, .5)], .035, (0, 1, 0), 0xd8380e, 0xffc02a, q(.3, 0, .3), .3)
    # gorguera
    c = V(.52, 0, 1.5); n = 15
    for i in range(n):
        a = math.radians(-125 + 250 * i / (n - 1)); u = V(-.32, math.sin(a), math.cos(a)); u2 = V(-.32, math.sin(a + .13), math.cos(a + .13)); u1 = V(-.32, math.sin(a - .13), math.cos(a - .13))
        d.lamina([c + u1 * .1, c + u1 * .5, c + u * .64, c + u2 * .5, c + u2 * .1], .02, (1, 0, .1), 0xffc83a if i % 2 else 0xf08a1c, 0xe03a10, c, .5, .006)
    return d, (1.08, -1, .12)
def m5():
    d = Dino([(-1.6, .62, .02), (-1.1, .72, .12), (-.55, .84, .27), (0, .92, .42), (.42, 1.08, .34), (.66, 1.34, .19), (.8, 1.54, .16)], 0x4a8f1c, 0x86c23a, 0xf4eab0, 0x1f6a5a, 10)
    d.cabeza((.92, 0, 1.6), .27, -.08, hocico=1.75, alto=.58, punta=.44, ancho=.82, abre=.08, ojo=.27, iris=0xc8741a); d.bipedo(.15, .82, -.12, .12, .25)
    for l in (-1, 1):
        d.brazo((.44, l * .26, 1.04), (.5, l * .37, .76), (.78, l * .33, .74), .078, 3); d.pon(cono((.76, l * .33, .78), (.8, l * .3, 1.0), .042, .004, 10), HUESO, .2)
    return d, (1.01, -1, .12)
def m7():
    d = Dino([(-1.6, .78, .02), (-1.1, .8, .11), (-.55, .86, .23), (0, .94, .36), (.38, 1.1, .29), (.58, 1.36, .16), (.72, 1.58, .14)], 0xe08a14, 0xf7bc34, 0xfff0b8, 0xa8341c, 13)
    d.cabeza((.84, 0, 1.64), .25, -.12, hocico=1.75, alto=.55, punta=.42, ancho=.84, abre=.1, ojo=.29, iris=0x7a3a10); d.bipedo(.125, .82, -.08, .18, .21); q = d.q
    for l in (-1, 1): d.brazo((.44, l * .22, 1.08), (.44, l * .31, .82), (.62, l * .3, .72), .055, 3)
    d.pon(tubo(curva([q(.95, 0, .3), q(.4, 0, .78), q(-.5, 0, 1.25), q(-1.6, 0, 1.4), q(-2.35, 0, 1.12)], 26), [d.R * (.2 + .03 * i) if i < 14 else d.R * (.6 - .02 * (i - 14)) for i in range(26)], 16), 0xb81c40, .35)
    d.pon(tubo(curva([q(.8, -.1, .36), q(.3, -.2, .75), q(-.5, -.38, 1.18), q(-1.5, -.42, 1.32), q(-2.1, -.36, 1.12)], 20), [d.R * .12] * 20, 10), 0xf27a86, .35)
    return d, (0.81, -1, .12)
def m8():
    d = Dino([(-1.45, .98, .02), (-1.0, .88, .1), (-.5, .84, .2), (-.05, .88, .32), (.3, 1.04, .3), (.48, 1.28, .2), (.6, 1.46, .18)], 0x9a4a14, 0xda8432, 0xf6dea6, 0x5a2408, 14)
    d.cabeza((.72, 0, 1.56), .32, -.02, hocico=1.3, alto=.52, punta=.36, ancho=.86, abre=.1, ojo=.27, ceja=0); d.bipedo(.12, .78, -.06, .18, .2); q = d.q
    for l in (-1, 1): d.brazo((.42, l * .21, 1.04), (.44, l * .3, .84), (.62, l * .29, .8), .05, 3)
    d.pon(elip(q(-.08, 0, .62), (.86 * d.R, .74 * d.R, .74 * d.R), (0, .12, 0)), 0xf0d49c, .3)
    for i in range(17):
        a = math.radians(-160 + 320 * i / 16) + math.pi; x, y = math.cos(a), math.sin(a); p = q(-.1 + x * .84, y * .76, .42 + .1 * x); d.pon(elip(p, (.03, .03, .03), sub=2), 0xe8b878, .35)
        if x < .5: d.pon(cono(p, p + V(x * .07, y * .07, .015), .028, .003, 9), HUESO, .25)
    for k, (x, l) in enumerate(((1.05, -1), (1.05, 1), (.8, -1), (.8, 1), (1.22, 0))): d.pon(cono(q(x, l * .2, .4), q(x + .03, l * .24, .62), .03, .003, 9), HUESO, .25)
    return d, (1.15, -1, .14)
def m11():
    d = Dino([(-1.75, .72, .02), (-1.2, .74, .1), (-.6, .8, .2), (-.05, .88, .32), (.36, 1.0, .28), (.6, 1.24, .17), (.76, 1.42, .14)], 0x146078, 0x2a94b4, 0xeadfae, 0x083c50, 12)
    d.cabeza((.88, 0, 1.5), .24, -.05, hocico=2.35, alto=.52, punta=.36, ancho=.72, abre=.2, dientes=9, ojo=.29, iris=0xffb01e); d.bipedo(.125, .78, -.1, .18, .2)
    for l in (-1, 1): d.brazo((.46, l * .22, 1.0), (.5, l * .32, .74), (.76, l * .3, .72), .062, 3)
    n = 13; base = [d.lomo(.86 - .5 * i / (n - 1)) for i in range(n)]; h = [.1 + .66 * math.sin(math.pi * min(1, (i + .6) / n)) ** .75 for i in range(n)]; top = [p + V(-.05, 0, r + k) for (p, r), k in zip(base, h)]
    for i in range(n - 1): a, b = base[i][0], base[i + 1][0]; d.lamina([a, top[i], top[i].lerp(top[i + 1], .5) - V(0, 0, .035), top[i + 1], b], .035, (0, 1, 0), 0x8a1c08, 0xf79a2a, a.lerp(b, .5), .95, .008)
    for i in range(n): d.pon(tubo([base[i][0], top[i] + V(0, 0, .01)], [.03, .014], 8), 0xb83a12, .4)
    return d, (0.94, -1, .12)
def m10():
    d = Dino([(-1.75, .32, .015), (-1.25, .52, .08), (-.7, .74, .22), (-.1, .86, .4), (.38, .92, .34), (.66, 1.2, .2), (.76, 1.6, .15), (.9, 1.96, .13)], 0x1c78b8, 0x4eb4e6, 0xe8f3ee, 0x0f4c84, 8)
    d.cabeza((1.0, 0, 2.05), .23, -.1, hocico=1.5, alto=.58, punta=.46, ancho=.86, abre=.1, ojo=.3, iris=0x6a3a14); d.cuatro(.34, -.42, .68, .24, .14)
    return d, (1.01, -1, .1)
def m2():
    d = Dino([(-1.35, .32, .02), (-1.0, .5, .1), (-.55, .7, .27), (-.05, .8, .43), (.4, .82, .38), (.68, .9, .3)], 0x1766c0, 0x3c9cf0, 0xdff0ee, 0x0c3f86, 9)
    d.cabeza((.86, 0, 1.0), .34, -.16, hocico=1.35, alto=.56, punta=.34, ancho=.88, abre=.1, ojo=.25, iris=0xb8641a, pico=0xd8b070); d.cuatro(.36, -.42, .66, .27, .14); q = d.q; R = d.R
    # volante
    n = 25; pts = []
    for i in range(n): a = math.radians(-118 + 236 * i / (n - 1)); pts.append(q(-.5 - .3 * math.cos(a), math.sin(a) * 1.45, .25 + math.cos(a) * 1.35))
    d.carne.append(tubo(pts, [.052] * n, 10)); cen = q(-.25, 0, .15)
    for i in range(n - 1):
        for k in range(9): d.carne.append(tubo([cen.lerp(pts[i], (k + .5) / 9), cen.lerp(pts[i + 1], (k + .5) / 9)], [.055, .055], 6))
    for i in range(1, n - 1, 2): u = (pts[i] - cen).normalized(); d.pon(cono(pts[i] + u * .02, pts[i] + u * .15, .046, .004, 10), HUESO, .25)
    for l in (-1, 1):
        for g in (.35, 1.0, 1.65):
            a = l * g; b = cen.lerp(q(-.5 - .3 * math.cos(a), math.sin(a) * 1.45, .25 + math.cos(a) * 1.35), .72); d.pon(elip(b + V(.045, 0, 0), (.03, .062, .062), (0, .25, 0)), 0x9ad4ff, .5)
        d.pon(tubo(curva([q(.3, l * .42, .55), q(.75, l * .58, 1.15), q(1.35, l * .6, 1.55), q(1.95, l * .56, 1.72)], 14), [R * (.2 - .0142 * i) for i in range(14)], 14), HUESO, .22)
    d.pon(tubo(curva([q(1.08, 0, .2), q(1.2, 0, .55), q(1.38, 0, .82)], 9), [R * (.16 - .018 * i) for i in range(9)], 12), HUESO, .22)
    return d, (1.55, -1, .2)
def m6():
    d = Dino([(-1.65, .62, .03), (-1.15, .66, .11), (-.62, .86, .26), (-.1, .94, .43), (.38, .8, .34), (.7, .66, .2), (.86, .64, .16)], 0x2f7f22, 0x68b83a, 0xeee6a6, 0x144f18, 9)
    d.cabeza((1.0, 0, .66), .23, -.1, hocico=1.75, alto=.56, punta=.38, ancho=.84, abre=.1, ojo=.29, iris=0xc8741a); d.cuatro(.36, -.44, .6, .26, .135)
    n = 11
    for i in range(n):
        t = .95 - .82 * i / (n - 1); p, r = d.lomo(t); k = .11 + .3 * math.sin(math.pi * (i + .7) / (n + .4)) ** 1.1; l = 1 if i % 2 else -1; g = p + V(0, l * r * .16, r * .82); m = V(-.12, l * .1, 1)
        d.lamina([g + V(-k * .28, 0, -.03), g + V(-k * .55, 0, 0) + m * k * .55, g + V(-k * .3, 0, 0) + m * k * .95, g + m * k * 1.32, g + V(k * .3, 0, 0) + m * k * .92, g + V(k * .52, 0, 0) + m * k * .5, g + V(k * .26, 0, -.03)], .05, (.12, 1, 0), 0x8a2408, 0xff7a1e, g, k * 1.3, .018)
    for l in (-1, 1):
        for x in (-1.4, -1.58): a, h = d.enrosca(x, .64); d.pon(cono((a, l * .04, h), (a - .16, l * .26, h + .14), .045, .004, 12), HUESO, .22)
    return d, (0.88, -1, .2)
def m9():
    d = Dino([(-1.5, .56, .07), (-1.1, .54, .1), (-.6, .58, .24), (-.05, .64, .42), (.42, .62, .36), (.72, .62, .24)], 0x1a5f9c, 0x3a94d4, 0xf0dca8, 0x0e3c6c, 8, 1.28)
    d.cabeza((.92, 0, .68), .29, -.1, hocico=1.35, alto=.56, punta=.42, ancho=1.0, abre=.09, ojo=.26, iris=0xe08a1c, pico=0xc8a878); d.cuatro(.38, -.4, .46, .34, .12); q = d.q
    for i in range(8):
        p, r = d.lomo(.93 - i * .1)
        for j in range(-3, 4):
            a = j * .42 + (.21 if i % 2 else 0); nrm = V(0, math.sin(a) * 1.28, math.cos(a)); g = p + nrm * r * .97; k = min(.085, r * .3)
            if abs(a) > 1.45: continue
            if abs(a) > 1.02: d.pon(cono(g - nrm * .03, g + nrm.normalized() * k * 2.3 + V(-.05, 0, .02), k * .8, .004, 12), HUESO, .25)
            else: d.pon(elip(g, (k, k, k * .7), sub=2), 0x9ad0ea if (i + j) % 2 else 0x7cbce0, .4)
    for l in (-1, 1): d.pon(cono(q(-.35, l * .7, .35), q(-.75, l * 1.35, .62), .085, .005, 12), HUESO, .25); d.pon(cono(q(-.35, l * .75, -.2), q(-.7, l * 1.3, -.3), .07, .005, 12), HUESO, .25)
    for l in (-1, 1): a, h = d.enrosca(-1.6, .58); d.pon(elip((a, l * .13, h), (.17, .16, .14)), 0x5aa8d8, .4)
    a, h = d.enrosca(-1.74, .58); d.pon(elip((a, 0, h), (.13, .12, .12)), 0x7cbce0, .4)
    return d, (1.15, -1, .26)
def m1():
    d = Dino([(-.55, .8, .02), (-.35, .9, .09), (-.1, 1.0, .18), (.15, 1.1, .19), (.36, 1.28, .11), (.5, 1.45, .1)], 0xb82a10, 0xe85a26, 0xffdba0, 0x7a1408, 13)
    d.cabeza((.6, 0, 1.52), .19, .02, hocico=1.1, alto=.5, punta=.34, ancho=.8, abre=.18, ojo=.32, iris=0xffc81e); q = d.q
    d.pon(tubo(curva([q(.75, 0, .02), q(1.7, 0, .02), q(2.9, 0, -.12), q(4.0, 0, -.38)], 18), [d.R * (.46 - .0245 * i) for i in range(18)], 14), 0xf6a62a, .28)
    d.pon(tubo(curva([q(.6, 0, -.48), q(1.6, 0, -.68), q(2.6, 0, -.98), q(3.3, 0, -1.24)], 16), [d.R * (.32 - .019 * i) for i in range(16)], 12), 0xe8861c, .28)
    d.pon(tubo(curva([q(.4, 0, .6), q(-.4, 0, 1.05), q(-1.4, 0, 1.5), q(-2.5, 0, 1.75)], 16), [d.R * (.42 - .025 * i) for i in range(16)], 14), 0xc81e14, .32)
    for l in (-1, 1):
        S = V(.2, l * .14, 1.16); C = V(.34, l * .62, 1.42); K = V(.3, l * 1.05, 1.62); T = V(-.42, l * 1.92, 1.98)
        d.carne.append(tubo(curva([S, C, K], 10), [.075 - .0035 * i for i in range(10)], 12)); d.carne.append(tubo(curva([K, K.lerp(T, .5) + V(.08, 0, .04), T], 14), [.042 - .0026 * i for i in range(14)], 10))
        borde = curva([T, V(-.3, l * 1.35, 1.5), V(-.42, l * .85, 1.2), V(-.5, l * .4, .98), V(-.34, l * .1, .9)], 15); frente = curva([T, K.lerp(T, .5) + V(.08, 0, .04), K, C, S], 15)
        for i in range(14):
            vs = []; fs = []; m = 7
            for k in range(m):
                f = k / (m - 1); hun = V(0, 0, -.07 * math.sin(f * math.pi)); vs += [frente[i].lerp(borde[i], f) + hun, frente[i + 1].lerp(borde[i + 1], f) + hun]
            for k in range(m - 1): fs.append([2 * k, 2 * k + 1, 2 * k + 3, 2 * k + 2])
            o = M._obj('ala', vs, fs); mm = o.modifiers.new('g', 'SOLIDIFY'); mm.thickness = .014; M._aplica(o); a, b = np.array(lin(0xd8441c)), np.array(lin(0xffa870)); CC = []
            for v in o.data.vertices: g = min((v.co - p).length for p in frente); CC.append(a + (b - a) * min(1, g / .4))
            d.extra = getattr(d, 'extra', []); d.extra.append((o, np.array(CC)))
        for t in ((K, V(-.3, l * 1.35, 1.5)), (C, V(-.42, l * .85, 1.2))): d.pon(tubo([t[0], t[0].lerp(t[1], .5) - V(0, 0, .06), t[1]], [.02, .014, .006], 8), 0xb82a10, .4)
        for k in (-1, 0, 1): d.pon(cono(K + V(.02, k * .03, 0), K + V(.13, k * .05 + l * .02, -.03), .018, .002, 8), HUESO, .2)
        d.carne.append(tubo(curva([V(-.28, l * .09, .9), V(-.42, l * .14, .72), V(-.62, l * .15, .66)], 7), [.06 - .005 * i for i in range(7)], 10))
        for k in (-1, 0, 1): d.pon(cono(V(-.62, l * .15, .66), V(-.76, l * .15 + k * .05, .6), .02, .002, 8), HUESO, .2)
    return d, (1.50, -1, .02)
TODOS = [m1, m2, m3, m4, m5, m6, m7, m8, m9, m10, m11, m12]

if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True); solo = sys.argv[2].split(',') if len(sys.argv) > 2 and sys.argv[2] else None; px = int(sys.argv[3]) if len(sys.argv) > 3 else 720
    for f in TODOS:
        if solo and f.__name__ not in solo: continue
        M.limpia(); random.seed(f.__name__); d, mira = f(); objs = d.arma(.013 if px > 400 else .018); mt = E.mate(None, .45)
        for o, C in getattr(d, 'extra', []):
            a = o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[C, np.ones(len(C))].astype('f4').ravel()); o.data.materials.append(mt)
            if o.name.startswith('ala'):
                for p in o.data.polygons: p.use_smooth = True
            objs.append(o)
        E.luces(); E.encuadra(objs, mira); E.rinde(os.path.join(out, f.__name__ + '.png'), px, 48 if px > 400 else 20); print('ok', f.__name__, flush=True)
