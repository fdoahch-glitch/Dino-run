# Atlas de la montura (cuero, correa cosida, manta, metal). Columnas verticales: la V se repite, así todo va en UN material.
import numpy as np
from PIL import Image, ImageFilter
N = 1024
COL = dict(cuero=(0, 256), correa=(256, 384), oscuro=(384, 512), manta=(512, 896), metal=(896, 960), rienda=(960, 1024))
def _ruido(rng, w, h, pasos):
    a = np.zeros((h, w), np.float32)
    for n, k in pasos:
        t = np.tile(rng.random((n, n)).astype(np.float32), (3, 3))
        im = Image.fromarray((t * 255).astype(np.uint8)).resize((w * 3, h * 3), Image.BICUBIC).crop((w, h, 2 * w, 2 * h))
        a += (np.asarray(im, np.float32) / 255 - .5) * k
    return a
def _pon(a, x0, x1, base, rng, k=.16, pasos=((8, .7), (40, .6), (160, .7))):
    r = _ruido(rng, x1 - x0, N, pasos)
    a[:, x0:x1] = np.clip(np.array(base, np.float32) * (1 + k * 2 * r[..., None]), 0, 255)
def _puntadas(a, xs, color, paso=32, largo=19, ancho=4):
    for x in xs:
        for y in range(0, N, paso):
            a[y:y + largo, x:x + ancho] = color; a[y:y + largo, x + ancho:x + ancho + 2] *= .6
def crear(ruta, ruta_orm):
    rng = np.random.default_rng(4); a = np.zeros((N, N, 3), np.float32)
    _pon(a, 0, 256, (134, 74, 36), rng); _pon(a, 256, 384, (112, 60, 29), rng); _pon(a, 384, 512, (84, 45, 23), rng)
    _pon(a, 896, 960, (214, 172, 92), rng, .05); _pon(a, 960, 1024, (92, 50, 25), rng)
    hilo = (222, 184, 124)
    _puntadas(a, (14, 236), hilo); _puntadas(a, (268, 366), hilo)
    a[:, 256:261] *= .6; a[:, 379:384] *= .6; a[:, 0:5] *= .65; a[:, 251:256] *= .65
    # manta tejida: fondo rojo tierra, borde y franjas crema/turquesa con rombos
    x0, x1 = COL['manta']; w = x1 - x0
    _pon(a, x0, x1, (150, 52, 36), rng, .1)
    yy, xx = np.mgrid[0:N, 0:w]; v = yy / N; u = xx / w
    crema, turq, osc = (232, 206, 156), (38, 122, 116), (78, 28, 22)
    m = a[:, x0:x1]
    e = np.minimum(v, 1 - v)
    for lo, hi, c in ((0, .035, osc), (.035, .05, crema), (.075, .15, turq), (.15, .16, crema)):
        m[(e >= lo) & (e < hi)] = c
    romb = np.abs(((u * 12) % 1) - .5) * 2 + np.abs((e - .1125) / .0375)
    m[(romb < .8) & (e > .075) & (e < .15)] = crema
    m[(romb < .4) & (e > .075) & (e < .15)] = (150, 52, 36)
    eu = np.minimum(u, 1 - u); m[eu < .03] = osc; m[(eu >= .03) & (eu < .045)] = crema
    m *= (.9 + .1 * np.sin(yy * np.pi / 3))[..., None] * (.95 + .05 * np.sin(xx * np.pi / 2))[..., None]
    Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(ruta)
    o = np.zeros((N, N, 3), np.uint8); o[..., 0] = 255; o[..., 1] = 168; o[:, x0:x1, 1] = 240; o[:, 896:960, 1] = 80; o[:, 896:960, 2] = 230
    Image.fromarray(o).save(ruta_orm)
if __name__ == '__main__':
    import sys; crear(sys.argv[1], sys.argv[2])
