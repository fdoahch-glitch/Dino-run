"""Nubes y estrellas del cielo de Dino Run (numpy, sin imágenes ajenas). Escribe nubes.webp, 2048 x 1024, sin costura a lo ancho:
  R = forma de la nube como distancia al borde (128 = borde), para que el borde salga nítido a cualquier tamaño
  G = luz de cada nube (arriba clara, base en sombra)      B = estrellas
Cubre 90° de ancho y 45° de alto; abajo queda el horizonte. Uso: python3 fuente/cielo/nubes.py"""
import os
import numpy as np
from PIL import Image

W, H = 2048, 1024
rs = np.random.RandomState(41)
alto = np.zeros((H, W), np.float32); borde = np.full((H, W), -40., np.float32); base = np.zeros((H, W), np.float32)

def bola(cx, cy, r, y0, y1):
    """Una bola de algodón, aplastada por debajo. y0..y1 = base y punta de la nube, para que toda la nube comparta la luz."""
    m = int(r + 42); xs = np.arange(int(cx) - m, int(cx) + m); ys = np.arange(max(0, int(cy) - m), min(H, int(cy) + m))
    if not len(ys): return
    X, Y = np.meshgrid(xs - cx, ys - cy); d = np.hypot(X, np.where(Y < 0, Y / .45, Y)); s = r - d
    ix = np.ix_(ys, xs % W)
    z = np.sqrt(np.maximum(r * r - d * d, 0)); g = (s > -2) & (z + .25 * (cy - y0) > alto[ix])
    luz = .60 + .20 * (Y / r) - .09 * (X / r) + .24 * np.clip((ys[:, None] - y0) / (y1 - y0), 0, 1)
    alto[ix] = np.where(g, z + .25 * (cy - y0), alto[ix]); base[ix] = np.where(g, luz, base[ix]); borde[ix] = np.maximum(borde[ix], s)

def nube(cx, yb, an, al):
    torres = [(rs.uniform(-.45, .45), rs.uniform(.16, .30), rs.uniform(.6, 1)) for _ in range(3)]
    perfil = lambda t: max(.16 * (1 - abs(t) ** 3), max(h * np.exp(-((t - c) / a) ** 2) for c, a, h in torres) * (1 - abs(t) ** 4))
    y0, y1 = yb - al * .1, yb + al * 1.05
    for k in range(int(9 + an / 16)):
        t = rs.uniform(-1, 1); h = perfil(t); r = al * (.10 + .26 * h) * rs.uniform(.75, 1.2)
        bola(cx + t * an / 2, yb + al * h * rs.uniform(.05, .85) + r * .3, r, y0, y1)
    for k in range(int(5 + an / 60)):                                                        # cuerpo que rellena los huecos
        t = -.8 + 1.6 * k / (4 + int(an / 60)); h = perfil(t); r = al * (.13 + .30 * h)
        bola(cx + t * an / 2, yb + r * .45, r, y0, y1)

# chicas cerca del horizonte, grandes arriba (perspectiva)
for yb, an, al, n in ((150, 120, 34, 9), (235, 190, 58, 7), (370, 300, 98, 5), (570, 430, 170, 4), (800, 520, 190, 3)):
    x0 = rs.uniform(0, W)
    for k in range(n):
        f = rs.uniform(.5, 1.3)
        nube(x0 + (k + rs.uniform(-.28, .28)) * W / n, yb + rs.uniform(-.45, .45) * al, an * f, al * rs.uniform(.8, 1.1))

def suave(a, s):
    k = np.exp(-.5 * (np.arange(-3 * s, 3 * s + 1) / s) ** 2); k /= k.sum(); r = len(k) // 2
    a = np.pad(a, ((r, r), (0, 0)), 'edge'); a = np.apply_along_axis(np.convolve, 0, a, k, 'valid')
    a = np.pad(a, ((0, 0), (r, r)), 'wrap'); return np.apply_along_axis(np.convolve, 1, a, k, 'valid')
den = borde > -2
luz = suave(np.where(den, base, 0), 4) / np.maximum(suave(den.astype(np.float32), 4), .02)
R = np.clip(128 + borde * 5, 0, 255); G = np.clip(luz, 0, 1) * 255

B = np.zeros((H, W), np.float32)
for _ in range(620):
    x, y = rs.uniform(0, W), rs.uniform(30, H - 6); s = rs.choice([1.0, 1.4, 2.1], p=[.66, .27, .07]); p = rs.uniform(.45, 1)
    xs = np.arange(int(x) - 8, int(x) + 9); ys = np.arange(max(0, int(y) - 8), min(H, int(y) + 9))
    X, Y = np.meshgrid(xs - x, ys - y); ix = np.ix_(ys, xs % W)
    B[ix] = np.maximum(B[ix], p * 255 * np.exp(-(X * X + Y * Y) / (2 * s * s)))
im = np.dstack([R, G, B]).round().astype('uint8')[::-1]
o = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'nubes.webp')
Image.fromarray(im).save(o, lossless=True, quality=90, method=4); print(o, os.path.getsize(o))
