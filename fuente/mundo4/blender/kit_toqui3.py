# Kit 3D "Toqui 3" (Dino Run) — Mundo 3 (Valle del Toqui) con paisaje propio: CAÑÓN VOLCÁNICO CON BOSQUE DE ARAUCARIAS.
# Pedido del dueño (23-dic): Hornitos, Toqui y Loma Koken se veían iguales (río o laguna a la izquierda). Aquí ya no hay agua:
#   la pista es una calzada natural de columnas de basalto (hexágonos), a los dos lados hay paredes de columnas basálticas
#   y encima un bosque cerrado de araucarias y helechos espolvoreados de ceniza; al fondo, un gran volcán humeante.
# Ciencia: Formación Toqui (Tithoniano, ~148 Ma, Aysén): arco volcánico activo, capas de toba y ceniza junto a Chilesaurus;
#   bosques de coníferas (familia de las araucarias), helechos arborescentes y cicadáceas. Volcán con ceniza, sin lava ni nieve.
# Reutiliza las herramientas de kit_toqui2.py (hasta su sección ARMADO), sin modificarlo.
# Uso:  python kit_toqui3.py <salida_dir> [--fast] [--only=a,b]   → toqui3_kit.glb + toqui3_kit.blend
import os, sys
_AQ = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, _AQ); sys.path.insert(0, os.path.join(_AQ, '..', '..', 'comun'))
_src = open(os.path.join(_AQ, 'kit_toqui2.py'), encoding='utf-8').read().split('# ======================= ARMADO')[0]
exec(compile(_src, 'kit_toqui2.py', 'exec'))
import numpy as np, tex_np as N_
CEN = srgb('#c9c4c6')     # ceniza
BRU = srgb('#9fc0cf')     # bruma: color del aire del Mundo 3

# ======================= SUELO EN LOOP (misma fórmula que gH() de toqui2.js: mantener iguales) =======================
def pared_cx(s, y):
    """Pie de la pared (m desde el centro); s = +1 izquierda de la pantalla, -1 derecha."""
    per = TAU / TL; return 11.8 + .9 * math.sin(per * y + 1.3 * s) + .4 * math.sin(per * 2 * y + .7 * s)
def ground_h(x, y):
    ax = abs(x); per = TAU / TL
    if ax < PW: return .03 * (1 - (ax / PW) ** 2)
    s = 1 if x > 0 else -1; d = ax - pared_cx(s, y)
    und = (.16 * math.sin(y * per * 2 + x * .3) + .1 * math.sin(y * per * 3 - x * .17 + 1)) * sstep(PW + .6, PW + 3, ax)
    alto = (4.7 + .7 * math.sin(per * y + s)) * sstep(0, .5, d)
    return sstep(PW, PW + 1.2, ax) * .15 + und + alto + sstep(14, 52, ax) * (9 + 1.6 * math.sin(y * per + ax * .07 + s))

def suelo_costado(far=False):
    """Piso del cañón (ceniza y musgo) hasta la pared, y suelo del bosque arriba de ella."""
    def col(p, n, i):
        ax = abs(p.x); d = ax - pared_cx(1 if p.x > 0 else -1, p.y); return mix(WHITE, Vector((.52, .58, .56)), sstep(1.0, 3.5, d) * .7 + sstep(-1.6, -.1, d) * .4 * (d < .6))
    parts = []; ny = int(TL / (1.0 if not far else 2.4)); uv = lambda p: (p.x / 8, p.y / 8)
    for s in (-1, 1):
        parts.append(grid(sorted(s * x for x in (7.9, 8.8, 9.7, 10.6, 11.5, 12.4, 13.3)), ny, uv, col))
        for x in list(range(len(parts[-1].v))):
            v = parts[-1].v[x]; v.z = min(v.z, .5)       # el piso sigue por debajo de las columnas
        parts.append(grid(sorted(s * x for x in ([12.9, 13.9, 14.9, 16.2, 17.6, 19.4] if not far else [12.9, 15, 18]) + [21.5, 25, 29, 34, 40, 47, 55, 64, 75]), ny, uv, col))
        for v in parts[-1].v:
            if abs(v.x) < 13.95: v.z = ground_h(s * 14.5, v.y) - .12
    return parts

def bas_col(seed):
    """Basalto: gris azulado con óxido tenue y líquenes; ceniza y musgo en la tapa de cada columna."""
    A, B = srgb('#565763'), srgb('#8d8e9a')
    def f(p, n, i):
        if n.z > .6: return mix(mix(CEN * .92, srgb('#6f8a45'), sstep(.0, .35, hsh(p * .45, 4))), CEN, .15)
        k = .5 + .5 * hsh(Vector((p.x * 3, p.y * 3, seed)), 2); c = mix(A, B, k) * (.72 + .34 * sstep(-.3, 3.5, p.z)) * (1 - .22 * (math.sin(p.z * 5.2 + k * 9) > .9))
        c = mix(c, srgb('#8a6350'), sstep(.25, .55, hsh(Vector((p.x * .5, p.y * .5, p.z * .3)), 9)) * .45); return mix(c, srgb('#6d8748'), sstep(.3, .6, hsh(p * .8, 12)) * .5)
    return f
def columna(x, y, z0, h, r, col, s, bisel=True):
    """Columna hexagonal de caras planas (solo las que se ven desde la pista)."""
    P = Part(col); rot = math.pi / 6; pr = [(r, z0), (r, z0 + h - .07), (r * .86, z0 + h)] if bisel else [(r, z0), (r, z0 + h)]
    ring = [[(x + math.cos(rot + k * TAU / 6) * q, y + math.sin(rot + k * TAU / 6) * q, z) for k in range(6)] for (q, z) in pr]
    for k in range(6):
        am = rot + (k + .5) * TAU / 6
        if s and math.cos(am) * s > .6: continue
        for j in range(len(pr) - 1):
            b = len(P.v); P.v += [Vector(ring[j][k]), Vector(ring[j][(k + 1) % 6]), Vector(ring[j + 1][(k + 1) % 6]), Vector(ring[j + 1][k])]; P.f.append((b, b + 1, b + 2, b + 3))
    b = len(P.v); P.v += [Vector(q) for q in ring[-1]]; P.f.append(tuple(range(b, b + 6))); return P
def paredes(far=False):
    """Las dos paredes de columnas basálticas del cañón, con columnas rotas y peldaños al pie."""
    parts = []; rnd = random.Random(21); n = 22 if not far else 14; sp = TL / n
    for s in (-1, 1):
        for r in range(4 if not far else 1):
            for j in range(n):
                y = -TL / 2 + (j + (.25 if r % 2 else .75)) * sp; d = -.75 + r * .84 if not far else .3
                x = s * (pared_cx(s, y) + d); top = ground_h(s * (pared_cx(s, y) + 2.2), y); q = rnd.random()
                h = top * {0: rnd.uniform(.08, .5) if q < .75 else 0, 1: rnd.uniform(.62, .95) if q < .85 else .35, 2: rnd.uniform(.93, 1.04), 3: rnd.uniform(1.0, 1.05)}[r if not far else 2]
                if h <= .05: continue
                parts.append(columna(x, y, -.1, h + .1, sp * .60 if not far else sp * .62, bas_col(r * 40 + j + s), s, not far))
    return parts

# ======================= PLANTAS =======================
def polvo(c, p, n, k=.55): return mix(c, CEN, sstep(.62, 1, n.z) * k * (.55 + .45 * hsh(p * .9, 3)))
def araucaria_v(seed, H=11.0, R=3.6, pisos=5):
    """Araucaria adulta (Araucaria araucana): tronco recto y desnudo, copa de paraguas en pisos con brazos que se levantan en la punta."""
    rnd = random.Random(seed); bk = lambda p, n, i: mix(srgb('#574a44'), srgb('#94857a'), .5 + .5 * math.sin(p.z * 8 + 2 * hsh(p * .8)))
    parts = [tube(lambda t: (.18 * math.sin(t * 2 + seed), 0, H * .96 * t), lambda t, a: .36 * (1 - .55 * t) * (1 + .8 * math.exp(-t * 12)), 9, 7, bk, cap1=False)]
    for k in range(pisos):
        u = k / (pisos - 1); z = H * (.62 + .36 * u); r = R * (1 - .72 * u ** 1.5); nb = 9 if k < 3 else 7; a0 = rnd.uniform(0, TAU)
        def fc(p, n, i, z=z, r=r):
            q = math.hypot(p.x, p.y) / r; return polvo(mix(mix(srgb('#1d4a35'), srgb('#3f7f4a'), sstep(-.3, .9, n.z)), srgb('#8fb765'), sstep(.6, 1.05, q) * .5), p, n)
        P = Part(fc); c = P.add_v((0, 0, z + .5)); cb = P.add_v((0, 0, z - .35)); T1 = []; T2 = []; B = []
        for j in range(nb * 2):          # estrella de brazos gruesos: puntas arriba, valles hundidos
            a = a0 + j * TAU / nb / 2; pt = j % 2 == 0; q = r * (rnd.uniform(.9, 1.08) if pt else .5); zz = z + (.32 * r / 3 if pt else -.05)
            T1.append(P.add_v((math.cos(a) * q * .55, math.sin(a) * q * .55, z + (.34 if pt else .12)))); T2.append(P.add_v((math.cos(a) * q, math.sin(a) * q, zz))); B.append(P.add_v((math.cos(a) * q * .6, math.sin(a) * q * .6, z - .28)))
        m = nb * 2
        for j in range(m):
            j2 = (j + 1) % m; P.f += [(c, T1[j], T1[j2]), (T1[j], T2[j], T2[j2], T1[j2]), (T2[j], B[j], B[j2], T2[j2]), (B[j], cb, B[j2])]
        parts.append(P)
    return parts
def arau_joven(seed, H):
    """Araucaria joven: pirámide de pisos desde el suelo."""
    parts = araucaria_v(seed, H, 2.0, 5)
    for P in parts[1:]:
        for v in P.v: v.z = H * .98 - (H * .98 - v.z) * 2.15       # estira los pisos hasta el suelo
    return parts
_ci = cicada; _he = helecho_arb; _ar = arbusto
def ceniza(parts, k=.5):
    for P in parts:
        f = P.col; P.col = lambda p, n, i, f=f: polvo(f(p, n, i), p, n, k)
    return parts

# ======================= FONDO =======================
def volcan_g(seed=7, R=105, H=74):
    """Gran volcán compuesto: cono empinado con quebradas profundas, cráter mordido, abanicos de ceniza clara y bosque al pie."""
    N = 64 if not FAST else 30; P = Part(None); idx = {}
    def h(x, y):
        r = math.hypot(x, y) / R
        if r >= 1: return 0.0
        a = math.atan2(y, x); g = 1 - abs(noise.noise(Vector((math.cos(a) * 3.2, math.sin(a) * 3.2, seed + r * .8)))) * 2
        v = H * (.86 * (1 - r) ** 2.1 + .14 * (1 - r)) ; v *= 1 + .16 * g * sstep(.06, .3, r) * sstep(1, .6, r)
        bo = H * (.80 + .035 * math.sin(a * 2 + .6) + .02 * math.sin(a * 5))
        return min(v, bo) - (H * .10 * sstep(.075, .02, r) if v > bo else 0) + .9 * noise.noise(Vector((x * .11, y * .11, seed)))
    for j in range(N + 1):
        for i in range(N + 1):
            f = lambda u: math.copysign(abs(u) ** 1.35, u) * R      # malla más fina cerca del cráter
            x = f(i / N * 2 - 1); y = f(j / N * 2 - 1); idx[i, j] = P.add_v((x, y, h(x, y) - (3 if math.hypot(x, y) > R * .98 else 0)))
    for j in range(N):
        for i in range(N): P.f.append((idx[i, j], idx[i + 1, j], idx[i + 1, j + 1], idx[i, j + 1]))
    def vc(p, n, i):
        lit = max(0.0, n.dot(SUN)); r = math.hypot(p.x, p.y) / R; a = math.atan2(p.y, p.x); q = noise.noise(Vector((math.cos(a) * 6, math.sin(a) * 6, r * 1.5 + 4)))
        c = mix(srgb('#3f3a48'), srgb('#7f7480'), sstep(0, .85, lit)); c = mix(c, srgb('#7d5a55'), sstep(.1, .4, noise.noise(Vector((p.x * .05, p.y * .05, p.z * .06)))) * .4)
        c = mix(c, srgb('#cfc7c9'), sstep(.0, .3, q) * sstep(.62, .2, r) * .85); c = mix(c, srgb('#ddd5d4'), sstep(.2, .08, r) * .6)
        b = sstep(H * .20, H * .09, p.z + 6 * noise.noise(Vector((p.x * .06, p.y * .06, 2)))); c = mix(c, mix(srgb('#1f3f35'), srgb('#4a7350'), lit) * (.85 + .3 * hsh(p * .35, 6)), b); return mix(c, BRU, sstep(H * .36, H * .12, p.z) * .92)   # bruma al pie: se funde con el aire del cañón
    P.col = vc; return [P]
def cordon(seed, R, H, nk, N):
    """Cordón de cerros boscosos con frentes de basalto."""
    P = monte(seed, R, H, nk, N)[0]
    def cc(p, n, i):
        lit = max(0.0, n.dot(SUN)); g = mix(srgb('#1e4336'), srgb('#4d7d4c'), sstep(0, .9, lit)) * (.8 + .4 * hsh(p * .42, seed)); st = sstep(.72, .5, n.z)
        k = .5 + .5 * math.sin(math.atan2(p.y, p.x) * 60 + noise.noise(p * .1) * 3); return mix(mix(polvo(g, p, n, .3), mix(srgb('#4a4754'), srgb('#85818c'), lit * .7 + k * .3), st), BRU, .62)
    P.col = cc; return [P]
def bosque_lejos():
    P = vega()[0]
    def gc(p, n, i): return mix(mix(srgb('#1f4636'), srgb('#46754a'), .5 + .5 * noise.noise(Vector((p.x * .12, p.y * .16, 9)))), BRU, sstep(-45, 10, p.y) * .85)
    P.col = gc; return [P]

# ======================= DETALLES DEL TRAMO =======================
def deco():
    """Borde de la calzada: columnitas de basalto de distinto alto, helechos bajos, y montoncitos de ceniza."""
    parts = []; rnd = random.Random(8)
    for s in (-1, 1):
        y = -TL / 2 + .5
        while y < TL / 2 - .3:
            x = s * (PW + .22 + rnd.uniform(-.06, .12)); h = rnd.choice((.12, .2, .2, .34, .55)); parts.append(columna(x, y, -.05, h + .1, .3, bas_col(int(y * 9)), 0, True))
            if rnd.random() < .45: parts.append(columna(x + s * .5, y + rnd.uniform(-.2, .2), -.05, h * rnd.uniform(1.1, 2.0) + .12, .3, bas_col(int(y * 9) + 3), 0, True))
            y += rnd.uniform(.62, 1.15)
        y = -TL / 2 + .8
        while y < TL / 2 - .6:           # helechos bajos entre las columnitas
            x = s * (PW + 1.25 + rnd.uniform(-.1, .9)); z = ground_h(x, y); fc = lambda p, n, i, x=x, y=y: polvo(mix(srgb('#2c6a3a'), srgb('#8cc45e'), sstep(0, .8, math.hypot(p.x - x, p.y - y))), p, n, .35)
            for k in range(6): parts.append(frond((x, y, z), k / 6 * TAU + rnd.uniform(-.3, .3), rnd.uniform(.55, .85), .13, .55, .5, fc, segs=4))
            y += rnd.uniform(1.8, 3.0)
    for k in range(10):    # piedrecitas de escoria sobre la calzada
        x = rnd.uniform(-PW + .4, PW - .4); y = rnd.uniform(-TL / 2 + .4, TL / 2 - .4); r = rnd.uniform(.05, .1)
        parts.append(blob((x, y, ground_h(x, y)), (r * 1.4, r, r * .6), 0, lambda p, n, i: mix(srgb('#3c3843'), srgb('#7a7280'), sstep(-.2, .9, n.z)), amp=.2, seed=k))
    return parts

# ======================= TEXTURAS (numpy, sin costura) =======================
def t_suelo(X, Y):
    """Suelo de ceniza volcánica con musgo y escoria; se repite cada 8 m."""
    n1 = N_.ruido(X, Y, 8, 8, 2.6, 1); n2 = N_.ruido(X, Y, 8, 8, .8, 2); n3 = N_.ruido(X, Y, 8, 8, .16, 3, 2)
    A = N_.mix(N_.C('#8a8587'), N_.C('#a7a09f'), N_.ss(.3, .7, n2)); A = N_.mix(A, N_.C('#6b666d'), N_.ss(.55, .8, n3) * .5)
    m = N_.ss(.46, .60, n1 * .65 + n2 * .35); A = N_.mix(A, N_.mix(N_.C('#4e7038'), N_.C('#86a24f'), N_.ss(.3, .75, n3)), m * .92)
    d, e, k = N_.celdas(X % 8, Y % 8, 8, 8, N_.puntos(8, 8, .42, 4)); r = np.random.default_rng(5).random(k.max() + 1)[k]
    pi = (r > .72) * (1 - N_.ss(.05 + r * .05, .07 + r * .06, d)); A = N_.mix(A, N_.mix(N_.C('#4a4650'), N_.C('#77717c'), N_.ss(0, .1, d)), pi); return A
def t_pista():
    """Calzada de los gigantes: hexágonos de basalto gastados, con ceniza clara en las juntas; el borde sigue los hexágonos."""
    X, Y = N_.grilla(1024, 1536, 16, 24, -8, 0); n1 = N_.ruido(X, Y, 16, 24, 3.2, 11); n2 = N_.ruido(X, Y, 16, 24, .7, 12); n3 = N_.ruido(X, Y, 16, 24, .14, 13, 2)
    ny = 20; py = 24 / ny; px = 16 / round(16 / (py * .866)); rg = np.random.default_rng(6); pts = np.array([((i + .5) * px - 8, (j + (.25 if i % 2 else .75)) * py) for i in range(int(round(16 / px))) for j in range(ny)]); ctr = pts + (rg.random(pts.shape) - .5) * .2
    d, e, k = N_.celdas(X + (n2 - .5) * .10, Y + (n3 - .5) * .05, 16, 24, ctr); r = rg.random(len(ctr)); T = np.stack([N_.C(c) for c in ('#777783', '#85848f', '#6b6b78', '#918c93', '#7c7480')])[(r * 5).astype(int)][k]
    A = T * (.93 + .14 * n2[..., None]); A = N_.mix(A, N_.C('#a8a3a8'), N_.ss(.16, .05, np.abs(e - .1)) * .35); A = N_.mix(A, N_.C('#565461'), N_.ss(.55, .85, n3) * .35)
    A = N_.mix(A, N_.C('#cbc5c2'), N_.ss(.52, .72, n1 * .6 + n2 * .4) * .55)                                            # ceniza barrida por el viento
    A = N_.mix(A, N_.C('#3e3b47'), 1 - N_.ss(.015, .05, e)); A = N_.mix(A, N_.C('#d6d0cc'), (1 - N_.ss(.0, .035, e)) * N_.ss(.45, .6, n1) * .85)
    dentro = (np.abs(ctr[:, 0]) + (r - .5) * .5 < 5.45)[k]; S = t_suelo(X, Y); S = N_.mix(S, N_.C('#35323c'), (1 - N_.ss(5.3, 6.5, np.abs(X))) * .55)
    return np.where(dentro[..., None], A, S)

# ======================= ARMADO =======================
for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
for m in list(bpy.data.meshes): bpy.data.meshes.remove(m)
R_ = 8 if FAST else 24
ASSETS = [
    ('pista_piedra', suelo_pista, dict(dist=3.0, ground=False, rays=R_, mat='pista')),
    ('pista_costado', suelo_costado, dict(dist=3.0, ground=False, rays=R_, mat='suelo')),
    ('pista_costado_far', lambda: suelo_costado(True), dict(dist=3.0, ground=False, rays=(8 if FAST else 16), mat='suelo')),
    ('paredes', paredes, dict(dist=1.6, ground=False, rays=R_, sunmin=.6)), ('paredes_far', lambda: paredes(True), dict(dist=1.6, ground=False, rays=R_, sunmin=.6)),
    ('pista_deco', deco, dict(dist=.8, rays=(8 if FAST else 16), sunmin=.6)),
    ('cordon_1', lambda: cordon(1, 66, 34, 3, 44), dict(dist=25, ground=False, rays=R_, sunmin=.75)), ('cordon_2', lambda: cordon(5, 58, 26, 2, 40), dict(dist=25, ground=False, rays=R_, sunmin=.75)),
    ('volcan', volcan_g, dict(dist=25, ground=False, rays=R_, sunmin=.7)), ('vega', bosque_lejos, dict(dist=4, ground=False, rays=(6 if FAST else 12), sunmin=.8)),
    ('araucaria', lambda: araucaria_v(3), dict(dist=3.0)), ('araucaria_2', lambda: araucaria_v(8, 8.6, 3.0, 4), dict(dist=3.0)), ('arau_joven', lambda: arau_joven(5, 5.0), dict(dist=2.0)),
    ('cicada', lambda: ceniza(_ci(4)), dict(dist=1.5)), ('helecho_arb', lambda: ceniza(_he(5)), dict(dist=1.5)), ('arbusto', lambda: ceniza(_ar(6)), dict(dist=1.0)),
    ('roca_1', lambda: [columna(math.cos(k * 2.4) * .33 * k ** .5, math.sin(k * 2.4) * .33 * k ** .5, -.1, (1.9, 1.3, 1.5, .8, 1.0, .5, .4)[k], .36, bas_col(k), 0) for k in range(7)], dict(dist=1.5)),
    ('roca_2', lambda: ceniza(bomba(), .8), dict(dist=1.5)),
    ('hueso_chico', lambda: hueso(1.5, .13, 7, False), dict(dist=.8)),
    ('obst_tronco', lambda: hueso(3.6, .3, 1, False), dict(dist=1.5)), ('obst_roca', bomba, dict(dist=1.5)), ('obst_tocon', trio_columnas, dict(dist=1.5)),
    ('moneda_dino', moneda, dict(dist=.3, ground=False, sunmin=1.0)),
]
only = [a for a in sys.argv if a.startswith('--only=')]
if only: keep = only[0][7:].split(','); ASSETS = [a for a in ASSETS if a[0] in keep]
_X, _Y = N_.grilla(512, 512, 8, 8); _tx = os.path.join(OUT, 'tex')
TEX = {'pista': N_.imagen('pista', t_pista(), _tx), 'suelo': N_.imagen('suelo', t_suelo(_X, _Y), _tx), 'roca_t': N_.imagen('roca_t', N_.roca(), _tx), 'follaje': N_.imagen('follaje', N_.follaje(), _tx)}
def tex_mat(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; bs = t.nodes.get('Principled BSDF')
    im = t.nodes.new('ShaderNodeTexImage'); im.image = TEX[name]; t.links.new(im.outputs['Color'], bs.inputs['Base Color']); bs.inputs['Roughness'].default_value = .8; return m
MATS = {k: tex_mat(k) for k in TEX}
MATK = {n: 'roca_t' for n in ('paredes', 'paredes_far', 'cordon_1', 'cordon_2', 'volcan', 'roca_1', 'roca_2', 'hueso_chico', 'obst_tronco', 'obst_roca', 'obst_tocon')}
MATK['vega'] = 'suelo'; MATK.update({n: 'follaje' for n in ('araucaria', 'araucaria_2', 'arau_joven', 'cicada', 'helecho_arb', 'arbusto')})
UVL = {'vega': 8, 'cordon_1': 18, 'cordon_2': 18, 'volcan': 24, 'obst_tronco': 2.4, 'hueso_chico': 2.4, 'araucaria': 2.6, 'araucaria_2': 2.6, 'arau_joven': 2.2}
mat = bpy.data.materials.new('toqui3'); mat.use_nodes = True
nt = mat.node_tree; bsdf = nt.nodes.get('Principled BSDF'); vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'
nt.links.new(vc.outputs['Color'], bsdf.inputs['Base Color']); bsdf.inputs['Roughness'].default_value = .6
for name, fn, kw in ASSETS:
    t0 = time.time(); mk = kw.pop('mat', None) or MATK.get(name); parts = fn()
    if mk in ('roca_t', 'follaje', 'suelo'): uvs(parts, UVL.get(name, 3.0))
    ob = to_object(name, parts); bake(ob, **kw); ob.data.materials.append(MATS[mk] if mk else mat)
    if name in ('paredes', 'paredes_far', 'roca_1'):
        for p in ob.data.polygons: p.use_smooth = False
    print('%-18s %6d tris  %.1fs' % (name, sum(len(p.vertices) - 2 for p in ob.data.polygons), time.time() - t0), flush=True)
for ob in bpy.data.objects: ob['dr_kit'] = 1
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'toqui3_kit.blend'))
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, 'toqui3_kit.glb'), export_format='GLB', export_apply=True, export_vertex_color='ACTIVE',
                          export_normals=True, export_texcoords=True, export_materials='EXPORT', export_image_format='JPEG', export_jpeg_quality=88, export_extras=False, export_yup=True)
print('ok', os.path.getsize(os.path.join(OUT, 'toqui3_kit.glb')))
