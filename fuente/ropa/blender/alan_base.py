"""Lee el GLB de Alan (numpy, sin Blender) y separa su malla en regiones: piel, casco, torso, mochila, tirantes, cinturón, pantalón y zapatos.
El Alan que corre y el del inicio comparten la misma malla, así que una sola separación sirve para los dos."""
import colorsys, io, json, struct
import numpy as np
from PIL import Image
CT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}; NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
class GLB:
    def __init__(s, f):
        b = open(f, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; s.j = json.loads(b[20:20 + n]); s.b = b[28 + n:]
    def acc(s, i):
        a = s.j['accessors'][i]; v = s.j['bufferViews'][a['bufferView']]; t = CT[a['componentType']]; c = NC[a['type']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); st = v.get('byteStride')
        r = np.stack([np.frombuffer(s.b, t, c, o + k * st) for k in range(a['count'])]) if st and st != np.dtype(t).itemsize * c else np.frombuffer(s.b, t, a['count'] * c, o).reshape(-1, c)
        return r / np.iinfo(t).max if a.get('normalized') else r
    def img(s, i):
        v = s.j['bufferViews'][s.j['images'][i]['bufferView']]; o = v.get('byteOffset', 0); return Image.open(io.BytesIO(s.b[o:o + v['byteLength']]))
REG = ['piel', 'casco', 'torso', 'mochila', 'tirantes', 'cinturon', 'pantalon', 'zapato', 'correa', 'colgante']
def lee(ruta):
    g = GLB(ruta); p = g.j['meshes'][0]['primitives'][0]; a = p['attributes']; d = {}
    P = d['P'] = g.acc(a['POSITION']).astype(float); UV = g.acc(a['TEXCOORD_0']); d['J'] = g.acc(a['JOINTS_0']).astype(int); d['W'] = g.acc(a['WEIGHTS_0']).astype(float); F = d['F'] = g.acc(p['indices']).reshape(-1, 3).astype(int)
    t = g.j['textures'][g.j['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']]; im = np.array(g.img(t.get('source', t.get('extensions', {}).get('EXT_texture_webp', {}).get('source'))).convert('RGB')); H = im.shape[0]
    d['huesos'] = [g.j['nodes'][n]['name'] for n in g.j['skins'][0]['joints']]
    def tex(uv): q = (np.clip(uv % 1, 0, .9999) * H).astype(int); return im[q[..., 1], q[..., 0]]
    B = [(1 / 3,) * 3, (.6, .2, .2), (.2, .6, .2), (.2, .2, .6)]; d['COL'] = np.median(np.stack([tex(sum(UV[F[:, i]] * b[i] for i in range(3))) for b in B]), 0)
    d['L'] = _regiones(d); return d
def _regiones(d):
    P, F = d['P'], d['F']; C = P[F].mean(1); x, y, z = C.T; ax = abs(x); h = np.array([colorsys.rgb_to_hsv(*(c / 255)) for c in d['COL']]); H = h[:, 0] * 360; S = h[:, 1]; V = h[:, 2]
    br = np.array([any(k in n for k in ('arm', 'Elbow', 'Hand', 'Index', 'Mid', 'Ring', 'Pinky', 'Thumb')) for n in d['huesos']]); wb = (d['W'] * br[d['J']]).sum(1)[F].mean(1)
    L = np.zeros(len(F), int); cab = y > .655; pl = y - (.814 + (z + .015) * .495)      # pl: altura sobre el plano inclinado del casco
    tan = (H > 32) & (H < 60) & (V > .3); marron = (V < .62) & (S > .35) & ((H < 24) | (H > 340)); ojos = (ax < .075) & (z > .045) & (y < .835)
    flequillo = (z > .03) & (z < .116) & (y < .886) & ~tan & (ax < .118)
    L[cab & ~ojos & ~flequillo & ((tan & (pl > -.075)) | (pl > .012) | ((V < .42) & (S < .35) & (pl > 0)) | (marron & (z > .098) & (pl > -.055) & (y > .838) & ((z > .112) | (ax > .06))) | (marron & (ax > .122) & (y > .835)))] = 1
    t = (L == 0) & (y < .69) & (y > .40) & (ax < .172) & ((wb < .5) | (ax < .172)); piel = (H < 30) & (V > .6) & (S < .62); rojo = (V < .5) & ((H < 22) | (H > 345)) & (S > .3)
    L[t & ~((y > .60) & piel)] = 2
    L[(L == 2) & (z < -.052) & (ax < .1) & ((H < 48) | (z < -.085))] = 3
    L[(L == 2) & rojo & (y > .475)] = 4; L[(z < -.05) & rojo & (y > .33) & (y < .66) & (ax < .115)] = 4
    L[(L == 2) & (y < .476) & (y > .435) & rojo] = 5
    L[(L == 0) & (y <= .45) & (y > .085) & (ax < .13)] = 6
    L[(L == 2) & (y < .448) & ~((H < 52) & (V > .33))] = 6
    L[(L == 2) & (y < .430) & ~((H > 28) & (H < 54) & (V > .36) & (z > -.03) & (ax > .035))] = 6; L[(z < -.082) & (y < .46) & (y > .28) & (L != 3)] = 4
    L[(L == 0) & (y > .828) & ((z > .1165) | ((x / .124) ** 2 + ((z + .015) / .124) ** 2 > 1) | ((V < .45) & (S < .38) & (y > .845)))] = 1; L[(L == 6) & (z < -.045) & (y > .30) & rojo] = 4
    L[(L == 0) & (y <= .085)] = 7; L[(L == 6) & (y < .105) & (((H < 34) & (V < .55)) | (z > .05))] = 7
    # islas sueltas de menos de 400 caras que quedan pegadas al casco: también son casco
    _, inv = np.unique(np.round(P, 5), axis=0, return_inverse=True); G = inv.ravel()[F]
    def islas(k, tope):
        pad = np.arange(len(P))
        for _ in range(400):
            m = pad[G[k]].min(1); n = pad.copy()
            for i in range(3): np.minimum.at(n, G[k][:, i], m)
            n = n[n]
            if (n == pad).all(): break
            pad = n
        _, ii, cnt = np.unique(pad[G[k][:, 0]], return_inverse=True, return_counts=True); return k[cnt[ii] < tope]
    q = islas(np.where((L == 0) & (y > .66))[0], 400); L[q[y[q] > .8]] = 1; q = islas(np.where(L == 6)[0], 200); L[q[z[q] < -.03]] = 4
    q = islas(np.where(L == 2)[0], 200); L[q[z[q] < -.03]] = 9; L[(L == 4) & (z < -.045) & (y < .475)] = 9
    # correa del casco que baja por las mejillas: se agranda un anillo para no dejar bordes oscuros
    q = (L == 0) & (y > .655) & (y < .762) & (z > -.035) & (z < .075) & (ax > .02) & ~((H < 34) & (V > .60) & (S < .64)) & ~((y > .765) & (ax < .085)) & ~((y > .742) & (z < .0)); vq = np.zeros(len(P), bool); vq[F[q]] = True; L[(L == 0) & vq[F].any(1) & (y > .655) & (y < .765)] = 8
    return L
# ---------- secciones suavizadas del cuerpo: de aquí salen las prendas ----------
def torso(d, y, dy=.013):
    """radio del torso a la altura y según el ángulo (0 = al frente); la espalda tapada por la mochila se completa por simetría"""
    v = np.unique(d['F'][(d['L'] == 2) | (d['L'] == 5) | ((d['L'] == 6) & (d['P'][d['F']].mean(1)[:, 1] > .36))]); p = d['P'][v]; k = (abs(p[:, 1] - y) < dy) & (abs(p[:, 0]) < .107) & (p[:, 2] > -.07); p = p[k]
    return _ajusta(np.arctan2(p[:, 0], p[:, 2] + .012), np.hypot(p[:, 0], p[:, 2] + .012), 4, True)
def brazo(d, x, dx=.012):
    p = d['P'][np.unique(d['F'][(d['L'] == 0) | (d['L'] == 2)])]; p = p[(abs(abs(p[:, 0]) - x) < dx) & (p[:, 1] > .55) & (p[:, 1] < .69)]
    return _ajusta(np.arctan2(p[:, 2] + .002, p[:, 1] - .622), np.hypot(p[:, 2] + .002, p[:, 1] - .622), 3)
def pierna(d, y, dy=.012):
    p = d['P'][np.unique(d['F'][(d['L'] == 6)])]; cx = np.interp(y, [.08, .24, .4], [.068, .057, .055]); cz = np.interp(y, [.08, .24, .4], [-.004, -.02, -.012]); p = p[(abs(p[:, 1] - y) < dy) & (abs(p[:, 0]) > .006)]
    a = np.arctan2(abs(p[:, 0]) - cx, p[:, 2] - cz); return _ajusta(a, np.hypot(abs(p[:, 0]) - cx, p[:, 2] - cz), 4), cx, cz
def pie(d, z, dz=.01):
    p = d['P'][np.unique(d['F'][(d['L'] == 7)])]; p = p[(abs(p[:, 2] - z) < dz)]; q = abs(p[:, 0]); cx = (q.min() + q.max()) / 2; hi = p[:, 1].max(); cy = min(hi * .5, .04)
    return _ajusta(np.arctan2(q - cx, p[:, 1] - cy), np.hypot(q - cx, p[:, 1] - cy), 5), cx, cy
def _ajusta(a, r, n, sim=False):
    """curva cerrada suave por fuera de los puntos: máximos por ángulo y ajuste de Fourier"""
    N = 40; b = ((a + np.pi) / (2 * np.pi) * N).astype(int) % N; A, Rr = [], []
    for i in range(N):
        q = r[b == i]
        if len(q): A.append(-np.pi + (i + .5) * 2 * np.pi / N); Rr.append(np.percentile(q, 88))
    A, Rr = np.array(A), np.array(Rr); base = lambda t: np.stack([np.cos(k * t) for k in range(n + 1)] + ([] if sim else [np.sin(k * t) for k in range(1, n + 1)]), 1)
    M = base(A); w = np.diag([0.] + [.05 * k * k for k in range(1, n + 1)] * (1 if sim else 2)); c = np.linalg.solve(M.T @ M + w, M.T @ Rr); return lambda t: base(np.atleast_1d(t)) @ c

def parche_correa(d):
    """trozo de piel que reemplaza a la correa del casco cuando no lo lleva: misma forma, alisada, con el color de alrededor. Devuelve P, N, C (lineal), F, J, W"""
    _, ini, inv = np.unique(np.round(d['P'], 5), axis=0, return_index=True, return_inverse=True); G = inv.ravel()[d['F']]; fc = d['L'] == 8; ve = d['L'] == 0; n = len(ini); P = d['P'][ini].copy()
    lin = (d['COL'] / 255.) ** 2.2; ce = d['P'][d['F']].mean(1); piel = ve & (d['COL'][:, 0] > 190) & (d['COL'][:, 2] > 95) & (ce[:, 1] > .6); C = np.zeros((n, 3)); w = np.zeros(n)
    for i in range(3): np.add.at(C, G[piel][:, i], lin[piel]); np.add.at(w, G[piel][:, i], 1)
    dentro = np.zeros(n, bool); dentro[G[fc].ravel()] = True; fijo = np.zeros(n, bool); fijo[G[~fc].ravel()] = True; fijo &= dentro; sabe = (w > 0) & dentro; C[w > 0] /= w[w > 0, None]; med = np.median(lin[piel & (ce[:, 1] > .66) & (ce[:, 1] < .78)], 0); C[dentro & ~sabe] = med
    E = np.concatenate([G[fc][:, [0, 1]], G[fc][:, [1, 2]], G[fc][:, [2, 0]]]); E = np.concatenate([E, E[:, ::-1]])
    def media(A): S = np.zeros_like(A); k = np.zeros(n); np.add.at(S, E[:, 0], A[E[:, 1]]); np.add.at(k, E[:, 0], 1); return S / np.maximum(k, 1)[:, None]
    for _ in range(60): m = media(C); q = dentro & ~sabe; C[q] = m[q]
    for _ in range(25): m = media(P); q = dentro & ~fijo; P[q] = P[q] * .4 + m[q] * .6
    N = np.zeros((n, 3)); T = P[G]; nn = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0])
    for i in range(3): np.add.at(N, G[:, i], nn)
    N /= np.linalg.norm(N, axis=1)[:, None] + 1e-12; v = np.where(dentro)[0]; r = np.zeros(n, int); r[v] = np.arange(len(v)); return P[v], N[v], C[v], r[G[fc]], d['J'][ini[v]], d['W'][ini[v]]
