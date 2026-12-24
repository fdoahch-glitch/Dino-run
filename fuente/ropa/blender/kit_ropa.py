"""Ropa y accesorios que se pone Alan (el que corre y el del inicio), hechos en Blender a la medida de su cuerpo.
   python kit_ropa.py ../../original/Alan_Principal_liviano.glb ../ropa_kit.glb carpeta [prenda,prenda2]    (hace solo esas y las deja en carpeta/*.npy, para trabajar en paralelo)
   python kit_ropa.py … carpeta une                    (junta los .npy de la carpeta en el GLB)
Cada prenda sale de secciones suavizadas del propio Alan (alan_base.py), se funde en Blender y copia los pesos de los huesos de la piel más cercana: por eso
corre, salta y se agacha con él. El GLB guarda además `regiones`: a qué parte del cuerpo pertenece cada cara, para esconder lo que la prenda reemplaza.
Unidades de Blender = 10 × las de Alan. Frente = +Y, arriba = +Z, izquierda de Alan = -X."""
import base64, glob, json, math, os, random, struct, sys
import bpy, bmesh
import numpy as np
from mathutils import Matrix, Vector, noise
from mathutils.kdtree import KDTree
AQUI = os.path.dirname(os.path.abspath(__file__))
for q in ('../../comun', '../../poderes/blender', '../../regreso/blender', '.'): sys.path.insert(0, os.path.join(AQUI, q))
import modela
from modela import *
from kit_poderes import iconos, liso, xz, V
import alan_base as ab
K = 10.; TAU = math.tau
B = lambda x, y, z: Vector((-x * K, z * K, y * K))          # Alan → Blender
A = lambda co: (-co.x / K, co.z / K, co.y / K)              # Blender → Alan
D = None

# ---------- tubos a partir de secciones ----------
def malla_anillos(anillos):
    """anillos de igual número de puntos → tubo cerrado por los extremos"""
    n = len(anillos[0]); Vv = [p for a in anillos for p in a]; F = []
    for i in range(len(anillos) - 1):
        for j in range(n): k = (j + 1) % n; F.append((i * n + j, i * n + k, (i + 1) * n + k, (i + 1) * n + j))
    for i, s in ((0, 1), (len(anillos) - 1, -1)):
        c = sum(anillos[i], Vector()) / n; Vv.append(c); q = len(Vv) - 1
        F += [((q, i * n + (j + 1) % n, i * n + j) if s > 0 else (q, i * n + j, i * n + (j + 1) % n)) for j in range(n)]
    return Vv, F
AN = np.linspace(-np.pi, np.pi, 40, endpoint=False)
def tubo_torso(y0, y1, mas, n=22, onda=None):
    R = []
    for i in range(n + 1):
        y = y0 + (y1 - y0) * i / n; r = ab.torso(D, min(max(y, .445), .632))(AN) + mas(y)
        if y > .632: r = r * max(.55, 1 - ((y - .632) / .034) ** 2 * .4)
        if onda: r = r + onda(y)
        R.append([B(math.sin(a) * q, y, math.cos(a) * q - .012) for a, q in zip(AN, r)])
    return malla_anillos(R)
def tubo_manga(s, x0, x1, mas, n=14, onda=None):
    R = []
    for i in range(n + 1):
        x = x0 + (x1 - x0) * i / n; r = ab.brazo(D, max(x, .108))(AN) + mas(x)
        if onda: r = r + onda(x)
        R.append([B(s * x, .622 + math.cos(a) * q, math.sin(a) * q - .002) for a, q in zip(AN, r)])
    return malla_anillos(R)
def tubo_pierna(s, y0, y1, mas, n=18):
    R = []
    for i in range(n + 1):
        y = y0 + (y1 - y0) * i / n; f, cx, cz = ab.pierna(D, max(y, .1)); r = f(AN) + mas(y)
        R.append([B(s * max(.001, cx + math.sin(a) * q), y, cz + math.cos(a) * q) for a, q in zip(AN, r)])
    return malla_anillos(R)
def tubo_pie(s, mas, n=22, z0=-.052, z1=.140):
    R = []
    for i in range(n + 1):
        z = z0 + (z1 - z0) * i / n; f, cx, cy = ab.pie(D, z); e = min(1, (i + .6) / 3.2, (n - i + .6) / 3.2) ** .5; r = (f(AN) + mas) * e
        R.append([B(s * (cx + math.sin(a) * q), max(.0, min(.105, cy + math.cos(a) * q)), z) for a, q in zip(AN, r)])
    return malla_anillos(R)
def frente(y, x, mas=0):
    """punto de la superficie del pecho, para colocar botones y bolsillos"""
    a = 0.
    for _ in range(12): r = float(ab.torso(D, min(max(y, .445), .632))(a)[0]) + mas; a = math.asin(max(-1, min(1, x / r)))
    return B(x, y, math.cos(a) * r - .012), a
def parche(y, x, w, h, g, mas, bis=.03):
    """placa curva apoyada en el pecho: bolsillo, solapa, cierre"""
    n = 6; R = []
    for i in range(n + 1):
        xx = x - w / 2 + w * i / n; R.append([frente(y + dy, xx, mas + dg)[0] for dy, dg in ((-h / 2, -.004), (-h / 2 + .002, g), (h / 2 - .002, g), (h / 2, -.004))])
    return malla_anillos(R)
def tela(a, b, f=4, k=.5): 
    a, b = lin(a), lin(b); return lambda co: a.lerp(b, min(1, max(0, k + noise.noise(co * f) * .6)))

def recorta(o, piezas, cortes, voxel=.05, tris=2500, suave=2):
    """como `blando`, pero cambia de color con un borde limpio: corta la malla donde f(punto) = 0.  cortes = [(f, color donde f > 0)]; el primero manda"""
    ob = modela._fundir('tmp', piezas, voxel, tris, suave, 0., 2.2); bm = bmesh.new(); bm.from_mesh(ob.data); bpy.data.objects.remove(ob); base = piezas[0][1]; lay = bm.faces.layers.int.new('c')
    for i, (f, col) in enumerate(cortes):
        bm.verts.ensure_lookup_table(); val = {v: f(v.co) for v in bm.verts}
        for v in val:
            if abs(val[v]) < 1e-5: val[v] = 1e-5
        nuevos = set()
        for e in list(bm.edges):
            a, b = e.verts; p, q = val[a], val[b]
            if p * q < 0: _, n = bmesh.utils.edge_split(e, a, p / (p - q)); val[n] = 0.; nuevos.add(n)
        bmesh.ops.connect_verts(bm, verts=list(nuevos)); bmesh.ops.triangulate(bm, faces=[x for x in bm.faces if len(x.verts) > 3])
        for x in bm.faces:
            if not x[lay] and max((val.get(v, 0.) for v in x.verts), key=abs) > 0: x[lay] = i + 1
    for k in range(len(cortes) + 1):
        ix, Vv, F = {}, [], []
        for x in bm.faces:
            if x[lay] == k:
                for v in x.verts:
                    if v not in ix: ix[v] = len(Vv); Vv.append(v.co.copy())
                F.append(tuple(ix[v] for v in x.verts))
        if F: o.duro((Vv, F), cortes[k - 1][1] if k else base, liso=True)
    bm.free()

# ---------- parte de arriba ----------
def tirantes(o, mas):
    """correas de la mochila por encima de la prenda"""
    for s in (-1, 1):
        R = []
        for y, x in ((.462, .098), (.49, .094), (.52, .088), (.55, .082), (.58, .076), (.605, .075), (.628, .075)):
            p, a = frente(y, s * x, mas); p2, _ = frente(y, s * (x - .017), mas); n = Vector((-math.sin(a), math.cos(a), 0)) * .055; R.append([p - n, p + n, p2 + n, p2 - n])
        for z, y in ((.034, .651), (.008, .660), (-.022, .660), (-.046, .643), (-.058, .610)):
            y += mas * .7; e = Vector((0, .02 if z > 0 else -.02, .05)); p, p2 = B(s * .076, y, z), B(s * .059, y + .002, z); R.append([p - e, p + e, p2 + e, p2 - e])
        o.duro(malla_anillos(R), 0x6a3018); p, a = frente(.53, s * .0785, mas + .006); o.duro(caja(p, (.20, .05, .13), rot=(0, 0, a), bisel=.02), 0xe0b04a)
def base_arriba(o, mas, manga, col, hem=.398, cuello=.652, onda=None, ondam=None, tris=5200, vox=.055, cortes=None):
    P = [(tubo_torso(hem, cuello, mas, onda=onda), col)]
    for s in (-1, 1): P.append((tubo_manga(s, .055, manga, lambda x: mas(.6) * 1.0, onda=ondam), col))
    recorta(o, P, cortes, vox, tris, 5) if cortes else o.blando(P, voxel=vox, tris=tris, suave=5)
def cuello_tubo(y, rx, rz, g, z=-.004, inc=.012, a0=0, a1=TAU, n=30):
    return tubo([B(math.sin(a) * rx, y + inc * -math.cos(a), z + math.cos(a) * rz) for a in (a0 + (a1 - a0) * i / n for i in range(n + 1))], [g * K] * (n + 1), 8)
def solapa(o, col, y=.648, k=1.):
    """cuello de camisa: dos puntas al frente y banda atrás"""
    o.blando([(cuello_tubo(y, .046, .047, .0085, inc=.006, a0=.45, a1=TAU - .45), col)], voxel=.045, tris=700, suave=1)
    for s in (-1, 1):
        q = [(s * .012, .648), (s * .040, .656), (s * .050, .634), (s * .030, .612 / k * k)]; pts = [frente(min(y2, .632), x, .010)[0] for x, y2 in q]
        for p, (x, y2) in zip(pts, q): p.z = y2 * K
        o.duro(placa(pts, .07), col)
def botones(o, ys, col, x=0, mas=.012, r=.0052):
    for y in ys: p, a = frente(y, x, mas); o.duro(cono(p - V(0, .03, 0), p + V(0, .035, 0), r * K, r * K * .8, 12), col, liso=True)
def ropa_polera(o):
    c = tela(0x8fdc2c, 0x6cbf1c); m = lambda y: .003 + max(0, .47 - y) * .06; base_arriba(o, m, .166, c)
    o.blando([(cuello_tubo(.650, .043, .045, .0075), 0x4f9a14)], voxel=.045, tris=600, suave=1)
    for s in (-1, 1): o.duro(_puno(s, .161, .0055, .006), 0x4f9a14, liso=True)
    amonite_pecho(o, 0, .55, .036, 0xf4f8ea, .006)
def _puno(s, x, mas, w, sobre=0):
    r = ab.brazo(D, x)(AN) + mas; an = [[B(s * xx, .622 + math.cos(a) * q * k, math.sin(a) * q * k - .002) for a, q in zip(AN, r)] for xx, k in ((x - w, .9), (x - w * .8, 1.02), (x, 1.06), (x + w * .8, 1.02), (x + w, .9))]; return malla_anillos(an)
def espiral(k, vueltas=2.4, n=46):
    """amonite: espiral que se abre, en 2D"""
    P = []
    for i in range(n + 1): t = i / n; a = -.5 - t * vueltas * TAU; r = k * (.10 + .90 * t ** 1.15); P.append((math.cos(a) * r, math.sin(a) * r, k * (.05 + .155 * t)))
    return P
def amonite_pecho(o, x, y, k, col, mas):
    """amonite estampado sobre el pecho"""
    E = espiral(k); o.duro(aplasta([frente(y + v, x + u, mas)[0] for u, v, _ in E], [g for *_, g in E], lambda i: frente(y + E[i][1], x + E[i][0], mas)[1]), col, liso=True)
def aplasta(pts, g, ang, alto=.022):
    """cinta con lomo suave a lo largo de los puntos, apoyada en la superficie"""
    R = []
    for i, p in enumerate(pts):
        t = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized(); a = ang(i); n = Vector((-math.sin(a), math.cos(a), 0)) if not isinstance(a, Vector) else a; l = t.cross(n).normalized() * g[i] * K; R.append([p - l - n * .03, p - l * .8 + n * alto * .6, p + n * alto, p + l * .8 + n * alto * .6, p + l - n * .03])
    return malla_anillos(R)
def ropa_camisa(o):
    c = tela(0xe83a9c, 0xc42380); m = lambda y: .005 + max(0, .47 - y) * .07; base_arriba(o, m, .170, c)
    solapa(o, 0xf56ab6); o.duro(parche(.535, 0, .017, .215, .009, .005), 0xf056a8)
    botones(o, (.62, .582, .544, .506, .468), 0xffffff, mas=.0135)
    for s in (-1, 1): o.duro(parche(.572, s * .046, .040, .040, .0075, .005), 0xd42c8c); o.duro(parche(.592, s * .046, .043, .013, .0115, .005), 0xf56ab6); botones(o, (.590,), 0xffffff, s * .046, .016, .0038); o.duro(_puno(s, .166, .0085, .007), 0xf56ab6, liso=True)
def ropa_chaqueta(o):
    """cuero café con chiporro crema"""
    c = tela(0x8a4c22, 0x643212, 3); lana = tela(0xf6e6c4, 0xdcc498, 12, .4); m = lambda y: .012 + max(0, .47 - y) * .06; base_arriba(o, m, .268, c, hem=.402)
    o.blando([(cuello_tubo(.652, .052, .053, .0165, inc=.004, a0=.32, a1=TAU - .32), lana)], voxel=.05, tris=1300, suave=0, rugoso=.05, escala_r=9)
    for s in (-1, 1): o.blando([(_puno(s, .262, .013, .012), lana)], voxel=.05, tris=700, suave=0, rugoso=.05, escala_r=9)
    o.duro(parche(.53, 0, .0085, .235, .0165, .012), 0xd9b04a); o.duro(parche(.638, 0, .016, .012, .021, .012), 0xffd75a)
    for s in (-1, 1): o.duro(parche(.468, s * .058, .046, .042, .0165, .012), 0x7a4018); o.duro(parche(.489, s * .058, .050, .014, .021, .012), 0x9c5a2a); botones(o, (.488,), 0xffd75a, s * .058, .026, .004)
    amonite_pecho(o, .038, .548, .022, 0xf6d28a, .0145)
def ropa_parka(o):
    """acolchada, para el frío de la Patagonia"""
    c = tela(0xff7a1c, 0xe8600c, 3); az = tela(0x1f9aa8, 0x167f8c, 3)
    m = lambda y: .014 + max(0, .47 - y) * .05; on = lambda y: .0065 * abs(math.sin((y - .408) * 68)) ** .6; base_arriba(o, m, .270, c, hem=.398, onda=on, ondam=lambda x: .0055 * abs(math.sin((x - .05) * 74)) ** .6, tris=7000, vox=.05, cortes=[(lambda co: max(A(co)[1] - .585, abs(A(co)[0]) - .235), az)])
    o.blando([(cuello_tubo(.655, .053, .055, .018, inc=.003, a0=.25, a1=TAU - .25), 0x157884)], voxel=.05, tris=900, suave=1)
    for s in (-1, 1): o.duro(_puno(s, .268, .013, .007), 0x0f5a64, liso=True)
    o.duro(parche(.53, 0, .010, .245, .024, .014), 0xfff0c8); o.duro(parche(.64, 0, .016, .012, .027, .014), 0xffd75a)
    amonite_pecho(o, .038, .560, .022, 0xffffff, .0215)

# ---------- pantalón, zapatos y mochila ----------
def ropa_pantalon(o):
    c = tela(0xd2ae68, 0xa8843e, 3); P = [(tubo_pierna(s, .070, .405, lambda y: .003), c) for s in (-1, 1)]
    R = []
    for y in np.linspace(.368, .452, 8): r = ab.torso(D, .452)(AN) * np.interp(y, [.36, .42, .46], [.93, .93, .90]); R.append([B(math.sin(a) * q, y, math.cos(a) * q - .012) for a, q in zip(AN, r)])
    P.append((malla_anillos(R), c)); o.blando(P, voxel=.055, tris=5200, suave=3)
    for s in (-1, 1):
        f, cx, cz = ab.pierna(D, .29); o.blando([(caja(B(s * (cx + float(f(math.pi / 2)[0]) + .001), .285, cz + .004), (.20, .56, .62), bisel=.08, seg=3), tela(0xb88f48, 0x967030))], voxel=.05, tris=500, suave=1)
        o.duro(caja(B(s * (cx + float(f(math.pi / 2)[0]) + .003), .318, cz + .004), (.24, .60, .15), bisel=.04), 0x8a6a30); o.duro(cono(B(s * (cx + float(f(math.pi / 2)[0]) + .013), .312, cz + .004), B(s * (cx + float(f(math.pi / 2)[0]) + .018), .312, cz + .004), .05, .04, 10), 0xffcf4a, liso=True)
        f, cx, cz = ab.pierna(D, .1); r = f(AN) + .006; o.duro(malla_anillos([[B(s * (cx + math.sin(a) * q * k), y, cz + math.cos(a) * q * k) for a, q in zip(AN, r)] for y, k in ((.066, .93), (.070, 1.02), (.094, 1.03), (.098, .93))]), 0x8a6a30, liso=True)
        f, cx, cz = ab.pierna(D, .235); o.blando([(elip(B(s * cx, .238, cz + float(f(0.)[0]) - .004), (.30, .13, .34), sub=3), 0x9c7636)], voxel=.05, tris=260, suave=1)
    r = ab.torso(D, .455)(AN) * .915; o.duro(malla_anillos([[B(math.sin(a) * q * k, y, math.cos(a) * q * k - .012) for a, q in zip(AN, r)] for y, k in ((.440, .94), (.443, 1.0), (.461, 1.0), (.464, .94))]), 0x6a3410, liso=True)
    p = B(0, .452, float(ab.torso(D, .455)(0.)[0]) * .915 - .011); o.duro(caja(p, (.26, .09, .22), bisel=.03), 0xffcf4a)
def _zapato(o, s, c1, c2, suela, cordon, punta):
    su = lambda co: .0205 - A(co)[1]; pu = lambda co: (lambda x, y, z: z - .100 - (.03 - y) * .3)(*A(co)); de = lambda co: (lambda x, y, z: max(-.024 - z, min(.010 - abs(z - .016 - (y - .04) * .5), .058 - y)))(*A(co))
    recorta(o, [(tubo_pie(s, .0035), tela(c1, c1, 4))], [(su, suela), (pu, punta), (de, c2)], .036, 2400, 2)
    for i in range(4):
        z = .044 + i * .015; f, cx, cy = ab.pie(D, z); h = min(.102, cy + float(f(0.)[0]) + .005)
        o.duro(tubo([B(s * (cx - .017), h - .005, z), B(s * cx, h, z - .002), B(s * (cx + .017), h - .005, z)], [.032] * 3, 6), cordon, liso=True)
    f, cx, cy = ab.pie(D, .03); h = min(.10, cy + float(f(0.)[0]) + .006)
    for k in (-1, 1): o.duro(toro(B(s * cx + k * .012, h + .001, .034), .085, .026, (.5, 0, k * .5), n=14, m=6), cordon, liso=True)
def ropa_zapatillas(o): [_zapato(o, s, 0x2468d8, 0xf0b428, 0xe6e2da, 0xf4f0e8, 0xe6e2da) for s in (-1, 1)]
def ropa_zapatillas2(o): [_zapato(o, s, 0xe8452a, 0x2a2f3a, 0xffc42e, 0xffe27a, 0x2a2f3a) for s in (-1, 1)]
def ropa_botas(o):
    cu = tela(0x9c5626, 0x6e360f, 3); su = 0x33200f
    for s in (-1, 1):
        recorta(o, [(tubo_pie(s, .007), cu), (tubo_pierna(s, .030, .176, lambda y: .013 + max(0, y - .13) * .05, n=10), cu)], [(lambda co: .020 - A(co)[1], su)], .045, 3000, 4)
        f, cx, cz = ab.pierna(D, .172); r = f(AN) + .017; o.duro(malla_anillos([[B(s * (cx + math.sin(a) * q * k), y, cz + math.cos(a) * q * k) for a, q in zip(AN, r)] for y, k in ((.166, .93), (.170, 1.02), (.186, 1.04), (.190, .93))]), 0xe0b878, liso=True)
        for y in (.09, .11, .13, .15): f, cx, cz = ab.pierna(D, max(y, .1)); q = float(f(0.)[0]) + .017; o.duro(tubo([B(s * cx - .015, y - .004, cz + q - .005), B(s * cx, y, cz + q), B(s * cx + .015, y + .004, cz + q - .005)], [.03] * 3, 6), 0xf6e8c4, liso=True)
def forro(o, respaldo=False):
    """espalda de la camisa por dentro: tapa los huecos que quedan en la malla de Alan al quitarle su mochila"""
    o.duro(tubo_torso(.44, .662, lambda y: -.005, n=14), tela(0x6b6526, 0x4d4a1c, 5), liso=True)
    if respaldo: o.blando([(caja(B(0, .488, -.070), (1.30, .44, 1.95), bisel=.16, seg=3), tela(0x9a4a14, 0x70380f))], voxel=.055, tris=500, suave=2)
def ropa_mochila(o):
    c = tela(0xd0722a, 0xa24e16, 3); C = lambda x, y, z: B(x, y, z)
    o.blando([(caja(C(0, .535, -.092), (1.42, .62, 1.75), bisel=.26, seg=4), c), (caja(C(0, .490, -.128), (.98, .36, .76), bisel=.15, seg=3), tela(0xbc6220, 0x8e4210)), (caja(C(.077, .488, -.09), (.26, .42, .66), bisel=.1, seg=3), 0x9a4a14), (caja(C(-.077, .488, -.09), (.26, .42, .66), bisel=.1, seg=3), 0x9a4a14)], voxel=.05, tris=3000, suave=2)
    o.blando([(caja(C(0, .606, -.096), (1.46, .70, .42), bisel=.17, seg=4), tela(0x8e4612, 0x6a300a))], voxel=.05, tris=900, suave=2)
    for s in (-1, 1): liso(o, caja(C(s * .036, .568, -.134), (.13, .07, .62), bisel=.02), 0x70380f); liso(o, caja(C(s * .036, .548, -.139), (.2, .06, .16), bisel=.02), 0xffcf4a)
    liso(o, cono(C(-.083, .651, -.098), C(.083, .651, -.098), .235, .235, 22), 0x5f8a48)
    for s in (-1, 1): liso(o, toro(C(s * .05, .651, -.098), .238, .04, (0, math.pi / 2, 0), n=22), 0x70380f); liso(o, toro(C(s * .083, .651, -.098), .13, .05, (0, math.pi / 2, 0), n=18), 0x47703a)

# ---------- sombreros: marco inclinado como el casco original; tapan por completo la parte de la cabeza que él cubría ----------
INC = math.radians(26); MH = Matrix.Translation(B(0, .814, -.016)) @ Matrix.Rotation(INC, 4, 'X') @ Matrix.Scale(K, 4)
def H(x, y, z): return MH @ Vector((-x, z, y))           # y = alto sobre el borde
RX, RZ = .134, .131
def copa(perfil, col_ext=None, ex=1., n=44, f=None):
    """superficie de revolución ovalada: perfil [(radio relativo, alto)] de afuera hacia el centro"""
    R = []
    for r, h in perfil: R.append([H(*(lambda x, y, z: f(x, y, z) if f else (x, y, z))(math.sin(a) * RX * r * ex, h, math.cos(a) * RZ * r)) for a in (i * TAU / n for i in range(n))])
    return malla_anillos(R)
def ala(o, w, col, sube, g=.0075, wz=None, tris=1500):
    """ala con forma: sube(a) = cuánto se levanta el borde según el ángulo (0 = frente)"""
    def f(x, y, z):
        a = math.atan2(x, z); r = math.hypot(x / RX, z / RZ); k = max(0, r - .97); w2 = (wz(a) if wz else 1); return (x * (1 + 0 * k), y + sube(a) * (k / (w / RX)) ** 1.6, z * 1.)
    m = 1 + w / RX; P = [(.93, -.006), (1., -.007), ((1 + m) / 2, -.006), (m - .02, -.005), (m, 0), (m - .02, g - .002), ((1 + m) / 2, g), (1., g + .003), (.93, g + .006)]
    o.blando([(copa(P, f=f), col)], voxel=.045, tris=tris, suave=1)
def banda(o, h0, h1, mas, col):
    m = 1 + mas; o.duro(copa([(m - .06, h0 - .001), (m, h0), (m, (h0 + h1) / 2), (m - .004, h1), (m - .06, h1 + .001)]), col, liso=True)
def pelo(o):
    """chasquilla y pelo bajo el sombrero: rellena lo que el casco original dejaba hueco"""
    c = tela(0x5e3216, 0x43210d, 5); o.duro(copa([(.80, -.030), (.88, -.012), (.91, .01), (.7, .05), (.02, .06)]), c, liso=True)
    for i, (a, l) in enumerate(((-.95, .030), (-.70, .040), (-.46, .034), (-.22, .044), (.0, .032), (.24, .042), (.47, .032), (.72, .040), (.95, .030))):
        q = lambda b, h, r: H(math.sin(b) * RX * r, h, math.cos(b) * RZ * r); o.duro(tubo([q(a - .05, .012, .87), q(a, -.012, .93), q(a + .05, -.012 - l * .6, .93), q(a + .12, -.012 - l, .90)], [.17, .19, .13, .015], 8), c, liso=True)
def ropa_sombrero(o):
    c = tela(0xe0b26c, 0xc2904a, 3); pin = lambda x, y, z: (x * (1 - max(0, y - .06) * 2.2 * (1 if z > 0 else .4)), y - .026 * math.exp(-(x / .032) ** 2) * max(0, min(1, (y - .09) / .03)), z)
    o.blando([(copa([(1.0, -.012), (1.0, .03), (.97, .07), (.90, .105), (.80, .128), (.55, .142), (.2, .146), (.02, .146)], f=pin), c)], voxel=.05, tris=2600, suave=2)
    ala(o, .062, c, lambda a: .020 * abs(math.sin(a)) - .006 * math.cos(a)); banda(o, .006, .034, .012, 0x1f5fb8)
    liso(o, elip(H(.137, .020, .02), (.09, .16, .13)), 0x2f7ae0)
def ropa_safari(o):
    """sombrero de explorador de la temporada: ala ancha, banda de cuero, garras y ámbar"""
    c = tela(0xdcb870, 0xb88c44, 3); o.blando([(copa([(1.0, -.012), (1.0, .03), (.98, .07), (.92, .108), (.78, .135), (.5, .150), (.2, .155), (.02, .155)]), c)], voxel=.05, tris=2600, suave=2)
    ala(o, .078, c, lambda a: .034 * abs(math.sin(a)) ** 1.5 - .008 * math.cos(a), tris=1900); banda(o, .006, .028, .014, 0x70380f)
    liso(o, elip(H(0, .020, .137), (.13, .08, .12)), 0xffa41c)
    for a in (-.34, -.17, .17, .34): q = V(math.sin(a), 0, math.cos(a)); liso(o, cono(H(q.x * RX * 1.02, .012, q.z * RZ * 1.03), H(q.x * RX * 1.04, .062, q.z * RZ * 1.04), .055, .004, 8), 0xf0dfb8)
def ropa_jockey(o):
    b = 0xf4ecdc; fr = lambda co: (lambda q: min(.066 - abs(q.x) - max(0, q.z - .07) * .35, q.y - .02))(MH.inverted() @ co)
    recorta(o, [(copa([(1.0, -.012), (1.0, .03), (.97, .065), (.88, .10), (.70, .126), (.42, .142), (.15, .147), (.02, .147)]), tela(0xe23a28, 0xc02618, 3))], [(fr, b)], .05, 3000, 2)
    R = []
    for i in range(13):
        a = -1.0 + 2.0 * i / 12; k = math.cos(a * 1.35) ** .7 if abs(a * 1.35) < 1.55 else 0; w = .078 * k; s, c2 = math.sin(a), math.cos(a); up = .010 * (1 - (a / 1.0) ** 2)
        R.append([H(s * (RX * .97 + e * w * .9), up * 1.2 - .010 * e + dh, c2 * (RZ * .97) + e * w) for e, dh in ((0, -.004), (.5, -.004), (1, -.003), (1.04, 0), (1, .003), (.5, .004), (0, .005))])
    o.blando([(malla_anillos(R), 0xa81c12)], voxel=.04, tris=900, suave=1)
    liso(o, elip(H(0, .148, 0), (.11, .11, .07)), b); banda(o, -.010, .004, .008, 0xa81c12)
    pf = lambda h: RZ * float(np.interp(h, [0, .03, .065, .10, .126, .142], [1, 1, .97, .88, .70, .42]))
    E = espiral(.031); y0 = .066; o.duro(aplasta([H(u, y0 + v, math.sqrt(1 - (u / RX) ** 2) * pf(y0 + v) + .001) for u, v, _ in E], [g for *_, g in E], lambda i: (MH.to_3x3() @ Vector((-E[i][0] * .9, .13, .035 + max(0, E[i][1]) * .9))).normalized()), 0x2a7a2a, liso=True)
def ropa_gorro(o):
    """gorro tejido de dinosaurio, con cresta"""
    a, b = lin(0x58b83a), lin(0x3f9628)
    def c(co): q = MH.inverted() @ co; return a.lerp(b, .5 + .5 * math.sin(math.atan2(q.x, q.y) * 40))
    pu = lambda co: lin(0xffe08a).lerp(lin(0xe8b84a), .5 + .5 * math.sin(math.atan2((MH.inverted() @ co).x, (MH.inverted() @ co).y) * 40))
    o.blando([(copa([(1.0, -.012), (1.03, .02), (1.02, .06), (.95, .10), (.78, .135), (.48, .158), (.18, .166), (.02, .167)]), c)], voxel=.045, tris=4200, suave=1)
    o.blando([(copa([(.94, -.018), (1.04, -.016), (1.075, .008), (1.04, .032), (.94, .034)]), pu)], voxel=.04, tris=2600, suave=0)
    for i, (z, h, s) in enumerate(((.066, .134, 1.), (.018, .160, 1.12), (-.034, .156, 1.12), (-.082, .124, 1.), (-.117, .076, .8))):
        n = Vector((0, z * .8, h * .9 - .02)).normalized(); p = Vector((0, z, h)); t = Vector((0, n.z, -n.y)); q = [p - t * .026 * s - n * .012, p + n * .046 * s, p + t * .026 * s - n * .012]
        o.duro(placa([MH @ v for v in q], .12, eje=(1, 0, 0)), 0xff8a2a if i % 2 else 0xffb03a)
    for s in (-1, 1): liso(o, elip(H(s * .062, .075, .108), (.20, .17, .21)), 0xffffff); liso(o, elip(H(s * .064, .077, .124), (.10, .07, .12)), 0x1c2a14)

# ---------- anteojos ----------
YE, ZE = .7885, .0985
def patillas(o, col, x=.071, g=.045):
    for s in (-1, 1): liso(o, tubo([B(s * x, YE + .008, ZE - .010), B(s * .100, YE + .008, .058), B(s * .122, YE + .006, .012)], [g] * 3, 8), col)
def ropa_gafas(o):
    for s in (-1, 1):
        P = [(.012, .010), (.020, .018), (.042, .021), (.064, .022), (.072, .015), (.069, .000), (.062, -.014), (.048, -.021), (.032, -.020), (.019, -.012)]; T = lambda k, dz: [B(s * (.041 + (x - .041) * k), YE + y * k, ZE + .004 - max(0, x - .039) * .22 + dz) for x, y in P]
        o.duro(malla_anillos([T(1.10, -.006), T(1.18, -.001), T(1.12, .005), T(1.0, .0055)]), 0x1f6fe0, liso=True)
        o.duro(malla_anillos([T(.90, .003), T(.88, .0072), T(.5, .0090)]), lambda co: lin(0x0e1e3a).lerp(lin(0x4a86c8), max(0, min(1, (A(co)[1] - YE + .012) * 26))), liso=True)
    liso(o, tubo([B(-.014, YE + .008, ZE + .002), B(0, YE + .011, ZE + .005), B(.014, YE + .008, ZE + .002)], [.045] * 3, 8), 0x1f6fe0); patillas(o, 0x1a5cc0)
def ropa_redondas(o):
    for s in (-1, 1): liso(o, toro(B(s * .037, YE, ZE), .265, .034, (math.pi / 2, 0, -s * .12), n=34), 0xf0b428)
    liso(o, tubo([B(-.0115, YE + .004, ZE + .001), B(0, YE + .008, ZE + .004), B(.0115, YE + .004, ZE + .001)], [.03] * 3, 8), 0xf0b428); patillas(o, 0xd99a1c, .063, .028)
def ropa_antiparras(o):
    n = 32; P = []
    for i in range(n):
        a = i * TAU / n; c, q = math.cos(a), math.sin(a); x = abs(c) ** .7 * math.copysign(.078, c); P.append((x, abs(q) ** .8 * math.copysign(.030, q) + (.009 * math.exp(-(x / .015) ** 2) if q < 0 else 0)))
    T = lambda k, dz: [B(x * k, YE + .002 + y * k, ZE + .012 - (x * k / .078) ** 2 * .036 + dz) for x, y in P]
    o.duro(malla_anillos([T(1.06, -.026), T(1.14, -.010), T(1.13, .003), T(1.03, .008), T(.96, .006)]), 0x3a2a1e, liso=True)
    o.duro(malla_anillos([T(1.0, .002), T(.96, .0075), T(.75, .010), T(.45, .011), T(.15, .011)]), lambda co: lin(0xff6a10).lerp(lin(0xffd84a), max(0, min(1, (A(co)[1] - YE + .024) * 20))), liso=True)
    for s in (-1, 1): o.duro(tubo([B(s * .080, YE + .002, .062), B(s * .112, YE + .004, .034), B(s * .126, YE + .008, .006)], [.10] * 3, 8), 0x8a4a1c, liso=True)

# ---------- prendas exclusivas: una por cada mundo completado al 100 % (24-dic) ----------
def ropa_lava(o):
    """Hornitos: pantalón de roca volcánica con grietas encendidas"""
    ro = tela(0x3a3236, 0x211c20, 5); P = [(tubo_pierna(s, .070, .405, lambda y: .004), ro) for s in (-1, 1)]; R = []
    for y in np.linspace(.368, .452, 8): r = ab.torso(D, .452)(AN) * np.interp(y, [.36, .42, .46], [.94, .94, .91]); R.append([B(math.sin(a) * q, y, math.cos(a) * q - .012) for a, q in zip(AN, r)])
    P.append((malla_anillos(R), ro)); gr = lambda co: noise.noise(co * 1.7 + V(3, 1, 7)); lv = lambda co: lin(0xff5a0c).lerp(lin(0xffc22e), max(0, min(1, (3.6 - co.z) / 2.9)))
    recorta(o, P, [(lambda co: .030 - abs(gr(co)), lv), (lambda co: .062 - abs(gr(co)), 0x8a1c08)], .05, 5000, 3)
    for s in (-1, 1):
        f, cx, cz = ab.pierna(D, .235); q = cz + float(f(0.)[0]); o.duro(placa([B(s * cx + dx, y, q + .004) for dx, y in ((-.026, .250), (-.012, .264), (.014, .262), (.027, .245), (.020, .220), (-.004, .210), (-.022, .222))], .16), 0x4a4046); liso(o, elip(B(s * cx, .238, q + .011), (.10, .05, .12)), 0xffa81e)
        f, cx, cz = ab.pierna(D, .1); r = f(AN) + .007; o.duro(malla_anillos([[B(s * (cx + math.sin(a) * q2 * k), y, cz + math.cos(a) * q2 * k) for a, q2 in zip(AN, r)] for y, k in ((.066, .93), (.070, 1.02), (.092, 1.03), (.096, .93))]), 0xff7a14, liso=True)
    r = ab.torso(D, .455)(AN) * .925; o.duro(malla_anillos([[B(math.sin(a) * q * k, y, math.cos(a) * q * k - .012) for a, q in zip(AN, r)] for y, k in ((.438, .94), (.441, 1.0), (.462, 1.0), (.465, .94))]), 0x141014, liso=True)
    p = B(0, .452, float(ab.torso(D, .455)(0.)[0]) * .925 - .010); liso(o, elip(p, (.15, .07, .13)), 0xff9a1c)
def ropa_poncho(o):
    """Atacama: poncho de lana con greca en zigzag y las alas del pterodáctilo al pecho"""
    m = lambda y: .010 + max(0, .50 - y) * .30
    base_arriba(o, m, .190, tela(0xc9502a, 0xa83c1c, 4), hem=.392, tris=4200, vox=.055)
    PF = ((-1, -.004), (-.8, .0022), (.8, .0022), (1, -.004))     # cintas con relieve: borde limpio en cualquier malla
    for y, w, c in ((.4145, .0042, 0x1c9c9c), (.4255, .0026, 0xfff0cc), (.4765, .0026, 0xfff0cc), (.4875, .0042, 0xf7b52c)):
        o.duro(malla_anillos([[B(math.sin(q) * r, y + k * w, math.cos(q) * r - .012) for q, r in zip(AN, ab.torso(D, max(y + k * w, .445))(AN) + m(y + k * w) + g)] for k, g in PF]), c, liso=True)
    for s in (-1, 1):
        for x, w, c in ((.148, .0040, 0xf7b52c), (.162, .0048, 0x1c9c9c), (.176, .0040, 0xfff0cc)):
            o.duro(malla_anillos([[B(s * (x + k * w), .622 + math.cos(q) * r, math.sin(q) * r - .002) for q, r in zip(AN, ab.brazo(D, x + k * w)(AN) + .010 + g)] for k, g in PF]), c, liso=True)
    pt = lambda a, y, g: (lambda q: B(math.sin(a) * q, y, math.cos(a) * q - .012))(float(ab.torso(D, max(y, .445))(a)[0]) + m(y) + g)
    for i in range(18):     # greca: rombos tejidos, grandes y chicos
        a = i * TAU / 18
        for k, g, c in ((1., .0015, (0xf7b52c, 0x1c9c9c)[i % 2]), (.45, .0040, 0xfff0cc)):
            o.duro(placa([pt(a + da * k, .451 + dy * k, g) for da, dy in ((-.165, 0), (0, .0185), (.165, 0), (0, -.0185))], .05, B(math.sin(a), 0, math.cos(a))), c)
    o.blando([(cuello_tubo(.652, .048, .049, .012, inc=.005), tela(0x1c9c9c, 0x14807f, 8))], voxel=.045, tris=800, suave=1)
    ala_ = [(0, .572), (.012, .580), (.030, .598), (.058, .588), (.050, .575), (.040, .578), (.032, .562), (.021, .566), (.010, .546), (0, .528)]
    for s in (-1, 1):
        q = [frente(y, s * x, .016)[0] for x, y in ala_]; o.duro(placa(q, .07), 0xfff0cc)
    for a in np.linspace(-np.pi, np.pi, 30, endpoint=False):   # flecos
        q = float(ab.torso(D, .445)(a)[0]) + m(.392) + .001; p = B(math.sin(a) * q, .396, math.cos(a) * q - .012); o.duro(cono(p, p + V(0, 0, -.17), .05, .025, 6), 0xf7b52c, liso=True)
def ropa_bosque(o):
    """Toqui: sombrero de hojas de la selva jurásica, con piñas y un brote de araucaria"""
    c = tela(0x3f7a26, 0x2a5a18, 4); o.blando([(copa([(1.0, -.012), (1.02, .03), (1.0, .07), (.92, .105), (.78, .130), (.5, .146), (.2, .151), (.02, .151)]), c)], voxel=.05, tris=2200, suave=2)
    pr = lambda h: float(np.interp(h, [0, .03, .07, .105, .130, .146], [1.02, 1.03, 1.0, .92, .78, .5]))
    def hoja(a, h, l, w, col, sal=.030):
        b = H(math.sin(a) * RX * pr(h), h, math.cos(a) * RZ * pr(h)); h2 = h - l * .72; q = pr(max(0, h2)) + sal / RX; p = H(math.sin(a) * RX * q, h2, math.cos(a) * RZ * q); t = MH.to_3x3() @ Vector((-math.cos(a), -math.sin(a), 0)) ; md = b.lerp(p, .45) + (p - b).cross(t).normalized() * (.10 if (p - b).cross(t).z > 0 else -.10); t = t * w
        n = (p - b).cross(t).normalized() * .035; o.duro(malla_anillos([[b - t * .25 - n, b + t * .25 - n, b + t * .25 + n, b - t * .25 + n], [md - t - n, md + t - n, md + t * .2 + n * 2.2, md - t * .2 + n * 2.2], [p - t * .08 - n, p + t * .08 - n, p + t * .08 + n, p - t * .08 + n]]), col)
    cs = (0x6fc02e, 0x4f9c22, 0x8ad43c, 0x3f8a1e)
    for fila, (h, n, l, w) in enumerate(((.034, 21, .058, .024), (.064, 20, .060, .025), (.094, 17, .060, .026), (.121, 12, .058, .026), (.143, 7, .056, .024))):
        for i in range(n): hoja((i + fila * .5) * TAU / n + random.uniform(-.05, .05), h, l * random.uniform(.92, 1.1), w, cs[(i + fila * 2) % 4], .034 if fila == 0 else .020)
    o.duro(copa([(.97, -.004), (1.055, -.002), (1.075, .008), (1.055, .018), (.97, .020)]), tela(0x7a4a1e, 0x54300f, 6), liso=True)
    for a, k in ((.42, 1.), (.62, .8)):
        p = H(math.sin(a) * RX * 1.09, .016, math.cos(a) * RZ * 1.09); liso(o, elip(p, (.16 * k, .15 * k, .20 * k)), 0xb8702a)
        for j in range(3): liso(o, toro(p + V(0, 0, (-.09 + j * .09) * k), .135 * k, .03, (0, 0, 0), n=12, m=6), 0x8a4c18)
    t0 = H(0, .148, 0); t1 = H(.004, .200, -.004); liso(o, tubo([t0, t0.lerp(t1, .5) + V(.03, 0, 0), t1], [.05, .042, .03], 7), 0x6a7a24)
    for i in range(7): a = i * TAU / 7; q = t1 + V(math.cos(a) * .27, math.sin(a) * .27, .10); o.duro(cono(t1, q, .055, .006, 6), cs[i % 3], liso=True)
def ropa_marea(o):
    """Loma Koken: botas de mar con cresta de ola y un amonite a cada lado"""
    cu = lambda co: lin(0x0f7f9c).lerp(lin(0x2fc4cf), max(0, min(1, A(co)[1] / .17)))
    for s in (-1, 1):
        def ola(co, s=s): x, y, z = A(co); return .052 + .007 * math.sin(z * 78 + x * 30) - y
        recorta(o, [(tubo_pie(s, .008), cu), (tubo_pierna(s, .030, .180, lambda y: .014 + max(0, y - .13) * .06, n=10), cu)], [(lambda co: .020 - A(co)[1], 0xf4fbff), (lambda co, ola=ola: ola(co) - .005, 0x0b4f78), (lambda co, ola=ola: ola(co) + .005, 0xffffff)], .042, 4200, 4)
        f, cx, cz = ab.pierna(D, .172); r = f(AN) + .019; o.duro(malla_anillos([[B(s * (cx + math.sin(a) * q * k), y + .004 * math.sin(a * 5), cz + math.cos(a) * q * k) for a, q in zip(AN, r)] for y, k in ((.168, .93), (.172, 1.03), (.190, 1.06), (.195, .93))]), 0xf4fbff, liso=True)
        f, cx, cz = ab.pierna(D, .125); x0 = cx + float(f(math.pi / 2)[0]) + .017; E = espiral(.026)
        o.duro(aplasta([B(s * x0, .125 + v, cz + u) for u, v, _ in E], [g for *_, g in E], lambda i, s=s: V(-s, 0, 0), .035), 0xffb84a, liso=True)
def ropa_cristal(o):
    """Cerro Guido: mochila de roca con los cristales del guardián"""
    c = tela(0x8d8a84, 0x5c5a58, 4); C = B
    o.blando([(caja(C(0, .512, -.086), (1.50, .78, 2.22), bisel=.20, seg=2), c), (caja(C(.046, .462, -.122), (.66, .40, .74), bisel=.12, seg=2), tela(0x7a7672, 0x55524f)), (caja(C(-.046, .448, -.122), (.62, .40, .60), bisel=.12, seg=2), tela(0x9a958c, 0x6a665f)), (elip(C(.074, .535, -.09), (.18, .26, .62)), c), (elip(C(-.074, .545, -.09), (.18, .26, .56)), c)], voxel=.055, tris=3000, suave=0, rugoso=.05, escala_r=5)
    o.blando([(elip(C(-.03, .618, -.092), (.52, .32, .10)), tela(0x7fae3a, 0x55822a, 6)), (elip(C(.055, .612, -.10), (.26, .26, .08)), 0x6a9a32)], voxel=.045, tris=700, suave=1)
    cr = lambda p, d, l, g, col: o.duro(cono(p, p + d * l * .72, g, g * .92, 6), col) or o.duro(cono(p + d * l * .72, p + d * l, g * .92, .004, 6), 0xd8fffa)
    for x, y, z, dx, dy, dz, l, g in ((0, .575, -.120, 0, .75, -.55, .95, .17), (-.036, .560, -.118, -.45, .7, -.5, .66, .125), (.036, .562, -.118, .45, .7, -.5, .70, .125), (-.016, .530, -.128, -.2, .15, -1, .52, .115), (.030, .528, -.128, .35, .05, -1, .46, .10), (-.052, .605, -.085, -.6, .8, -.1, .42, .085), (.056, .600, -.085, .6, .8, -.1, .44, .085)):
        cr(C(x, y, z), B(dx, dy, dz).normalized(), l, g, lambda co: lin(0x12b8b4).lerp(lin(0x7ffbe8), max(0, min(1, (co.z - 5.2) / 1.5))))

# id: (función, regiones que esconde, de qué regiones copia los pesos; None = pegado a la cabeza)
PRENDAS = {
    'a1': (ropa_gafas, [], None), 'a6': (ropa_redondas, [], None), 'a7': (ropa_antiparras, [], None),
    'a2': (ropa_sombrero, ['casco'], None), 'a8': (ropa_jockey, ['casco'], None), 'a9': (ropa_gorro, ['casco'], None), 'sombrero': (ropa_safari, ['casco'], None),
    'a4': (ropa_polera, ['torso', 'cinturon', 'tirantes', 'colgante'], ['torso', 'piel', 'cinturon']), 'a5': (ropa_camisa, ['torso', 'cinturon', 'tirantes', 'colgante'], ['torso', 'piel', 'cinturon']), 'a10': (ropa_chaqueta, ['torso', 'cinturon', 'tirantes', 'colgante'], ['torso', 'piel', 'cinturon']), 'a11': (ropa_parka, ['torso', 'cinturon', 'tirantes', 'colgante'], ['torso', 'piel', 'cinturon']),
    'a3': (ropa_zapatillas, ['zapato'], ['zapato']), 'a12': (ropa_zapatillas2, ['zapato'], ['zapato']), 'botas': (ropa_botas, ['zapato'], ['zapato', 'pantalon']),
    'pantalon': (ropa_pantalon, ['pantalon', 'cinturon'], ['pantalon', 'cinturon']), 'mochila': (ropa_mochila, ['mochila', 'colgante'], ['mochila']),
    'w0': (ropa_lava, ['pantalon', 'cinturon'], ['pantalon', 'cinturon']), 'w1': (ropa_poncho, ['torso', 'cinturon', 'tirantes', 'colgante'], ['torso', 'piel', 'cinturon']), 'w2': (ropa_bosque, ['casco'], None), 'w3': (ropa_marea, ['zapato'], ['zapato', 'pantalon']), 'w4': (ropa_cristal, ['mochila', 'colgante'], ['mochila'])}

for k, m in (('a4', .008), ('a5', .016), ('a10', .017), ('a11', .024), ('w1', .017)): PRENDAS['tir_' + k] = ((lambda m: lambda o: tirantes(o, m))(m), [], ['torso', 'piel', 'cinturon'])
for k in ('mochila', 'w4'): PRENDAS['tir_' + k] = ((lambda r: lambda o: forro(o, r))(k == 'mochila'), [], ['mochila'])      # se agrega solo, igual que los tirantes, y no sale en el ícono
PRENDAS['pelo'] = (pelo, [], None)                 # se agrega solo cuando el casco no va puesto
ICONO = lambda n: n != 'pelo' and not n.startswith('tir_')
def a_numpy(obs):
    P, N, C, F = [], [], [], []; k = 0
    for ob in obs:
        if not ob: continue
        me = ob.data; me.calc_loop_triangles(); n = len(me.vertices); p = np.empty(n * 3); me.vertices.foreach_get('co', p); q = np.empty(n * 3); me.vertices.foreach_get('normal', q); at = me.color_attributes['Col']; c = np.empty(n * 4); at.data.foreach_get('color', c); t = np.empty(len(me.loop_triangles) * 3, int); me.loop_triangles.foreach_get('vertices', t)
        P.append(p.reshape(-1, 3)); N.append(q.reshape(-1, 3)); C.append(c.reshape(-1, 4)[:, :3]); F.append(t.reshape(-1, 3) + k); k += n
    P, N, C, F = map(np.concatenate, (P, N, C, F)); g = lambda v: np.stack([-v[:, 0], v[:, 2], v[:, 1]], 1); return g(P) / K, g(N), C, F
def originales():
    """lo que Alan trae puesto, para los íconos «Su casco», «Su chaleco» y «Sus botines»"""
    _, ini, inv = np.unique(np.round(D['P'], 5), axis=0, return_index=True, return_inverse=True); G = inv.ravel()[D['F']]; co = [B(*D['P'][i]) for i in ini]; L = []
    for n, regs in (('o_cabeza', [1]), ('o_torso', [2, 5]), ('o_pies', [7])):
        f = np.isin(D['L'], regs); C = np.zeros((len(ini), 3)); w = np.zeros(len(ini)); lc = (D['COL'][f] / 255.) ** 2.2
        for i in range(3): np.add.at(C, G[f][:, i], lc); np.add.at(w, G[f][:, i], 1)
        me = bpy.data.meshes.new(n); me.from_pydata(co, [], G[f].tolist()); at = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
        for i in np.where(w > 0)[0]: at.data[int(i)].color = (*(C[i] / w[i]), 1)
        for p in me.polygons: p.use_smooth = True
        bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS'); bm.to_mesh(me); bm.free()
        ob = bpy.data.objects.new(n, me); bpy.context.scene.collection.objects.link(ob); me.materials.append(modela.material('ropa')); L.append(('ropa_' + n, [ob]))
    return L
def pesos(P, regs):
    if regs is None: J = np.zeros((len(P), 4), int); J[:, 0] = D['huesos'].index('Head'); W = np.zeros((len(P), 4)); W[:, 0] = 1; return J, W
    v = np.unique(D['F'][np.isin(D['L'], [ab.REG.index(r) for r in regs])]); kd = KDTree(len(v))
    for i, q in enumerate(v): kd.insert(D['P'][q], i)
    kd.balance(); nb = len(D['huesos']); J = np.zeros((len(P), 4), int); W = np.zeros((len(P), 4))
    for i, p in enumerate(P):
        w = np.zeros(nb)
        for _, j, dist in kd.find_n(p, 10): np.add.at(w, D['J'][v[j]], D['W'][v[j]] / (dist + .004) ** 2)
        k = np.argsort(-w)[:4]; J[i] = k; W[i] = w[k] / w[k].sum()
    return J, W
def cuatro_bits(L):
    """una región (0-15) por cara, dos caras por byte"""
    L = np.append(L, 0)[:len(L) // 2 * 2 + (len(L) % 2) * 2].astype(np.uint8); return base64.b64encode((L[::2] | (L[1::2] << 4)).tobytes()).decode()
def guarda(ruta, M):
    """GLB mínimo: una malla por prenda, con huesos en el mismo orden que Alan; las regiones viajan en asset.extras"""
    bin_, acc, vis, mall, nod = b'', [], [], [], []
    def mete(a, tipo, comp, obj, norm=False, mm=False):
        nonlocal bin_; bin_ += b'\0' * (-len(bin_) % 4); b = a.tobytes(); vis.append(dict(buffer=0, byteOffset=len(bin_), byteLength=len(b), target=obj)); bin_ += b; d = dict(bufferView=len(vis) - 1, componentType=comp, count=len(a), type=tipo)
        if norm: d['normalized'] = True
        if mm: d['min'] = a.min(0).tolist(); d['max'] = a.max(0).tolist()
        acc.append(d); return len(acc) - 1
    for n, (P, N, C, F, J, W) in M.items():
        w = np.round(W * 65535).astype(np.uint16); c = np.ones((len(P), 4)); c[:, :3] = np.clip(C, 0, 1)
        at = dict(POSITION=mete(P.astype(np.float32), 'VEC3', 5126, 34962, mm=True), NORMAL=mete(N.astype(np.float32), 'VEC3', 5126, 34962), COLOR_0=mete(np.round(c * 65535).astype(np.uint16), 'VEC4', 5123, 34962, True), JOINTS_0=mete(J.astype(np.uint8), 'VEC4', 5121, 34962), WEIGHTS_0=mete(w, 'VEC4', 5123, 34962, True))
        mall.append(dict(name=n, primitives=[dict(attributes=at, indices=mete(F.astype(np.uint16 if len(P) < 65536 else np.uint32).ravel(), 'SCALAR', 5123 if len(P) < 65536 else 5125, 34963))])); nod.append(dict(name=n, mesh=len(mall) - 1))
    ex = dict(huesos=D['huesos'], regiones=ab.REG, caras=cuatro_bits(D['L']), esconde={k: [ab.REG.index(r) for r in v[1]] for k, v in PRENDAS.items()})
    bin_ += b'\0' * (-len(bin_) % 4); j = json.dumps(dict(asset=dict(version='2.0', generator='kit_ropa.py', extras=ex), scene=0, scenes=[dict(nodes=list(range(len(nod))))], nodes=nod, meshes=mall, accessors=acc, bufferViews=vis, buffers=[dict(byteLength=len(bin_))])).encode(); j += b' ' * (-len(j) % 4)
    open(ruta, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(bin_)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(bin_), 0x004E4942) + bin_); print(ruta, os.path.getsize(ruta) // 1024, 'KB')

if __name__ == '__main__':
    D = ab.lee(sys.argv[1]); out, ico = sys.argv[2], sys.argv[3]; solo = sys.argv[4].split(',') if len(sys.argv) > 4 and sys.argv[4] else None
    if solo == ['une']:
        M = {}
        for q in glob.glob(os.path.join(ico, '*.npy')): M.update(np.load(q, allow_pickle=True).item())
        assert set(M) == set(PRENDAS), set(PRENDAS) - set(M)
        M['correa'] = ab.parche_correa(D); guarda(out, M); sys.exit()
    limpia(); M, H_ = {}, []
    for n, (f, esc, regs) in PRENDAS.items():
        if solo and n not in solo and n.replace('tir_', '') not in solo: continue
        random.seed(n); o = Modelo('ropa_' + n); f(o); r = construye(o, ao=.8, alto_grad=.0, moteado=.03, suelo=False, dist_ao=.5); P, N, C, F = a_numpy(r); M[n] = (P, N, C, F, *pesos(P, regs))
        if ICONO(n): H_.append(('ropa_' + n, r))
        else: [bpy.data.objects.remove(ob) for ob in r if ob]; print(n, len(F), flush=True)
    if solo: np.save(os.path.join(ico, '_'.join(solo) + '.npy'), M, allow_pickle=True)
    else: M['correa'] = ab.parche_correa(D); guarda(out, M)
    if solo and 'pelo' in solo: H_ += originales()
    for n, r in H_:                                     # los sombreros se fotografían derechos
        if n == 'ropa_o_cabeza' or PRENDAS.get(n[5:], (0, 0))[1] == ['casco']:
            for ob in r:
                if ob: ob.data.transform(Matrix.Rotation(-INC, 4, 'X'))
        if n == 'ropa_w4':                              # la mochila de cristales, por el lado que se ve al correr
            for ob in r:
                if ob: ob.data.transform(Matrix.Rotation(2.7, 4, 'Z'))
    iconos(H_, ico, 240, 1.12)
