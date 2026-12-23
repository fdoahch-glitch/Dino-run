# Kit 3D "Loma Koken 3" (Dino Run) — Mundo del Gonkoken con paisaje propio: LA COSTA.
# Pedido del dueño (23-dic): Hornitos, Toqui y Loma Koken se veían iguales (agua a la izquierda). Aquí el mar abierto está a la DERECHA:
#   se corre por arena firme con marcas de olas; a la derecha playa, rompiente y mar hasta el horizonte con islotes y un arco de roca;
#   a la izquierda dunas, un acantilado bajo de arenisca clara y árboles inclinados por el viento del mar. Una manada de Gonkoken en la orilla.
# Ciencia: Gonkoken nanoi (Formación Dorotea, ~72 Ma, Magallanes): areniscas de delta y costa, con ammonites, conchas y madera fósil.
# Reutiliza las herramientas de kit_magallanes2.py (hasta su sección ARMADO), sin modificarlo (kit_cerroguido2.py también lo usa).
# Uso:  python kit_lomakoken3.py <salida_dir> [--fast] [--only=a,b]   → lomakoken3_kit.glb + lomakoken3_kit.blend
import os, sys
_AQ = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, _AQ); sys.path.insert(0, os.path.join(_AQ, '..', '..', 'comun'))
_src = open(os.path.join(_AQ, 'kit_magallanes2.py'), encoding='utf-8').read().split('# ======================= ARMADO')[0]
exec(compile(_src, 'kit_magallanes2.py', 'exec'))
import numpy as np, tex_np as N_
MAR = -.55      # nivel del mar

# ======================= SUELO EN LOOP (misma fórmula que gH() de magallanes2.js: mantener iguales) =======================
def orilla_x(y):
    """Línea del agua (m a la derecha del centro)."""
    per = TAU / TL; return 10.6 + .8 * math.sin(per * y + .5) + .35 * math.sin(per * 2 * y + 2)
def acan_x(y):
    """Pie del acantilado (m a la izquierda del centro)."""
    per = TAU / TL; return 14.2 + 1.2 * math.sin(per * y + 2.2) + .6 * math.sin(per * 2 * y + .9)
def ground_h(x, y):
    ax = abs(x); per = TAU / TL
    if ax < PW: return .03 * (1 - (ax / PW) ** 2)
    if x < 0: return sstep(PW, PW + .9, ax) * .12 - 1.5 * sstep(6.4, 6.4 + (orilla_x(y) - 6.4) / .35, ax) - .12 * sstep(6.4, 9, ax)
    d = x - acan_x(y); und = (.22 * math.sin(y * per * 2 + x * .5) + .14 * math.sin(y * per * 3 - x * .3 + 1)) * sstep(PW + .6, PW + 3, ax)
    return sstep(PW, PW + 1.4, ax) * .3 + und + .6 * sstep(9, 13, ax) + (3.3 + .5 * math.sin(per * y + 1)) * sstep(0, 1.1, d) + sstep(20, 66, ax) * (7 + 1.4 * math.sin(y * per + ax * .05))

def suelo_costado(far=False):
    """Izquierda: duna con pasto hasta el acantilado y pradera arriba."""
    ny = int(TL / (1.0 if not far else 2.4)); uv = lambda p: (p.x / 8, p.y / 8)
    col = lambda p, n, i: mix(WHITE, Vector((.9, .97, 1.0)), sstep(22, 60, p.x))
    a = grid([7.9, 9, 10.1, 11.2, 12.3, 13.4, 14.5, 15.8, 16.6] if not far else [7.9, 10.5, 13, 16.6], ny, uv, col)
    for v in a.v: v.z = min(v.z, ground_h(9, v.y) + .7)
    b = grid([15.4, 16.6, 18, 19.6, 21.4, 23.5, 26, 29, 33, 38, 44, 51, 60, 72], ny, uv, col)
    for v in b.v:
        if v.x < 17: v.z = ground_h(17.5, v.y) - .1
    return [a, b]
def playa(far=False):
    """Derecha: playa de arena que baja al mar; arena mojada y oscura junto al agua."""
    def col(p, n, i):
        d = orilla_x(p.y) - abs(p.x); c = mix(WHITE, Vector((.62, .58, .56)), sstep(2.0, .3, d)); return mix(c, Vector((.45, .62, .66)), sstep(-.4, -2.5, d))
    xs = [-7.9, -8.6, -9.2, -9.8, -10.4, -11, -11.7, -12.6, -14] if not far else [-7.9, -9.4, -11, -14]
    return [grid(sorted(xs), int(TL / (1.0 if not far else 2.4)), lambda p: (p.x / 8, p.y / 8), col)]

CAP = [srgb(c) for c in ('#e6d5ad', '#cdb487', '#f0e4c4', '#b99c74', '#dcc79c', '#c9bfa8')]
def capas(p, seed=0):
    k = (p.z + .25 * noise.noise(Vector((p.x * .2, p.y * .2, seed)))) / .5; f = k - math.floor(k); i = int(math.floor(k)) % 6
    return mix(CAP[i], CAP[(i + 1) % 6], sstep(.8, .97, f)) * mix(1, .66, sstep(0, .06, f) * sstep(.16, .06, f))
def acantilado(far=False):
    """Acantilado bajo de arenisca clara, gastado por el mar: contrafuertes redondeados, cuevitas al pie y pasto que cuelga del borde."""
    def sc(p, n, i):
        t = sstep(.6, .85, n.z) * sstep(2.6, 3.4, p.z); c = capas(p) * (.88 + .22 * hsh(p * 1.3, 5)); c = mix(c, srgb('#8d7d66'), sstep(1.5, .5, p.z) * .55)
        return mix(c, mix(srgb('#5f8f45'), srgb('#9cc46a'), .5 + .5 * hsh(p * .8, 3)), max(t, sstep(3.3, 3.9, p.z) * sstep(.0, .5, n.z)))
    nx, ny = (15, 40) if not far else (6, 14); P = Part(sc); g = []; per = TAU / TL
    for j in range(ny + 1):
        y = -TL / 2 + j * TL / ny; x0 = acan_x(y); z0 = ground_h(x0 - .6, y) - .25; z1 = ground_h(17.4, y) + .03; row = []
        for i in range(nx + 1):
            u = i / nx; w = sstep(.06, .62, u); z = z0 + (z1 - z0) * w
            r = (.55 * math.sin(per * 5 * y + 1) + .3 * math.sin(per * 11 * y + z * .7) + .12 * math.sin(z * 11)) * math.sin(math.pi * min(1, u * 1.35)) ** .7 - .55 * math.exp(-((z - z0 - .55) / .35) ** 2) * (.5 + .5 * math.sin(per * 3 * y)) * -1
            x = x0 - .5 + 1.5 * w ** 1.6 + max(0, u - .55) * 4.4 - (.28 if .5 < u < .68 else 0); row.append(P.add_v((x - r * .55 * (u < .72), y, z)))
        g.append(row)
    for j in range(ny):
        for i in range(nx): P.f.append((g[j][i], g[j][i + 1], g[j + 1][i + 1], g[j + 1][i]))
    if far: return [P]
    parts = [P]; rnd = random.Random(12)
    for k in range(9):      # bloques caídos
        y = rnd.uniform(-TL / 2 + .7, TL / 2 - .7); x = acan_x(y) - rnd.uniform(.5, 1.6); r = rnd.uniform(.25, .6)
        parts.append(superblob((x, y, ground_h(x, y) + r * .25), (r * 1.3, r, r * .75), 1, lambda p, n, i, k=k: capas(p + Vector((0, 0, k * .37)), k) * mix(.7, 1.05, sstep(-.3, .9, n.z)), e=.5, seed=k))
    return parts

def mar():
    """Mar abierto (quieto; la textura se desliza): turquesa junto a la playa, azul profundo hacia el horizonte."""
    xs = [-8.4, -11, -13, -16, -20, -26, -34, -46, -64, -90, -130, -190, -270, -380, -520]; ys = [38, 26, 14, 2] + [-10 * k for k in range(1, 20)] + [-215, -240, -270, -310, -360]
    def c(p, n, i):
        a = -p.x; c = mix(srgb('#8fd8d2'), srgb('#3fa3b8'), sstep(10, 17, a)); return mix(c, srgb('#1f6d98'), sstep(16, 60, a))
    P = Part(c, uv=lambda p: (p.x / 16, p.y / 16)); g = [[P.add_v((x, y, MAR)) for x in reversed(xs)] for y in reversed(ys)]
    for j in range(len(ys) - 1):
        for i in range(len(xs) - 1): P.f.append((g[j][i], g[j][i + 1], g[j + 1][i + 1], g[j + 1][i]))
    return [P]

# ======================= PLANTAS Y ROCAS =======================
def al_viento(parts, k=.42, H=7.5):
    """Inclina la copa hacia tierra adentro (el viento viene del mar)."""
    for P in parts:
        f = P.col; org = {}
        for v in P.v:
            t = max(0, v.z) / H; v.x += k * H * t ** 1.8; v.z *= 1 - .14 * t
    return parts
def pasto_duna(seed, n=30):
    """Mata de pasto de duna: hojas finas arqueadas verde azuladas con puntas doradas."""
    rnd = random.Random(seed); parts = []
    def cc(p, nn, i): return mix(srgb('#5f8f62'), srgb('#e6dc9a'), sstep(.1, 1.0, p.z))
    for b in range(n):
        a = rnd.uniform(0, TAU); hh = rnd.uniform(.6, 1.15); le = rnd.uniform(.15, .7); ca, sa = math.cos(a), math.sin(a); o = rnd.uniform(0, .25)
        parts.append(tube(lambda t, ca=ca, sa=sa, hh=hh, le=le, o=o: (ca * (o + le * t * t) + .25 * t * t, sa * (o + le * t * t), hh * t * (1 - .2 * t)), lambda t, a2: .035 * (1 - .85 * t), 3, 3, cc, cap1=False))
    return parts
def madero(seed=4):
    """Tronco blanqueado que trajo el mar."""
    rnd = random.Random(seed)
    def c(p, n, i): return mix(srgb('#a89f92'), srgb('#efe8dc'), .5 + .5 * math.sin(math.atan2(p.z - .3, p.y) * 7 + 2 * hsh(p, seed))) * mix(.75, 1.05, sstep(-.5, .8, n.z))
    tr = lambda t: Vector((-1.9 + 3.8 * t, .25 * math.sin(t * 4), .3 + .12 * math.sin(t * 3))); parts = [tube(tr, lambda t, a: .3 * (1 - .5 * t) * (1 + .08 * math.sin(a * 5)), 12, 8, c, cap0=True, cap1=True)]
    for (t0, a, L) in ((.2, 1.9, .8), (.5, 1.2, 1.1), (.75, 2.2, .7), (.03, 2.8, .6), (.03, .6, .5)):
        q = tr(t0); parts.append(tube(lambda t, q=q, a=a, L=L: (q.x + .35 * L * t, q.y + math.cos(a) * L * t, q.z + math.sin(a) * L * t), lambda t, a2: .1 * (1 - .75 * t), 4, 5, c))
    return parts
def roca_mar(seed, r=1.0):
    """Roca negra de rompiente con algas y corona clara."""
    def c(p, n, i):
        b = mix(srgb('#3f4650'), srgb('#7d8790'), sstep(-.2, .9, n.z)) * (.88 + .2 * hsh(p * 1.8, seed)); b = mix(b, srgb('#3f6d3f'), sstep(.55, .15, p.z) * .7); return mix(b, srgb('#e9e6da'), sstep(.75, 1, n.z) * sstep(.0, .3, hsh(p * 2.2, 3)) * .6)
    return [superblob((0, 0, .35), (1.3 * r, r, .95 * r), 2, c, e=.6, amp=.25, seed=seed, freq=1.7), superblob((1.2 * r, .5 * r, .1), (.7 * r, .6 * r, .5 * r), 1, c, e=.6, amp=.25, seed=seed + 1)]

# ======================= FONDO =======================
def islote(seed, R, H, arco=False):
    """Farallón de arenisca clara con pasto arriba; con arco=True, el mar le abrió una puerta."""
    P = Part(None); N, M = 40, 16; idx = {}
    for j in range(M + 1):
        for i in range(N):
            a = i / N * TAU; t = j / M; z = H * min(1, t * 1.25); q = 1.12 - .2 * t + .1 * math.exp(-((t - .8) / .1) ** 2) if t < .8 else (1.0 - (t - .8) / .2 * .98) * .98
            q *= 1 + .16 * noise.noise(Vector((math.cos(a) * 1.8, math.sin(a) * 1.8, seed + z * .03))) + .05 * math.sin(a * 13 + z * .3)
            zz = z + (.06 * H * noise.noise(Vector((math.cos(a) * q * 2, math.sin(a) * q * 2, seed))) if t >= .8 else 0); idx[i, j] = P.add_v((math.cos(a) * q * R, math.sin(a) * q * R * .55, zz - 2))
    for j in range(M):
        for i in range(N): P.f.append((idx[i, j], idx[(i + 1) % N, j], idx[(i + 1) % N, j + 1], idx[i, j + 1]))
    def c(p, n, i):
        lit = sstep(-.1, .9, n.dot(SUN)); k = p.z / (H * .13) + .4 * noise.noise(p * .06); f = k - math.floor(k); q = int(math.floor(k)); b = mix(CAP[q % 6], CAP[(q + 1) % 6], sstep(.8, .97, f)) * (.62 + .45 * lit)
        b = mix(b, srgb('#5d5a54'), sstep(H * .12, 0, p.z) * .7); return mix(b, mix(srgb('#55883f'), srgb('#97c063'), lit), sstep(.55, .8, n.z) * sstep(H * .6, H * .8, p.z)) * .8 + srgb('#c3ced8') * .2
    P.col = c
    if not arco: return [P]
    parts = [P]     # el arco: un brazo de roca que baja al agua
    def path(t): a = math.pi * t; return (R * .7 + R * .75 * (1 - math.cos(a)), 0, H * .62 * math.sin(a) ** .8 - 2)
    parts.append(tube(path, lambda t, a: H * .16 * (1 + .25 * math.sin(a * 3 + t * 9) + .5 * abs(t - .5)), 18, 10, c, cap1=True)); return parts
def cabo():
    """Cabo lejano: acantilados claros que se internan en el mar desde la izquierda, con pradera y bosque arriba."""
    W, NX, NY = 190, 84, 18; P = Part(None); idx = {}
    for j in range(NY + 1):
        for i in range(NX + 1):
            x = (i / NX) * W; y = (j / NY - .5) * 70; e = sstep(0, 14, x + 5 * noise.noise(Vector((y * .08, 1, 2)))); fr = sstep(33, 27, y + 5 * noise.noise(Vector((x * .06, 3, 1))) + 2 * noise.noise(Vector((x * .2, 3, 4))))
            z = (17 + 15 * sstep(10, 120, x) + 5 * noise.noise(Vector((x * .025, y * .03, 5)))) * e * fr + 9 * sstep(20, -20, y) * e * sstep(30, 110, x); idx[i, j] = P.add_v((x, y, z - 2))
    for j in range(NY):
        for i in range(NX): P.f.append((idx[i, j], idx[i + 1, j], idx[i + 1, j + 1], idx[i, j + 1]))
    def c(p, n, i):
        lit = max(0, n.dot(SUN)); k = p.z / 3.2 + .6 * noise.noise(p * .05); f = k - math.floor(k); q = int(math.floor(k)); rk = mix(CAP[q % 6], CAP[(q + 1) % 6], sstep(.8, .97, f)) * (.7 + .4 * lit)
        g = mix(srgb('#4f8a48'), srgb('#93c268'), sstep(0, .9, lit)); g = mix(g, srgb('#2f6b40'), sstep(.1, .35, noise.noise(Vector((p.x * .07, p.y * .07, 3)))) * .8); return mix(mix(g, rk, sstep(.8, .5, n.z)), srgb('#c3ced8'), .22)
    P.col = c; return [P]

# ======================= DETALLES DEL TRAMO =======================
def deco():
    """Borde de la pista: a la derecha conchas, algas y piedras redondas; a la izquierda pasto de duna; en la arena, huellas de Gonkoken."""
    parts = []; rnd = random.Random(8)
    for s in (-1, 1):
        y = -TL / 2 + .4
        while y < TL / 2 - .3:       # hilera de cantos rodados claros
            x = s * (PW + .05 + rnd.uniform(-.12, .12)); r = rnd.uniform(.13, .26); c0, c1 = rnd.choice((('#8f9aa2', '#e2e8ea'), ('#b09a80', '#f3e6cd'), ('#7a838c', '#c4ccd2')))
            parts.append(blob((x, y, ground_h(x, y) + r * .3), (r * 1.3, r, r * .75), 1, lambda p, n, i, c0=c0, c1=c1: mix(srgb(c0), srgb(c1), sstep(-.2, .9, n.z)), amp=.1, seed=int(y * 5))); y += rnd.uniform(.5, .95)
    y = -TL / 2 + .6
    while y < TL / 2 - .5:           # pasto de duna
        x = PW + rnd.uniform(.7, 2.3); parts += [xform(P, (x, y, ground_h(x, y)), (0, 0, 0), (.8, .8, .75)) for P in pasto_duna(int(y * 10), 12)]; y += rnd.uniform(1.0, 1.9)
    def cc(a, b): return lambda p, n, i: mix(srgb(a), srgb(b), .5 + .5 * math.sin(math.atan2(p.y, p.x) * 3 + p.z * 40)) * mix(.75, 1.05, sstep(-.2, .9, n.z))
    for k in range(20):              # conchas y caracolas en la playa
        x = -(PW + rnd.uniform(.4, 3.4)); y = rnd.uniform(-TL / 2 + .4, TL / 2 - .4); r = rnd.uniform(.08, .17); a, b = rnd.choice((('#f7d9c4', '#fff6ea'), ('#e8a48f', '#ffe0cf'), ('#c9b7d6', '#f2eaf7'), ('#f0e2b8', '#fffbe8')))
        P = Part(cc(a, b)); m = P.add_v((0, -r * .8, r * .1)); t = P.add_v((0, 0, r * .55)); E_ = [P.add_v((math.cos(q) * r, math.sin(q) * r * (1 if j % 2 else .88), .02)) for j, q in enumerate([math.radians(-40 + 260 * j / 8) for j in range(9)])]
        P.f = [(t, E_[j], E_[j + 1]) for j in range(8)] + [(t, m, E_[0]), (t, E_[8], m)]; parts.append(xform(P, (x, y, ground_h(x, y)), (0, 0, rnd.uniform(0, TAU))))
    for k in range(5):               # algas varadas
        x = -(PW + rnd.uniform(2.2, 3.8)); y = rnd.uniform(-TL / 2 + .8, TL / 2 - .8)
        for q in range(4):
            a = rnd.uniform(0, TAU); L = rnd.uniform(.4, .8); z = ground_h(x, y) + .03
            parts.append(tube(lambda t, a=a, L=L, x=x, y=y, z=z: (x + math.cos(a + t) * L * t, y + math.sin(a + t) * L * t, z + .03), lambda t, a2: .05 * (1 - .6 * t), 4, 3, lambda p, n, i: mix(srgb('#4a3a1e'), srgb('#8a7a34'), sstep(-.2, .9, n.z)), squash=.4))
    return parts

# ======================= TEXTURAS (numpy, sin costura) =======================
def t_arena(X, Y):
    n1 = N_.ruido(X, Y, 8, 8, 2.6, 1); n2 = N_.ruido(X, Y, 8, 8, .5, 2); n3 = N_.ruido(X, Y, 8, 8, .06, 3, 2)
    A = N_.mix(N_.C('#d9c49a'), N_.C('#ecdcb8'), N_.ss(.3, .7, n1)); s = np.sin((X * 5 + (n1 - .5) * 10 + (n2 - .5) * 2.2) * np.pi / 4 * 4); A = N_.mix(A, N_.C('#bda57c'), N_.ss(.2, 1, s) * .45 * N_.ss(.3, .6, n2)); A = N_.mix(A, N_.C('#a08c6c'), N_.ss(.68, .9, n3) * .5); return N_.mix(A, N_.C('#fff7e2'), N_.ss(.72, .95, 1 - n3) * .4)
def t_suelo(X, Y):
    """Duna y pradera costera: pasto verde claro sobre arena."""
    n1 = N_.ruido(X, Y, 8, 8, 2.6, 21); n2 = N_.ruido(X, Y, 8, 8, .7, 22); n3 = N_.ruido(X, Y, 8, 8, .1, 23, 2); A = N_.mix(N_.C('#6f9f4f'), N_.C('#a3c56a'), N_.ss(.3, .72, n2 * .5 + n3 * .5)); A = N_.mix(A, N_.C('#47793c'), N_.ss(.6, .85, n3) * .5)
    return N_.mix(A, t_arena(X, Y), N_.ss(.58, .7, n1 * .7 + n2 * .3))
def t_pista():
    """Arena firme que dejó la marea: marcas de olas de lado a lado, manchas húmedas que reflejan el cielo y conchitas."""
    X, Y = N_.grilla(1024, 1536, 16, 24, -8, 0); n1 = N_.ruido(X, Y, 16, 24, 3.4, 31); n2 = N_.ruido(X, Y, 16, 24, 1.1, 32); n3 = N_.ruido(X, Y, 16, 24, .07, 33, 2); n4 = N_.ruido(X, Y, 16, 24, .35, 34)
    f = Y / 24 * 44 + (n1 - .5) * 3.4 + (n2 - .5) * 1.5 + .25 * np.sin(X * 1.3); s = np.sin(f * 2 * np.pi); fu = N_.ss(.25, .6, n2 * .5 + n1 * .5)
    A = N_.mix(N_.C('#cfbb95'), N_.C('#e6d6b2'), N_.ss(.3, .7, n4)); A = N_.mix(A, N_.C('#a28e6e'), N_.ss(.1, .95, s) * .75 * fu); A = N_.mix(A, N_.C('#f6ead0'), N_.ss(.35, 1, np.sin(f * 2 * np.pi + 2.2)) * .65 * fu)
    hu = N_.ss(.60, .74, n1 * .6 + n2 * .4); A = N_.mix(A, N_.mix(N_.C('#8d948f'), N_.C('#b9cdd2'), N_.ss(.35, .75, n4)), hu * .8); A = N_.mix(A, N_.C('#8a7860'), N_.ss(.7, .92, n3) * .45)
    d, e, k = N_.celdas(X, Y, 16, 24, N_.puntos(16, 24, 1.5, 8)); r = np.random.default_rng(5).random(k.max() + 1)[k]; A = N_.mix(A, N_.C('#fff4e2'), (r > .6) * (1 - N_.ss(.035, .06, d)) * .9)
    ax = np.abs(X); b = ax - 5.45 - (n4 - .5) * .5; A = N_.mix(A, N_.C('#86735a'), N_.ss(-1.0, -.4, b) * (1 - N_.ss(-.15, .1, b)) * .75)
    I = t_suelo(X, Y); D = t_arena(X, Y); L = N_.mix(D, I, N_.ss(6.0, 7.6, X + (n2 - .5) * 1.5)); return N_.mix(A, np.where((X > 0)[..., None], L, D), N_.ss(-.1, .25, b))
def t_agua():
    """Oleaje: crestas claras alargadas sobre azul (casi blanco: el color lo pone el vértice). 16 × 16 m."""
    X, Y = N_.grilla(512, 512, 16, 16); n1 = N_.ruido(X, Y, 16, 16, 4, 41); n2 = N_.ruido(X, Y * .5, 16, 8, 1.0, 42); A = np.broadcast_to(N_.C('#c4d6de'), X.shape + (3,)).copy()
    w = np.sin(X * np.pi / 8 * 5 + (n1 - .5) * 9 + (n2 - .5) * 3); A = N_.mix(A, N_.C('#8fb0c4'), N_.ss(0, 1, -w) * .7); A = N_.mix(A, N_.C('#ffffff'), N_.ss(.75, 1, w) * N_.ss(.45, .7, n2) * .95); return A

# ======================= ARMADO =======================
for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
for m in list(bpy.data.meshes): bpy.data.meshes.remove(m)
R_ = 8 if FAST else 24
ASSETS = [
    ('pista_arena', suelo_pista, dict(dist=3.0, ground=False, rays=R_, mat='pista')),
    ('pista_costado', suelo_costado, dict(dist=3.0, ground=False, rays=R_, mat='suelo')), ('pista_costado_far', lambda: suelo_costado(True), dict(dist=3.0, ground=False, rays=12, mat='suelo')),
    ('playa', playa, dict(dist=2.0, ground=False, rays=8, sunmin=.8, mat='arena')), ('playa_far', lambda: playa(True), dict(dist=2.0, ground=False, rays=8, sunmin=.8, mat='arena')),
    ('acantilado', acantilado, dict(dist=2.0, ground=False, rays=R_, sunmin=.6)), ('acantilado_far', lambda: acantilado(True), dict(dist=2.0, ground=False, rays=R_, sunmin=.6)),
    ('mar', mar, dict(dist=2.0, ground=False, rays=2, sunmin=1.0, mat='agua')),
    ('pista_deco', deco, dict(dist=.8, rays=(8 if FAST else 16), sunmin=.6)),
    ('cabo', cabo, dict(dist=25, ground=False, rays=R_, sunmin=.75)), ('islote', lambda: islote(3, 13, 21), dict(dist=20, ground=False, rays=R_, sunmin=.7)), ('arco', lambda: islote(9, 15, 24, True), dict(dist=20, ground=False, rays=R_, sunmin=.7)),
    ('arbol_1', lambda: al_viento(coigue(3)), dict(dist=3.0)), ('arbol_2', lambda: al_viento(coigue(8, 6.0), .5, 6.0), dict(dist=3.0)), ('araucaria', lambda: al_viento(araucaria_paraguas(5), .22, 10), dict(dist=3.0)),
    ('helecho', lambda: helecho(2), dict(dist=.8)), ('arbusto', lambda: arbusto_bayas(6), dict(dist=1.0)), ('pasto', lambda: pasto_duna(4), dict(dist=.5, sunmin=.8)),
    ('madero', madero, dict(dist=1.2)), ('roca_mar', lambda: roca_mar(5), dict(dist=1.5)), ('roca_1', lambda: roca(0, 1), dict(dist=1.5)), ('roca_amonite', lambda: roca(4, 13), dict(dist=1.5)),
    ('gonkoken', gonkoken, dict(dist=2.0)),
    ('obst_tronco', tronco, dict(dist=1.5)), ('obst_roca', canto, dict(dist=1.5)), ('obst_tocon', tocon, dict(dist=1.5)),
    ('moneda_dino', moneda, dict(dist=.3, ground=False, sunmin=1.0)),
]
only = [a for a in sys.argv if a.startswith('--only=')]
if only: keep = only[0][7:].split(','); ASSETS = [a for a in ASSETS if a[0] in keep]
_X, _Y = N_.grilla(512, 512, 8, 8); _tx = os.path.join(OUT, 'tex')
TEX = {'pista': t_pista(), 'suelo': t_suelo(_X, _Y), 'arena': t_arena(_X, _Y), 'agua': t_agua(), 'roca_t': N_.roca(7), 'follaje': N_.follaje(9)}
TEX = {k: N_.imagen(k, v, _tx) for k, v in TEX.items()}
def tex_mat(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; bs = t.nodes.get('Principled BSDF')
    im = t.nodes.new('ShaderNodeTexImage'); im.image = TEX[name]; t.links.new(im.outputs['Color'], bs.inputs['Base Color']); bs.inputs['Roughness'].default_value = .8; return m
MATS = {k: tex_mat(k) for k in TEX}
MATK = {n: 'roca_t' for n in ('acantilado', 'acantilado_far', 'cabo', 'islote', 'arco', 'roca_mar', 'roca_1', 'roca_amonite', 'obst_tronco', 'obst_roca', 'obst_tocon', 'madero')}
MATK.update({n: 'follaje' for n in ('arbol_1', 'arbol_2', 'araucaria', 'helecho', 'arbusto')})
UVL = {'cabo': 18, 'islote': 12, 'arco': 12, 'acantilado': 6, 'arbol_1': 3.4, 'arbol_2': 3.4, 'araucaria': 3.4}
mat = bpy.data.materials.new('lomakoken3'); mat.use_nodes = True
nt = mat.node_tree; bsdf = nt.nodes.get('Principled BSDF'); vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'
nt.links.new(vc.outputs['Color'], bsdf.inputs['Base Color']); bsdf.inputs['Roughness'].default_value = .6
for name, fn, kw in ASSETS:
    t0 = time.time(); mk = kw.pop('mat', None) or MATK.get(name); parts = fn()
    if mk in ('roca_t', 'follaje'): uvs(parts, UVL.get(name, 3.0))
    if name.startswith('acantilado'):
        for P in parts: P.uv = lambda p: (p.y / 6, (p.z + p.x * .35) / 6)      # 24 m = 4 vueltas: sin costura entre tramos
    ob = to_object(name, parts); bake(ob, **kw); ob.data.materials.append(MATS[mk] if mk else mat)
    print('%-18s %6d tris  %.1fs' % (name, sum(len(p.vertices) - 2 for p in ob.data.polygons), time.time() - t0), flush=True)
for ob in bpy.data.objects: ob['dr_kit'] = 1
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'lomakoken3_kit.blend'))
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, 'lomakoken3_kit.glb'), export_format='GLB', export_apply=True, export_vertex_color='ACTIVE',
                          export_normals=True, export_texcoords=True, export_materials='EXPORT', export_image_format='JPEG', export_jpeg_quality=88, export_extras=False, export_yup=True)
print('ok', os.path.getsize(os.path.join(OUT, 'lomakoken3_kit.glb')))
