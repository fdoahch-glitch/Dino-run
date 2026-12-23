# Texturas sin costura con numpy (rápidas: no necesitan Cycles). Las usan kit_toqui3.py y kit_lomakoken3.py.
# Todo se calcula en metros sobre una grilla (X, Y); el ruido se repite cada (px, py) metros, así los tramos calzan entre sí.
import bpy, numpy as np, os
from scipy import ndimage

def C(h): h = h.lstrip('#'); return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)], np.float32)
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def mix(a, b, t):
    t = np.clip(t, 0, 1)[..., None]; return a * (1 - t) + b * t
def grilla(w, h, W, H, x0=0.0, y0=0.0):
    """Centros de los píxeles en metros; la fila 0 es la de arriba (v = 1)."""
    x = x0 + (np.arange(w) + .5) / w * W; y = y0 + (1 - (np.arange(h) + .5) / h) * H; return np.meshgrid(x.astype(np.float32), y.astype(np.float32))
def ruido(X, Y, px, py, celda, seed=0, oct=4, rug=.55):
    """Ruido suave 0..1 que se repite cada px × py metros."""
    out = np.zeros_like(X); amp = 1.0; tot = 0
    for o in range(oct):
        nx = max(1, int(round(px / celda))) * 2 ** o; ny = max(1, int(round(py / celda))) * 2 ** o
        G = np.random.default_rng(seed * 101 + o).random((ny, nx)).astype(np.float32)
        out += amp * ndimage.map_coordinates(G, [(Y / py * ny) % ny, (X / px * nx) % nx], order=3, mode='grid-wrap'); tot += amp; amp *= rug
    return np.clip((out / tot - .5) * 1.6 + .5, 0, 1)
def celdas(X, Y, px, py, pts):
    """Voronoi que se repite: devuelve (distancia al centro, distancia al borde, índice de la celda)."""
    from scipy.spatial import cKDTree
    P = np.concatenate([pts + np.array([i * px, j * py]) for i in (-1, 0, 1) for j in (-1, 0, 1)]); n = len(pts)
    d, k = cKDTree(P).query(np.stack([X.ravel(), Y.ravel()], 1), k=2, workers=-1)
    a, b = P[k[:, 0]], P[k[:, 1]]; q = np.stack([X.ravel(), Y.ravel()], 1); ab = b - a; L = np.linalg.norm(ab, axis=1)
    e = (((a + b) / 2 - q) * ab).sum(1) / L
    s = X.shape; return d[:, 0].reshape(s).astype(np.float32), e.reshape(s).astype(np.float32), (k[:, 0] % n).reshape(s)
def puntos(px, py, celda, seed=0, jit=.9):
    r = np.random.default_rng(seed); nx, ny = int(round(px / celda)), int(round(py / celda)); g = np.stack(np.meshgrid(np.arange(nx), np.arange(ny)), -1).reshape(-1, 2) + .5
    return (g + (r.random(g.shape) - .5) * jit) * np.array([px / nx, py / ny])
def imagen(name, A, out):
    h, w = A.shape[:2]; im = bpy.data.images.new(name, w, h, alpha=False); B = np.ones((h, w, 4), np.float32); B[..., :3] = np.clip(A[::-1], 0, 1); im.pixels.foreach_set(B.ravel()); im.update()
    os.makedirs(out, exist_ok=True); im.filepath_raw = os.path.join(out, name + '.png'); im.file_format = 'PNG'; im.save(); im.pack(); return im

def roca(seed=3, base='#f4eee4', osc='#b3a595', grieta='#7e746c', vetas=True):
    """Detalle de roca casi blanco (el color lo pone el vértice): vetas, picaduras y grietas. 8 × 8 m."""
    X, Y = grilla(512, 512, 8, 8); n1 = ruido(X, Y, 8, 8, 2, seed); n2 = ruido(X, Y, 8, 8, .6, seed + 1); n3 = ruido(X, Y, 8, 8, .12, seed + 2, 2)
    A = np.broadcast_to(C(base), X.shape + (3,)).copy()
    if vetas: A = mix(A, C('#dcd2c6'), ss(-.2, .7, np.sin(Y * np.pi / 4 * 6 + n1 * 7)))
    A = mix(A, C(osc), ss(.5, .8, n2) * .6); A = mix(A, C('#ffffff'), ss(.58, .85, n3) * .5)
    _, e, _ = celdas(X + (n2 - .5) * .5, Y + (n1 - .5) * .5, 8, 8, puntos(8, 8, 1.6, seed)); return mix(A, C(grieta), (1 - ss(0, .045, e)) * ss(.35, .6, n1) * .85)
def follaje(seed=5, hueco='#93a37e'):
    """Detalle de follaje casi blanco: matas con huecos oscuros y puntas claras. 4 × 4 m."""
    X, Y = grilla(512, 512, 4, 4); n = ruido(X, Y, 4, 4, .5, seed); d, e, _ = celdas(X, Y, 4, 4, puntos(4, 4, .24, seed)); d2, _, _ = celdas(X, Y, 4, 4, puntos(4, 4, .1, seed + 1))
    A = mix(C('#ffffff'), C('#dfe8cb'), ss(.03, .14, d)); A = mix(A, C(hueco), (1 - ss(.0, .035, e)) * .8); A = mix(A, C('#c9d6a8'), ss(.4, .75, n) * .5); return mix(A, C('#ffffff'), (1 - ss(.01, .04, d2)) * .35)
