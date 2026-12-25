# Pasa las monturas al juego: monturas_kit.glb = una malla de montura por dino (con los huesos de ESE dino), sus riendas en dos
# posiciones (corriendo y saludando), y en asset.extras la pose de Alan sentado. El juego une todo con los GLB que ya trae (monturas.js).
# Uso: python3 exportar.py        (escribe ../monturas_kit.glb)
import os, sys, json, struct, io
import numpy as np
AQUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, AQUI)
import bpy, montar, textura
from PIL import Image
RAIZ = montar.RAIZ
CLAVE = dict(chile='tripo', stego='stego', arackar='meshy', ata='atacamatitan', gonk='gonkoken')
C = np.array([[1, 0, 0, 0], [0, 0, 1, 0], [0, -1, 0, 0], [0, 0, 0, 1.]])  # Blender (Z arriba) -> glTF (Y arriba)
Ci = np.linalg.inv(C)
class Glb:
    def __init__(s, ruta):
        b = open(ruta, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; s.j = json.loads(b[20:20 + n]); s.b = b[28 + n:]
    def acc(s, i):
        a = s.j['accessors'][i]; v = s.j['bufferViews'][a['bufferView']]; t = {5121: 'u1', 5122: '<i2', 5123: '<u2', 5125: '<u4', 5126: '<f4', 5120: 'i1'}[a['componentType']]
        c = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}[a['type']]; e = np.dtype(t).itemsize * c; paso = v.get('byteStride', e); o = v.get('byteOffset', 0) + a.get('byteOffset', 0)
        r = np.stack([np.frombuffer(s.b, t, c, o + k * paso) for k in range(a['count'])]).astype(np.float64)
        return np.maximum(r / {5122: 32767, 5120: 127, 5121: 255, 5123: 65535}[a['componentType']], -1) if a.get('normalized') else r
    def local(s, i):
        n = s.j['nodes'][i]
        if 'matrix' in n: return np.array(n['matrix']).reshape(4, 4).T
        x, y, z, w = n.get('rotation', (0, 0, 0, 1)); q = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
        m = np.eye(4); m[:3, :3] = q * np.array(n.get('scale', (1, 1, 1))); m[:3, 3] = n.get('translation', (0, 0, 0)); return m
    def prepara(s, malla, E=None):
        """huesos, matriz de reposo de cada uno y Q: de la posición guardada en el archivo a la del mundo en reposo
        (E: dónde quedó sentado Alan; se quita, porque su reposo es sin sentar)"""
        sk = s.j['skins'][0]; s.jt = sk['joints']; s.nom = [s.j['nodes'][k]['name'] for k in s.jt]; ibm = s.acc(sk['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1)
        p = s.acc(s.j['meshes'][0]['primitives'][0]['attributes']['POSITION']); mw = E.inverted() @ malla.matrix_world if E else malla.matrix_world; v = np.array([mw @ q.co for q in malla.data.vertices]); assert len(p) == len(v), (len(p), len(v))
        A = np.c_[p, np.ones(len(p))]; W = np.c_[v, np.ones(len(v))] @ C.T; X, *_ = np.linalg.lstsq(A, W, rcond=None); s.Q = X.T; s.error = float(np.abs(A @ X - W).max())
        s.G0 = [s.Q @ np.linalg.inv(m) for m in ibm]; s.padre = {h: i for i, n in enumerate(s.j['nodes']) for h in n.get('children', [])}
def trs(m):
    e = np.linalg.norm(m[:3, :3], axis=0); q = montar.Matrix((m[:3, :3] / e).tolist()).to_quaternion(); return [round(float(x), 6) for x in m[:3, 3]], [round(x, 6) for x in (q.x, q.y, q.z, q.w)], float(e.mean())
def pose(r, A):
    """rotación y posición local de cada hueso de Alan, en los ejes del GLB"""
    D = r['al'].D; G = {k: C @ np.array(D[b.name]) @ Ci @ A.G0[i] for i, k in enumerate(A.jt) for b in [r['aA'].data.bones[A.nom[i]]]}; o = {}
    for i, k in enumerate(A.jt):
        p = A.padre.get(k); base = np.eye(4); cad = []
        while p is not None and p not in G: cad.append(p); p = A.padre.get(p)
        if p is not None: base = G[p]
        for x in reversed(cad): base = base @ A.local(x)
        t, q, e = trs(np.linalg.inv(base) @ G[k]); o[A.nom[i]] = q + t
    return o
def malla(r, D, f0, f1):
    """vértices partidos por normal y UV, en el mismo espacio que la malla del dino"""
    me = r['tack'].data; mt = np.array(r['tack'].matrix_world); vg = {g.index: D.nom.index(g.name) for g in r['tack'].vertex_groups}; uv = me.uv_layers[0].data; cn = me.corner_normals
    Qi = np.linalg.inv(D.Q); P, N, U, J, W, I, vis = [], [], [], [], [], [], {}
    pos = np.array([v.co for v in me.vertices]); pos = (np.c_[pos, np.ones(len(pos))] @ mt.T @ C.T @ Qi.T)[:, :3]
    for p in list(me.polygons)[f0:f1]:
        ks = []
        for li in p.loop_indices:
            v = me.loops[li].vertex_index; n = C[:3, :3] @ np.array(cn[li].vector); q = np.round(n * 127).astype(int); u = tuple(round(x, 5) for x in uv[li].uv); k = (v, *q, *u)
            if k not in vis:
                vis[k] = len(P); P.append(pos[v]); N.append(q); U.append((u[0], 1 - u[1])); g = sorted(((x.weight, vg[x.group]) for x in me.vertices[v].groups), reverse=True)[:4]; g += [(0, 0)] * (4 - len(g))
                w = [round(x[0] * 255) for x in g]; w[0] += 255 - sum(w); W.append(w); J.append([x[1] for x in g])
            ks.append(vis[k])
        for a in range(1, len(ks) - 1):
            t = (ks[0], ks[a], ks[a + 1])
            if len(set(t)) == 3 and np.linalg.norm(np.cross(P[t[1]] - P[t[0]], P[t[2]] - P[t[0]])) > 1e-9: I += t
    return np.array(P, '<f4'), np.c_[np.array(N, 'i1'), np.zeros(len(N), 'i1')], np.array(U, '<f4'), np.array(J, 'u1'), np.array(W, 'u1'), np.array(I, '<u2')
def main():
    BIN = bytearray(); V, ACC, ME, NO = [], [], [], []; info = {}
    def vista(b, paso=None, tg=None):
        while len(BIN) % 4: BIN.append(0)
        V.append({k: v for k, v in dict(buffer=0, byteOffset=len(BIN), byteLength=len(b), byteStride=paso, target=tg).items() if v is not None}); BIN.extend(b); return len(V) - 1
    def acc(a, tipo, ct, norm=False, idx=False):
        d = dict(bufferView=vista(a.tobytes(), None if idx else a.shape[1] * a.itemsize, 34963 if idx else 34962), componentType=ct, count=len(a), type=tipo)
        if norm: d['normalized'] = True
        if tipo == 'VEC3' and ct == 5126: d['min'] = [float(x) for x in a.min(0)]; d['max'] = [float(x) for x in a.max(0)]
        ACC.append(d); return len(ACC) - 1
    def pon(nombre, m):
        P, N, U, J, W, I = m
        at = dict(POSITION=acc(P, 'VEC3', 5126), NORMAL=acc(N[:, :4], 'VEC3', 5120, True), TEXCOORD_0=acc(U, 'VEC2', 5126), JOINTS_0=acc(J, 'VEC4', 5121), WEIGHTS_0=acc(W, 'VEC4', 5121, True))
        ME.append(dict(name=nombre, primitives=[dict(attributes=at, indices=acc(I, 'SCALAR', 5123, idx=True), material=0)])); NO.append(dict(mesh=len(ME) - 1, name=nombre)); return len(I) // 3
    for d, k in CLAVE.items():
        r = montar.montar(d); D = Glb(f'{RAIZ}/dinos/n_{d}.glb'); D.prepara(r['dM']); A = Glb(f'{RAIZ}/heroes/alan.glb'); A.prepara(r['aM'], r['E'])
        nf = len(r['tack'].data.polygons); c = r['corte'][1]; t = pon(k, malla(r, D, 0, c)), pon(k + '_r', malla(r, D, c, nf))
        rel = np.linalg.inv(D.G0[D.nom.index(r['hueso'])]) @ C @ np.array(r['E']) @ Ci; tt, q, e = trs(rel); base = pose(r, A)
        P = np.concatenate([np.array([o.matrix_world @ v.co for v in o.data.vertices]) for o in (r['dM'],)]); alto = float((r['E'] @ montar.V((0, 0, .983 - 0))).z - P[:, 2].min()); err = D.error, A.error
        s = montar.montar(d, saludo=True); D.prepara(s['dM']); pon(k + '_s', malla(s, D, s['corte'][1], len(s['tack'].data.polygons))); sal = pose(s, A)
        a = montar.montar(d, inclina=108); aga = pose(a, A); dif = lambda o: {n: v[:4] for n, v in o.items() if max(abs(x - y) for x, y in zip(v[:4], base[n][:4])) > 1e-4}
        info[k] = dict(hueso=r['hueso'], t=tt, q=q, e=round(e, 6), alto=round(alto, 4), escala=montar.MEDIDAS[d]['S'], pose=base, saludo=dif(sal), agacha=dif(aga)); print('EXPORTA', d, 'triángulos', t, 'error', err, 'alto', round(alto, 3))
    c, o = '/tmp/mk_c.png', '/tmp/mk_o.png'; textura.crear(c, o); im = []
    b = io.BytesIO(); Image.open(c).save(b, 'WEBP', quality=90, method=6); im.append(b.getvalue()); b = io.BytesIO(); Image.open(o).resize((128, 4), Image.NEAREST).save(b, 'WEBP', lossless=True); im.append(b.getvalue())
    imgs = [dict(bufferView=vista(x), mimeType='image/webp') for x in im]
    while len(BIN) % 4: BIN.append(0)
    J = dict(asset=dict(version='2.0', generator='dino-run montura3d', extras=info), extensionsUsed=['EXT_texture_webp', 'KHR_mesh_quantization'], extensionsRequired=['EXT_texture_webp', 'KHR_mesh_quantization'], scene=0, scenes=[dict(nodes=list(range(len(NO))))], nodes=NO, meshes=ME, accessors=ACC, bufferViews=V, images=imgs,
             textures=[dict(extensions=dict(EXT_texture_webp=dict(source=i)), sampler=0) for i in range(2)], samplers=[dict(magFilter=9729, minFilter=9987, wrapS=33071, wrapT=10497)],
             materials=[dict(name='montura', doubleSided=True, pbrMetallicRoughness=dict(baseColorTexture=dict(index=0), metallicRoughnessTexture=dict(index=1)))], buffers=[dict(byteLength=len(BIN))])
    j = json.dumps(J, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
    sal = f'{RAIZ}/dinos/monturas_kit.glb'; open(sal, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(BIN)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(BIN), b'BIN\0') + BIN); print(sal, os.path.getsize(sal))
main()
