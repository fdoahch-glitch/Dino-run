# Kit 3D "Cerro Guido 2.0" (Dino Run) — Mundo del Stegouros, con escenario propio hecho entero en Blender.
# Antes compartía el escenario de Loma Koken (Magallanes 2.0, el estuario del Gonkoken). Ahora es otro lugar:
#   quebrada seca de otoño: a la izquierda un acantilado de areniscas en gradas, a la derecha la estepa dorada donde pasta la familia
#   de Stegouros; lengas rojas, naranjas y amarillas inclinadas por el viento, coirones, calafates, troncos petrificados, concreciones
#   redondas de roca, torres de granito nevadas y el Cerro Guido (mesa) al fondo.
# Ciencia: Stegouros elengassen salió del valle del Río de las Chinas, junto a Cerro Guido (Formación Dorotea, Cretácico Superior,
#   ~74-72 Ma): areniscas y lutitas en capas, con concreciones, madera fósil y hojas de Nothofagus (el género de la lenga).
#   Las torres nevadas son paisaje de hoy (Torres del Paine): licencia artística para reconocer el lugar.
# Reutiliza las herramientas de forma y de luz horneada de kit_magallanes2.py (hasta su sección ARMADO), sin modificarlo.
# Uso:  python kit_cerroguido2.py <salida_dir> [--fast] [--only=a,b]   (bpy por pip)  → cerroguido2_kit.glb + cerroguido2_kit.blend
import os, sys
_AQ = os.path.dirname(os.path.abspath(__file__)); _MG = os.path.join(_AQ, '..', '..', 'mundo6', 'blender')
sys.path.insert(0, _MG); sys.path.insert(0, _AQ)
_src = open(os.path.join(_MG, 'kit_magallanes2.py'), encoding='utf-8').read().split('# ======================= ARMADO')[0]
exec(compile(_src, 'kit_magallanes2.py', 'exec'))
import tex_cerroguido

# ======================= SUELO EN LOOP (misma fórmula que gH() de cerroguido2.js: mantener iguales) =======================
GX0, GX1 = 11.2, 23.0     # franja que cubre el acantilado (+x del juego = izquierda de la pantalla)
def grada_cx(y):
    per = TAU / TL
    return 13.2 + .9 * math.sin(per * y + 1.1) + .4 * math.sin(per * 2 * y + .4)
def ground_h(x, y):
    ax = abs(x); per = TAU / TL
    if ax < PW: return .03 * (1 - (ax / PW) ** 2)
    bank = sstep(PW, PW + 1.2, ax) * .25
    und = (.35 * math.sin(y * per * 2 + x * .27) + .2 * math.sin(y * per * 3 - x * .19 + 1)) * sstep(PW + 1, PW + 6, ax)
    if x > 0:
        und *= sstep(23, 28, x)
        d = x - grada_cx(y)
        h = bank + und + 3.3 * sstep(0, .8, d) + 2.6 * sstep(4.2, 5.0, d)
        return h + sstep(28, 70, x) * (3.0 + 1.2 * math.sin(y * per + x * .05 + 2))
    far = sstep(20, 60, ax) * (2.8 + 1.4 * math.sin(y * per + ax * .05) + .7 * math.sin(y * per * 2 - ax * .08))
    return bank + und + far

def suelo_costado(far=False):
    """Estepa a los lados (textura 'suelo' de 8 m); en el lado izquierdo se corta donde va el acantilado."""
    def col(p, n, i):
        t = sstep(22, 60, abs(p.x)); return mix(WHITE, Vector((.96, .95, 1.02)), t)
    parts = []; st = 1.0 if not far else 2.0; ny = int(TL / (1.0 if not far else 2.4)); uv = lambda p: (p.x / 8, p.y / 8)
    xs = sorted([-x for x in [7.9 + i * st for i in range(int(13 / st) + 1)] + [21.0 + i * 3.2 for i in range(17)]])
    parts.append(grid(xs, ny, uv, col))
    parts.append(grid([7.9, 9.0, 10.1, GX0 + .15], ny, uv, col))
    parts.append(grid([GX1 - .15 + i * 3.2 for i in range(16)], ny, uv, col))
    return parts

STR = [srgb(c) for c in ('#8e4f3a', '#c08a66', '#6b5560', '#d8b48c', '#9c5e46', '#b3a59a')]
def estrato(z, x, y, seed=0):
    k = z / .42 + .5 * noise.noise(Vector((x * .12, y * .12, seed))); f = k - math.floor(k); i = int(math.floor(k)) % 6
    return mix(STR[i], STR[(i + 1) % 6], sstep(.8, .97, f)) * mix(1, .62, sstep(.0, .07, f) * sstep(.17, .07, f))

def gradas():
    """Acantilado de dos gradas altas: paredes con capas de arenisca y lutita, bordes gastados y pasto dorado en cada repisa."""
    def sc(p, n, i):
        t = sstep(.62, .88, n.z); top = mix(srgb('#bfa56e'), srgb('#d9c594'), .5 + .5 * hsh(p * .7, 3))
        return mix(estrato(p.z, p.x, p.y) * (.9 + .2 * hsh(p * 1.6, 5)), top, t)
    xs = [GX0 + i * (GX1 - GX0) / 46 for i in range(47)]; ny = int(TL / .6); P = Part(sc); g = []
    for j in range(ny + 1):
        y = -TL / 2 + j * TL / ny; row = []
        for x in xs:
            z = ground_h(x, y); s = abs(ground_h(x + .15, y) - ground_h(x - .15, y)) / .3      # más áspero donde hay pared
            per = TAU / TL; r = .42 * math.sin(per * 4 * y + z * .9) + .2 * math.sin(per * 9 * y - z * 2.6) + .09 * math.sin(z * 15 + y * per)
            row.append(P.add_v((x - r * min(1, s * .5), y, z + (.02 if GX0 < x < GX1 else 0))))
        g.append(row)
    for j in range(ny):
        for i in range(len(xs) - 1): P.f.append((g[j][i], g[j][i + 1], g[j + 1][i + 1], g[j + 1][i]))
    parts = [P]; rnd = random.Random(12)
    for k in range(16):   # bloques caídos al pie de las paredes
        y = rnd.uniform(-TL / 2 + .6, TL / 2 - .6); lv = rnd.choice((-.4, -.4, -.4, 3.8)); x = grada_cx(y) + lv + rnd.uniform(-.3, .1); r = rnd.uniform(.22, .55)
        parts.append(superblob((x, y, ground_h(x, y) + r * .3), (r * 1.3, r, r * .7), 1, lambda p, n, i, k=k: estrato(p.z + k * .31, p.x, p.y, k) * mix(.8, 1.12, sstep(-.3, .9, n.z)), e=.5, seed=k))
    return parts

# ======================= PLANTAS =======================
OTO = {'r': ('#8e1f1a', '#d8402a', '#ff8a4a'), 'n': ('#a8431a', '#ee7a22', '#ffc05a'), 'a': ('#a8791a', '#eeb52c', '#fff08a')}
def lenga(seed, H, pal, viento=.0, nube=1.0):
    """Lenga (Nothofagus) en otoño: tronco gris con ramas y copa de nubes redondeadas, inclinada por el viento patagónico."""
    rnd = random.Random(seed); A, B, C_ = (srgb(c) for c in OTO[pal]); lean = lambda z: viento * (z / H) ** 1.6 * H * .5
    def bk(p, n, i): return mix(srgb('#5a514c'), srgb('#a79c94'), .5 + .5 * math.sin(p.z * 7 + 2 * hsh(p * .8, seed)))
    parts = [tube(lambda t: (.22 * math.sin(t * 2.2 + seed) + lean(t * H * .8), .12 * math.sin(t * 1.4), t * H * .8), lambda t, a: .36 * (1 - .5 * t) * (1 + .8 * math.exp(-t * 9)), 12, 8, bk, cap1=False)]
    def fol(p, n, i):
        g = mix(A, B, sstep(-.5, .5, n.z)); return mix(g, C_, sstep(.45, 1, n.z) * .75) * (.93 + .14 * hsh(p * .9, seed))
    for k, (z, R, nb) in enumerate(((H * .48, 2.3, 5), (H * .7, 2.1, 5), (H * .9, 1.4, 3))):
        a0 = rnd.uniform(0, TAU)
        for b in range(nb):
            a = a0 + b * TAU / nb + rnd.uniform(-.3, .3); r = R * rnd.uniform(.45, .8); cx = lean(z) + math.cos(a) * r * (1 + viento * .4 * (1 if math.cos(a) > 0 else -1)); cy = math.sin(a) * r
            parts.append(tube(lambda t, cx=cx, cy=cy, z=z: (lean(z - .8) * (1 - t) + cx * t, cy * t, z - .8 + .8 * t), lambda t, a2: .12 * (1 - .5 * t), 4, 5, bk, cap1=True))
            parts.append(blob((cx, cy, z + rnd.uniform(-.15, .25)), (R * .56 * nube, R * .54 * nube, R * .36 * nube), 1, fol, amp=.2, seed=seed * 10 + k * 5 + b, freq=1.6, flat=.45))
        parts.append(blob((lean(z), 0, z + .35), (R * .5, R * .5, R * .36), 1, fol, amp=.15, seed=seed * 7 + k, freq=1.3, flat=.4))
    return parts

def lenga_seca(seed, H=4.6):
    """Lenga muerta, blanqueada por el sol: tronco torcido y ramas desnudas."""
    rnd = random.Random(seed)
    def bk(p, n, i): return mix(srgb('#9a9088'), srgb('#e6ddd0'), .5 + .5 * math.sin(p.z * 9 + 3 * hsh(p, seed)))
    tr = lambda t: Vector((.9 * t * t + .15 * math.sin(t * 5), .2 * math.sin(t * 3), t * H))
    parts = [tube(tr, lambda t, a: .3 * (1 - .75 * t) * (1 + .8 * math.exp(-t * 9)) * (1 + .1 * math.sin(a * 4 + t * 6)), 14, 8, bk, cap1=True)]
    for k in range(8):
        t0 = rnd.uniform(.4, .92); a = rnd.uniform(-1.3, 1.3) + (math.pi if k % 3 == 0 else 0); L = rnd.uniform(.8, 1.7) * (1.2 - t0 * .5); c = tr(t0)
        parts.append(tube(lambda t, c=c, a=a, L=L: (c.x + math.cos(a) * L * t, c.y + math.sin(a) * L * t, c.z + L * .7 * t * t + .15 * t), lambda t, a2: .1 * (1 - .8 * t), 5, 5, bk, cap1=True))
    return parts

def coiron(x, y, rnd, z0=0, n=26, h=(.55, 1.05)):
    """Mata de coirón: penacho denso de hojas finas y doradas que se abren hacia afuera."""
    parts = []
    def cc(p, nn, i, z0=z0): return mix(srgb('#d0b468'), srgb('#fff4cc'), sstep(0, .85, p.z - z0))
    for b in range(n):
        a = rnd.uniform(0, TAU); hh = rnd.uniform(*h); le = rnd.uniform(.1, .6); ca, sa = math.cos(a), math.sin(a); o = rnd.uniform(0, .14)
        parts.append(tube(lambda t, ca=ca, sa=sa, hh=hh, le=le, o=o: (x + ca * (o + le * t * t), y + sa * (o + le * t * t), z0 + hh * t * (1 - .15 * t)), lambda t, a2: .034 * (1 - .85 * t), 3, 3, cc, cap1=False))
    return parts

def calafate(seed):
    """Calafate: arbusto redondo rojizo oscuro con florcitas amarillas y bayas moradas."""
    rnd = random.Random(seed)
    def lc(p, n, i): return mix(srgb('#5a2f2a'), srgb('#b0603a'), sstep(-.2, .9, n.z)) * (.9 + .2 * hsh(p * 2.2, seed))
    parts = [blob((rnd.uniform(-.4, .4), rnd.uniform(-.3, .3), .42), (rnd.uniform(.55, .8), rnd.uniform(.5, .75), rnd.uniform(.4, .55)), 1, lc, amp=.28, seed=seed + k, flat=.4) for k in range(4)]
    def bc(c0, c1): return lambda p, n, i: mix(srgb(c0), srgb(c1), sstep(-.2, .9, n.z))
    for k in range(18):
        a = rnd.uniform(0, TAU); z = rnd.uniform(.45, .95); r = .74 * math.sqrt(max(0, 1 - ((z - .42) / .6) ** 2)) + .04
        parts.append(blob((math.cos(a) * r, math.sin(a) * r, z), .07, 0, bc('#2c1a5e', '#7a5ce0') if k % 2 else bc('#d99a10', '#ffe36a'), amp=0))
    return parts

# ======================= ROCAS Y FÓSILES =======================
def rc_col(seed, liq=.6):
    """Arenisca parda en capas, con líquenes anaranjados arriba."""
    def f(p, n, i):
        c = estrato(p.z * 1.2 + seed * .17, p.x, p.y, seed) * mix(.78, 1.12, sstep(-.4, .9, n.z)) * (.94 + .12 * hsh(p * 2.2, seed))
        m = sstep(.4, .85, n.z) * sstep(.52, .66, hsh(p * 1.6, seed + 7) * .5 + .5) * liq
        return mix(c, mix(srgb('#d9822a'), srgb('#f0c24a'), .5 + .5 * hsh(p * 3, seed)), m)
    return f
def roca_cg(kind, seed):
    rr = random.Random(seed)
    if kind == 0:   # pila de lajas (cairn natural)
        P = []; z = 0
        for k in range(5):
            w = 1.35 - k * .2; h = rr.uniform(.16, .26); P.append(superblob((rr.uniform(-.14, .14), rr.uniform(-.1, .1), z + h), (w, w * .8, h), 2, rc_col(seed + k * 3), e=.42, amp=.12, seed=seed + k)); z += h * 1.75
        return P
    if kind == 1:   # concreciones: bolas de roca casi perfectas, una partida
        def bo(p, n, i): return mix(srgb('#6e6258'), srgb('#c9b9a2'), sstep(-.4, .9, n.z)) * (.9 + .18 * hsh(p * 1.8, seed)) * (.93 + .07 * math.sin(p.z * 16))
        return [blob((0, 0, .72), .85, 2, bo, amp=.04, seed=seed), blob((1.25, .3, .4), .5, 2, bo, amp=.04, seed=seed + 1), blob((-.9, .75, .26), .34, 1, bo, amp=.05, seed=seed + 2)]
    if kind == 2:   # bloque de arenisca en capas
        return [superblob((0, 0, .75), (1.3, 1.05, .9), 3, rc_col(seed), e=.45, amp=.12, seed=seed, flat=.7)]
    # tronco petrificado: madera convertida en piedra de colores, partido en rodajas
    def pt(p, n, i):
        r = math.hypot(p.y, p.z - .42)
        if abs(n.x) > .75: return mix(mix(srgb('#e9c68a'), srgb('#b5532e'), .5 + .5 * math.sin(r * 34)), srgb('#6a4a7e'), sstep(.12, .0, r))
        return mix(srgb('#5c4038'), srgb('#b98a62'), .5 + .5 * math.sin(math.atan2(p.z - .42, p.y) * 8 + 2 * hsh(p, seed))) * mix(.75, 1.1, sstep(-.5, .8, n.z))
    P = []; x = -1.7
    for k in range(4):
        L = rr.uniform(.6, .95); oy = rr.uniform(-.08, .08)
        P.append(tube(lambda t, x=x, L=L, oy=oy: (x + L * t, oy, .42), lambda t, a: .42 * (1 + .05 * math.sin(a * 7 + k)), 3, 14, pt, cap0=True, cap1=True)); x += L + .07
    return P

def cola_fosil(seed=3):
    """Losa de roca con la cola en forma de maza (macuahuitl) del Stegouros a la vista: el fósil que lo hizo famoso."""
    def hu(p, n, i): return mix(srgb('#bfa67c'), srgb('#fff2d2'), sstep(-.3, .9, n.z))
    parts = [superblob((0, 0, .5), (1.75, .75, .62), 2, rc_col(seed, .3), e=.4, amp=.07, seed=seed, flat=.7)]
    P = []
    for k in range(6): P.append(blob((-1.35 + k * .2, .66, .55 + .05 * math.sin(k)), (.12, .13, .13 - k * .008), 1, hu, amp=.06, seed=k))        # vértebras
    for k in range(7):                                                                                             # placas de la maza
        w = .3 * math.sin(math.pi * (k + 1) / 8) + .1; x = -.1 + k * .19
        for s in (-1, 1): P.append(blob((x, .67, .55 + s * (.08 + w * .7)), (.12, .11, w), 1, hu, amp=.06, seed=k + 9))
    return parts + P

# ======================= FONDO =======================
def torres(seed=6, W=190, H=62, N=104, NY=30):
    """Macizo de torres de granito: cuernos anchos y asimétricos gris rosados, con nieve en canaletas, repisas y faldas."""
    T_ = [(-30, 2, .84, 19, .5), (-6, -2, 1.0, 17, -.6), (16, 3, .80, 18, .4), (40, 0, .60, 24, -.4), (-58, 0, .52, 27, .5), (68, 2, .36, 28, .3)]
    P = Part(None); idx = {}
    for j in range(NY + 1):
        for i in range(N + 1):
            x = (i / N - .5) * W; y = (j / NY - .5) * 64; v = 0
            q = 3.2 * noise.noise(Vector((x * .07, y * .07, seed))) + 1.3 * noise.noise(Vector((x * .22, y * .22, seed + 4)))
            for (px, py, ph, pr, sk) in T_:
                u = (x - px + q) / pr; u = u * (1 + sk * (.5 if u > 0 else -.5)); d = math.hypot(u, (y - py + q) / (pr * .8))
                v = max(v, ph * H * (1 - .30 * sstep(0, .3, d) - .52 * sstep(.24, .5, d) - .18 * sstep(.45, 1.25, d)))
            fal = H * .30 * math.exp(-((x / (W * .34)) ** 2 + (y / 19) ** 2)); v = max(v, fal)
            v += 2.2 * noise.noise(Vector((x * .13, y * .13, seed + 9))) * min(1, v / 8); e = sstep(1, .8, max(abs(i / N - .5), abs(j / NY - .5)) * 2)
            idx[i, j] = P.add_v((x, y, v * e - 4 * (1 - e)))
    for j in range(NY):
        for i in range(N): P.f.append((idx[i, j], idx[i + 1, j], idx[i + 1, j + 1], idx[i, j + 1]))
    def tc(p, n, i):
        lit = sstep(-.1, .9, n.dot(SUN)); c = mix(srgb('#6a6684'), srgb('#d3bfc0'), lit) * (.9 + .16 * hsh(Vector((p.x * .3, p.y * .3, p.z * .05)), 2))
        ns = noise.noise(Vector((p.x * .16, p.y * .16, p.z * .035 + 3)))                                  # nieve en canaletas verticales
        sn = max(sstep(.42, .72, n.z), sstep(.12, .3, ns) * .9) * sstep(H * .14, H * .26, p.z + 6 * hsh(p * .1, 4))
        c = mix(c, mix(srgb('#bccbec'), srgb('#ffffff'), .25 + .75 * lit), sn)
        return mix(c, srgb('#9a8c74'), sstep(H * .15, H * .02, p.z) * .7)
    P.col = tc; return [P]

def mesa(seed, R, H, nk, N, plana):
    """Lomas y mesa del Cerro Guido: capas pardas y ocres muy marcadas, faldas de estepa dorada y manchas de lenga roja."""
    P = loma(seed, R, H, nk, N, mesa=plana)[0]
    def mc(p, n, i):
        lit = max(0.0, n.dot(SUN)); steep = sstep(.9, .66, n.z); w = p.z + 1.2 * noise.noise(Vector((p.x * .04, p.y * .04, seed + 3)))
        g = mix(srgb('#a08c62'), srgb('#d8c598'), sstep(0, .9, lit)) * (.93 + .14 * hsh(p * .2, seed))
        fo = sstep(.12, .34, noise.noise(Vector((p.x * .06, p.y * .06, seed + 5)))) * sstep(H * .7, H * .2, p.z)
        g = mix(g, mix(srgb('#8e2f1e'), srgb('#d8702e'), lit), fo * .85)
        k = w / 2.4; f = k - math.floor(k); ki = int(math.floor(k)); rk = mix(STR[ki % 6], STR[(ki + 1) % 6], sstep(.84, .98, f)) * (.8 + .36 * sstep(0, .9, lit))
        return mix(g, rk, steep * .95)
    P.col = mc; return [P]

def vega_seca():
    P = vega()[0]
    def gc(p, n, i):
        g = mix(srgb('#b09a6a'), srgb('#d8c596'), .5 + .5 * noise.noise(Vector((p.x * .05, p.y * .08, 9))))
        g = mix(g, srgb('#b5502a'), sstep(.25, .5, noise.noise(Vector((p.x * .06, p.y * .09, 21)))) * .6)       # bosquetes de lenga
        return mix(g, srgb('#c2bccb'), sstep(-38, 20, p.y) * .85)
    P.col = gc; return [P]

# ======================= DETALLES DEL TRAMO =======================
def deco():
    """Coirones pegados al borde, lajas paradas que marcan el sendero, hojas caídas y piedritas."""
    parts = []; rnd = random.Random(18)
    for s in (-1, 1):
        y = -TL / 2 + rnd.uniform(.3, .9)
        while y < TL / 2 - .4:
            x = s * (PW + .75 + rnd.uniform(-.15, .5)); parts += coiron(x, y, rnd, ground_h(x, y), n=15, h=(.35, .75)); y += rnd.uniform(1.5, 2.5)
        y = -TL / 2 + .5
        while y < TL / 2 - .3:
            x = s * (PW + .05 + rnd.uniform(-.08, .1)); r = rnd.uniform(.2, .34); k = int(y * 7)
            parts.append(superblob((x, y, ground_h(x, y) + r * .3), (r * .55, r * 1.15, r * .8), 1, lambda p, n, i, k=k: estrato(p.z * 2 + k * .3, p.x, p.y, k) * mix(.8, 1.15, sstep(-.2, .9, n.z)), e=.5, seed=k)); y += rnd.uniform(.95, 1.6)
    HC = [('#a8281a', '#f0602e'), ('#b8791a', '#ffd04a'), ('#8a3a1a', '#d8803a')]
    for k in range(46):   # hojas de lenga caídas: rombos levemente doblados
        x = rnd.uniform(-1, 1); x = math.copysign(abs(x) ** .55, x) * (PW + 1.6); y = rnd.uniform(-TL / 2 + .3, TL / 2 - .3); a = rnd.uniform(0, TAU); r = rnd.uniform(.1, .17); z = ground_h(x, y) + .03
        c0, c1 = HC[k % 3]; P = Part(lambda p, n, i, c0=c0, c1=c1: mix(srgb(c0), srgb(c1), .35 + .65 * (i % 2)), 'leaf')
        ca, sa = math.cos(a), math.sin(a)
        for (u, v, w) in ((-1, 0, .05), (0, -.6, 0), (1, 0, .06), (0, .6, .01)): P.add_v((x + (ca * u - sa * v) * r, y + (sa * u + ca * v) * r, z + w))
        P.f = [(0, 1, 2), (0, 2, 3)]; parts.append(P)
    for k in range(14):
        x = rnd.uniform(-PW + .4, PW - .4); y = rnd.uniform(-TL / 2 + .4, TL / 2 - .4); r = rnd.uniform(.05, .11)
        parts.append(blob((x, y, ground_h(x, y)), (r * 1.4, r, r * .55), 1, lambda p, n, i, k=k: mix(srgb('#4c4856'), srgb('#b8b2bc'), sstep(-.2, .9, n.z)) * (.9 + .15 * hsh(p * 2, k)), amp=.2, seed=k))
    return parts

# ======================= ARMADO =======================
for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
for m in list(bpy.data.meshes): bpy.data.meshes.remove(m)
R_ = 8 if FAST else 24
ASSETS = [
    ('pista_lajas', suelo_pista, dict(dist=3.0, ground=False, rays=R_, mat='pista')),
    ('pista_costado', suelo_costado, dict(dist=3.0, ground=False, rays=R_, mat='suelo')),
    ('pista_costado_far', lambda: suelo_costado(True), dict(dist=3.0, ground=False, rays=(8 if FAST else 16), mat='suelo')),
    ('gradas', gradas, dict(dist=2.2, ground=False, rays=R_, sunmin=.45)),
    ('pista_deco', deco, dict(dist=.6, sunmin=.7, rays=(8 if FAST else 16))),
    ('loma_1', lambda: mesa(11, 60, 22, 3, 52, False), dict(dist=25, ground=False, rays=R_, sunmin=.75)),
    ('cerro_guido', lambda: mesa(3, 78, 40, 3, 60, True), dict(dist=25, ground=False, rays=R_, sunmin=.75)),
    ('torres', torres, dict(dist=25, ground=False, rays=R_, sunmin=.7)),
    ('vega', vega_seca, dict(dist=4, ground=False, rays=(6 if FAST else 12), sunmin=.8)),
    ('lenga_roja', lambda: lenga(3, 6.8, 'r', .35), dict(dist=3.0)), ('lenga_naranja', lambda: lenga(8, 5.8, 'n', .5), dict(dist=3.0)),
    ('lenga_amarilla', lambda: lenga(14, 7.4, 'a', .22), dict(dist=3.0)), ('lenga_seca', lambda: lenga_seca(5), dict(dist=2.0)),
    ('coiron', lambda: coiron(0, 0, random.Random(4), 0, 40, (.7, 1.2)), dict(dist=.5, sunmin=.9)), ('calafate', lambda: calafate(6), dict(dist=1.0)),
    ('roca_lajas', lambda: roca_cg(0, 4), dict(dist=1.5)), ('roca_bolas', lambda: roca_cg(1, 5), dict(dist=1.5)), ('roca_bloque', lambda: roca_cg(2, 9), dict(dist=1.5)),
    ('roca_tronco', lambda: roca_cg(3, 11), dict(dist=1.2)), ('roca_cola', cola_fosil, dict(dist=1.2)),
    ('stegouros', stegouros, dict(dist=1.5)),
    ('moneda_dino', moneda, dict(dist=.3, ground=False, sunmin=1.0)),
]
only = [a for a in sys.argv if a.startswith('--only=')]
if only: keep = only[0][7:].split(','); ASSETS = [a for a in ASSETS if a[0] in keep]
TEX = tex_cerroguido.all_textures(os.path.join(OUT, 'tex'), fast=FAST)
def tex_mat(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; bs = t.nodes.get('Principled BSDF')
    im = t.nodes.new('ShaderNodeTexImage'); im.image = TEX[name]; t.links.new(im.outputs['Color'], bs.inputs['Base Color']); bs.inputs['Roughness'].default_value = .8
    return m
MATS = {k: tex_mat(k) for k in TEX}
MATK = {n: 'roca_t' for n in ('gradas', 'loma_1', 'cerro_guido', 'roca_lajas', 'roca_bolas', 'roca_bloque', 'roca_tronco', 'roca_cola')}
MATK['vega'] = 'suelo'; MATK.update({n: 'follaje' for n in ('lenga_roja', 'lenga_naranja', 'lenga_amarilla', 'calafate')})
UVL = {'vega': 8, 'gradas': 6, 'loma_1': 18, 'cerro_guido': 18, 'lenga_roja': 3.4, 'lenga_naranja': 3.4, 'lenga_amarilla': 3.4}
mat = bpy.data.materials.new('cerroguido2'); mat.use_nodes = True
nt = mat.node_tree; bsdf = nt.nodes.get('Principled BSDF'); vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'
nt.links.new(vc.outputs['Color'], bsdf.inputs['Base Color']); bsdf.inputs['Roughness'].default_value = .6
for name, fn, kw in ASSETS:
    t0 = time.time(); mk = kw.pop('mat', None) or MATK.get(name); parts = fn()
    if mk in ('roca_t', 'follaje', 'suelo'): uvs(parts, UVL.get(name, 3.0))
    if name == 'gradas':
        for P in parts: P.uv = lambda p: (p.y / 6, (p.z + p.x * .35) / 6)      # 24 m = 4 vueltas: sin costura entre tramos
    ob = to_object(name, parts); bake(ob, **kw); ob.data.materials.append(MATS[mk] if mk else mat)
    print('%-18s %6d tris  %.1fs' % (name, sum(len(p.vertices) - 2 for p in ob.data.polygons), time.time() - t0), flush=True)
for ob in bpy.data.objects: ob['dr_kit'] = 1
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'cerroguido2_kit.blend'))
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, 'cerroguido2_kit.glb'), export_format='GLB', export_apply=True, export_vertex_color='ACTIVE',
                          export_normals=True, export_texcoords=True, export_materials='EXPORT', export_image_format='JPEG', export_jpeg_quality=88, export_extras=False, export_yup=True)
print('ok', os.path.getsize(os.path.join(OUT, 'cerroguido2_kit.glb')))
