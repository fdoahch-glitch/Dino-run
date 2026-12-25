"""Convierte la música en bruto (musica-cruda/*.opus, de generar.py) en temas que se repiten sin corte para el juego.
Uso: python3 fuente/musica/bucle.py musica-cruda carpeta_salida [tema=a|b ...]
Por cada versión busca, en compases enteros, el trozo cuyo final se parece más a su comienzo; lo cierra con un cruce corto y lo deja a -18 LUFS.
Salida: tema_a.wav / tema_b.wav (el bucle exacto) e informe.json. Con tema=letra también escribe en fuente/musica/ el .ogg elegido y temas.json.
Necesita numpy y ffmpeg."""
import json, os, re, subprocess, sys
import numpy as np
AQUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, AQUI)
from generar import TEMAS
SR, BORDE, LUFS, KBPS, SALTO = 48000, .1, -18, 96, 480


def lee(f):
    b = subprocess.run(["ffmpeg", "-v", "error", "-i", f, "-af", "highpass=f=32", "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"], check=True, capture_output=True).stdout
    return np.frombuffer(b, np.float32).reshape(-1, 2)


def ff(x, *args):
    return subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-y", "-f", "f32le", "-ac", "2", "-ar", str(SR), "-i", "-", *args], input=x.astype(np.float32).tobytes(), check=True, capture_output=True).stderr.decode()


def rasgos(x):
    """bandas logarítmicas cada 10 ms (timbre y notas) y golpes"""
    m = x.mean(1); n = 4096; k = (len(m) - n) // SALTO
    fr = np.fft.rfftfreq(n, 1 / SR); bordes = 55 * 2 ** (np.arange(0, 85) / 12); w = np.hanning(n).astype(np.float32)
    ini = np.searchsorted(fr, bordes[:-1]); fin = np.maximum(ini + 1, np.searchsorted(fr, bordes[1:]))
    out = np.empty((k, 84), np.float32)
    for a in range(0, k, 512):
        i = np.arange(a, min(k, a + 512))[:, None] * SALTO + np.arange(n)
        c = np.cumsum(np.pad(np.abs(np.fft.rfft(m[i] * w)).astype(np.float64) ** 2, ((0, 0), (1, 0))), 1)
        out[a:a + len(i)] = np.log10(1e-3 + np.maximum(0, c[:, fin] - c[:, ini]))
    return out, np.maximum(0, np.diff(out, axis=0, prepend=out[:1])).mean(1)


def pulso(g, bpm):
    """ajusta los pulsos por minuto pedidos a los que de verdad suenan"""
    g = g - g.mean(); f = np.fft.rfft(g, 2 * len(g)); ac = np.fft.irfft(f * np.conj(f))[:len(g)]
    ac /= np.arange(len(g), 0, -1); mejor = (-9, bpm)
    for b in np.arange(bpm * .94, bpm * 1.06, .02):
        T = 6000 / b; d = T * np.arange(4, 33, 4); v = np.interp(d, np.arange(len(ac)), ac).mean() / ac[0]
        mejor = max(mejor, (v, b))
    return mejor


def bucle(x, bpm):
    R, g = rasgos(x); fuerza, b = pulso(g, bpm); T = 6000 / b; Z = (R - R.mean(0)) / (R.std(0) + 1e-3)
    n, vent, mejor = len(Z), int(round(8 * T)), None
    niv = np.array([np.sqrt((x[i * SALTO:(i + 100) * SALTO] ** 2).mean()) for i in range(0, n - 100, 25)]); med = np.median(niv)
    for comp in range(16, 45, 4):                                   # frases de 4 compases
        L = comp * 4 * T
        if not 38 <= L / 100 <= 66: continue
        for dl in range(-3, 4):
            l = int(round(L)) + dl
            for s in range(200, n - l - vent - 250, 5):
                A, B = Z[s:s + vent:4], Z[s + l:s + l + vent:4]
                v = float((A * B).sum() / np.sqrt((A * A).sum() * (B * B).sum() + 1e-9))
                q = niv[s // 25:(s + l) // 25]
                v += .0015 * comp - .25 * max(0, .45 - q.min() / med)  # más largo cansa menos; sin huecos casi mudos
                if mejor is None or v > mejor[0]: mejor = (v, s, l, comp)
    v, s, l, comp = mejor
    # comienzo sobre un golpe, y largo exacto a la muestra
    j = max(0, s - int(T / 2)); s = j + int(np.argmax(g[j:j + int(T)])); s0 = max(0, s * SALTO + 4096 // 2 - 1200)
    m = x.mean(1); w = int(1.5 * SR); a = m[s0:s0 + w]; r = 1440; c = m[s0 + l * SALTO - r:s0 + l * SALTO + w + r]
    N = 1 << int(np.ceil(np.log2(len(c) + w))); cc = np.fft.irfft(np.fft.rfft(c, N) * np.conj(np.fft.rfft(a, N)), N)[:2 * r + 1]
    L = l * SALTO + int(np.argmax(cc)) - r; cor = float(cc.max() / np.sqrt((a * a).sum() * (c * c).sum() + 1e-9))
    if cor < .5: L = int(round(comp * 4 * 60 / b * SR))           # la melodía cambia en la vuelta: manda el compás, no la onda
    o = x[s0:s0 + L].copy(); q = int(T / 200 * SR); t = np.linspace(0, 1, q)[:, None]
    ley = (lambda u: np.sin(u * np.pi / 2)) if cor < .6 else (lambda u: u)   # parecidos: cruce lineal; distintos: de igual potencia
    o[:q] = x[s0:s0 + q] * ley(t) + x[s0 + L:s0 + L + q] * ley(1 - t)
    return o, dict(parecido=round(float(v), 3), onda=round(cor, 3), pulso=round(float(fuerza), 3), bpm=round(float(b), 2), compases=comp, desde=round(s0 / SR, 2), dura=L / SR)


def volumen(o):
    dos = np.concatenate([o, o])
    e = ff(dos, "-af", "ebur128=peak=true:framelog=quiet", "-f", "null", "-"); I = float(re.findall(r"I:\s+(-?[\d.]+) LUFS", e)[-1])
    y = dos * 10 ** ((LUFS - I) / 20); p = subprocess.run(["ffmpeg", "-v", "error", "-f", "f32le", "-ac", "2", "-ar", str(SR), "-i", "-", "-af", "alimiter=limit=0.8:attack=4:release=80:level=false:latency=true", "-f", "f32le", "-"], input=y.astype(np.float32).tobytes(), check=True, capture_output=True).stdout
    y = np.frombuffer(p, np.float32).reshape(-1, 2); n = len(o)
    return np.concatenate([y[n:n + n // 2], y[n // 2:n]]) if len(y) == 2 * n else dos[:n] * 10 ** ((LUFS - I) / 20)   # se toma del medio: el limitador ya va parejo


def uno(a):
    f, sal = a; nom = os.path.splitext(os.path.basename(f))[0]; tema = nom[:-2]
    o, d = bucle(lee(f), TEMAS[tema][1]); o = volumen(o); d["pico"] = round(float(np.abs(o).max()), 3)
    o.astype(np.float32).tofile(os.path.join(sal, nom + ".f32")); ff(o, os.path.join(sal, nom + ".wav"))
    return nom, d


if __name__ == "__main__":
    from multiprocessing import Pool
    ent, sal = sys.argv[1:3]; os.makedirs(sal, exist_ok=True); elegidas = dict(a.split("=") for a in sys.argv[3:]); inf = os.path.join(sal, "informe.json")
    if elegidas and os.path.exists(inf): info = json.load(open(inf))
    else:
        fs = sorted(os.path.join(ent, f) for f in os.listdir(ent) if f.endswith(".opus"))
        with Pool(4) as p: info = dict(p.map(uno, [(f, sal) for f in fs], chunksize=1))
        json.dump(info, open(inf, "w"), indent=1)
    for k, v in info.items(): print(k, v)
    if elegidas:
        dur = {}
        for tema in TEMAS:
            nom = f"{tema}_{elegidas[tema]}"; o = np.fromfile(os.path.join(sal, nom + ".f32"), np.float32).reshape(-1, 2); b = int(BORDE * SR)
            ff(np.concatenate([o[-b:], o, o[:b]]), "-c:a", "libopus", "-b:a", f"{KBPS}k", "-map_metadata", "-1", "-f", "ogg", os.path.join(AQUI, tema + ".ogg"))
            dur[tema] = round(len(o) / SR, 6)
        json.dump(dict(borde=BORDE, temas=dur), open(os.path.join(AQUI, "temas.json"), "w"), indent=1)
