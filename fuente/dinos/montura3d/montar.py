# Monta a Alan sobre un dinosaurio en Blender (bpy 5.3): usa los GLB reales del juego y fabrica la montura a la medida del lomo.
# Uso: python3 montar.py <dino> <carpeta_salida> [--blend]    (dino: chile stego arackar ata gonk)
# En Blender el dino mira a -Y, arriba es +Z y su izquierda es +X.
import bpy, sys, os, math, json
import numpy as np
from mathutils import Vector, Matrix, Quaternion
from mathutils.bvhtree import BVHTree
AQUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, AQUI)
import textura
from medidas import MEDIDAS
RAIZ = os.path.dirname(os.path.dirname(AQUI))
V = Vector

def importar(ruta):
    antes = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=ruta)
    nuevos = [o for o in bpy.data.objects if o not in antes]
    for o in list(nuevos):
        if o.name.startswith('Icosphere'): nuevos.remove(o); bpy.data.objects.remove(o)
    return next(o for o in nuevos if o.type == 'ARMATURE'), next(o for o in nuevos if o.type == 'MESH')

def marco(d, n):
    """matriz 3x3 con eje1=d y eje3=n (ortogonalizado)"""
    d = d.normalized(); n = (n - d * n.dot(d)).normalized(); c = n.cross(d)
    return Matrix((d, c, n)).transposed()
def girar(d0, n0, d1, n1): return marco(d1, n1) @ marco(d0, n0).transposed()

# ---------- lomo del dino: tabla radio(y, ángulo) sin las patas ----------
class Lomo:
    NT = 144
    def __init__(s, arm, malla, y0, y1):
        me = malla.data; mw = malla.matrix_world
        vs = [mw @ v.co for v in me.vertices]
        limb = {g.index for g in malla.vertex_groups if g.name[:2] in ('L_', 'R_')}
        w = [sum(g.weight for g in v.groups if g.group in limb) for v in me.vertices]
        me.calc_loop_triangles()
        tris = [tuple(t.vertices) for t in me.loop_triangles]
        s.todo = BVHTree.FromPolygons(vs, tris)
        s.bvh = BVHTree.FromPolygons(vs, [t for t in tris if max(w[i] for i in t) < .45])
        s.ys = np.linspace(y0, y1, 90); s.th = np.linspace(-np.pi, np.pi, s.NT, endpoint=False)
        R = np.full((len(s.ys), s.NT), np.nan); s.zc = np.zeros(len(s.ys))
        for i, y in enumerate(s.ys):
            a = s.bvh.ray_cast(V((0, y, 3)), V((0, 0, -1)))[0]; b = s.bvh.ray_cast(V((0, y, -3)), V((0, 0, 1)))[0]
            s.zc[i] = (a.z * .5 + b.z * .5) if a and b else np.nan
        k = np.isnan(s.zc); s.zc[k] = np.interp(s.ys[k], s.ys[~k], s.zc[~k])
        s.zc = np.convolve(np.pad(s.zc, 6, 'edge'), np.ones(13) / 13, 'valid')
        for i, y in enumerate(s.ys):
            for j, t in enumerate(s.th):
                d = V((math.sin(t), 0, math.cos(t))); c = V((0, y, s.zc[i]))
                h = s.bvh.ray_cast(c + d * 2, -d)[0]
                if h:
                    r = (h - c).dot(d)
                    if r > .03: R[i, j] = r
        idx = np.arange(s.NT)
        for i in range(len(s.ys)):
            k = np.isnan(R[i])
            if k.any(): R[i, k] = np.interp(idx[k], np.r_[idx[~k] - s.NT, idx[~k], idx[~k] + s.NT], np.tile(R[i, ~k], 3))
        esp = R[:, (-idx) % s.NT]
        s.fino = s._suave(np.maximum(R, esp), 1, 1.2); s.grueso = s._suave(np.maximum(R, esp), 3, 2.5)
    def _suave(s, R, m, g):
        P = R.copy()
        for a in range(-m, m + 1):
            for b in range(-m, m + 1): P = np.maximum(P, np.roll(np.pad(R, ((m, m), (0, 0)), 'edge')[m + a:len(R) + m + a], b, 1))
        k = int(3 * g); x = np.arange(-k, k + 1); w = np.exp(-x * x / (2 * g * g)); w /= w.sum()
        Q = np.pad(P, ((k, k), (0, 0)), 'edge'); Q = sum(w[i] * Q[i:i + len(P)] for i in range(2 * k + 1))
        return sum(w[i] * np.roll(Q, x[i], 1) for i in range(2 * k + 1))
    def r(s, T, y, t):
        fi = np.clip((y - s.ys[0]) / (s.ys[-1] - s.ys[0]) * (len(s.ys) - 1), 0, len(s.ys) - 1.001); i = int(fi); f = fi - i
        ft = ((t + np.pi) / (2 * np.pi) * s.NT) % s.NT; j = int(ft); g = ft - j; j1 = (j + 1) % s.NT
        zc = s.zc[i] * (1 - f) + s.zc[i + 1] * f
        return (T[i, j] * (1 - g) + T[i, j1] * g) * (1 - f) + (T[i + 1, j] * (1 - g) + T[i + 1, j1] * g) * f, zc
    def ang(s, y, t, off=0, T=None):
        r, z = s.r(s.grueso if T is None else T, y, t); return V(((r + off) * math.sin(t), y, z + (r + off) * math.cos(t)))
    def arco(s, y, d, off=0, T=None):
        """punto a la distancia d por la superficie desde la cresta del lomo (d>0 = izquierda)"""
        t = 0; p = s.ang(y, 0, 0, T); q = 0; sg = 1 if d >= 0 else -1
        while q < abs(d) and abs(t) < 3.1:
            t += sg * .03; n = s.ang(y, t, 0, T); q += (n - p).length; p = n
        if q > abs(d) and q: t -= sg * .03 * min(1, (q - abs(d)) / max(1e-6, .03 * p.length + 1e-3))
        e = .02; a = s.ang(y, t + e, 0, T) - s.ang(y, t - e, 0, T); b = s.ang(y + .01, t, 0, T) - s.ang(y - .01, t, 0, T)
        n = b.cross(a) if b.cross(a).dot(V((math.sin(t), 0, math.cos(t)))) > 0 else a.cross(b)
        n.normalize(); return s.ang(y, t, 0, T) + n * off, n

# ---------- mallas ----------
class Taller:
    def __init__(s): s.v, s.f, s.uv, s.w = [], [], [], []
    def rejilla(s, P, col, peso, uv=None, cu=False, cv=False, u0=.02, u1=.98, vlen=1.0):
        """P[i][j] puntos; u de la textura recorre j y v recorre i"""
        ni, nj = len(P), len(P[0]); b = len(s.v); a0, a1 = textura.COL[col]
        for fila in P: s.v += [tuple(p) for p in fila]
        s.w += [peso] * (ni * nj)
        def T(i, j):
            u, v = (j / (nj - 1 + cv), i / (ni - 1 + cu) * vlen) if uv is None else uv(i, j)
            return ((a0 + (a1 - a0) * (u0 + (u1 - u0) * u)) / textura.N, v)
        for i in range(ni - 1 + cu):
            for j in range(nj - 1 + cv):
                q = ((i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j))
                s.f.append(tuple(b + (x % ni) * nj + (y % nj) for x, y in q)); s.uv.append([T(x, y) for x, y in q])
    def panel(s, arriba, abajo, col, peso, uv, borde='oscuro'):
        s.rejilla(arriba, col, peso, uv)  # el revés queda contra el lomo: no se dibuja
        n, m = len(arriba), len(arriba[0])
        anillo = [(0, j) for j in range(m)] + [(i, m - 1) for i in range(1, n)] + [(n - 1, j) for j in range(m - 2, -1, -1)] + [(i, 0) for i in range(n - 2, 0, -1)]
        s.rejilla([[abajo[i][j], arriba[i][j]] for i, j in anillo], borde, peso, cu=True, vlen=6)
    def cinta(s, pts, nor, ancho, grueso, col, peso, cerrada=False):
        n = len(pts); P = []; L = 0
        for i in range(n):
            a = pts[(i - 1) % n] if (i or cerrada) else pts[0]; b = pts[(i + 1) % n] if (i < n - 1 or cerrada) else pts[-1]
            t = (b - a).normalized(); c = nor[i].cross(t).normalized() * ancho / 2; k = nor[i] * grueso
            if i: L += (pts[i] - pts[i - 1]).length
            P.append([pts[i] - c, pts[i] - c * .96 + k, pts[i] + k * 1.12, pts[i] + c * .96 + k, pts[i] + c])
        s.rejilla(P, col, peso, lambda i, j: ((0, .03, .5, .97, 1)[j], i / n * max(1, round(L / ancho / 4))), cu=cerrada)
    def tubo(s, pts, r, col, peso, k=7, cerrada=False, pesos=None, aplasta=1):
        n = len(pts); P = []; up = V((0, 0, 1)); ref = None
        for i in range(n):
            a = pts[(i - 1) % n] if (i or cerrada) else pts[0]; b = pts[(i + 1) % n] if (i < n - 1 or cerrada) else pts[-1]
            t = (b - a).normalized()
            if ref is None: ref = t.cross(up if abs(t.z) < .9 else V((1, 0, 0))).normalized()
            ref = (ref - t * ref.dot(t)).normalized(); c = t.cross(ref); rr = r(i / (n - 1)) if callable(r) else r
            P.append([pts[i] + (ref * math.cos(q) + c * math.sin(q) * aplasta) * rr for q in [2 * math.pi * j / k for j in range(k)]])
        b = len(s.w); s.rejilla(P, col, peso, cu=cerrada, cv=True, vlen=max(1, round(n / 6)))
        if pesos: s.w[b:] = [pesos[i] for i in range(n) for _ in range(k)]
    def torno(s, c, eje, perfil, col, peso, k=14):
        q = V((0, 0, 1)).rotation_difference(eje)
        s.rejilla([[c + q @ V((r * math.cos(a), r * math.sin(a), h)) for a in [2 * math.pi * j / k for j in range(k)]] for r, h in perfil], col, peso, cv=True)
    def bola(s, c, r, col, peso, esc=(1, 1, 1), rot=None):
        rot = rot or Matrix.Identity(3); n = 9
        s.rejilla([[c + rot @ V((math.sin(a) * math.cos(b) * r * esc[0], math.sin(a) * math.sin(b) * r * esc[1], math.cos(a) * r * esc[2])) for b in [2 * math.pi * j / 12 for j in range(12)]] for a in [math.pi * i / (n - 1) for i in range(n)]], col, peso, cv=True)

def liso(x): x = min(1, max(0, x)); return x * x * (3 - 2 * x)
def catmull(p, n=8):
    q = [p[0] * 2 - p[1]] + p + [p[-1] * 2 - p[-2]]; o = []
    for i in range(1, len(q) - 2):
        a, b, c, d = q[i - 1:i + 3]
        for k in range(n):
            t = k / n; o.append(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return o + [p[-1]]

# ---------- pose de Alan ----------
class Alan:
    def __init__(s, arm):
        s.arm = arm; s.h = {b.name: b.head_local.copy() for b in arm.data.bones}; s.ord = [b for b in arm.data.bones]; s.fijo = {}; s.loc = {}
        s.D = {}; s.base = Matrix.Identity(4); s.calc()
    def calc(s):
        for b in s.ord:
            p = s.D[b.parent.name] if b.parent else s.base; h = s.h[b.name]
            if b.name in s.fijo: s.D[b.name] = Matrix.Translation(p @ h) @ s.fijo[b.name].to_4x4() @ Matrix.Translation(-h)
            else: s.D[b.name] = p @ Matrix.Translation(h) @ s.loc.get(b.name, Matrix.Identity(3)).to_4x4() @ Matrix.Translation(-h)
    def pos(s, n): return s.D[n] @ s.h[n]
    def ik(s, a, b, c, meta, polo, n0):
        """hueso a->b->c llega a meta doblando hacia polo; n0 = bisagra en reposo"""
        A = s.pos(a); l1 = (s.h[b] - s.h[a]).length; l2 = (s.h[c] - s.h[b]).length; d = meta - A; L = min(d.length, (l1 + l2) * .995); u = d.normalized()
        p = (polo - u * polo.dot(u)).normalized(); x = (l1 * l1 - l2 * l2 + L * L) / (2 * L); M = A + u * x + p * math.sqrt(max(0, l1 * l1 - x * x)); fin = A + u * L
        n1 = (M - A).cross(fin - M).normalized(); r0 = (s.h[b] - s.h[a]).normalized(); r1 = (s.h[c] - s.h[b]).normalized()
        s.fijo[a] = girar(r0, n0, M - A, n1); s.fijo[b] = girar(r1, n0, fin - M, n1); s.calc(); return M, fin
    def aplicar(s):
        inv = Matrix.Identity(4)
        for b in s.ord:
            pb = s.arm.pose.bones[b.name]; pb.rotation_mode = 'QUATERNION'
            m = s.D[b.name] @ b.matrix_local
            if b.parent:
                loc = (s.D[b.parent.name] @ b.parent.matrix_local).inverted() @ m; rest = b.parent.matrix_local.inverted() @ b.matrix_local
            else: loc = m; rest = b.matrix_local
            k = rest.inverted() @ loc; pb.matrix_basis = Matrix.LocRotScale(k.to_translation(), k.to_quaternion(), None)

def montar(dino, saludo=False, inclina=None):
    '''inclina: grados que Alan se echa hacia adelante (al agacharse); las manos no se mueven'''
    M = dict(MEDIDAS[dino]); M.update({} if inclina is None else dict(inclina=inclina)); S = M['S']; sy = M['y']; hueso = M.get('hueso', 'Spine1')
    bpy.ops.wm.read_factory_settings(use_empty=True)
    dA, dM = importar(f'{RAIZ}/dinos/n_{dino}.glb'); acc = {a.name: a for a in bpy.data.actions}
    aA, aM = importar(f'{RAIZ}/heroes/alan.glb')
    for o in (dA, aA):
        if o.animation_data: o.animation_data_clear()
        for p in o.pose.bones: p.matrix_basis = Matrix.Identity(4)
    bpy.context.view_layer.update()
    L = Lomo(dA, dM, M['lomo'][0], M['lomo'][1]); T = Taller(); sup = 'cuerpo'
    # --- manta ---
    na, nb = 41, 25; wb = M['manta'][0] * S; sb = M['manta'][1] * S
    def mantaP(off):
        P = []
        for i in range(na):
            t = -1 + 2 * i / (na - 1); w = wb * (1 - abs(t) ** 9) ** .3 if abs(t) < 1 else wb * .72
            w = max(w, wb * .72); P.append([L.arco(sy + .015 * S + w * (-1 + 2 * j / (nb - 1)), t * sb, off)[0] for j in range(nb)])
        return P
    g = .012 * S
    T.panel(mantaP(g * 1.5), mantaP(.002), 'manta', sup, lambda i, j: (j / (nb - 1), i / (na - 1)), 'cuero')
    # --- faldones de cuero (uno a cada lado) ---
    for sg in (1, -1):
        ni, nj = 21, 13; s0, s1 = .03 * S, M['faldon'] * S
        def fald(off, k=1, sg=sg):
            P = []
            for i in range(ni):
                t = i / (ni - 1); w = (.115 - .03 * math.sin(t * math.pi) + .012 * t) * S * k * math.sqrt(max(.02, 1 - max(0, (t - .72) / .28) ** 2.4)); yc = sy - (.01 + .03 * t) * S
                P.append([L.arco(yc + w * (-1 + 2 * j / (nj - 1)), sg * (s0 + (s1 - s0) * t), off)[0] for j in range(nj)])
            return P
        a, b = fald(g * 2.6), fald(g * 1.3)
        if sg < 0: a = [f[::-1] for f in a]; b = [f[::-1] for f in b]
        T.panel(a, b, 'cuero', sup, lambda i, j: (j / (nj - 1), i / (ni - 1)))
    # --- asiento: hundido al centro, borrén trasero alto y pomo adelante ---
    ni, nj = 33, 21; ly = .15 * S
    def alto(u):  # u: -1 adelante, 1 atrás
        return (.016 + .062 * liso((u - .35) / .5) * (1 - .35 * liso((u - .86) / .14)) + .034 * liso((-u - .5) / .4)) * S
    def asi(u, v):
        ws = (.085 + .035 * liso((u + .3) / 1.1)) * S * (1 - .0 * abs(u)) * math.sqrt(max(.03, 1 - max(0, (abs(u) - .72) / .28) ** 2.6))
        h = alto(u) * max(0, 1 - abs(v) ** 2.6) ** .75
        return L.arco(sy + u * ly, 0, g * 2 + h)[0], L.arco(sy + u * ly, v * ws, g * 2 + h)[0]
    A = [[asi(-1 + 2 * i / (ni - 1), -1 + 2 * j / (nj - 1))[1] for j in range(nj)] for i in range(ni)]
    B = [[L.arco(sy + (-1 + 2 * i / (ni - 1)) * ly, (-1 + 2 * j / (nj - 1)) * .07 * S, g)[0] for j in range(nj)] for i in range(ni)]
    T.panel([f[::-1] for f in A], [f[::-1] for f in B], 'cuero', hueso, lambda i, j: (j / (nj - 1), i / (ni - 1)))
    # ribete del borrén y pomo
    rib = [asi(.8, v)[1] + V((0, .006 * S, .004 * S)) for v in np.linspace(-.93, .93, 19)]; T.tubo(rib, lambda t: .011 * S * (.5 + .5 * math.sin(t * math.pi) ** .5), 'oscuro', hueso)
    pm = asi(-.86, 0)[1]
    ej = V((0, -.45, 1)).normalized(); T.torno(pm - ej * .03 * S, ej, [(0.0, 0), (.02 * S, 0), (.014 * S, .03 * S), (.013 * S, .045 * S), (.026 * S, .055 * S), (.028 * S, .064 * S), (.02 * S, .073 * S), (0, .075 * S)], 'oscuro', hueso)
    asiento = asi(.05, 0)[1]
    # --- cinchas ---
    cin = []
    for y, incl in M['cinchas']:
        P, Nn = [], []
        for k in range(72):
            t = -math.pi + 2 * math.pi * k / 72; yy = y + incl * (1 - math.cos(t)) / 2; p = L.ang(yy, t, .004 * S, L.fino); arr = liso((math.cos(t) + .2) / .6)
            p = p.lerp(L.ang(yy, t, g * .6), arr)
            q, nn, _, d = L.todo.find_nearest(p)
            if d < .03 * S and (p - q).dot(nn) < .005 * S: p = q + nn * .005 * S
            p.y = yy; r = V((math.sin(t), 0, math.cos(t))); P.append(p); Nn.append(r)
        for _ in range(3): P = [(P[k - 1] + P[k] * 2 + P[(k + 1) % 72]) / 4 for k in range(72)]
        # normales reales de la curva
        for k in range(72):
            tg = (P[(k + 1) % 72] - P[k - 1]).normalized(); n = tg.cross(V((0, 1, 0))); n = n if n.dot(Nn[k]) > 0 else -n; Nn[k] = n.normalized()
        T.cinta(P, Nn, .034 * S, .006 * S, 'correa', sup, True)
        for sg in (1, -1):  # hebilla
            t = sg * M.get('hebilla', 1.75); k = int((t + math.pi) / (2 * math.pi) * 72); c = P[k] + Nn[k] * .009 * S; tg = (P[(k + 1) % 72] - P[k - 1]).normalized(); lat = Nn[k].cross(tg)
            T.tubo([c + tg * .02 * S * a + lat * .023 * S * b for a, b in ((-1, -1), (0, -1.05), (1, -1), (1.05, 0), (1, 1), (0, 1.05), (-1, 1), (-1.05, 0))], .0042 * S, 'metal', sup, 6, True)
    # --- pechera: de la silla al pecho, por delante de los brazos ---
    ctrl = [L.arco(sy - .12 * S, .11 * S, g * 1.5)[0]] + [V(q) for q in M['pecho']]; ctrl += [V((-q.x, q.y, q.z)) for q in reversed(ctrl[:-1])]
    P = catmull(ctrl, 48 // (len(ctrl) - 1)); nP = len(P); Nn = [None] * nP
    for vuelta in range(5):  # pegada al cuerpo (con hombros) y tensa
        for i, p in enumerate(P):
            c, n, _, _ = L.todo.find_nearest(p); d = (p - c).dot(n); P[i] = c + n * .006 * S if d < .006 * S or d > .02 * S else p; Nn[i] = n
        if vuelta < 4: P = [P[0]] + [(P[i - 1] + P[i] * 2 + P[i + 1]) / 4 for i in range(1, nP - 1)] + [P[-1]]
    for _ in range(6): Nn = [Nn[0]] + [(Nn[i - 1] + Nn[i] + Nn[i + 1]).normalized() for i in range(1, nP - 1)] + [Nn[-1]]
    T.cinta(P, Nn, .032 * S, .006 * S, 'correa', sup); T.bola(P[nP // 2] + Nn[nP // 2] * .006 * S, .02 * S, 'metal', sup, (1, 1, 1))
    for i in (0, nP - 1): T.bola(P[i] + Nn[i] * .006 * S, .013 * S, 'metal', sup)
    # --- Alan sentado ---
    al = Alan(aA); H0 = (al.h['L_Thigh'] + al.h['R_Thigh']) / 2
    incl = M.get('inclina', 6)
    Rx = lambda g: Matrix.Rotation(math.radians(g), 3, 'X')
    cad = asiento + V((0, 0, M.get('cadera', .05) * S)); al.base = Matrix.Translation(cad) @ Matrix.Scale(S, 4) @ Matrix.Translation(-H0)
    # todo en espacio del mundo: se trabaja sin escala (alto real 1) y se vuelve a escalar en el objeto
    E = Matrix.Translation(cad) @ Matrix.Scale(S, 4) @ Matrix.Translation(-H0); Ei = E.inverted(); al.base = Matrix.Identity(4); loc = lambda p: Ei @ p
    al.loc['Waist'] = Rx(incl * .4); al.loc['Spine01'] = Rx(incl * .3); al.loc['Spine02'] = Rx(incl * .3); al.loc['NeckTwist01'] = Rx(-incl * .5); al.loc['Head'] = Rx(-incl * .5 + M.get('mira', 0)); al.calc()
    pies = {}
    for sg, l in ((1, 'L_'), (-1, 'R_')):
        cadera = E @ al.pos(l + 'Thigh'); largo = .325 * S * M.get('estira', .9)
        yf = sy + M.get('pie_y', -.05) * S; dd = .05
        while dd < 1.2:  # baja por el costado hasta que la pierna quede casi estirada
            p, n = L.arco(yf, sg * dd, M.get('pie_x', .05) * S)
            if (p - cadera).length > largo or n.z < -.25: break
            dd += .01
        ab = V(M.get('polo', (1.0, -1.1, .55))); al.ik(l + 'Thigh', l + 'Calf', l + 'Foot', loc(p), V((sg * ab.x, ab.y, ab.z)), V((1, 0, 0)))
        ab = M.get('punta', 14); al.fijo[l + 'Foot'] = Matrix.Rotation(math.radians(sg * ab), 3, 'Z') @ Rx(M.get('talon', 4)); al.calc()
        # rodilla: mitad de giro para que el pantalón no se quiebre
        qa, qb = al.fijo[l + 'Thigh'].to_quaternion(), al.fijo[l + 'Calf'].to_quaternion(); al.fijo[l + 'KneeShareBone'] = qa.slerp(qb, .5).to_matrix()
        pies[sg] = E @ al.pos(l + 'Foot'), al.fijo[l + 'Foot'].copy()
    manos = {}
    for sg, l in ((1, 'L_'), (-1, 'R_')):
        m = M.get('manos', (.055, -.15, .085)); c = E @ ((al.pos('L_Thigh') + al.pos('R_Thigh')) / 2)
        n0 = V((0, 0, -sg)); al.ik(l + 'Upperarm', l + 'Forearm', l + 'Hand', loc(c + V((sg * m[0], m[1], m[2])) * S), V((sg * .55, .35, -1)), n0)
        d1 = V((-sg * .22, -1, .05)); pal = V((-sg, -.1, -.35))
        if saludo and sg > 0:  # mano izquierda en alto, abierta
            al.ik(l + 'Upperarm', l + 'Forearm', l + 'Hand', al.pos(l + 'Upperarm') + V((.12, -.06, .13)), V((.7, .1, -.7)), n0); d1 = V((.25, -.1, 1)); pal = V((0, -1, 0))
        R = girar(V((sg, 0, 0)), V((0, 0, -1)), d1, pal)
        fa = al.fijo[l + 'Forearm']; q = (R.to_quaternion() @ fa.to_quaternion().inverted()); eje = (fa @ V((sg, 0, 0))).normalized()
        tw = 2 * math.atan2(V((q.x, q.y, q.z)).dot(eje), q.w); tw = (tw + math.pi) % (2 * math.pi) - math.pi
        for n, k in (('ForearmTwist01', .45), ('ForearmTwist02', .85)): al.fijo[l + n] = Matrix.Rotation(tw * k, 3, eje) @ fa
        al.fijo[l + 'Hand'] = R; qa, qb = al.fijo[l + 'Upperarm'].to_quaternion(), fa.to_quaternion(); al.fijo[l + 'ElbowShareBone'] = qa.slerp(qb, .5).to_matrix()
        abre = .12 if saludo and sg > 0 else 1
        for f, gr in (('Index', (62, 85, 55)), ('Mid', (66, 88, 55)), ('Ring', (68, 88, 55)), ('Pinky', (70, 88, 55))):
            for k in range(3): al.loc[f'{l}{f}{k + 1}'] = Matrix.Rotation(math.radians(sg * gr[k] * abre), 3, 'Y')
        al.loc[l + 'Thumb1'] = Matrix.Rotation(math.radians(sg * 25 * abre), 3, 'Y'); al.loc[l + 'Thumb2'] = Matrix.Rotation(math.radians(sg * 28 * abre), 3, 'Z') @ Matrix.Rotation(math.radians(sg * 25 * abre), 3, 'Y'); al.loc[l + 'Thumb3'] = Matrix.Rotation(math.radians(sg * 45 * abre), 3, 'Z')
        al.calc(); w = E @ al.pos(l + 'Hand'); manos[sg] = w + (R @ V((sg * .078, 0, -.022))) * S
    if saludo: manos[1] = manos[-1] + V((.012, 0, .008)) * S
    al.aplicar(); aA.matrix_world = E; bpy.context.view_layer.update()
    # --- estribos y su correa ---
    for sg in (1, -1):
        tob, R = pies[sg]; c = tob + (R @ V((0.008 * sg, -.05, -.075))) * S; lat = R @ V((1, 0, 0)); arr = V((0, 0, 1)); an, al_ = .046 * S, .105 * S
        arco = [c + lat * an * math.cos(a) + arr * al_ * max(0, math.sin(a)) ** .8 for a in np.linspace(0, math.pi, 15)]
        T.tubo(arco, .0062 * S, 'metal', hueso, 8, aplasta=1); T.cinta([c + lat * an * x for x in np.linspace(-1.08, 1.08, 6)], [V((0, 0, 1))] * 6, .05 * S, .007 * S, 'oscuro', hueso)
        T.cinta([c + lat * an * x for x in np.linspace(1.08, -1.08, 6)], [V((0, 0, -1))] * 6, .05 * S, .007 * S, 'oscuro', hueso)
        top = c + arr * al_; a0, n0 = L.arco(sy - .03 * S, sg * .1 * S, g * 3); pts = [a0.lerp(top, t) for t in np.linspace(0, 1, 14)]; Nn = []
        for i, p in enumerate(pts):
            q, n, _, _ = L.bvh.find_nearest(p); n = V((sg, 0, .15)).normalized() if i > 10 else (V((sg, 0, .15)).normalized() * .5 + n * .5).normalized()
            rr = math.hypot(p.x, 0); d = (p - q).dot(_ := L.bvh.find_nearest(p)[1])
            if d < g * 3 and i < 13: pts[i] = q + _ * g * 3
            Nn.append(n)
        T.cinta(pts, Nn, .026 * S, .006 * S, 'correa', hueso)
    # --- cabezada ---
    C = M['cabeza']; K = C.get('k', S); hb = V(dA.data.bones['Head'].head_local)
    gh = dM.vertex_groups['Head'].index; ch = [any(q.group == gh and q.weight > .3 for q in v.groups) for v in dM.data.vertices]
    solo = BVHTree.FromPolygons([dM.matrix_world @ v.co for v in dM.data.vertices], [tuple(t.vertices) for t in dM.data.loop_triangles if all(ch[i] for i in t.vertices)])
    def lazo(c, eje, arbol, n=48, off=.004):
        eje = V(eje).normalized(); c = V(c) if len(c) == 3 else V((0, c[0], c[1])); a = V((1, 0, 0)); a = (a - eje * a.dot(eje)).normalized(); b = eje.cross(a).normalized(); R = []
        for k in range(n):
            t = 2 * math.pi * k / n; d = a * math.cos(t) + b * math.sin(t); h = arbol.ray_cast(c + d * .6, -d)[0]; R.append(max(.01, (h - c).dot(d)) if h else np.nan)
        R = np.array(R); k = np.isnan(R); R[k] = np.nanmean(R); sim = np.array([R[(n // 2 - i) % n] for i in range(n)]); R = R if C.get('girada') else np.maximum(R, sim)
        # envolvente convexa: la correa va tensa, no entra en la boca
        pts = np.array([[R[i] * math.cos(2 * math.pi * i / n), R[i] * math.sin(2 * math.pi * i / n)] for i in range(n)]); O = []
        for i in range(n):
            d = np.array([math.cos(2 * math.pi * i / n), math.sin(2 * math.pi * i / n)]); m = R[i]
            for p in range(n):
                for q in range(p + 1, n):
                    u, w = pts[p], pts[q]; e = w - u; den = d[0] * e[1] - d[1] * e[0]
                    if abs(den) < 1e-9: continue
                    r = (u[0] * e[1] - u[1] * e[0]) / den; s_ = (u[0] * d[1] - u[1] * d[0]) / den
                    if 0 <= s_ <= 1 and r > m: m = r
            O.append(m)
        P = [c + (a * math.cos(2 * math.pi * i / n) + b * math.sin(2 * math.pi * i / n)) * (O[i] + off * K) for i in range(n)]
        N_ = [(a * math.cos(2 * math.pi * i / n) + b * math.sin(2 * math.pi * i / n)) for i in range(n)]
        return P, N_
    an = .021 * K; lz = {}
    for nom, (c, eje) in C['lazos'].items():
        P, Nn = lazo(c, eje, solo if nom == 'nariz' else L.todo); lz[nom] = P; T.cinta(P, Nn, an, .005 * K, 'correa', 'Head', True)
    aros = {}
    for sg in (1, -1):
        i = 0 if sg > 0 else 24; di = C.get('aro', 3) * (1 if sg > 0 else -1)
        a = lz['nariz'][(i + di) % 48]; b = lz['nuca'][(i + C.get('nuca_i', 0) * (1 if sg > 0 else -1)) % 48]
        pts, Nn = [], []
        for t in np.linspace(0, 1, 12):
            p = a.lerp(b, t); q, n, _, _ = L.todo.find_nearest(p)
            n = (n + V((sg, 0, 0))).normalized(); 
            if (p - q).dot(n) < .006 * K: p = q + n * .006 * K
            pts.append(p); Nn.append(n)
        for _ in range(3): pts = [pts[0]] + [(pts[i - 1] + pts[i] * 2 + pts[i + 1]) / 4 for i in range(1, 11)] + [pts[-1]]; Nn = [Nn[0]] + [(Nn[i - 1] + Nn[i] + Nn[i + 1]).normalized() for i in range(1, 11)] + [Nn[-1]]
        T.cinta(pts, Nn, an * .9, .005 * K, 'correa', 'Head')
        c = a + V((sg * .01 * K, 0, 0)); aros[sg] = c; T.tubo([c + V((0, math.cos(q), math.sin(q))) * .017 * K for q in np.linspace(0, 2 * math.pi, 16, False)], .0045 * K, 'metal', 'Head', 7, True)
        T.bola(b + V((sg * .004 * K, 0, 0)), .011 * K, 'metal', 'Head')
    corte = len(T.v), len(T.f)
    # --- riendas: del aro a cada mano, y una comba entre las dos manos ---
    for sg in (1, -1):
        a, b = aros[sg], manos[sg]; n = 26; P = []; W = []
        for i in range(n):
            t = i / (n - 1); p = a.lerp(b, t); p.z -= math.sin(t * math.pi) * M.get('comba', .035) * S
            P.append(p); W.append((t, hueso))
        def fuera():  # la rienda pasa siempre por el costado de la cabeza y del cuello, nunca por dentro
            for i in range(1, n - 3):
                p = P[i]; mx = None
                for dz in (-.008, 0, .008):
                    h = L.todo.ray_cast(V((sg * 2, p.y, p.z + dz * S)), V((-sg, 0, 0)))[0]
                    if h and h.x * sg > -.02: mx = max(mx or -9, h.x * sg)
                if mx is not None and p.x * sg < mx + .012 * S: P[i] = V((sg * (mx + .012 * S), p.y, p.z))
        for _ in range(8): fuera(); P = [P[0]] + [(P[i - 1] + P[i] * 2 + P[i + 1]) / 4 for i in range(1, n - 1)] + [P[-1]]
        fuera()
        T.tubo(P, .0068 * S, 'rienda', hueso, 7, pesos=[('mezcla', w[0]) for w in W])
    a, b = manos[1], manos[-1]; caida = V((0, -.01, -.1 if not saludo else -.13)) * S
    T.tubo(catmull([a, a + V((0, .012, -.045)) * S, (a + b) / 2 + caida, b + V((0, .012, -.045)) * S, b], 6), .0068 * S, 'rienda', hueso)
    # --- malla final con piel del dino ---
    me = bpy.data.meshes.new('montura'); me.from_pydata(T.v, [], T.f); uvl = me.uv_layers.new(name='UVMap'); k = 0
    for f in T.uv:
        for u in f: uvl.data[k].uv = u; k += 1
    me.update(); o = bpy.data.objects.new('montura', me); bpy.context.scene.collection.objects.link(o)
    import bmesh; bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5) if False else None; bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = True
    me.set_sharp_from_angle(angle=math.radians(50))
    # pesos
    tris = dM.data.loop_triangles; bv = BVHTree.FromPolygons([dM.matrix_world @ v.co for v in dM.data.vertices], [tuple(t.vertices) for t in tris]); nomb = {g.index: g.name for g in dM.vertex_groups}
    tronco = {b.name for b in dA.data.bones if b.name[:2] not in ('L_', 'R_')}
    for i, w in enumerate(T.w):
        W = {}
        if w == 'cuerpo':
            _, _, f, _ = bv.find_nearest(V(T.v[i]))
            for vi in tris[f].vertices:
                for gg in dM.data.vertices[vi].groups:
                    n = nomb[gg.group]
                    while n not in tronco: n = dA.data.bones[n].parent.name
                    W[n] = W.get(n, 0) + gg.weight
        elif isinstance(w, tuple): W = {'Head': 1 - w[1], hueso: w[1]}
        else: W = {w: 1}
        W = sorted(W.items(), key=lambda x: -x[1])[:4]; tot = sum(x[1] for x in W)
        for n, x in W:
            (o.vertex_groups.get(n) or o.vertex_groups.new(name=n)).add([i], x / tot, 'REPLACE')
    tx = f'/tmp/montura_color_{os.getpid()}.png'; to = f'/tmp/montura_orm_{os.getpid()}.png'; textura.crear(tx, to)
    mt = bpy.data.materials.new('montura'); mt.use_nodes = True; nt = mt.node_tree; bs = nt.nodes['Principled BSDF']
    i1 = nt.nodes.new('ShaderNodeTexImage'); i1.image = bpy.data.images.load(tx); nt.links.new(i1.outputs[0], bs.inputs['Base Color'])
    i2 = nt.nodes.new('ShaderNodeTexImage'); i2.image = bpy.data.images.load(to); i2.image.colorspace_settings.name = 'Non-Color'
    sp = nt.nodes.new('ShaderNodeSeparateColor'); nt.links.new(i2.outputs[0], sp.inputs[0]); nt.links.new(sp.outputs[1], bs.inputs['Roughness']); nt.links.new(sp.outputs[2], bs.inputs['Metallic'])
    me.materials.append(mt); o.parent = dA; md = o.modifiers.new('a', 'ARMATURE'); md.object = dA
    # Alan cuelga del hueso del lomo
    mw = aA.matrix_world.copy(); aA.parent = dA; aA.parent_type = 'BONE'; aA.parent_bone = hueso; bpy.context.view_layer.update(); aA.matrix_world = mw; bpy.context.view_layer.update()
    print('MONTURA', dino, 'verts', len(T.v), 'tris', sum(len(f) - 2 for f in T.f))
    return dict(dA=dA, dM=dM, aA=aA, aM=aM, tack=o, acc=acc, seat=asiento, al=al, E=E, corte=corte, hueso=hueso)

def poner(r, accion, cuadro):
    a = r['dA'].animation_data_create(); a.action = r['acc'][accion]
    if a.action_suitable_slots: a.action_slot = a.action_suitable_slots[0]
    bpy.context.scene.frame_set(int(cuadro), subframe=cuadro % 1)

if __name__ == '__main__':
    import ver
    dino, sal = sys.argv[1:3]; modo = sys.argv[3] if len(sys.argv) > 3 else 'pose'; os.makedirs(sal, exist_ok=True)
    r = montar(dino, 'saludo' in sys.argv[3:]); ver.luces(); c = r['seat']; S = MEDIDAS[dino]['S']
    if modo in ('pose', 'saludo'):
        cc = (0, c.y - .1, c.z + .05)
        ver.foto(f'{sal}/{dino}_a.png', 0, 5, (0, .05, c.z * .5), 2.5, (1000, 640), 16)
        ver.foto(f'{sal}/{dino}_b.png', 0, 8, cc, 1.0 * S + .1, (700, 640), 16)
        ver.foto(f'{sal}/{dino}_c.png', -45, 18, cc, 1.15 * S + .15, (700, 640), 16)
        ver.foto(f'{sal}/{dino}_d.png', -90, 5, cc, 1.05 * S, (500, 640), 16)
        ver.foto(f'{sal}/{dino}_e.png', 60, 25, cc, 1.05 * S, (500, 640), 16)
        h = V(r['dA'].data.bones['Head'].head_local); ver.foto(f'{sal}/{dino}_f.png', -20, 8, (0, h.y - .05, h.z), .55, (640, 640), 16)
    if modo == 'mov':
        for n, (acc, f) in enumerate((('Run', 0), ('Run', 3), ('Run', 6), ('Run', 9), ('Jump', 9), ('Duck', 4))):
            poner(r, acc, f); ver.foto(f'{sal}/{dino}_m{n}.png', -35, 12, (0, -.05, .3), 2.4, (620, 500), 10)
    if modo == 'final':
        acc, f = (sys.argv[4].split(':') + ['0'])[:2] if len(sys.argv) > 4 and ':' in sys.argv[4] else ('Idle', '0')
        poner(r, acc, float(f)); P = ver.puntos((r['dM'], r['aM'], r['tack'])); ver.escenario(P[:, 2].min() + .006)
        if 'solo_frente' not in sys.argv: ver.foto_auto(f'{sal}/{dino}_lado.png', 180, 7, P, (1200, 1000), 16)
        ver.foto_auto(f'{sal}/{dino}_frente.png', -130, 11, P, (1000, 1000), 16)
    if modo == 'ficha':  # dibujo del menú: fondo transparente
        poner(r, 'Idle', 0); P = ver.puntos((r['dM'], r['aM'], r['tack'])); bpy.context.scene.render.film_transparent = True
        ver.foto_auto(f'{sal}/{dino}.png', -128, 9, P, (420, 420), 24, 1.03)
