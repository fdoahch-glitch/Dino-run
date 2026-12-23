# Los otros nueve fósiles de la bitácora ("Mis Fósiles"), con la misma luz, hueso y tierra que el cráneo (base.py).
# Uso: python serie.py <nombre> <salida.png> [--px=1024] [--s=64]
#   nombres: ammonite hueso huella diente vertebra huevo garra coprolito restos
import sys, os, math, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from base import *
arg = lambda k, d: next((type(d)(a.split('=')[1]) for a in sys.argv if a.startswith('--' + k + '=')), d)
QUE, OUT = [a for a in sys.argv[1:] if not a.startswith('--')][:2]; PX = arg('px', 1024); SM = arg('s', 64); FONDO = 1.0
rug = lambda X, Y, Z, k=1: .012 * k * np.sin(X * 11 + 3 * np.sin(Z * 5)) * np.sin(Z * 13 + Y * 6)
PIEDRA = ((.20, .11, .05, 1), (.50, .31, .15, 1), (.74, .54, .32, 1))
def pon(o, m, rot=(0, 0, 0), loc=(0, 0, 0), esc=1):
    o.data.materials.append(m); o.rotation_euler = [math.radians(a) for a in rot]; o.location = loc; o.scale = (esc,) * 3; return o
def paso(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

def ammonite():
    W, tm = 2.05, 0.                                   # cuánto crece por vuelta; ángulo de la boca
    b = math.log(W) / math.tau; R0 = 1.30
    def f(X, Y, Z):
        th = np.arctan2(Z, X) + 2.4; th = np.mod(th, math.tau) - math.tau; r = np.hypot(X, Z); d = np.full(X.shape, 9.)
        for k in range(-4, 2):
            t = th + math.tau * k; R = R0 * np.exp(b * t); costilla = np.abs(np.sin(t * 15)) ** .7
            q = R * (.345 + .03 * costilla); y = Y / 1.05
            e = np.hypot(r - R, y) - q
            e = smax(e, R * (t - tm), .04) if k >= 0 else e
            d = smin(d, e, .025)
        return d + rug(X, Y, Z, .7)
    pon(malla(f, (-2.0, -.62, -2.0), (2.0, .62, 2.0), .02, 'ammonite'), hueso('concha', ((.26, .10, .03, 1), (.72, .36, .10, 1), (.95, .70, .34, 1)), .36), (0, 6, 12), (-.2, .1, .1), 1.0)

def femur(X, Y, Z):                                    # a lo largo de Z, de -1.9 a 1.9
    x = X + .10 * np.cos(Z * .8)
    d = capsula(x, Y, Z, (0, 0, -1.3), (0, 0, 1.25), .27, .25)
    d = smin(d, elip(x, Y, Z, (-.40, -.02, 1.52), (.40, .36, .38)), .22); d = smin(d, elip(x, Y, Z, (.24, 0, 1.36), (.34, .28, .42)), .24)
    for s, rz in ((-1, .46), (1, .42)): d = smin(d, elip(x, Y, Z, (s * .33, -.04, -1.52), (.33, .42, rz)), .22)
    d = smin(d, elip(x, Y, Z, (.27, 0, .45), (.13, .16, .34)), .2)          # trocánter
    d = smax(d, -elip(x, Y, Z, (0, -.52, -1.62), (.14, .3, .42)), .1)       # surco entre los cóndilos
    return d + rug(X, Y, Z)
def hueso_(): pon(malla(femur, (-1.1, -.7, -2.2), (1.1, .7, 2.2), .022, 'femur'), hueso('h', HUESO, .48), (0, 42, 8), (-.3, 0, .1), .98)

def huella():
    def pie(X, Z):
        f = np.full(X.shape, 9.)
        for a, L, w in ((-38, 1.12, .27), (0, 1.42, .30), (36, 1.16, .27)):       # tres dedos con almohadillas y garra
            c, s = math.cos(math.radians(a)), math.sin(math.radians(a)); u = (X * s + (Z + .75) * c); v = X * c - (Z + .75) * s
            for t, r in ((.55, 1.), (.80, 1.02), (1.04, .92)): f = smin(f, np.hypot((u - L * t * 1.12) / 1.25, v) - w * r, .12)
            q = np.clip((u - L * 1.2) / (L * .42), 0, 1); f = smin(f, np.hypot(np.maximum(0, np.abs(u - L * 1.41) - L * .21), v) - w * .72 * (1 - q) - .01, .1)
        return smin(f, np.hypot(X * .95, (Z + .72) * 1.12) - .47, .22)
    def f(X, Y, Z):
        p = pie(X, Z - .1); borde = .07 * np.sin(np.arctan2(Z, X) * 5 + 1) + .06 * np.sin(np.arctan2(Z, X) * 11)
        q = (np.abs(X / (1.72 + borde)) ** 3.4 + np.abs(Z / (1.78 + borde)) ** 3.4) ** (1 / 3.4); lado = (q - 1) * 1.6
        frente = -.30 + .42 * paso(.05, -.16, p) - .10 * np.exp(-((p - .11) / .09) ** 2) + .022 * np.sin(X * 3 + 2 * np.sin(Z * 2)) + .012 * np.sin(Z * 9 + X * 4) + .015 * np.sin(X * 17) * np.sin(Z * 15 + X * 3) * (p < 0)
        return smax(smax(lado, (frente - Y) * .7, .10), Y - .45, .08)
    pon(malla(f, (-2.1, -.7, -2.1), (2.1, .6, 2.1), .021, 'huella'), cruda('laja', (.36, .20, .10, 1), (.78, .54, .32, 1), 2.2, .35), (5, 0, 10), (-.28, .1, .16), .98)

def diente():                                           # diente en hoja de herbívoro: corona con dentículos y raíz
    def corona(X, Y, Z):
        t = np.clip((Z + .15) / 2.0, 0, 1); w = .84 * np.sin(np.pi * (t * .80 + .17)) ** .85 * (1 - .10 * t) + .01
        w = w + .055 * np.abs(np.sin(Z * 13.5)) * paso(.12, .3, t) * (1 - paso(.93, 1, t)); g = .40 * (1 - t) ** .55 + .05
        y = np.abs(Y) - .10 * np.exp(-(X / .13) ** 2) * (1 - t) - .018 * np.cos(X * 13) * (1 - t)
        q = np.abs(X / w) ** 2.1 + (np.maximum(y, 0) / g) ** 1.7; d = (q ** .5 - 1) * np.minimum(w, g) * .9
        return smax(smax(d, -.22 - Z, .05), Z - 1.83, .03)
    def raiz(X, Y, Z):
        t = np.clip((-Z) / 1.75, 0, 1); w = .60 * (1 - .55 * t ** 1.4); d = (np.sqrt((X - .16 * t * t) ** 2 / w ** 2 + Y ** 2 / (.38 * (1 - .4 * t)) ** 2) - 1) * .3
        return smax(d, np.maximum(-1.72 - Z - .1 * np.sin(X * 9), Z + .10), .08) + rug(X, Y, Z, 1.4)
    m1 = hueso('esmalte', ((.16, .05, .015, 1), (.46, .18, .045, 1), (.80, .46, .14, 1)), .16, .8, True)
    for g, m, lo, hi in ((corona, m1, (-1.2, -.6, -.4), (1.2, .6, 2.0)), (raiz, hueso('raiz', HUESO, .55), (-.9, -.6, -2.0), (.9, .6, .1))): pon(malla(g, lo, hi, .018, 'd'), m, (-6, 20, 22), (-.3, 0, .12), .98)

def vert(X, Y, Z):
    A = np.abs(X); r = np.hypot(X, Z + .72); cil = .80 - .12 * np.cos(np.clip(Y / .5, -1, 1) * math.pi / 2) + .05 * paso(.36, .48, np.abs(Y))
    d = smax(r - cil, np.abs(Y) - .52, .10); d = smax(d, -elip(X, Y, Z, (0, -.72, -.72), (.62, .34, .62)), .08)          # cuerpo cóncavo
    d = smin(d, elip(A, Y, Z, (.42, .05, .18), (.20, .38, .46)), .14); d = smin(d, elip(X, Y, Z, (0, .05, .56), (.50, .38, .22)), .14)  # arco neural
    d = smax(d, -(np.hypot(X, (Z - .20) * .95) - .27), .06)                                                                    # canal
    q = np.clip((Z - .6) / 1.25, 0, 1); d = smin(d, smax((np.sqrt((X / (.17 + .10 * q)) ** 2 + ((Y - .14 - .2 * q) / (.36 - .08 * q)) ** 2) - 1) * .17, np.maximum(.45 - Z, Z - 1.80), .14), .16)  # espina
    d = smin(d, capsula(A, Y, Z, (.40, .1, .42), (1.40, .2, .80), .20, .15), .16); d = smin(d, elip(A, Y, Z, (1.44, .2, .82), (.20, .20, .24)), .1)
    d = smin(d, elip(A, Y, Z, (.36, -.42, .62), (.18, .26, .13), .5), .1)                                                    # zigapófisis
    return d + rug(X, Y, Z)
def vertebra(): pon(malla(vert, (-1.8, -.9, -1.7), (1.8, .9, 2.0), .021, 'vertebra'), hueso('h', HUESO, .5), (4, 6, 24), (-.28, 0, .08), 1.0)

def huevo():
    ov = lambda X, Y, Z, k: (np.sqrt(X * X + Y * Y + (Z / (1.36 - .10 * np.sign(Z))) ** 2) / (1.24 * (1 - .10 * Z / 1.6)) - 1) * 1.2 + k
    def cascara(X, Y, Z):
        d = ov(X, Y, Z, 0) + .014 * np.sin(X * 21) * np.sin(Y * 23) * np.sin(Z * 22); d = np.maximum(d, -ov(X, Y, Z, .085))
        a = np.arctan2(Z - .62, X + .28); hoyo = np.hypot(X + .28, (Z - .62) * .9) - (.52 + .07 * np.arcsin(np.sin(a * 4 + .5)) + .045 * np.arcsin(np.sin(a * 7 + 2)) + .04 * np.sin(a * 2 + 1)); return smax(d, -np.maximum(hoyo, Y), .015)
    dentro = lambda X, Y, Z: ov(X, Y, Z, .17) + .05 * np.sin(X * 6 + 2 * np.sin(Z * 4)) * np.sin(Z * 7 + Y * 5)
    ro = (3, 14, 10); po = (-.3, 0, .1); e = 1.0
    pon(malla(cascara, (-1.4, -1.4, -1.9), (1.4, 1.4, 2.0), .02, 'huevo'), hueso('cascara', ((.42, .26, .13, 1), (.80, .62, .40, 1), (.96, .84, .62, 1)), .42), ro, po, e)
    pon(malla(dentro, (-1.3, -1.3, -1.7), (1.3, 1.3, 1.8), .03, 'relleno'), cruda('relleno', (.035, .015, .008, 1), (.15, .07, .03, 1), 3, .9), ro, po, e)
    return 1.55

def arco(X, Y, Z, c, R, a0, a1, ra, rb, ex=1.):
    """Tubo a lo largo de un arco de a0 a a1 (grados) que se afina de ra a rb."""
    a0, a1 = math.radians(a0), math.radians(a1); x, z = X - c[0], Z - c[2]; th = np.arctan2(z, x); th = np.where(th < a0 - .9, th + math.tau, th); t = np.clip((th - a0) / (a1 - a0), 0, 1); a = a0 + t * (a1 - a0)
    return np.sqrt((x - R * np.cos(a)) ** 2 + ((Y - c[1]) * ex) ** 2 + (z - R * np.sin(a)) ** 2) - (ra + (rb - ra) * t ** 1.15)
def unia(X, Y, Z):
    d = arco(X, Y, Z, (.75, 0, -1.05), 2.0, 72, 176, .56, .035, 1.55)
    d = smax(d, -(np.hypot(np.hypot(X - .75, Z + 1.05) - 1.93, (np.abs(Y) - .40) * 1.) - .085), .06)                                  # surco del costado
    d = smin(d, elip(X, Y, Z, (1.42, 0, .72), (.30, .38, .52), -.3), .16); d = smin(d, elip(X, Y, Z, (1.18, 0, .16), (.32, .30, .30)), .2)       # base y tubérculo
    d = smax(d, -elip(X, Y, Z, (1.86, 0, .80), (.28, .9, .42), -.3), .06); return d + rug(X, Y, Z, .7)
def garra(): pon(malla(unia, (-1.7, -.7, -1.6), (2.0, .7, 1.7), .02, 'garra'), hueso('garra', ((.16, .06, .02, 1), (.50, .26, .09, 1), (.86, .62, .32, 1)), .32), (0, -8, 10), (-.36, 0, .12), 1.02)

def coprolito():
    def f(X, Y, Z):
        d = np.full(X.shape, 9.)
        for x, y, z, r in ((-1.15, 0, -.62, .60), (-.62, -.10, -.46, .66), (-.02, -.05, -.22, .70), (.46, 0, .18, .66), (.72, .02, .66, .54), (.80, .05, 1.10, .36), (.78, .05, 1.42, .17)):
            d = smin(d, np.sqrt((X - x) ** 2 + ((Y - y) * 1.05) ** 2 + (Z - z) ** 2) - r, .055)
        n = .035 * np.sin(X * 5 + 2 * np.sin(Z * 4)) * np.sin(Z * 6 + Y * 5) + .02 * np.sin(X * 14 + Y * 9) * np.sin(Z * 13 + Y * 4)
        for k in range(9): d = smax(d, -(np.sqrt((X - (-1.3 + .27 * k + .1 * math.sin(k * 7))) ** 2 + (Y + .62 + .06 * math.sin(k * 3)) ** 2 + (Z - (-.6 + .19 * k + .28 * math.sin(k * 5.1))) ** 2) - .085), .05)
        return d + n
    def g(X, Y, Z): return smin(elip(X, Y, Z, (0, 0, 0), (.52, .42, .36), .2), elip(X, Y, Z, (.38, 0, .12), (.30, .32, .28)), .12) + .03 * np.sin(X * 7 + 1) * np.sin(Z * 9 + Y * 6) + .015 * np.sin(X * 17) * np.sin(Z * 15)
    m = hueso('copro', ((.07, .03, .012, 1), (.24, .115, .045, 1), (.50, .29, .13, 1)), .62)
    pon(malla(f, (-1.95, -.9, -1.4), (1.4, .9, 1.7), .022, 'copro'), m, (0, 0, 10), (-.22, 0, .22), 1.04); pon(malla(g, (-.7, -.6, -.6), (.9, .6, .6), .02, 'copro2'), m, (0, -12, 0), (.72, -.30, -1.05), 1.0)

def restos():
    m = hueso('h', HUESO, .5)
    pon(malla(femur, (-1.1, -.7, -2.2), (1.1, .7, 2.2), .024, 'femur'), m, (0, 58, 0), (-.15, -.38, -.62), .82)
    for k in range(5):                                                                                                       # costillas
        R = 1.42 - .10 * abs(k - 1.5); c = lambda X, Y, Z, R=R: smin(arco(X, Y, Z, (0, 0, 0), R, 8, 128, .055, .105, .8), elip(X, Y, Z, (R * math.cos(math.radians(132)), 0, R * math.sin(math.radians(132))), (.15, .12, .13)), .1) + rug(X, Y, Z, .5)
        pon(malla(c, (-1.8, -.3, -.2), (1.8, .3, 1.8), .02, 'costilla'), m, (-6, -12 + k * 3, -8 + k * 5), (-.72 + k * .30, .42 - k * .05, -.10 + .05 * k), .98)
    for x, z, e, r in ((-1.62, .98, .33, -22), (-1.10, 1.42, .35, -8), (-.52, 1.66, .36, 2), (.08, 1.68, .35, 12)): pon(malla(vert, (-1.8, -.9, -1.7), (1.8, .9, 2.0), .05, 'v'), m, (0, r, 50), (x, .12, z), e)
    pon(malla(unia, (-1.7, -.7, -1.6), (2.0, .7, 1.7), .03, 'u'), m, (0, 25, 0), (.98, -.25, -1.30), .34)
    pon(malla(unia, (-1.7, -.7, -1.6), (2.0, .7, 1.7), .03, 'u'), m, (0, 5, 0), (.30, -.25, -1.58), .30)
    return .62

F = dict(ammonite=ammonite, hueso=hueso_, huella=huella, diente=diente, vertebra=vertebra, huevo=huevo, garra=garra, coprolito=coprolito, restos=restos)[QUE]() or FONDO
escena(OUT, PX, SM, F)
