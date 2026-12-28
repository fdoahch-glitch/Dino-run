"""LOS 5 MUNDOS: luz y sombras HORNEADAS en los colores (24-dic Hornitos, 25-dic los demás). No agrega ni quita un solo triángulo y no cuesta nada al jugar.
Con el trazador de rayos de Blender (mathutils.bvhtree) calcula, vértice por vértice, cuánto cielo ve cada punto (rincones oscuros),
la sombra propia del sol en las paredes y el resplandor de lo que brilla (lava, cristales) sobre la piedra de los obstáculos. En el camino
hornea además la sombra de las piedras del borde y le da relieve a las grietas. Las texturas quedan con la misma resolución.
Los tramos que se repiten cada 24 m (paredes, gradas, acantilado) se calculan con sus vecinos puestos, para que no se note la unión.
Lee    el kit de cada mundo (tabla MUNDOS)      →  el mismo nombre terminado en _luz.glb
       obstaculos/obstaculos_kit.glb            →  obstaculos/obstaculos_kit_luz.glb   (siempre los de los 5 mundos)
Uso: python3 fuente/comun/blender/hornea_luz.py [hornitos atacama toqui lomakoken cerroguido obstaculos]     sin nombres = todo
     (necesita el módulo bpy 5.x, numpy, scipy y pillow). Si se regenera un kit hay que volver a correrlo y después relieve.py.
"""
import io, json, os, struct, sys
import bpy  # noqa: F401  (mathutils viene con Blender)
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from PIL import Image
from scipy import ndimage

F = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SOL = np.array([-.42, .78, -.46]); SOL /= np.linalg.norm(SOL)      # hacia el sol: mismo lado que las sombras del juego (caen a +x, +z)
FRIO = np.array([.44, .36, .58])                                   # color de la sombra: violeta, no negro
LUM = np.array([.2126, .7152, .0722])
# malla: (alcance de la sombra en m, fuerza, ¿suelo debajo?, sombra propia del sol, viveza)
ROCA = (1.2, .85, 1, .25, 1.12); LAJA = (.8, .8, 1, .2, 1.12); CERRO = (22, .85, 0, .34, 1.05); MATA = (.8, .8, 1, .15, 1.18)
MUNDOS = {
 'hornitos': dict(kit='mundo5/hornitos2_kit_paleta.glb', sale='mundo5/hornitos2_kit_luz.glb', pista='pista_caliche', img='pista',
  kits={'arackar': (2.2, .85, 0, .25, 1.15), 'arbol_1': (3.5, .95, 1, .30, 1.22), 'arbol_2': (3.5, .95, 1, .30, 1.22),
        'arbusto': (.8, .8, 1, .15, 1.22), 'junco': (.5, .6, 1, 0, 1.18), 'pista_deco': (.35, .8, 0, 0, 1.12), 'orilla': (.8, .5, 0, 0, 1.1),
        'roca_1': ROCA, 'roca_2': ROCA, 'roca_3': ROCA, 'roca_laja': LAJA, 'roca_toba': ROCA,
        'pared_1': (22, .9, 0, .38, 1.04), 'pared_2': (22, .9, 0, .38, 1.04), 'pared_3': (22, .9, 0, .38, 1.04), 'volcan': (22, .8, 0, .3, 1.08)},
  tinte={'pared': np.array([1.08, .90, .92])},                     # paredes: del amarillo verdoso hacia la arcilla del camino
  viveza=('laguna', 'vega', 'obst_tronco', 'obst_roca', 'obst_tocon'),
  tierra=(1.03, .925, .90), pasto=(.86, 1.03, .66), suelos=('suelo',), camino=(.35, 2.6)),
 'atacama': dict(kit='mundo3/atacama2_kit.glb', sale='mundo3/atacama2_kit_luz.glb', pista='pista_arena', img='arena',
  kits={'cerro_1': CERRO, 'cerro_2': CERRO, 'cerro_3': CERRO, 'pista_deco': (.35, .8, 0, 0, 1.10), 'roca_1': ROCA, 'roca_2': ROCA, 'roca_3': ROCA,
        'roca_laja': LAJA, 'matorral': MATA, 'brote': (.4, .6, 1, 0, 1.15), 'mata_seca': (.4, .7, 1, 0, 1.12), 'flores_1': (.3, .7, 1, 0, 1.2), 'flores_2': (.3, .7, 1, 0, 1.2)},
  viveza=('obst_tronco', 'obst_roca', 'obst_tocon'), suelos=('duna',), camino=(.25, 1.9)),
 'toqui': dict(kit='mundo4/toqui3_kit.glb', sale='mundo4/toqui3_kit_luz.glb', pista='pista_piedra', img='pista',
  kits={'araucaria': (3.5, .9, 1, .28, 1.2), 'araucaria_2': (3.5, .9, 1, .28, 1.2), 'arau_joven': (2, .9, 1, .25, 1.2), 'helecho_arb': (1.2, .85, 1, .2, 1.2),
        'cicada': (.8, .85, 1, .15, 1.2), 'arbusto': MATA, 'pista_deco': (.35, .8, 0, 0, 1.12), 'roca_1': ROCA, 'roca_2': ROCA, 'hueso_chico': (.5, .8, 1, .2, 1.05),
        'cordon_1': CERRO, 'cordon_2': CERRO, 'volcan': (22, .8, 0, .3, 1.08)},
  tramos={'paredes': (2.2, .85, .22, 1.12), 'paredes_far': (2.2, .85, .22, 1.12)}, tapa=('paredes',), pie=('pista_piedra', 'pista_costado', 'pista_costado_far'),
  viveza=('obst_tronco', 'obst_roca', 'obst_tocon'), suelos=('suelo',), camino=(.15, 1.1)),
 'lomakoken': dict(kit='mundo6/lomakoken3_kit.glb', sale='mundo6/lomakoken3_kit_luz.glb', pista='pista_arena', img='pista',
  kits={'araucaria': (3.5, .9, 1, .28, 1.2), 'arbol_1': (2.5, .9, 1, .28, 1.2), 'arbol_2': (2.5, .9, 1, .28, 1.2), 'arbusto': MATA, 'helecho': (.4, .8, 1, .1, 1.2),
        'pasto': (.4, .75, 1, 0, 1.18), 'madero': (.6, .8, 1, .2, 1.1), 'gonkoken': (1.6, .85, 0, .25, 1.15), 'pista_deco': (.35, .8, 0, 0, 1.12),
        'roca_1': ROCA, 'roca_amonite': ROCA, 'roca_mar': (1.2, .8, 0, .25, 1.1), 'arco': (12, .85, 0, .32, 1.06), 'cabo': CERRO, 'islote': (10, .85, 0, .32, 1.06)},
  tramos={'acantilado': (2.2, .85, .22, 1.10), 'acantilado_far': (2.2, .85, .22, 1.10)}, tapa=('acantilado',), pie=('pista_arena', 'pista_costado', 'pista_costado_far'),
  viveza=('obst_tronco', 'obst_roca', 'obst_tocon'), suelos=('suelo', 'arena'), camino=(.10, .7)),
 'cerroguido': dict(kit='mundo7/cerroguido2_kit.glb', sale='mundo7/cerroguido2_kit_luz.glb', pista='pista_lajas', img='pista',
  kits={'lenga_roja': (2.5, .9, 1, .28, 1.2), 'lenga_naranja': (2.5, .9, 1, .28, 1.2), 'lenga_amarilla': (2.5, .9, 1, .28, 1.2), 'lenga_seca': (.8, .7, 1, .15, 1.08),
        'calafate': MATA, 'coiron': (.4, .75, 1, 0, 1.18), 'stegouros': (1, .85, 0, .25, 1.15), 'pista_deco': (.35, .8, 0, 0, 1.12),
        'roca_bloque': ROCA, 'roca_bolas': ROCA, 'roca_lajas': LAJA, 'roca_tronco': LAJA, 'roca_cola': LAJA,
        'cerro_guido': CERRO, 'loma_1': CERRO, 'torres': (22, .8, 0, .3, 1.03)},
  tramos={'gradas': (2.2, .85, .22, 1.10)}, tapa=('gradas',), pie=('pista_lajas', 'pista_costado', 'pista_costado_far'),
  suelos=('suelo',), camino=(.25, 1.9))}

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
        A, a = s._ac(i); m = {5123: 65535, 5121: 255, 5126: 0}[A['componentType']]; a[:, :3] = np.clip(c, 0, 1) * m + .5 if m else np.clip(c, 0, 1)
    def malla(s, nombre):
        """puntos y normales en metros (aplica la escala del nodo), triángulos y accesor de color"""
        nd = next(x for x in s.j['nodes'] if x.get('name') == nombre); p = s.j['meshes'][nd['mesh']]['primitives'][0]; a = p['attributes']
        assert 'rotation' not in nd and 'matrix' not in nd
        P = s.lee(a['POSITION']) * nd.get('scale', [1, 1, 1]) + nd.get('translation', [0, 0, 0]); N = s.lee(a['NORMAL'])
        N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
        return P, N, s.lee(p['indices']).astype(int).reshape(-1, 3), a['COLOR_0'], (s.lee(a['TEXCOORD_0']) if 'TEXCOORD_0' in a else None)
    def imagen(s, nombre, f):
        """cambia una textura sin tocar su tamaño"""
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

TL = 24                                                            # largo del tramo que se repite
def vecinos(P, I): return np.concatenate([P + [0, 0, k] for k in (-TL, 0, TL)]), np.concatenate([I + len(P) * k for k in range(3)])
def une_tramo(P, x):
    """como une(), y además el borde de un tramo vale lo mismo que el comienzo del siguiente"""
    Q = P.copy(); Q[np.abs(Q[:, 2] - TL / 2) < .01, 2] = -TL / 2; return une(Q, x)
def relieve(a, k, s=1):
    """la luminosidad fina se lee como altura y se ilumina desde el sol: grietas hundidas y bordes con luz"""
    l = a @ LUM; f = ndimage.gaussian_filter(l, .6, mode='wrap') - ndimage.gaussian_filter(l, 7, mode='wrap')
    d = np.roll(f, (s, s), (0, 1)) - np.roll(f, (-s, -s), (0, 1)); return np.clip(1 + k * f * 1.6 + k * d, .45, 1.35)[..., None]
def contraste(a, k): m = ndimage.gaussian_filter(a, (60, 60, 0), mode='wrap'); return a + (a - m) * k
def verde(a): return np.clip((a[..., 1] - a[..., 0]) / .05 + .5, 0, 1)[..., None]

def sombra_piedras(g, pista):
    """sombra de las piedras del borde sobre el camino, en los puntos de su textura (que es una proyección desde arriba)"""
    PP, _, PI, _, UV = g.malla(pista); A = np.c_[UV, np.ones(len(UV))]; MX = np.linalg.lstsq(A, PP[:, [0, 2]], rcond=None)[0]
    assert np.abs(A @ MX - PP[:, [0, 2]]).max() < .05, 'la textura del camino ya no es una proyección desde arriba'
    DP, _, DI, _, _ = g.malla('pista_deco'); TD = arbol(*vecinos(DP, DI), 0); SUELO = arbol(PP, PI, 0)
    cerca_de = np.zeros((128, 192), bool); m = np.abs(DP[:, 0]) < 8.5
    cerca_de[np.clip(((DP[m, 0] + 8) * 8).astype(int), 0, 127), np.clip(((DP[m, 2] + 12) * 8).astype(int), 0, 191)] = 1; cerca_de = ndimage.binary_dilation(cerca_de, iterations=5)
    def f(h, w):
        r = np.random.default_rng(5); W, Hh = w // 2, h // 2; s = np.zeros((Hh, W)); J = [Vector(d).normalized() for d in SOL + r.normal(0, .13, (7, 3))]
        cerca = [Vector(d) for d in hemisferio(9)[:, [0, 2, 1]]]
        for y in range(Hh):
            for x in range(W):
                q = np.array([(x + .5) / W, (y + .5) / Hh, 1]) @ MX
                if cerca_de[min(127, max(0, int((q[0] + 8) * 8))), min(191, max(0, int((q[1] + 12) * 8)))]:
                    a = SUELO.ray_cast(Vector((q[0], 9, q[1])), Vector((0, -1, 0)))[0]; o = Vector((q[0], (a.y if a else 0) + .012, q[1]))
                    s[y, x] = .6 * sum(TD.ray_cast(o, d, 1.2)[0] is not None for d in J) / len(J) + .5 * sum(TD.ray_cast(o, d, .3)[0] is not None for d in cerca) / len(cerca)
        return ndimage.gaussian_filter(ndimage.zoom(s, 2, order=1), 1.1, mode='nearest')
    return f

def mundo(n):
    M = MUNDOS[n]; g = Glb(os.path.join(F, M['kit'])); hay = {x.get('name') for x in g.j['nodes']}
    for m, (alc, fz, suelo, fs, vv) in M['kits'].items():
        if m not in hay: print(n, m, 'NO ESTÁ en el kit: se salta'); continue
        P, N, I, ac, _ = g.malla(m); T = arbol(P, I, suelo); ao = une(P, cielo(T, P, N, alc)); a0 = np.percentile(ao, 92); ao = np.clip(ao / a0, 0, 1)
        luz = 1 - fz * (1 - ao)
        if fs: luz *= 1 - fs * une(P, sol(T, P, N, alc))
        c = g.lee(ac)[:, :3]
        for k, v in M.get('tinte', {}).items():
            if m.startswith(k): c = c * v
        g.color(ac, viveza(sombrea(c, luz), vv) * (1.06 if fz > .7 else 1.0)); print(n, m, 'luz media %.2f' % luz.mean())
    # paredes que se repiten: sombra con los tramos vecinos puestos. Los del fondo (_far) se miden contra la pared completa
    for m, (alc, fz, fs, vv) in M.get('tramos', {}).items():
        P, N, I, ac, _ = g.malla(m); T = arbol(*vecinos(P, I), 0); ao = une_tramo(P, cielo(T, P, N, alc)); ao = np.clip(ao / np.percentile(ao, 88), 0, 1)
        luz = (1 - fz * (1 - ao)) * (1 - fs * une_tramo(P, sol(T, P, N, alc))); g.color(ac, viveza(sombrea(g.lee(ac)[:, :3], luz), vv) * 1.06); print(n, m, 'luz media %.2f' % luz.mean())
    # el suelo se oscurece al pie de esas paredes
    if M.get('tapa'):
        W = [g.malla(m) for m in M['tapa']]; P = np.concatenate([w[0] for w in W]); I = np.concatenate([w[2] + k for w, k in zip(W, np.cumsum([0] + [len(w[0]) for w in W]))]); T = arbol(*vecinos(P, I), 0)
        for m in M['pie']:
            P, N, I, ac, _ = g.malla(m); luz = np.clip(.45 + .55 * une_tramo(P, cielo(T, P, N, 2.6)) / .98, 0, 1); g.color(ac, sombrea(g.lee(ac)[:, :3], luz)); print(n, m, 'al pie %.2f' % luz.min())
    for m in M.get('viveza', ()):
        if m in hay: ac = g.malla(m)[3]; g.color(ac, viveza(g.lee(ac)[:, :3], 1.18))
    # camino: sombra de las piedras del borde + relieve de las grietas. El pasto lleva el mismo tono en el camino y en los lados, para que calcen
    kc, kr = M['camino']; tierra = np.array(M.get('tierra', (1, 1, 1))); pasto = np.array(M.get('pasto', (1, 1, 1)))
    def pinta(a): v = verde(a); return viveza(np.clip(contraste(a, kc) * relieve(a, kr) * (pasto * v + tierra * (1 - v)), 0, 1), 1.10)
    sp = sombra_piedras(g, M['pista'])
    g.imagen(M['img'], lambda a: sombrea(pinta(a), 1 - .85 * np.clip(sp(*a.shape[:2]), 0, 1)))
    for i in M['suelos']: g.imagen(i, pinta)
    imgs = {x.get('name') for x in g.j['images']}
    if 'roca_t' in imgs: g.imagen('roca_t', lambda a: contraste(a, .15) * relieve(a, .8))
    if 'follaje' in imgs: g.imagen('follaje', lambda a: contraste(a, .55) * .97)
    g.guarda(os.path.join(F, M['sale']))

def obstaculos():
    """o<mundo>_<tipo>; lo que brilla (o<mundo>_<tipo>_g: lava de Hornitos, cristales de Loma Koken) alumbra la piedra que tiene al lado"""
    O = os.path.join(F, 'obstaculos'); g = Glb(os.path.join(O, 'obstaculos_kit.glb')); luces = {'o0_log': (1.0, .27, .035), 'o0_boulder': (1.0, .27, .035), 'o0_stump': (1.0, .27, .035), 'o0_vine': (1.0, .27, .035), 'o3_vine': (.10, .62, 1.0)}
    for m in ['o%d_%s' % (p, k) for p in range(5) for k in ('log', 'boulder', 'stump', 'vine', 'fosil')]:
        P, N, I, ac, _ = g.malla(m); T = arbol(P, I, 1); ao = une(P, cielo(T, P, N, .9)); ao = np.clip(ao / np.percentile(ao, 92), 0, 1)
        c = viveza(sombrea(g.lee(ac)[:, :3], 1 - .9 * (1 - ao)), 1.15)
        if m in luces:
            Q, _, J, _, _ = g.malla(m + '_g'); Q = Q[J]; ar = np.linalg.norm(np.cross(Q[:, 1] - Q[:, 0], Q[:, 2] - Q[:, 0]), axis=1) / 2; Q = Q.mean(1); s = np.zeros(len(P))
            for q, a in zip(Q, ar): s += a / (((P - q) ** 2).sum(1) + .012)
            s = une(P, s); s = np.clip(s / np.percentile(s, 97), 0, 1) ** 1.5; c = np.clip(c * (1.25 if m[1] == '0' else 1.12), 0, 1) + s[:, None] * np.array(luces[m]) * .17
        else: c = c * 1.12
        g.color(ac, c); print(m, 'ok')
    g.guarda(os.path.join(O, 'obstaculos_kit_luz.glb'))

if __name__ == '__main__':
    for n in sys.argv[1:] or [*MUNDOS, 'obstaculos']: obstaculos() if n == 'obstaculos' else mundo(n)
