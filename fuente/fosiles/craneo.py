# Cráneo de terópodo para la bitácora ("Mis Fósiles"), hecho en Blender. Reemplaza el recorte de 201 px de la lámina pintada.
# La forma se define como un volumen (campo de distancias) con sus ventanas óseas, y se convierte en malla lisa; los dientes son conos curvos.
# Uso: python craneo.py <salida.png> [--px=1024] [--s=64]     (bpy, numpy y scikit-image por pip)
import sys, os, math, random, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from base import *
arg = lambda k, d: next((type(d)(a.split('=')[1]) for a in sys.argv if a.startswith('--' + k + '=')), d)
OUT = [a for a in sys.argv[1:] if not a.startswith('--')][0]; PX = arg('px', 1024); SM = arg('s', 64)

# perfil visto de lado: x va del hocico (-) a la nuca (+)
xs = [-2.35, -2.2, -1.7, -1.0, -.3, .35, .9, 1.35, 1.7]
top = [.30, .56, .80, .95, 1.10, 1.22, 1.24, 1.12, .80]      # borde superior
bot = [.12, .02, -.02, -.02, .00, .02, -.05, -.20, .10]        # borde de la mandíbula superior
wid = [.10, .26, .36, .42, .50, .66, .80, .78, .50]             # medio ancho
def craneo(X, Y, Z):
    t, b, w = (np.interp(X, xs, a) for a in (top, bot, wid)); c, hh = (t + b) / 2, (t - b) / 2
    w2 = w * (1 - .34 * np.clip((Z - c) / np.maximum(hh, .05), -1, 1))                         # más angosto arriba
    q = (np.abs((Z - c) / np.maximum(hh, .05)) ** 2.6 + np.abs(Y / w2) ** 2.6) ** (1 / 2.6); d = (q - 1) * np.minimum(hh, w2)
    d = np.maximum(d, np.maximum(-2.4 - X, X - 1.72))
    A = np.abs(Y)
    hueco = elip(X, Y, Z, (-.5, 0, .36), (1.75, .27, .38)); d = smax(d, -hueco, .05)                   # interior hueco
    for c_, r_, ro in (((-2.02, 0, .52), (.17, .6, .10), .5), ((-1.05, 0, .52), (.40, .9, .25), .28), ((-1.63, 0, .42), (.12, .9, .09), .3), ((.13, 0, .74), (.27, 1.2, .33), -.15), ((.13, 0, .32), (.15, 1.2, .2), .1), ((1.05, 0, .46), (.24, 1.3, .42), -.3)):
        d = smax(d, -elip(X, A, Z, c_, r_, ro), .07)
    d = smax(d, -elip(X, A, Z, (1.0, .42, 1.25), (.42, .24, .22)), .08)
    d = smin(d, elip(X, A, Z, (-.18, .36, .98), (.30, .13, .15), .15), .22)                                # cuernito lagrimal
    d = smin(d, elip(X, A, Z, (.42, .44, 1.06), (.34, .14, .14), .1), .22)                                # ceja postorbital
    for k in range(6): d = smin(d, elip(X, Y, Z, (-1.95 + k * .27, 0, .75 + k * .058), (.13, .11, .07)), .08)   # rugosidad nasal
    d = smin(d, elip(X, Y, Z, (1.72, 0, .52), (.15, .2, .15)), .1)                                     # cóndilo
    d = smin(d, elip(X, Y, Z, (1.5, 0, 1.02), (.12, .62, .22)), .12)                                   # cresta de la nuca
    n = .012 * np.sin(X * 11 + 3 * np.sin(Z * 5)) * np.sin(Z * 13 + Y * 6); return d + n
jx = [-2.2, -2.0, -1.4, -.6, .2, .9, 1.4, 1.62]; jt = [-.12, .0, -.02, -.02, .06, .24, .10, .0]; jb = [-.30, -.40, -.42, -.44, -.50, -.50, -.34, -.16]; jw = [.10, .24, .34, .42, .54, .68, .74, .72]
def mandi(X, Y, Z):
    t, b, w = (np.interp(X, jx, a) for a in (jt, jb, jw)); c, hh = (t + b) / 2, (t - b) / 2; A = np.abs(Y); m = w - .12
    q = (np.abs((Z - c) / np.maximum(hh, .04)) ** 2.4 + np.abs((A - m) / .12) ** 2.4) ** (1 / 2.4); d = (q - 1) * .12
    d = smin(d, elip(X, Y, Z, (-2.0, 0, -.2), (.2, .24, .16)), .08); d = np.maximum(d, np.maximum(-2.28 - X, X - 1.7))
    d = smax(d, -elip(X, A, Z, (.62, .6, -.14), (.26, .5, .11), .1), .05)
    return d + .01 * np.sin(X * 12 + 2 * np.sin(Z * 6)) * np.sin(Z * 15)
C = malla(craneo, (-2.5, -.95, -.35), (1.95, .95, 1.42), .022, 'craneo'); J = malla(mandi, (-2.4, -.9, -.65), (1.85, .9, .4), .022, 'mandibula')

rnd = random.Random(4)
def diente(o, x, y, z, L, up, name):
    """Cono curvo hacia atrás, aplanado de lado."""
    v, f, N, M = [], [], 12, 10
    for j in range(N + 1):
        t = j / N; r = .072 * (L / .4) ** .5 * (1 - t ** 1.7) + .002; cx = x + .30 * L * t * t; cz = z + (L * t - .06) * (1 if up else -1)
        for k in range(M): a = k / M * math.tau; v.append((cx + r * 1.2 * math.cos(a), y + r * .8 * math.sin(a) + (0.03 * t * (-1 if y > 0 else 1)), cz))
    for j in range(N):
        for k in range(M): f.append((j * M + k, j * M + (k + 1) % M, (j + 1) * M + (k + 1) % M, (j + 1) * M + k))
    me = bpy.data.meshes.new(name); me.from_pydata(v, [], f); me.update()
    for p in me.polygons: p.use_smooth = True
    d = bpy.data.objects.new(name, me); sc.collection.objects.link(d); d.parent = o; return d
D = []
for s in (-1, 1):
    x = -2.18; k = 0
    while x < -.05:
        L = (.30 + .20 * math.sin(min(1, (x + 2.25) / 1.3) * math.pi * .9)) * rnd.uniform(.78, 1.12); w = np.interp(x, xs, wid) - .07; D.append(diente(C, x, s * w, np.interp(x, xs, bot) + .06, L, False, 'd')); x += .165
    x = -2.1
    while x < -.1:
        L = (.22 + .12 * math.sin(min(1, (x + 2.2) / 1.3) * math.pi)) * rnd.uniform(.8, 1.1); w = np.interp(x, jx, jw) - .13; D.append(diente(J, x, s * w, np.interp(x, jx, jt) - .04, L, True, 'd')); x += .165
# mandíbula abierta: gira en la articulación
J.location = Vector((1.35, 0, -.06)); J.data.transform(__import__('mathutils').Matrix.Translation((-1.35, 0, 0)))
for d in D:
    if d.parent == J: d.data.transform(__import__('mathutils').Matrix.Translation((-1.35, 0, 0)))
J.rotation_euler = (0, -.40, 0)

H = hueso('hueso', HUESO, .48); DI = hueso('diente', MARFIL, .25, 1.6, True)
C.data.materials.append(H); J.data.materials.append(H)
for d in D: d.data.materials.append(DI)
# conjunto inclinado
E_ = bpy.data.objects.new('grupo', None); sc.collection.objects.link(E_); C.parent = E_; J.parent = E_; E_.rotation_euler = (math.radians(4), math.radians(6), math.radians(24))
escena(OUT, PX, SM)
