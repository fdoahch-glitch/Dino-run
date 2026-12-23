"""Paleta de Hornitos 2.0: acerca pasto, tierra y follaje al basalto con lava de los obstáculos.
Lee el kit tal como sale de Blender (hornitos2_kit.glb) y escribe hornitos2_kit_paleta.glb, que es el que usa patch.py.
Solo cambia COLORES (texturas 'pista', 'suelo' y 'follaje', y colores de vértice): mismas formas, tamaños y resolución,
sin costo al jugar. El cielo se entibia aparte, en hornitos2.js (CIELO y BRUMA).
Uso: python3 fuente/mundo5/paleta.py [salida.glb] [fuerza]      (fuerza 1 = la elegida; 0 = colores de Blender)
"""
import io, json, os, struct, sys
import numpy as np
from PIL import Image

D = os.path.dirname(os.path.abspath(__file__))
OLIVA = np.array([.60, .52, .36])      # hacia donde va el verde (pasto seco)
CENIZA = np.array([.86, .80, .88])     # tinte de la tierra: gris rojizo
# cuánto se mueve cada cosa: (verde hacia oliva, tierra hacia ceniza)
TEX = {'suelo': (.62, .85), 'pista': (.62, .68), 'follaje': (.25, 0)}
VERT = {'vega': (.62, .68), 'laguna': (.40, 0), 'orilla': (.45, .68), 'pista_deco': (.45, .35),
        'pared_1': (.60, 0), 'pared_2': (.60, 0), 'pared_3': (.60, 0),
        'arbol_1': (.48, 0), 'arbol_2': (.48, 0), 'arbusto': (.48, 0), 'junco': (.35, 0)}
LUM = np.array([.2126, .7152, .0722])

def a_srgb(c): return np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - .055)
def a_lin(c): return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)

def tinte(c, verde, tierra, f):
    """c en sRGB 0..1. El verde se seca y se oscurece apenas; el agua (azul alto) no se toca."""
    r, g, b = c[..., 0], c[..., 1], c[..., 2]
    mv = np.clip((g - np.maximum(r, b)) / np.maximum(g, .02) / .12, 0, 1) * np.clip((g - b) / np.maximum(g, .02) / .3, 0, 1)
    mt = (1 - mv) * np.clip((r - b) / np.maximum(r, .02) / .08, 0, 1)
    lum = (c @ LUM)[..., None]
    c = c + (OLIVA / (OLIVA @ LUM) * lum * .8 - c) * (mv * verde * f)[..., None]
    return np.clip(c * (1 + (CENIZA - 1) * (mt * tierra * f)[..., None]), 0, 1)

def main(salida, f):
    b = open(os.path.join(D, 'hornitos2_kit.glb'), 'rb').read()
    n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); B = bytearray(b[28 + n:])
    vistas = [bytes(B[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']]) for v in j['bufferViews']]
    for im in j['images']:
        if im['name'] in TEX:
            a = np.asarray(Image.open(io.BytesIO(vistas[im['bufferView']])).convert('RGB')) / 255
            out = Image.fromarray((tinte(a, *TEX[im['name']], f) * 255 + .5).astype('uint8'))
            o = io.BytesIO(); out.save(o, 'JPEG', quality=95, subsampling=0); vistas[im['bufferView']] = o.getvalue()
    for m in j['meshes']:
        if m['name'] not in VERT: continue
        for p in m['primitives']:
            A = j['accessors'][p['attributes']['COLOR_0']]; v = A['bufferView']
            assert A['componentType'] == 5123 and A['type'] == 'VEC4' and j['bufferViews'][v].get('byteStride', 8) == 8
            raw = np.frombuffer(vistas[v], '<u2').copy(); i = A.get('byteOffset', 0) // 2
            c = raw[i:i + A['count'] * 4].reshape(-1, 4)
            c[:, :3] = (a_lin(tinte(a_srgb(c[:, :3] / 65535), *VERT[m['name']], f)) * 65535 + .5).astype('<u2')
            raw[i:i + A['count'] * 4] = c.reshape(-1); vistas[v] = raw.tobytes()
    B = bytearray()
    for v, d in zip(j['bufferViews'], vistas):
        B += b'\0' * (-len(B) % 4); v['byteOffset'] = len(B); v['byteLength'] = len(d); B += d
    B += b'\0' * (-len(B) % 4); j['buffers'][0]['byteLength'] = len(B)
    J = json.dumps(j, separators=(',', ':')).encode(); J += b' ' * (-len(J) % 4)
    open(salida, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(J) + len(B)) + struct.pack('<I4s', len(J), b'JSON') + J
                             + struct.pack('<I4s', len(B), b'BIN\0') + B)
    print(salida, len(J) + len(B))

if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else os.path.join(D, 'hornitos2_kit_paleta.glb'), float(sys.argv[2]) if len(sys.argv) > 2 else 1.0)
