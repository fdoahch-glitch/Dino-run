"""Arma las tarjetas (fondo + retrato + marco de Blender) y las deja en ../tarjetas.js (window.DR_TARJETAS).
   python empaca.py carpeta_retratos marco.png [carpeta_png]"""
import base64, io, json, math, os, sys
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageEnhance, ImageFilter
W, H = 360, 408

def fondo(pieza):
    y, x = np.mgrid[0:H, 0:W].astype('f4'); cx, cy = W / 2, H * .37
    d = np.hypot(x - cx, (y - cy) * .92) / (W * .72); a = np.arctan2(y - cy, x - cx)
    centro, medio, borde = ((255, 232, 120), (250, 166, 20), (176, 82, 6)) if not pieza else ((255, 236, 150), (240, 156, 24), (150, 66, 8))
    k = np.clip(d * 2, 0, 1)[..., None]; j = np.clip(d * 2 - 1, 0, 1)[..., None]
    c = np.array(centro, 'f4') * (1 - k) + np.array(medio, 'f4') * k; c = c * (1 - j) + np.array(borde, 'f4') * j
    rayos = np.clip(np.sin(a * 14) * 3, 0, 1) * np.clip(1 - d * 1.05, 0, 1) * np.clip(d * 3, 0, 1)
    c += (np.array((255, 248, 200), 'f4') - c) * (rayos * .42)[..., None]
    return Image.fromarray(c.clip(0, 255).astype('uint8'), 'RGB').convert('RGBA')

def tarjeta(retrato, marco, pieza):
    im = Image.open(retrato).convert('RGBA'); a = im.getchannel('A').point(lambda v: 0 if v < 8 else v); im.putalpha(a); im = im.crop(a.getbbox())
    rgb = ImageEnhance.Contrast(ImageEnhance.Color(im.convert('RGB')).enhance(1.28)).enhance(1.14); rgb.putalpha(im.getchannel('A')); im = rgb
    # la figura va entre el precio (arriba a la derecha) y la placa del nombre (abajo)
    cw, ch = (290, 214) if pieza else (330, 240); k = min(cw / im.width, ch / im.height); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    x = (W - im.width) // 2; y = 300 - im.height - max(0, ch - im.height) // 3 if not pieza else 64 + (ch - im.height) // 2
    t = fondo(pieza)
    s = Image.new('L', (W, H), 0); ImageDraw.Draw(s).ellipse((W / 2 - im.width * .4, y + im.height - 16, W / 2 + im.width * .4, y + im.height + 10), fill=130); s = s.filter(ImageFilter.GaussianBlur(9))
    t.paste((90, 40, 0, 255), (0, 0), s)
    # contorno oscuro fino, como los dibujos: la figura se separa del fondo
    al = Image.new('L', (W, H), 0); al.paste(im.getchannel('A'), (x, y)); borde = al.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(.8))
    t.paste((74, 30, 6, 255), (0, 0), borde.point(lambda v: int(v * .85)))
    t.alpha_composite(im, (x, y)); t.alpha_composite(marco)
    # esquinas redondeadas
    m = Image.new('L', (W * 3, H * 3), 0); ImageDraw.Draw(m).rounded_rectangle((3, 3, W * 3 - 4, H * 3 - 4), 130, fill=255); t.putalpha(m.resize((W, H), Image.LANCZOS))
    return t

if __name__ == '__main__':
    d, marco = sys.argv[1], Image.open(sys.argv[2]).convert('RGBA').resize((W, H)); R = {}
    for i in [f'm{n}' for n in range(1, 13)] + [f'z{n}' for n in range(1, 11)]:
        t = tarjeta(os.path.join(d, i + '.png'), marco, i[0] == 'z'); b = io.BytesIO(); t.save(b, 'WEBP', quality=88, method=4)
        R[i] = 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode()
        if len(sys.argv) > 3: t.save(os.path.join(sys.argv[3], i + '.png'))
    s = 'window.DR_TARJETAS=' + json.dumps(R) + ';\n'; open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'tarjetas.js'), 'w').write(s); print(len(R), len(s) // 1024, 'KB')
