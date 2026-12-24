"""Hornitos: luz y sombras HORNEADAS en los colores (24-dic). No agrega ni quita un solo triángulo y no cuesta nada al jugar.
Con el trazador de rayos de Blender (mathutils.bvhtree) calcula, vértice por vértice, cuánto cielo ve cada punto (rincones oscuros),
la sombra propia del sol en las paredes y el resplandor de la lava sobre el basalto de los obstáculos. En el camino hornea además la
sombra de las piedras del borde y le da relieve a las grietas. Las texturas quedan con la misma resolución.
Lee    mundo5/hornitos2_kit_paleta.glb   (lo escribe paleta.py)   →  mundo5/hornitos2_kit_luz.glb
       obstaculos/obstaculos_kit.glb                              →  obstaculos/obstaculos_kit_luz.glb   (SOLO cambian los o0_*, los de Hornitos)
Uso: python3 fuente/mundo5/blender/hornea_luz.py        (necesita el módulo bpy 5.x, numpy, scipy y pillow)
"""
import io, json, os, struct
import bpy  # noqa: F401  (mathutils viene con Blender)
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from PIL import Image
from scipy import ndimage

D = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); F = os.path.dirname(D)
SOL = np.array([-.42, .78, -.46]); SOL /= np.linalg.norm(SOL)      # hacia el sol: mismo lado que las sombras del juego (caen a +x, +z)
FRIO = np.array([.44, .36, .58])                                   # color de la sombra: violeta, no negro
LUM = np.array([.2126, .7152, .0722])
ARCILLA = np.array([1.08, .90, .92])                               # paredes: del amarillo verdoso hacia la arcilla del camino
# malla: (alcance de la sombra en m, fuerza, ¿suelo debajo?, sombra propia del sol, viveza)
KIT = {'arackar': (2.2, .85, 0, .25, 1.15), 'arbol_1': (3.5, .95, 1, .30, 1.22), 'arbol_2': (3.5, .95, 1, .30, 1.22),
       'arbusto': (.8, .8, 1, .15, 1.22), 'junco': (.5, .6, 1, 0, 1.18), 'pista_deco': (.35, .8, 0, 0, 1.12), 'orilla': (.8, .5, 0, 0, 1.1),
       'roca_1': (1.2, .85, 1, .25, 1.12), 'roca_2': (1.2, .85, 1, .25, 1.12), 'roca_3': (1.2, .85, 1, .25, 1.12),
       'roca_laja': (.8, .8, 1, .2, 1.12), 'roca_toba': (1.2, .85, 1, .25, 1.12),
       'pared_1': (22, .9, 0, .38, 1.04), 'pared_2': (22, .9, 0, .38, 1.04), 'pared_3': (22, .9, 0, .38, 1.04), 'volcan': (22, .8, 0, .3, 1.08)}

class Glb:
    def __init__(s, ruta):
        b = open(ruta, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; s.j = json.loads(b[20:20 + n]); B = b[28 + n:]
        s.v = [bytearray(B[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']]) for v in s.j['bufferViews']]
    def _ac(s, i):
        A = s.j['accessors'][i]; t = np.dtype({5126: '<f4', 5123: '<u2', 5122: '<i2', 5121: 'u1', 5125: '<u4', 5120: 'i1'}[A['componentType']])
        c = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[A['type']]; bv = s.j['bufferViews'][A['bufferView']]
        return A, np.ndarray((A['count'], c), t, s.v[A['bufferView']], A.get('byteOffset', 0), (bv.get('byteStride', t.itemsize * c), t.itemsize))
    def lee(s, i):
        A, a = s._ac(i); m = {5123: 65535, 5122: 32767, 5121: 255, 5120: 127}.get(A['componentType'], 1) if A.get('normalized') else 1
        return a.astype(np.float64) / m
    def color(s, i, c):
        A, a = s._ac(i); m = {5123: 65535, 5121: 255}[A['componentType']]; a[:, :3] = np.clip(c, 0, 1) * m + .5
    def malla(s, nombre):
        """puntos y normales en metros (aplica la escala del nodo), triángulos y accesor de color"""
        nd = next(x for x in s.j['nodes'] if x.get('name') == nombre); p = s.j['meshes'][nd['mesh']]['primitives'][0]; a = p['attributes']
        assert 'rotation' not in nd and 'matrix' not in nd
        P = s.lee(a['POSITION']) * nd.get('scale', [1, 1, 1]) + nd.get('translation', [0, 0, 0]); N = s.lee(a['NORMAL'])
        N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
        return P, N, s.lee(p['indices']).astype(int).reshape(-1, 3), a['COLOR_0'], (s.lee(a['TEXCOORD_0']) if 'TEXCOORD_0' in a else None)
    def imagen(s, nombre, f):
        im = next(x for x in s.j['images'] if x['name'] == nombre); a = np.asarray(Image.open(io.BytesIO(s.v[im['bufferView']])).convert('RGB')) / 255
        o = io.BytesIO(); Image.fromarray((np.clip(f(a), 0, 1) * 255 + .5).astype('uint8')).save(o, 'JPEG', quality=93, subsampling=0); s.v[im['bufferView']] = o.getvalue()
    def guarda(s, ruta):
        B = bytearray()
        for v, d in zip(s.j['bufferViews'], s.v): B += b'\0' * (-len(B) % 4); v['byteOffset'] = len(B); v['byteLength'] = len(d); B += d
        B += b'\0' * (-len(B) % 4); s.j['buffers'][0]['byteLength'] = len(B); J = json.dumps(s.j, separators=(',', ':')).encode(); J += b' ' * (-len(J) % 4)
        open(ruta, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(J) + len(B)) + struct.pack('<I4s', len(J), b'JSON') + J + struct.pack('<I4s', len(B), b'BIN\0') + B); print(ruta, len(J) + len(B))

def arbol(P, I, suelo):
    v = [Vector(p) for p in P]; t = [tuple(map(int, x)) for x in I]
    if suelo: n = len(v); v += [Vector(q) for q in ((-99, 0, -99), (99, 0, -99), (99, 0, 99), (-99, 0, 99))]; t += [(n, n + 1, n + 2), (n, n + 2, n + 3)]
    return BVHTree.FromPolygons(v, t, epsilon=0)

def hemisferio(n):
    """n direcciones con peso coseno alrededor de +z, siempre las mismas"""
    i = np.arange(n) + .5; r = np.sqrt(i / n); a = i * 2.399963; return np.stack([r * np.cos(a), r * np.sin(a), np.sqrt(1 - r * r)], 1)
H = hemisferio(48)

def cielo(T, P, N, alcance):
    """0 = rincón cerrado, 1 = al aire libre; lo cercano tapa más que lo lejano"""
    out = np.empty(len(P)); e = alcance * .012
    for k, (p, n) in enumerate(zip(P, N)):
        u = np.cross(n, [0, 1, 0] if abs(n[1]) < .9 else [1, 0, 0]); u /= np.linalg.norm(u); w = np.cross(n, u); o = Vector(p + n * e); s = 0
        for d in H @ np.stack([u, w, n]):
            h = T.ray_cast(o, Vector(d), alcance)[3]; s += 1 if h is None else (h / alcance) ** .8 * .8
        out[k] = s / len(H)
    return out

def sol(T, P, N, alcance):
    r = np.random.default_rng(3); out = np.zeros(len(P)); J = SOL + r.normal(0, .09, (10, 3))
    for k, (p, n) in enumerate(zip(P, N)):
        if n @ SOL <= 0: continue                                  # la cara que no mira al sol ya la oscurece la luz del juego
        o = Vector(p + n * alcance * .012); out[k] = sum(T.ray_cast(o, Vector(d).normalized(), alcance * 4)[0] is not None for d in J) / len(J)
    return out

def une(P, x):
    """mismo valor en los vértices repetidos de un punto: sin costuras"""
    _, g = np.unique(np.round(P, 3), axis=0, return_inverse=True); g = g.ravel(); return (np.bincount(g, x) / np.bincount(g))[g]

def viveza(c, k): l = (c @ LUM)[..., None]; return np.clip(l + (c - l) * k, 0, None)
def sombrea(c, luz): return c * (FRIO + (1 - FRIO) * luz[..., None])

# ---------- paisaje ----------
g = Glb(os.path.join(D, 'hornitos2_kit_paleta.glb'))
for m, (alc, fz, suelo, fs, vv) in KIT.items():
    P, N, I, ac, _ = g.malla(m); T = arbol(P, I, suelo); ao = une(P, cielo(T, P, N, alc)); a0 = np.percentile(ao, 92); ao = np.clip(ao / a0, 0, 1)
    luz = 1 - fz * (1 - ao)
    if fs: luz *= 1 - fs * une(P, sol(T, P, N, alc))
    c = g.lee(ac)[:, :3] * (ARCILLA if m.startswith('pared') else 1); g.color(ac, viveza(sombrea(c, luz), vv) * (1.06 if fz > .7 else 1.0)); print(m, 'luz media %.2f' % luz.mean())
for m in ('laguna', 'vega', 'obst_tronco', 'obst_roca', 'obst_tocon'):
    ac = g.malla(m)[3]; g.color(ac, viveza(g.lee(ac)[:, :3], 1.18))

# ---------- camino: sombra de las piedras del borde + relieve de las grietas ----------
PP, _, PI, _, UV = g.malla('pista_caliche'); A = np.c_[UV, np.ones(len(UV))]; MX = np.linalg.lstsq(A, PP[:, [0, 2]], rcond=None)[0]
assert np.abs(A @ MX - PP[:, [0, 2]]).max() < .05, 'la textura del camino ya no es una proyección desde arriba'
DP, _, DI, _, _ = g.malla('pista_deco'); TD = arbol(np.concatenate([DP + [0, 0, k] for k in (-24, 0, 24)]), np.concatenate([DI + len(DP) * k for k in range(3)]), 0)
SUELO = arbol(PP, PI, 0)
def sombra_piedras(h, w):
    r = np.random.default_rng(5); W, Hh = w // 2, h // 2; s = np.zeros((Hh, W)); J = [Vector(d).normalized() for d in SOL + r.normal(0, .13, (7, 3))]
    cerca = [Vector(d) for d in hemisferio(9)[:, [0, 2, 1]]]
    for y in range(Hh):
        for x in range(W):
            q = np.array([(x + .5) / W, (y + .5) / Hh, 1]) @ MX
            if DP_cerca[min(127, max(0, int((q[0] + 8) * 8))), min(191, max(0, int((q[1] + 12) * 8)))]:
                a = SUELO.ray_cast(Vector((q[0], 9, q[1])), Vector((0, -1, 0)))[0]; o = Vector((q[0], (a.y if a else 0) + .012, q[1]))
                s[y, x] = .6 * sum(TD.ray_cast(o, d, 1.2)[0] is not None for d in J) / len(J) + .5 * sum(TD.ray_cast(o, d, .3)[0] is not None for d in cerca) / len(cerca)
    return ndimage.gaussian_filter(ndimage.zoom(s, 2, order=1), 1.1, mode='nearest')
DP_cerca = np.zeros((128, 192), bool); DP_cerca[np.clip(((DP[:, 0] + 8) * 8).astype(int), 0, 127), np.clip(((DP[:, 2] + 12) * 8).astype(int), 0, 191)] = 1
DP_cerca = ndimage.binary_dilation(DP_cerca, iterations=5)

def relieve(a, k, s=1.2):
    """la luminosidad fina se lee como altura y se ilumina desde el sol: grietas hundidas y bordes con luz"""
    l = a @ LUM; f = ndimage.gaussian_filter(l, .6, mode='wrap') - ndimage.gaussian_filter(l, 7, mode='wrap')
    d = np.roll(f, (int(round(s)), int(round(s))), (0, 1)) - np.roll(f, (-int(round(s)), -int(round(s))), (0, 1)); return np.clip(1 + k * f * 1.6 + k * d, .45, 1.35)[..., None]
def contraste(a, k): m = ndimage.gaussian_filter(a, (60, 60, 0), mode='wrap'); return a + (a - m) * k
def verde(a): return np.clip((a[..., 1] - a[..., 0]) / .05 + .5, 0, 1)[..., None]
PASTO = np.array([.86, 1.03, .66])                                 # el pasto, igual en el camino y en el suelo de los lados para que calcen
def pinta(a, tierra):
    v = verde(a); b = contraste(a, .35) * relieve(a, 2.6); return np.clip(b * (PASTO * v + np.array(tierra) * (1 - v)), 0, 1)
def camino(a):
    b = viveza(pinta(a, (1.03, .925, .90)), 1.10); return sombrea(b, 1 - .85 * np.clip(sombra_piedras(*a.shape[:2]), 0, 1))
g.imagen('pista', camino)
g.imagen('suelo', lambda a: viveza(pinta(a, (1.03, .925, .90)), 1.10))
g.imagen('roca_t', lambda a: contraste(a, .15) * relieve(a, .8))
g.imagen('follaje', lambda a: contraste(a, .55) * .97)
g.guarda(os.path.join(D, 'hornitos2_kit_luz.glb'))

# ---------- obstáculos de Hornitos ----------
O = os.path.join(F, 'obstaculos'); g = Glb(os.path.join(O, 'obstaculos_kit.glb')); LAVA = np.array([1.0, .27, .035])
for m, brillo in (('o0_log', 1), ('o0_boulder', 1), ('o0_stump', 1), ('o0_vine', 1), ('o0_fosil', 0)):
    P, N, I, ac, _ = g.malla(m); T = arbol(P, I, 1); ao = une(P, cielo(T, P, N, .9)); ao = np.clip(ao / np.percentile(ao, 92), 0, 1)
    c = viveza(sombrea(g.lee(ac)[:, :3], 1 - .9 * (1 - ao)), 1.15)
    if brillo:                                                     # la lava alumbra la piedra que tiene al lado
        Q, _, J, _, _ = g.malla(m + '_g'); Q = Q[J]; ar = np.linalg.norm(np.cross(Q[:, 1] - Q[:, 0], Q[:, 2] - Q[:, 0]), axis=1) / 2; Q = Q.mean(1); s = np.zeros(len(P))
        for q, a in zip(Q, ar): s += a / (((P - q) ** 2).sum(1) + .012)
        s = une(P, s); s = np.clip(s / np.percentile(s, 97), 0, 1) ** 1.5; c = np.clip(c * 1.25, 0, 1) + s[:, None] * LAVA * .17
    else: c = c * 1.12
    g.color(ac, c); print(m, 'ok')
g.guarda(os.path.join(O, 'obstaculos_kit_luz.glb'))
