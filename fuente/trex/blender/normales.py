"""Repone en trex.glb las normales del modelo original (REXD), sin tocar nada más del archivo.

El 28-dic se halló que el 99 % de las normales de RexCuerpo y RexOjos había quedado en (0,1,0): el T-Rex no
tenía sombras propias y la luz de borde del juego lo pintaba blanco entero. No necesita Blender, solo numpy.

Uso:  python normales.py [trex.glb]          repone las normales
      python normales.py --revisar [trex.glb] solo mide; falla si están malas
"""
import sys, os, json, base64, struct
import numpy as np

AQUI = os.path.dirname(os.path.abspath(__file__))
ORIG = os.path.join(AQUI, '..', '..', 'original', 'Elgrandinorun_pista_HD.html')


def original():
    s = open(ORIG, encoding='utf8').read()
    k = s.index('const REXD=')
    d = json.loads(s[k + len('const REXD='):s.index('};function rexGLB', k) + 1])
    a = lambda c, t, n: np.frombuffer(base64.b64decode(d[c]), t).reshape(-1, n).astype(float)
    return a('p', '<f4', 3), a('u', '<f4', 2), a('n', '<i2', 3) / 32767.


def main():
    args = [a for a in sys.argv[1:] if a != '--revisar']
    ruta = args[0] if args else os.path.join(AQUI, '..', 'trex.glb')
    b = bytearray(open(ruta, 'rb').read())
    n = struct.unpack('<I', b[12:16])[0]
    j = json.loads(b[20:20 + n])

    def acc(i, t, k):
        a = j['accessors'][i]
        v = j['bufferViews'][a['bufferView']]
        assert 'byteStride' not in v
        return np.frombuffer(b, t, a['count'] * k, 28 + n + v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, k)

    malo = False
    P0 = U0 = N0 = None
    for m in j['meshes']:
        if m['name'] not in ('RexCuerpo', 'RexOjos'):
            continue
        p = m['primitives'][0]
        at = p['attributes']
        P, U, N = acc(at['POSITION'], '<f4', 3), acc(at['TEXCOORD_0'], '<f4', 2), acc(at['NORMAL'], '<f4', 3)
        if '--revisar' not in sys.argv:
            if P0 is None:
                P0, U0, N0 = original()
            peor = 0
            for i in range(0, len(P), 500):   # vértice original con la misma posición y el mismo punto de textura
                d = ((P[i:i + 500, None] - P0[None]) ** 2).sum(2) + .01 * ((U[i:i + 500, None] - U0[None]) ** 2).sum(2)
                q = d.argmin(1)
                peor = max(peor, d.min(1).max() ** .5)
                v = N0[q]
                N[i:i + 500] = v / np.linalg.norm(v, axis=1, keepdims=True)
            print(m['name'], 'distancia máxima al original:', round(float(peor), 6))
            assert peor < 1e-3, 'el modelo no coincide con el original'
        t = j['accessors'][p['indices']]['componentType']
        I = acc(p['indices'], {5123: '<u2', 5125: '<u4'}[t], 1).reshape(-1, 3)
        F = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]])
        F /= np.linalg.norm(F, axis=1, keepdims=True) + 1e-12
        bien = float(((F * N[I[:, 0]]).sum(1) > .3).mean())
        print(m['name'], len(P), 'vértices · normales de acuerdo con su cara:', f'{bien:.1%}')
        malo |= bien < .9
    if malo:
        sys.exit('NORMALES MALAS')
    if '--revisar' not in sys.argv:
        open(ruta, 'wb').write(b)


main()
