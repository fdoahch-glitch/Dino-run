# Esqueleto fósil del dinosaurio de cada mundo (obstáculo de carril, reemplaza al bulto "anky").
# 0 Arackar · 1 Atacamatitán (saurópodos titanosaurios) · 2 Chilesaurus (bípedo herbívoro) ·
# 3 Gonkoken (pico de pato) · 4 Stegouros (anquilosaurio con la cola en forma de macana).
# Se arman de perfil (X = largo, cabeza en +X) y se giran 38° para que la cara y el costado miren al jugador.
import math, random
from mathutils import Vector, Matrix, noise
from modela import *

HUESO = 0xfbf1d2; HUESO2 = 0xe6d2a4; OSCURO = 0x3a2a1c
G = 1.42   # grosor de los huesos para que se lean a distancia
YAW = Matrix.Rotation(math.radians(38), 4, 'Z')
def V(x, y, z): return Vector((x, y, z))
def hueso_col(co):
    t = noise.noise(co * 5.5); return lin(HUESO).lerp(lin(HUESO2), min(1, max(0, t * 2.5 + .35)))

class Esq:
    def __init__(s): s.P = []; s.sueltos = []; s.negro = []
    def add(s, parte): s.P.append((mueve(parte, YAW), hueso_col))
    def extra(s, parte, col): s.sueltos.append((mueve(parte, YAW), col))
    def hueco(s, c, r): s.negro.append(mueve(elip(c, r, sub=2), YAW))
    def largo(s, a, b, r):
        """hueso largo con las dos cabezas engrosadas"""
        a, b = Vector(a), Vector(b); r *= G
        s.add(tubo([a, a.lerp(b, .5), b], [r, r * .66, r], 8))
        d = (b - a).normalized(); l = d.orthogonal().normalized()
        for p in (a, b):
            for k in (-1, 1): s.add(elip(p + l * r * .55 * k, (r * .8, r * .8, r * .8), sub=2))
    def columna(s, pts, radios, espina=0.0, paso=.13, abajo=0.0):
        """vértebras sueltas (con su apófisis) a lo largo de una curva"""
        C = curva(pts, 60); acc = 0; i = 0; L = sum((C[k + 1] - C[k]).length for k in range(59)); d = 0
        for k in range(59):
            d += (C[k + 1] - C[k]).length
            if d < acc: continue
            t = d / L; j = min(t * (len(radios) - 1), len(radios) - 1.001); r = radios[int(j)] + (radios[int(j) + 1] - radios[int(j)]) * (j % 1)
            r *= G
            tg = (C[k + 1] - C[k]).normalized(); up = tg.cross(V(0, 1, 0)); up.normalize()
            if up.z < 0: up = -up
            p = C[k]
            s.add(cono(p - tg * r * .55, p + tg * r * .55, r, r, 9))
            if espina: s.add(cono(p, p + up * r * (1 + espina * (1 - abs(t - .5))) - tg * r * .4, r * .55, r * .3, 6))
            if abajo: s.add(cono(p, p - up * r * (1 + abajo) - tg * r * .8, r * .35, r * .18, 5))
            acc += max(paso * 1.15, r * 1.4)
        s.add(tubo(C[::3] + [C[-1]], [min(radios) * .45] * len(C[::3] + [C[-1]]), 6))
    def costillas(s, x0, x1, n, z, alto, ancho, grosor=.042):
        """costillas curvas a ambos lados del lomo"""
        for i in range(n):
            t = i / max(1, n - 1); x = x0 + (x1 - x0) * t; k = 1 - .35 * abs(t - .45) * 2
            zz = z(x) if callable(z) else z
            for lado in (-1, 1):
                c = curva([(x, lado * .05, zz), (x + .02, lado * ancho * k * .85, zz - alto * k * .18), (x - .04, lado * ancho * k, zz - alto * k * .62), (x - .12, lado * ancho * k * .68, zz - alto * k)], 9)
                s.add(tubo(c, [grosor * G * (1 - .45 * j / 8) for j in range(9)], 6))
    def pata(s, x, y, z_cad, paso=0.0, r=.09, dedos=3):
        codo = V(x + paso * .5 + .1, y * 1.15, z_cad * .55); mu = V(x + paso, y * 1.2, .14)
        s.largo((x, y * .7, z_cad), codo, r); s.largo(codo, mu, r * .8)
        for k in range(dedos):
            a = (k - (dedos - 1) / 2) * .55
            s.add(tubo([mu, mu + V(math.cos(a) * .17, math.sin(a) * .17, -.08)], [r * .6, r * .3], 6))
    def pelvis(s, x, z, ancho=.3, k=1.0):
        for l in (-1, 1):
            s.add(elip((x, l * ancho * .55, z), (.24 * k, .07, .15 * k), (l * .5, .25, 0)))
            s.add(tubo([V(x, l * ancho * .5, z - .05), V(x - .22 * k, l * .05, z - .34 * k)], [.06 * k, .045 * k], 7))

def craneo(e, c, k=1.0, hocico=1.0, pico=None, caida=-.25):
    """cabeza de perfil: caja craneana, órbita, hocico, mandíbula y dientes"""
    k *= 1.32
    c = Vector(c); d = Vector((math.cos(caida), 0, math.sin(caida))); u = Vector((-d.z, 0, d.x))
    def p(a, b, y=0): return c + d * a * k + u * b * k + Vector((0, y * k, 0))
    e.add(elip(p(0, .02), (.17 * k, .13 * k, .15 * k)))
    e.add(tubo([p(.06, .02), p(.22 * hocico, 0), p(.40 * hocico, -.035)], [.13 * k, .095 * k, .07 * k], 10))
    if pico == 'pato':
        e.add(elip(p(.46 * hocico, -.045), (.13 * k, .14 * k, .045 * k), (0, -caida, 0)))
    elif pico == 'loro':
        e.add(tubo([p(.38 * hocico, -.02), p(.46 * hocico, -.12)], [.07 * k, .025 * k], 8))
    else:
        e.add(elip(p(.42 * hocico, -.035), (.085 * k, .08 * k, .065 * k)))
    for l in (-1, 1):
        e.add(toro(p(.07, .065, l * .11), .075 * k, .028 * k, rot=(math.pi / 2, 0, 0), n=14, m=6))
        e.hueco(p(.07, .065, l * .105), (.062 * k, .035 * k, .062 * k))
        e.hueco(p(.29 * hocico, .02, l * .085), (.042 * k, .028 * k, .026 * k))
        man = [p(-.08, -.09, l * .1), p(.1, -.19, l * .09), p(.4 * hocico, -.15, l * .04)]
        e.add(tubo(man, [.055 * k, .045 * k, .032 * k], 8))
        for i in range(6):
            x = .14 + i * .045 * hocico
            e.extra(cono(p(x, -.07, l * .072), p(x + .008, -.125, l * .07), .016 * k, .002, 5), 0xfaf2da)

def base(o, c0, c1, sem, largo=1.34, ancho=.64):
    """laja de roca del mundo donde yace el fósil"""
    rnd = random.Random(sem); P = [(mueve(elip((0, 0, .02), (largo, ancho, .14)), YAW), c0)]
    for i in range(16):
        a = i / 16 * math.tau; p = (math.cos(a) * largo * .86, math.sin(a) * ancho * .84, .02)
        P.append((mueve(elip(p, (rnd.uniform(.2, .34), rnd.uniform(.16, .26), rnd.uniform(.1, .19)), sub=2), YAW), c0))
    a, b = lin(c0), lin(c1)
    P = [(p, (lambda co: a.lerp(b, min(1, max(0, noise.noise(co * 3) * 3 + .5))))) for p, _ in P]
    o.blando(P, voxel=.05, tris=1700, suave=1, rugoso=.045, escala_r=4)
    for i in range(9):
        a_ = rnd.uniform(0, math.tau)
        o.blando([(mueve(elip((math.cos(a_) * largo * 1.0, math.sin(a_) * ancho * 1.02, .06), (rnd.uniform(.07, .13),) * 2 + (.08,), sub=2), YAW), c1)], voxel=.025, tris=90, suave=1, rugoso=.02)

def monta(o, e, tris=15000):
    o.blando(e.P, voxel=.021, tris=tris, suave=1, rugoso=.006, escala_r=9)
    for p, c in e.sueltos: o.duro(p, c, liso=True)
    for p in e.negro: o.duro(p, OSCURO, liso=True)

def sauropodo(o, suelo, cuello, cab_k, alto, cola):
    e = Esq(); base(o, *suelo)
    z = alto
    e.columna([(-.55, 0, z), (-.1, 0, z + .1), (.35, 0, z + .02)], [.085, .095, .085], espina=1.5)
    e.columna([(.35, 0, z + .02)] + cuello, [.085, .07, .055, .045], espina=.5, paso=.12)
    e.columna([(-.55, 0, z)] + cola, [.085, .065, .042, .022], espina=.7, abajo=.6, paso=.1)
    e.costillas(-.42, .34, 5, z + .03, .6, .38, .046)
    e.pelvis(-.55, z - .04, .36, 1.1); e.add(elip((.34, 0, z - .2), (.14, .22, .09)))
    for x, s in [(-.55, .08), (.36, .02)]:
        for l in (-1, 1): e.pata(x, l * .3, z - .12, paso=s * l * 1.5, r=.105)
    craneo(e, Vector(cuello[-1]) + Vector((.1, 0, .02)), cab_k, .85, caida=-.3)
    monta(o, e)

def f0(o):  # Arackar: cuello medio y cola baja
    sauropodo(o, (0x8d7558, 0x6a5540, 1), [(.72, 0, 1.22), (.92, 0, 1.55), (1.08, 0, 1.76)], 1.05, .9,
              [(-.95, 0, .72), (-1.3, -.12, .36), (-1.28, -.42, .2), (-.9, -.55, .18)])

def f1(o):  # Atacamatitán: cuello más largo y alto
    sauropodo(o, (0xc98a55, 0xa4663c, 2), [(.66, 0, 1.36), (.72, 0, 1.8), (.98, 0, 2.08)], .95, .92,
              [(-1.0, 0, .9), (-1.35, .08, .55), (-1.55, .2, .26), (-1.3, .5, .2)])

def f2(o):  # Chilesaurus: bípedo, brazos cortos de dos dedos
    e = Esq(); base(o, 0x6f6a5c, 0x4f4c43, 3, 1.3, .6)
    z = .95
    e.columna([(-.3, 0, z), (.05, 0, z + .09), (.36, 0, z + .1)], [.08, .088, .075], espina=1.6)
    e.columna([(.36, 0, z + .1), (.55, 0, 1.3), (.64, 0, 1.52), (.78, 0, 1.6)], [.075, .06, .048], espina=.5, paso=.1)
    e.columna([(-.3, 0, z), (-.75, 0, 1.0), (-1.2, .06, .92), (-1.58, .14, 1.02)], [.08, .06, .038, .018], espina=.8, abajo=.6, paso=.095)
    e.costillas(-.12, .42, 5, z + .08, .55, .3, .04)
    e.pelvis(-.3, z - .03, .28)
    for l, s in [(1, .28), (-1, -.3)]:
        cad = Vector((-.3, l * .2, z - .08)); rod = cad + Vector((.24 + s * .4, l * .08, -.34)); tob = Vector((-.34 + s, l * .3, .34)); pie = Vector((-.2 + s, l * .32, .13))
        e.largo(cad, rod, .09); e.largo(rod, tob, .07); e.largo(tob, pie, .055)
        for k in (-1, 0, 1): e.add(tubo([pie, pie + Vector((.22, k * .11, -.07))], [.042, .02], 6))
        h = Vector((.4, l * .22, .93)); cd = h + Vector((.06, l * .14, -.24)); m = cd + Vector((.24, 0, -.05))
        e.largo(h, cd, .048); e.largo(cd, m, .038)
        for k in (-1, 1): e.add(tubo([m, m + Vector((.13, k * .04, -.07))], [.028, .012], 5))
    craneo(e, (.9, 0, 1.62), 1.0, .72, pico='loro', caida=-.22)
    monta(o, e, 13000)

def f3(o):  # Gonkoken: hadrosaurio de pico ancho, apoyado en las cuatro patas
    e = Esq(); base(o, 0x8f9a98, 0x6a7876, 4, 1.38, .62)
    z = 1.02
    e.columna([(-.45, 0, z + .08), (-.05, 0, z + .14), (.35, 0, z - .02)], [.085, .095, .075], espina=2.6)
    e.columna([(.35, 0, z - .02), (.62, 0, 1.02), (.74, 0, 1.36), (.95, 0, 1.46)], [.075, .06, .05], espina=.6, paso=.1)
    e.columna([(-.45, 0, z + .08), (-.85, 0, 1.02), (-1.3, .05, .86), (-1.68, .12, .72)], [.09, .065, .04, .018], espina=2.0, abajo=1.2, paso=.095)
    e.costillas(-.3, .4, 5, z + .06, .64, .34, .042)
    e.pelvis(-.45, z + .02, .3, 1.1)
    for l in (-1, 1):
        e.pata(-.45, l * .26, z - .04, paso=l * .14, r=.1)
        e.pata(.42, l * .24, z - .24, paso=-l * .08, r=.065)
    craneo(e, (1.05, 0, 1.47), 1.2, 1.12, pico='pato', caida=-.42)
    monta(o, e, 14000)

def f4(o):  # Stegouros: bajo y ancho, placas en el lomo y cola de macana
    e = Esq(); base(o, 0x9a8d78, 0x6f6456, 5, 1.4, .68)
    z = .76
    e.columna([(-.45, 0, z), (0, 0, z + .1), (.42, 0, z)], [.085, .095, .08], espina=1.0)
    e.columna([(.42, 0, z), (.66, 0, .72), (.86, 0, .8)], [.075, .06], espina=.4, paso=.1)
    e.columna([(-.45, 0, z), (-.8, .04, .7), (-1.05, .3, .66), (-1.06, .62, .72)], [.085, .065, .05, .04], paso=.095)
    e.costillas(-.34, .46, 5, z + .03, .46, .5, .048)
    e.pelvis(-.45, z - .02, .46, 1.2)
    for x, r in [(-.45, .1), (.45, .085)]:
        for l in (-1, 1): e.pata(x, l * .42, z - .14, paso=l * .1, r=r)
    for x in [-.4, -.14, .12, .38, .6]:
        for l in (-1, 0, 1):
            zz = z + .26 - abs(l) * .13 - (abs(x) * .08)
            e.extra(elip((x, l * .25, zz), (.1, .075, .045), (l * -.55, 0, 0), sub=2), 0xb9986a)
            e.extra(cono((x, l * .25, zz), (x - .03, l * .29, zz + .1), .04, .004, 6), 0xc9a878)
    # la macana: siete pares de placas planas al final de la cola
    cola = curva([(-1.05, .3, .66), (-1.06, .66, .72), (-.86, .98, .76)], 7)
    for i, p in enumerate(cola):
        t = (cola[min(i + 1, 6)] - cola[max(i - 1, 0)]).normalized(); lat = t.cross(Vector((0, 0, 1))).normalized()
        k = .75 + .35 * math.sin(math.pi * (i + .6) / 7.4)
        for l in (-1, 1):
            a = p + lat * l * .02; e.extra(placa([a - t * .075, a + lat * l * .24 * k - t * .04, a + lat * l * .2 * k + t * .07, a + t * .075], .055, (0, 0, 1)), 0xdcc08c)
    craneo(e, (1.0, 0, .84), 1.05, .62, pico='loro', caida=-.2)
    monta(o, e, 14000)

FOSILES = [f0, f1, f2, f3, f4]
