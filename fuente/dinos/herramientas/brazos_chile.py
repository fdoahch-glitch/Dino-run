"""Rehace los pesos de los brazos del Chilesaurio (26-dic). Al levantar las manos la panza se iba con el brazo y la malla se doblaba:
rig.mjs reparte por cercanía al hueso y la panza queda pegada al codo. Aquí se mide la distancia SOBRE la piel desde la mano: solo la piel
del brazo sigue al brazo, el hombro se reparte de a poco y el resto pasa al tronco. No cambia forma, textura ni animaciones.
Uso: python3 brazos_chile.py n_chile.glb salida.glb   (numpy, scipy). Aplicarlo una sola vez sobre lo que entrega opt.mjs."""
import json, struct, sys
import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra

b = bytearray(open(sys.argv[1], 'rb').read()); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); ini = 28 + n
CT = {5120: 'i1', 5121: 'u1', 5122: 'i2', 5123: 'u2', 5125: 'u4', 5126: 'f4'}; NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
def ver(i):   # vista editable del dato dentro del archivo
    a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; d = np.dtype('<' + CT[a['componentType']]); c = NC[a['type']]
    return np.ndarray((a['count'], c), d, b, ini + v.get('byteOffset', 0) + a.get('byteOffset', 0), (v.get('byteStride', d.itemsize * c), d.itemsize)), a
def num(i):
    r, a = ver(i); return r.astype(float) / (np.iinfo(r.dtype).max if a.get('normalized') else 1)
sk = j['skins'][0]; N = [j['nodes'][i]['name'] for i in sk['joints']]; K = {k: i for i, k in enumerate(N)}
pr = j['meshes'][0]['primitives'][0]; A = pr['attributes']; P = num(A['POSITION']); I = ver(pr['indices'])[0].reshape(-1, 3).astype(int)
hu = {k: np.linalg.inv(m.reshape(4, 4).T)[:3, 3] for k, m in zip(N, num(sk['inverseBindMatrices']))}
vJ, _ = ver(A['JOINTS_0']); vW, aW = ver(A['WEIGHTS_0'])
W = np.zeros((len(P), len(N))); np.add.at(W, (np.arange(len(P))[:, None], vJ.astype(int)), num(A['WEIGHTS_0'])); W /= W.sum(1, keepdims=True); W0 = W.copy()
_, uno = np.unique(np.round(P, 6), axis=0, return_inverse=True); uno = uno.ravel(); m = uno.max() + 1   # vértices repetidos por las costuras de la textura
E = np.unique(np.sort(np.vstack([uno[I[:, [0, 1]]], uno[I[:, [1, 2]]], uno[I[:, [2, 0]]]]), 1), axis=0); E = E[E[:, 0] != E[:, 1]]
Q = np.zeros((m, 3)); Q[uno] = P; L = np.linalg.norm(Q[E[:, 0]] - Q[E[:, 1]], axis=1); G = coo_matrix((L, (E[:, 0], E[:, 1])), shape=(m, m)).tocsr()
V = coo_matrix((np.ones(len(E)), (E[:, 0], E[:, 1])), shape=(m, m)).tocsr(); V = V + V.T; gr = np.asarray(V.sum(1)).ravel()
sm = lambda a, c, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (c - a), 0, 1))
for l in 'LR':
    H = [K[f'{l}_Arm{i}'] for i in (1, 2, 3)]; ho, co, mu = (hu[f'{l}_Arm{i}'] for i in (1, 2, 3)); s = np.sign(ho[0])
    punta = np.argmin(np.where(np.sign(Q[:, 0]) == s, np.linalg.norm(Q - (mu + (mu - co) * .4), axis=1), 9))
    D = dijkstra(G, directed=False, indices=punta); u = ho - co; largo = np.linalg.norm(u); al = (Q - co) @ u / largo / largo   # 0 en el codo, 1 en el hombro
    codo = np.median(D[(np.abs(al) < .12) & (np.linalg.norm(Q - co, axis=1) < .075) & (np.sign(Q[:, 0]) == s)])
    eje = np.linalg.norm(Q - (co + np.clip(al, 0, 1.0)[:, None] * u), axis=1)
    f = (1 - sm(codo + largo * .45, codo + largo * 1.35, D)) * (1 - sm(.075, .13, eje) * sm(-.1, .15, al)) * (np.sign(Q[:, 0]) == s)
    f = np.where(D < codo, 1, f)
    for _ in range(14): f = np.where(D < codo + largo * .2, f, .5 * f + .5 * (V @ f) / np.maximum(gr, 1))
    F = f[uno]; br = W0[:, H]; t = br.sum(1); seg = np.zeros_like(br); ok = t > 1e-4; seg[ok] = br[ok] / t[ok, None]; seg[~ok] = [1, 0, 0]
    W[:, H] = seg * F[:, None]; print(l, 'codo a', round(codo, 3), 'brazo antes', int((t > .3).sum()), 'ahora', int((F > .3).sum()))
br = [K[f'{l}_Arm{i}'] for l in 'LR' for i in (1, 2, 3)]; cu = [i for i in range(len(N)) if i not in br]
to = ['Hips', 'Spine1', 'Chest', 'Neck1']; z = np.array([hu[k][2] for k in to]); tr = np.zeros((len(P), len(N)))
for i, k in enumerate(to): tr[:, K[k]] = np.interp(P[:, 2], z, np.eye(4)[i])
C = W0.copy(); C[:, br] = 0; t = C.sum(1, keepdims=True); C = C + tr * np.clip(W0[:, br].sum(1, keepdims=True), 0, 1); C /= np.maximum(C.sum(1, keepdims=True), 1e-9)
W[:, cu] = C[:, cu] * np.clip(1 - W[:, br].sum(1, keepdims=True), 0, 1)
o = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, o, 1); w /= w.sum(1, keepdims=True)
if vW.dtype.kind == 'u':
    mx = np.iinfo(vW.dtype).max; w = np.floor(w * mx + .5).astype(int); w[:, 0] += mx - w.sum(1)
q = (np.abs(W - W0).sum(1) > .01); vJ[q] = np.where(w[q] > 0, o[q], 0); vW[q] = w[q]
open(sys.argv[2], 'wb').write(b); print('vértices cambiados', int(q.sum()), 'de', len(P))
