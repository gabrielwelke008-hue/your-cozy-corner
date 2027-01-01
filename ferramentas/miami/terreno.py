# Rua, calçadas, parque, calçadão, duna, praia e tudo que fica fixo no chão. Medidas em metros.
import math, random
import numpy as np
from formas import Malha, giro
from hoteis import hx, BR, ESC, CIN
Y0, Y1 = -190, 330; CRUZ = [-132, 0, 137, 274]; GUIA = 8.5; RC = 5.0; MURO = 12.2; FACH = -16.0; OESTE = -81; EIXO = 2.3; CICLO = (4.35, 6.0); PASS0, PASS1 = 57.5, 66.5; DUNA = 81; MAR = -2.0; DECK = [-66, 20, 68.5, 118, 205]
def liso(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
_r = np.random.default_rng(5); _G = _r.random((64, 64))
def ruido(x, y):
    x = np.asarray(x, float); y = np.asarray(y, float); i = np.floor(x).astype(int); j = np.floor(y).astype(int); a = x - i; b = y - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); g = lambda p, q: _G[p % 64, q % 64]; return (g(i, j) * (1 - a) + g(i + 1, j) * a) * (1 - b) + (g(i, j + 1) * (1 - a) + g(i + 1, j + 1) * a) * b
def alt(x, y): # nos últimos 30 m a altura vai virando a do começo do trecho: assim ele se repete sem degrau
    y = np.asarray(y, float); w = liso(Y1 - 30, Y1, y); return alt0(x, y) * (1 - w) + alt0(x, y - (Y1 - Y0)) * w
def alt0(x, y):
    x = np.asarray(x, float); y = np.asarray(y, float); z = np.full(np.broadcast(x, y).shape, .15)
    z = z + liso(14, 19, x) * (1 - liso(50, 56, x)) * (.5 * ruido(x / 13, y / 13) + .12 * ruido(x / 4, y / 4) - .22)
    gap = np.min([np.abs(y - d) for d in DECK], 0); z = z + liso(PASS1 + 1, 72, x) * (1 - liso(75, DUNA, x)) * (.55 + .8 * ruido(x / 5, y / 6)) * liso(1.7, 4, gap)
    pr = liso(DUNA - 5, 215, x); z = np.where(x > DUNA - 5, z + (MAR - .55 - .15) * np.clip((x - DUNA) / 104, 0, 1) ** 1.25, z); z = np.where(x > 185, z - (x - 185) * .045, z); z = z + liso(DUNA, DUNA + 6, x) * (1 - liso(165, 182, x)) * (.17 * ruido(x / 3.1, y / 3.7) + .08 * ruido(x / 1.1, y / 1.3) - .12)
    na_rua = np.abs(x) < GUIA; cr = np.min([np.abs(y - c) for c in CRUZ], 0); return np.where(na_rua, .035 * (1 - (x / GUIA) ** 2), np.where((x <= -GUIA) & (cr < RC), .03 * (1 - (cr / RC) ** 2), z))
def campo(M, mat, x0, x1, y0, y1, passo, cor, var=.0, lift=0):
    nx = max(1, round((x1 - x0) / passo)); ny = max(1, round((y1 - y0) / passo)); X, Y = np.meshgrid(np.linspace(x0, x1, nx + 1), np.linspace(y0, y1, ny + 1)); e = .2; dentro = lambda v, a, b: np.clip(v, a + 1e-3, b - 1e-3); xi, yi = dentro(X, x0, x1), dentro(Y, y0, y1); Z = alt(xi, yi) + lift
    gx = (alt(dentro(X + e, x0, x1), yi) - alt(dentro(X - e, x0, x1), yi)) / (dentro(X + e, x0, x1) - dentro(X - e, x0, x1)); gy = (alt(xi, dentro(Y + e, y0, y1)) - alt(xi, dentro(Y - e, y0, y1))) / (dentro(Y + e, y0, y1) - dentro(Y - e, y0, y1)); N = np.stack([-gx, -gy, gx * 0 + 1], -1); N /= np.linalg.norm(N, axis=-1, keepdims=True)
    V = 1 + var * (ruido(X / 7 + 9, Y / 7) + ruido(X / 2.3, Y / 2.3 + 5) - 1); C = np.asarray(cor)[None, None] * V[..., None]; M.grade(mat, np.stack([X, Y, Z], -1), N, np.stack([X, Y], -1), C, nx, ny)
def faixa(M, pts, cor=(.86, .85, .8), mat='pintura', lift=.012, zf=None):
    a, b, c, d = pts; n = max(1, int(np.hypot(c[0] - b[0], c[1] - b[1]) / 2)); m = max(1, int(np.hypot(b[0] - a[0], b[1] - a[1]) / 1.0)); S, T = np.meshgrid(np.linspace(0, 1, m + 1), np.linspace(0, 1, n + 1)); S = S[..., None]; T = T[..., None]; A = [np.array(p, float) for p in pts]; P = (A[0] * (1 - S) + A[1] * S) * (1 - T) + (A[3] * (1 - S) + A[2] * S) * T; Z = alt(P[..., 0], P[..., 1]) + lift if zf is None else np.full(P.shape[:2], zf); M.grade(mat, np.concatenate([P, Z[..., None]], -1), np.broadcast_to((0, 0, 1), (*P.shape[:2], 3)), P, cor, m, n)
def retf(M, x0, x1, y0, y1, **k): faixa(M, [(x0, y0), (x1, y0), (x1, y1), (x0, y1)], **k)
def caminho(M, mat, pts, larg, cor, lift=.03, borda=None): # caminho curvo no gramado
    P = np.array(pts, float); t = np.gradient(P, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True); n = np.stack([t[:, 1], -t[:, 0]], 1); q = 4
    for a, b, c, mm in ((-larg / 2, larg / 2, cor, mat),) + (((-larg / 2 - .12, -larg / 2, borda, 'concreto'), (larg / 2, larg / 2 + .12, borda, 'concreto')) if borda is not None else ()):
        o = np.linspace(a, b, q + 1); G = P[:, None] + n[:, None] * o[None, :, None]; Z = alt(G[..., 0], G[..., 1]) + lift + (.02 if mm != mat else 0); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]); M.grade(mm, np.concatenate([G, Z[..., None]], -1), np.broadcast_to((0, 0, 1), (*Z.shape, 3)), G if mm == mat else np.stack([np.broadcast_to(o, Z.shape), np.broadcast_to(L[:, None], Z.shape)], -1), c, q, len(P) - 1)

def terreno(G):
    M, K, I = G['M'], G['K'], G['I']; r = random.Random(11); cz = hx('b8b2a6')
    # asfalto
    campo(M, 'asfalto', -GUIA, GUIA, Y0, Y1, .8, (1, 1, 1), .16)
    for c in CRUZ: campo(M, 'asfalto', OESTE, -GUIA, c - RC, c + RC, 1.0, (1, 1, 1), .16)
    # calçada oeste (em placas) por quadra
    L = [Y0] + [v for c in CRUZ for v in (c - RC, c + RC)] + [Y1]
    for a, b in zip(L[::2], L[1::2]):
        campo(M, 'placas', FACH - .05, -GUIA - .16, a + .16, b - .16, .5, hx('d9c9b8'), .12); campo(M, 'placas', OESTE, FACH - .05, a + .16, b - .16, 1.6, hx('c9bfb0'), .12)
        # meio-fio: frente e topo
        for p, q in (((-GUIA, a + .0), (-GUIA, b - .0)),): M.caixa('concreto', -GUIA - .16, -GUIA, a, b, -.02, .152, cz, .6, 'XZ')
        for y, f in ((a, 'yZ'), (b - .16, 'YZ')): M.caixa('concreto', OESTE, -GUIA - .16, y, y + .16, -.02, .152, cz, .8, f)
    M.caixa('concreto', GUIA, GUIA + .16, Y0, Y1, -.02, .152, cz, .6, 'xZ'); campo(M, 'placas', GUIA + .16, MURO, Y0, Y1, .5, hx('d9c9b8'), .12)
    # sarjeta escura, faixa amarela dupla, vagas, travessias com desenho colorido
    for x in (-GUIA + .22, GUIA - .22): retf(M, x - .22, x + .22, Y0, Y1, cor=hx('8f8a80'), mat='concreto', lift=.006)
    am = hx('e8b23a')
    for k in range(4):
        a, b = L[2 * k] + (6 if k else 0), L[2 * k + 1] - 6 if k < 4 else 0
        for s in (-.14, .06): retf(M, s, s + .09, a, b, cor=am)
        retf(M, GUIA - .62, GUIA - .5, a, b, cor=am) if k == 9 else None
    a = L[-2] + 6; [retf(M, s, s + .09, a, Y1, cor=am) for s in (-.14, .06)]
    vd = hx('3f8f63')
    for lado in (-1, 1): # ciclovia pintada entre a faixa dos carros e as vagas: verde nas esquinas, branca no resto
        for a, b in zip(L[::2], L[1::2]):
            a1, b1 = a + 3.6, b - 3.6
            for q in CICLO: retf(M, *sorted((lado * (q - .05), lado * (q + .05))), a1, b1)
            for p0, p1 in ((a1, min(a1 + 15, b1)), (max(a1 + 15, b1 - 15), b1)):
                if p1 - p0 > 1: retf(M, *sorted((lado * (CICLO[0] + .1), lado * (CICLO[1] - .1))), p0, p1, cor=vd, lift=.008)
            y = a1 + 19
            while y < b1 - 17: # seta dupla no sentido da mão
                x = lado * sum(CICLO) / 2; s = lado
                for o in (0, .55): [faixa(M, ([(x + e * .42, y + s * o), (x + e * .42, y + s * (o + .16)), (x, y + s * (o + .58)), (x, y + s * (o + .42))] if e * s > 0 else [(x, y + s * (o + .42)), (x, y + s * (o + .58)), (x + e * .42, y + s * (o + .16)), (x + e * .42, y + s * o)])) for e in (-1, 1)]
                y += 26
    for lado in (-1, 1):
        for a, b in zip(L[::2], L[1::2]):
            y = a + 7
            while y < b - 7: retf(M, *sorted((lado * (GUIA - .25), lado * (GUIA - 2.25))), y - .05, y + .05); retf(M, *sorted((lado * (GUIA - 2.2), lado * (GUIA - 2.3))), y - .6, y + .6); G['vagas'].append((lado * (GUIA - 1.2), y + 3, lado)); y += 6.1
    cores = [hx('3fb7b0'), hx('f4a7b4'), hx('f6c96a'), hx('f2735a')]
    for c in CRUZ:
        for yy in (c - RC - 2.9, c + RC + .5): # faixa de pedestre larga, em cores
            for k in range(int((2 * GUIA - .6) / .76)): x = -GUIA + .55 + k * .76; retf(M, x, x + .44, yy, yy + 2.4, cor=(.84, .83, .79))
            retf(M, -GUIA + .1, GUIA - .1, yy - .55, yy - .4) if yy < c else retf(M, -GUIA + .1, GUIA - .1, yy + 2.8, yy + 2.95)
        for k in range(int((2 * RC - .3) / .84)): y = c - RC + .35 + k * .84; retf(M, -GUIA - 2.9, -GUIA - .7, y, y + .46, cor=(.84, .83, .79))
        # cruzamento pintado: sol de raios em cores art déco
        for k in range(24):
            t0, t1 = k * math.pi / 12, (k + 1) * math.pi / 12; [faixa(M, [(math.cos(t0) * R0, c + math.sin(t0) * R0), (math.cos(t0) * R1, c + math.sin(t0) * R1), (math.cos(t1) * R1, c + math.sin(t1) * R1), (math.cos(t1) * R0, c + math.sin(t1) * R0)], cor=[v * .8 for v in cores[(k + q) % 4]], lift=.008) for q, (R0, R1) in enumerate(((.7, 2.5), (2.5, 4.4)))]
        M.disco('ferro', (EIXO, c + 5.4, .05), .34, cor=hx('4a4642'), lados=20)
    for y in (-88, -30, 33, 88, 171, 240): M.disco('ferro', (-EIXO, y, .05), .34, cor=hx('4a4642'), lados=20)
    for a, b in zip(L[::2], L[1::2]): # avanços da calçada com palmeira e jardim, entre as vagas
        y = a + 11.5; k = 0
        while y < b - 9:
            x0, x1 = -GUIA - 1.5, -GUIA - .2; M.caixa('concreto', x0, x1, y - 1.1, y + 1.1, .1, .3, hx('e6dccb'), .4, 'xXyYZ'); M.caixa('terra', x0 + .12, x1 - .12, y - .98, y + .98, .3, .304, hx('6a523c'), 0, 'Z'); K.append((x0, x1, y - 1.1, y + 1.1, .3)); I['real1' if k % 3 else 'real2'].append(((x0 + x1) / 2, y, .28, r.random() * 6, r.uniform(.88, 1.08))); K.append(((x0 + x1) / 2 - .22, (x0 + x1) / 2 + .22, y - .22, y + .22, 9, 1))
            for q in range(5): I[r.choice(['agave', 'jardineira', 'jardineira', 'moita'])].append((r.uniform(x0 + .3, x1 - .3), y + r.uniform(-.8, .8), .28, r.random() * 6, r.uniform(.5, .8)))
            y += 12.2; k += 1
    # mureta de pedra coral em ondas, com aberturas
    ab = [c + o for c in CRUZ for o in (0,)] + [-95, -50, 34, 68.5, 103, 170, 205, 240, 300, -160]; y = Y0
    while y < Y1:
        y2 = y + 1.0
        if min(abs((y + y2) / 2 - q) for q in ab) > 2.2:
            f = lambda v: MURO + .35 + .28 * math.sin(v * .5558219); M.quad('coral', (f(y) + .2, y, .1), (f(y2) + .2, y2, .1), (f(y2) + .2, y2, .68), (f(y) + .2, y, .68), hx('e6d8be'), .5); M.quad('coral', (f(y2) - .2, y2, .1), (f(y) - .2, y, .1), (f(y) - .2, y, .68), (f(y2) - .2, y2, .68), hx('e6d8be'), .5); M.quad('reboco', (f(y) - .26, y, .68), (f(y) + .26, y, .68), (f(y2) + .26, y2, .68), (f(y2) - .26, y2, .68), BR, .5); [M.quad('reboco', *q, BR, 0) for q in (((f(y) + .26, y, .6), (f(y2) + .26, y2, .6), (f(y2) + .26, y2, .68), (f(y) + .26, y, .68)), ((f(y2) - .26, y2, .6), (f(y) - .26, y, .6), (f(y) - .26, y, .68), (f(y2) - .26, y2, .68)))]; K.append((f(y + .5) - .25, f(y + .5) + .25, y, y2, .68))
        y = y2
    for q in ab:
        for s in (-2.2, 2.2): M.caixa('coral', MURO + .05, MURO + .6, q + s - .28, q + s + .28, .1, .95, hx('e6d8be'), .5); M.caixa('reboco', MURO, MURO + .65, q + s - .33, q + s + .33, .95, 1.05, BR, 0, 'xXyYZz'); K.append((MURO, MURO + .65, q + s - .3, q + s + .3, 1.05))
    # parque
    campo(M, 'grama', MURO, PASS0, Y0, Y1, 1.0, (1, 1, 1), .22)
    ys = np.arange(Y0, Y1 + 1, 2.0); cam = [(31 + 9 * math.sin(v * .0362492) + 3 * math.sin(v * .0845816 + 1), v) for v in ys]; caminho(M, 'placas', cam, 3.0, hx('e2c9b4'), borda=cz)
    for q in ab: xs = np.arange(MURO + .2, PASS0 + .5, 1.2); caminho(M, 'placas', [(v, q + 2.2 * math.sin((v - MURO) * .065) * (1 if int(q) % 2 else -1)) for v in xs], 2.2, hx('e2c9b4'), .035)
    cx = lambda v: 31 + 9 * math.sin(v * .0362492) + 3 * math.sin(v * .0845816 + 1); pal = []
    def longe(x, y, d): return all((x - a) ** 2 + (y - b) ** 2 > d * d for a, b in pal)
    for _ in range(900):
        x, y = r.uniform(14.5, 55), r.uniform(Y0 + 4, Y1 - 4)
        if abs(x - cx(y)) < 2.6 or min(abs(y - q) for q in ab) < 2.8 or not longe(x, y, 6.5): continue
        pal.append((x, y)); t = r.choice(['coco1', 'coco2', 'coco3', 'coco1', 'real1']); z = float(alt(x, y)); I[t].append((x, y, z - .05, r.random() * 6, r.uniform(.85, 1.2))); K.append((x - .22, x + .22, y - .22, y + .22, 7, 1))
    v = Y0 + 6
    while v < Y1 - 4: # fileiras de palmeira dos dois lados do calçadão
        for x in (PASS0 - 1.3, PASS1 + 1.4): I['real2' if int(v) % 2 else 'real1'].append((x, v, .12, r.random() * 6, r.uniform(.92, 1.1))); K.append((x - .24, x + .24, v - .24, v + .24, 9, 1)); M.torno('pedra', (x, v, .1), [(.95, 0), (.95, .12), (.8, .12), (.8, .05), (.01, .05)], hx('d8c8b0'), 20)
        v += 9.0
    for _ in range(130): # moitas e canteiros
        x, y = r.uniform(15.5, 55), r.uniform(Y0 + 4, Y1 - 4)
        if abs(x - cx(y)) < 2.6 or min(abs(y - q) for q in ab) < 2.6: continue
        for q in range(r.randint(2, 5)): I[r.choice(['moita', 'agave', 'moita', 'jardineira', 'uva'])].append((x + r.uniform(-1, 1), y + r.uniform(-1, 1), float(alt(x, y)) - .03, r.random() * 6, r.uniform(.7, 1.3)))
    for v in np.arange(Y0 + 10, Y1, 15.5): s = -1 if int(v) % 2 else 1; x = cx(v) + s * 2.3; I['banco'].append((x, v, float(alt(x, v)), 0 if s < 0 else math.pi, 1)); K.append((x - .35, x + .35, v - .9, v + .9, .62)); I['poste'].append((cx(v + 6) - s * 2.1, v + 6, float(alt(cx(v + 6) - s * 2.1, v + 6)), 0, 1)); G['luzes'].append((cx(v + 6) - s * 2.1, v + 6, 3.9, 0)); I['lixeira'].append((x + s * .1, v + 1.5, float(alt(x, v)), 0, 1))
    # calçadão
    campo(M, 'pavers', PASS0, PASS1, Y0, Y1, .9, (1, 1, 1), .1)
    for x in (PASS0, PASS1): M.caixa('concreto', x - .12, x + .12, Y0, Y1, .0, .175, cz, .8, 'xXZ')
    for v in np.arange(Y0 + 4, Y1, 18): I['poste'].append((PASS1 - .6, v, .15, math.pi / 2, 1.06)); G['luzes'].append((PASS1 - .6, v, 4.1, 0)); K.append((PASS1 - .7, PASS1 - .5, v - .1, v + .1, 4, 1)); I['banco'].append((PASS0 + .7, v + 5, .15, 0, 1)); I['banco'].append((PASS0 + .7, v + 7.4, .15, 0, 1)); K.append((PASS0 + .4, PASS0 + 1.05, v + 4, v + 8.4, .62)); I['lixeira'].append((PASS0 + .7, v + 9.2, .15, 0, 1))
    # duna com capim, cerca de corda e passarelas de madeira
    campo(M, 'areia', PASS1, DUNA, Y0, Y1, .9, hx('f0e2c6'), .06); campo(M, 'areia', DUNA, 176, Y0, Y1, 1.1, hx('f6ebd4'), .05); campo(M, 'areia', 176, 262, Y0, Y1, 2.2, hx('e2d0ae'), .04)
    for _ in range(1500):
        x, y = r.uniform(PASS1 + 2.2, DUNA - .5), r.uniform(Y0, Y1)
        if min(abs(y - d) for d in DECK) < 2.1: continue
        I[r.choice(['aveia1', 'aveia2', 'aveia1', 'aveia2', 'uva' if r.random() < .35 else 'aveia2'])].append((x, y, float(alt(x, y)) - .04, r.random() * 6, r.uniform(.6, 1.15)))
    for d in DECK:
        xs = np.arange(PASS1 + .1, DUNA + 3, .165); pz = lambda x: float(alt(x, d)) + .1
        for k, x in enumerate(xs): t = .85 + .3 * r.random(); M.caixa('madeira', x, x + .145, d - 1.15, d + 1.15, pz(x) - .04, pz(x) + r.uniform(-.004, .004), [v * t for v in hx('a98c68')], 0)
        for s in (-1.2, 1.2):
            for x in np.arange(PASS1 + .4, DUNA + 2.8, 2.4): M.tubo('madeira', [(x, d + s, pz(x) - .3), (x, d + s, pz(x) + .95)], .055, hx('8f7352'), 7, True); 
            P = [(x, d + s, pz(x) + .82 - .12 * math.sin((x - PASS1 - .4) / 2.4 * math.pi) ** 2) for x in np.arange(PASS1 + .4, DUNA + 2.9, .4)]; M.tubo('madeira', P, .018, hx('d8c6a0'), 5)
        K.append((PASS1, DUNA + 3, d - 1.15, d + 1.15, .27))
    for x in (PASS1 + 2.0,):
        for y in np.arange(Y0, Y1, 2.5):
            if min(abs(y - d) for d in DECK) < 1.4 or min(abs(y + 2.5 - d) for d in DECK) < 1.2: continue
            z = float(alt(x, y)); M.tubo('madeira', [(x, y, z - .2), (x, y, z + .85)], .045, hx('8f7352'), 6, True); z2 = float(alt(x, y + 2.5)); M.tubo('madeira', [(x, y + 2.5 * t, (z + .72) * (1 - t) + (z2 + .72) * t - .13 * math.sin(t * math.pi)) for t in np.linspace(0, 1, 7)], .014, hx('d8c6a0'), 4)
    # praia: guarda-sóis e espreguiçadeiras em fileiras, cabanas, posto salva-vidas, rede de vôlei, barras de ginástica
    for y0, n, t in ((-70, 9, 1), (-16, 7, 2), (26, 11, 1), (84, 9, 3), (150, 9, 2), (212, 9, 1)):
        for f in range(3):
            for k in range(n):
                if r.random() < .12: continue
                x = 118 + f * 7.5 + r.uniform(-.2, .2); y = y0 + k * 4.1 + r.uniform(-.2, .2); z = float(alt(x, y)); I['sol%d' % t].append((x - .2, y, z - .1, r.random(), r.uniform(.97, 1.03))); [I['esp%d' % t].append((x, y + s, float(alt(x, y + s)), r.uniform(-.06, .06), 1)) for s in (-.85, .85)]; K.append((x - 1, x + 1, y - 1.2, y + 1.2, z + .4))
    for k in range(7): y = -8 + k * 5.2 + (30 if k > 3 else 0); I['barraca'].append((104, y, float(alt(104, y)), 0, 1)); K.append((102.9, 105, y - .9, y + .9, float(alt(104, y)) + .42))
    guarita(M, K, 128, 76, hx('f7a8b8'), hx('3fb7b0'), hx('ffd24a')); guarita(M, K, 128, -40, hx('ffd24a'), hx('f2735a'), hx('3fb7b0')); guarita(M, K, 128, 192, hx('8fd8e8'), hx('f6c96a'), hx('f2735a'))
    for y in (52, 62.5):
        x = 96; z = float(alt(x, y)); [(M.tubo('metal', [(x + s, y, z - .3), (x + s, y, z + 2.5)], .05, hx('3f6fb0'), 8, True), K.append((x + s - .1, x + s + .1, y - .1, y + .1, z + 2.5, 1))) for s in (-4.6, 4.6)]
        for h in np.arange(1.45, 2.45, .11): M.caixa('pano', x - 4.55, x + 4.55, y - .004, y + .004, z + h, z + h + .012, ESC, 0)
        for q in np.arange(-4.5, 4.5, .13): M.caixa('pano', x + q, x + q + .01, y - .003, y + .003, z + 1.45, z + 2.44, ESC, 0, 'yY')
        for h in (1.42, 2.42): M.caixa('pano', x - 4.58, x + 4.58, y - .012, y + .012, z + h, z + h + .06, BR, 0)
    academia(M, K, 86, 100)
    # postes altos, hidrantes, parquímetros, jornais, patinetes, vasos na calçada
    for v in np.arange(Y0 + 8, Y1, 27):
        if min(abs(v - c) for c in CRUZ) > 5: I['postao'].append((GUIA + .55, v, .15, math.pi, 1)); G['luzes'].append((GUIA - 1.9, v, 8.8, 1)); K.append((GUIA + .45, GUIA + .65, v - .1, v + .1, 8, 1))
    for a, b in zip(L[::2], L[1::2]):
        for v in np.arange(a + 17.5, b - 8, 24.4): I['parquimetro'].append((-GUIA - .5, v, .15, math.pi / 2 * 0 + math.pi, 1)); K.append((-GUIA - .7, -GUIA - .3, v - .2, v + .2, 1.6))
        I['hidrante'].append((-GUIA - .55, a + 6.3, .15, 0, 1)); K.append((-GUIA - .7, -GUIA - .4, a + 6.1, a + 6.5, .9)); I['jornal'].append((-GUIA - .5, b - 6, .15, math.pi, 1)); K.append((-GUIA - .7, -GUIA - .3, b - 6.7, b - 5.3, 1.1))
        for v in (a + 24, b - 30): I['bicicletario'].append((GUIA + .95, v, .15, 0, 1)) ; K.append((GUIA + .4, GUIA + 1.5, v - 1, v + 1, 1))
        for v in (a + 9, a + 9.7, a + 10.3, b - 14): I['patinete'].append((GUIA + .5, v, .15, r.uniform(-.3, .3), 1))
        for v in (a + 5.6, b - 5.2): I['placa'].append((-GUIA - .35, v, .15, 0, 1)); I['placa'].append((GUIA + .35, v, .15, math.pi, 1))
    for c in CRUZ: semaforo(M, K, G, c)
    for _ in range(5200): # tufos de capim no gramado, mais perto da rua e do caminho
        x, y = r.uniform(MURO + .8, PASS0 - .4), r.uniform(Y0, Y1); I['tufo%d' % r.randint(1, 3)].append((x, y, float(alt(x, y)) - .02, r.random() * 6, r.uniform(.6, 1.3)))
    # detalhes dos hotéis na calçada
    for h in G['hoteis']:
        I['vaso'].append((h['xf'] + .7 if h['nome'] in ('BOULEVARD', 'HEATH', 'CASA GRANDE', 'MERCADO 24H') else -GUIA - 1.9, h['y0'] + .9, .15, r.random() * 6, r.uniform(.8, 1))); I['vaso2'].append((h['xf'] + .7 if h['nome'] in ('BOULEVARD', 'HEATH', 'CASA GRANDE', 'MERCADO 24H') else -GUIA - 1.9, h['y1'] - .9, .15, r.random() * 6, 1)); I['menu'].append((-GUIA - .75, (h['y0'] + h['y1']) / 2 + 2, .15, r.uniform(-.4, .4), 1))

def semaforo(M, K, G, c):
    for x, y, s in ((-GUIA - .55, c - RC - .7, 1), (GUIA + .5, c + RC + .6, -1)):
        v = hx('3d4a48'); M.torno('tinta', (x, y, .15), [(.17, 0), (.17, .25), (.1, .32), (.08, 5.6)], v, 10); M.tubo('tinta', [(x, y, 5.3), (x + s * 3, y, 5.78), (x + s * 7.6, y, 5.9)], [.07, .06, .045], v, 8); K.append((x - .15, x + .15, y - .15, y + .15, 5, 1))
        for q in (4.6, 7.0):
            X = x + s * q; f = -1 if s > 0 else 1; a, b = sorted((y + f * .08, y + f * .3)); M.caixa('tinta', X - .17, X + .17, a, b, 4.75, 5.75, hx('e0aa28'), 0); yb = y + f * .305
            for k, cc in enumerate(('ff3020', 'ffb020', '30ff70')): M.disco('farol' + 'vag'[k], (X, yb, 5.57 - k * .32), .11, (0, f, 0), hx(cc), 14); M.torno('tinta', (X, yb, 5.57 - k * .32), [(.13, 0), (.13, .16)], hx('202422'), 10, eixo=(0, f, 0), a0=.3, a1=2.84 + .0)
        M.caixa('tinta', x + s * .6, x + s * 2.0, y - .02, y + .02, 5.0, 5.3, hx('1f6a48'), 0) if s > 0 else M.caixa('tinta', x + s * 2.0, x + s * .6, y - .02, y + .02, 5.0, 5.3, hx('1f6a48'), 0)
        G['L'].append(dict(t={-132: '6 ST', 0: '7 ST', 137: '8 ST', 274: '9 ST'}[c], x=x + s * 1.3, y=y - .03 if s > 0 else y + .03, z=5.15, w=1.1, h=.2, tipo='placa', vira=s))
def guarita(M, K, x, y, c1, c2, c3):
    from terreno import alt as A; z = float(A(x, y)) ; h = z + 1.35
    for a in (-1.5, 1.5):
        for b in (-1.5, 1.5): M.tubo('madeira', [(x + a * 1.1, y + b * 1.1, z - .4), (x + a, y + b, h)], .09, BR, 7)
        M.tubo('madeira', [(x + a, y - 1.5, z + .2), (x + a, y + 1.5, h - .1)], .045, BR, 5); M.tubo('madeira', [(x + a, y + 1.5, z + .2), (x + a, y - 1.5, h - .1)], .045, BR, 5)
    M.caixa('madeira', x - 2.1, x + 2.5, y - 2.1, y + 2.1, h, h + .14, c3, .5); K.append((x - 2.1, x + 2.5, y - 2.1, y + 2.1, h + .14, 0, h))
    n = 20; w = 1.45 # cabine com tábuas coloridas
    for k in range(n): a = -w + 2 * w * k / n; b = a + 2 * w / n - .012; cc = c1 if k % 4 < 2 else BR; M.caixa('madeira', x - w, x - w + .05, y + a, y + b, h + .14, h + 2.35, cc, .8, 'xXyYZ'); M.caixa('madeira', x - w + .05 + (b - a) * 0 + (a + w), x - w + .05 + (b + w), y - w, y - w + .05, h + .14, h + 2.35, cc, .8); M.caixa('madeira', x - w + .05 + (a + w), x - w + .05 + (b + w), y + w - .05, y + w, h + .14, h + 2.35, cc, .8); M.caixa('madeira', x + w - .05, x + w, y + a, y + b, h + .14, h + 1.05, cc, .8)
    for a in (-w, 0, w): M.caixa('madeira', x + w - .09, x + w, y + a - .05, y + a + .05, h + 1, h + 2.35, BR, 0)
    K.append((x - w, x + w, y - w, y + w, h + 2.6, 0, h)); M.quad('vidro', (x + w - .04, y - w, h + 1.05), (x + w - .04, y + w, h + 1.05), (x + w - .04, y + w, h + 2.35), (x + w - .04, y - w, h + 2.35), (.3, 2.9 / 8, 1.3 / 8), 0, (2.9, 1.3))
    for a, b, zz, e in ((-2.1, 0, 0, 0), (0, 2.1, 0, 0)): pass
    M.quad('madeira', (x - 2.1, y - 2.0, h + 2.35), (x + 2.6, y - 2.0, h + 2.35), (x + 2.6, y, h + 3.25), (x - 2.1, y, h + 3.25), c2, .5); M.quad('madeira', (x + 2.6, y + 2.0, h + 2.35), (x - 2.1, y + 2.0, h + 2.35), (x - 2.1, y, h + 3.25), (x + 2.6, y, h + 3.25), c2, .5); M.quad('madeira', (x + 2.6, y - 2.0, h + 2.33), (x - 2.1, y - 2.0, h + 2.33), (x - 2.1, y, h + 3.2), (x + 2.6, y, h + 3.2), BR, .6); M.quad('madeira', (x - 2.1, y + 2.0, h + 2.33), (x + 2.6, y + 2.0, h + 2.33), (x + 2.6, y, h + 3.2), (x - 2.1, y, h + 3.2), BR, .6)
    for X in (x + w, x - w + .01): M.quad('madeira', (X, y - w, h + 2.35), (X, y + w, h + 2.35), (X, y, h + 3.15), (X, y, h + 3.15), c1, 0); M.quad('madeira', (X - .01, y + w, h + 2.35), (X - .01, y - w, h + 2.35), (X - .01, y, h + 3.15), (X - .01, y, h + 3.15), c1, 0)
    for a, b in (((2.45, -2.05), (2.45, 2.05)), ((-2.05, -2.05), (2.45, -2.05)), ((-2.05, 2.05), (2.45, 2.05))):
        for q in np.linspace(0, 1, 6): M.caixa('madeira', x + a[0] + (b[0] - a[0]) * q - .04, x + a[0] + (b[0] - a[0]) * q + .04, y + a[1] + (b[1] - a[1]) * q - .04, y + a[1] + (b[1] - a[1]) * q + .04, h + .14, h + 1.05, BR, 0)
        for g in (.55, 1.0): M.tubo('madeira', [(x + a[0], y + a[1], h + g), (x + b[0], y + b[1], h + g)], .04, c3 if g > .9 else BR, 5)
    for k in range(9): t = k / 9; X0 = x - 2.1 - 2.6 * (1 - t); zz = float(A(X0, y)); M.caixa('madeira', X0, X0 + .3, y - .75, y + .75, zz * (1 - t) + h * t + .02, zz * (1 - t) + h * t + .09, BR, 0); K.append((X0, X0 + .32, y - .75, y + .75, zz * (1 - t) + h * t + .09))
    M.tubo('metal', [(x, y, h + 3.25), (x, y, h + 5.6)], .03, BR, 6); M.quad('pano', (x, y, h + 5.0), (x - .2, y + .9, h + 4.95), (x - .25, y + .9, h + 5.5), (x, y, h + 5.55), hx('d83a34'), .2); M.quad('pano', (x, y, h + 5.55), (x - .25, y + .9, h + 5.5), (x - .2, y + .9, h + 4.95), (x, y, h + 5.0), hx('d83a34'), .2); M.torno('tinta', (x + w + .03, y - .9, h + .6), [(.32, -.06), (.38, 0), (.32, .06), (.24, .06), (.2, 0), (.24, -.06), (.32, -.06)], hx('ff5a2a'), 18, eixo=(1, 0, 0))
def academia(M, K, x, y):
    a = hx('2f7fd0'); z = float(alt(*np.meshgrid(np.arange(x, x + 11, .5), np.arange(y - 6, y + 6, .5))).max()) ; x += 1; retf(M, x - 1, x + 9, y - 6, y + 6, cor=hx('2f6fa0'), mat='borracha2', zf=z + .1); K.append((x - 1, x + 9, y - 6, y + 6, z + .1)); M.caixa('concreto', x - 1.15, x + 9.15, y - 6.15, y + 6.15, z - .6, z + .095, hx('cfc6b8'), 1, 'xXyYZ'); z += .1
    for X in (x + 1, x + 3, x + 5): [(M.tubo('tinta', [(X, y + s, z), (X, y + s, z + 2.3)], .045, a, 8, True), K.append((X - .07, X + .07, y + s - .07, y + s + .07, z + 2.3, 1))) for s in (-4.5, -2.5)]; M.tubo('tinta', [(X, y - 4.5, z + 2.2), (X, y - 2.5, z + 2.2)], .025, CIN, 7)
    for s in (-4.5, -2.5): M.tubo('tinta', [(x + 1, y + s, z + 2.25), (x + 5, y + s, z + 2.25)], .03, a, 7)
    for s in (0, .6): M.tubo('tinta', [(x + 1, y + s, z), (x + 1, y + s, z + 1.25), (x + 3.2, y + s, z + 1.25), (x + 3.2, y + s, z)], .035, a, 8); K.append((x + .95, x + 3.25, y + s - .05, y + s + .05, z + 1.28))
    M.caixa('borracha', x + 5, x + 6.3, y + .1, y + .5, z + .42, z + .5, ESC, 0); [M.tubo('tinta', [(X, y + .3, z), (X, y + .3, z + .42)], .04, a, 7) for X in (x + 5.2, x + 6.1)]; [M.tubo('tinta', [(X, y + 2.5, z), (X, y + 2.5, z + 3.1)], .05, a, 8, True) for X in (x + 1, x + 5)]; M.tubo('tinta', [(x + 1, y + 2.5, z + 3), (x + 5, y + 2.5, z + 3)], .05, a, 8)
    for X in (x + 2, x + 3, x + 4): M.tubo('tinta', [(X, y + 2.5, z + 3), (X, y + 2.5, z + 2.1)], .008, CIN, 4); M.torno('tinta', (X, y + 2.5, z + 2), [(.1, -.012), (.115, 0), (.1, .012), (.085, 0), (.1, -.012)], CIN, 14, eixo=(1, 0, 0))
    K.append((x + 5, x + 6.3, y + .1, y + .5, z + .5))
