# Segunda leva de objetos da rua, feita em cima das fotos de Miami: coqueiros dourados, árvores, cerca viva, palmeto, poste antigo, semáforo de braço, poste de madeira, lixeira de ripas...
import math, random
import numpy as np
from formas import Malha
from hoteis import hx, BR, ESC, CIN
from pecas import folhudo, espada, flor
pi = math.pi; PRETO = hx('1d1f21'); GALV = hx('9ea1a0')
def folha(M, o, a, ergue, C, pares, cai, larg, cores, r, mat='palma', N=10, gros=1, rijo=0):
    if mat == 'palma': s_ = r.random(); folha(M, o, a, ergue, C, max(8, round(pares / 2.7)), cai, larg, cores, random.Random(s_), 'palmaL', N, gros * 2.5, rijo); r = random.Random(s_) # a mesma folha com menos folíolos, mais largos: é a que se vê de longe
    """folha de coqueiro: nervura que enverga com o peso, folíolos compridos que pendem; cada um com base escura, meio e ponta queimada"""
    d = np.array([math.cos(a), math.sin(a), 0]); lado = np.array([-d[1], d[0], 0]); tor = r.uniform(-.35, .35); p = np.array(o, float); E = [p.copy()]; th = ergue
    for k in range(N): p = p + (d * math.cos(th) + np.array([0, 0, 1]) * math.sin(th)) * C / N; E.append(p.copy()); th -= cai / N * (.5 + 1.1 * k / N)
    E = np.array(E); c0, c1, c2 = (np.array(c) for c in cores); M.tubo(mat, [E[k] for k in (0, 1, 3, 6, N)], [.045, .032, .024, .015, .004], c1 * (1.25, 1.1, .75), 4)
    def em(t): q = min(int(t * N), N - 1); f = t * N - q; return E[q] * (1 - f) + E[q + 1] * f
    P, Q, U, K, I = [], [], [], [], []
    for k in range(pares):
        t = .13 + .87 * (k + .5) / pares; q = em(t); tg = em(min(1, t + .04)) - em(max(0, t - .04)); tg /= np.linalg.norm(tg); nf = np.cross(lado, tg); nf = nf if nf[2] > 0 else -nf; L = larg * (math.sin(min(1, t * .88 + .16) * pi) ** .5) * (1 if t < .94 else .75)
        for s in (-1, 1):
            if r.random() < .04: continue
            ab = .95 - .45 * t; v = lado * s * ab + tg * (.42 + .5 * t) + nf * (.22 + tor * s); v /= np.linalg.norm(v); l = L * r.uniform(.86, 1.12); cae = .30 + .25 * r.random(); cae *= 1 - .8 * rijo; w = tg * .032 * gros; m1 = q + v * l * .4 + np.array([0, 0, -.05 * cae * l]); m2 = q + v * l * .75 + np.array([0, 0, -.28 * cae * l]); f = q + v * l * .98 + np.array([0, 0, -.72 * cae * l]); V = r.uniform(.78, 1.2); nn = nf * .75 + v * .1 + np.array([0, 0, .35]); nn /= np.linalg.norm(nn); j = len(P); seca = r.random() ** 3
            P += [q - w * .8, q + w * .8, m1 - w * 1.25, m1 + w * 1.25, m2 - w, m2 + w, f]; Q += [nn] * 7; U += [(0, 0), (1, 0), (0, .4), (1, .4), (0, .75), (1, .75), (.5, 1)]; K += [c0 * V * .7] * 2 + [c1 * V] * 2 + [(c1 * .45 + c2 * .55) * V] * 2 + [c2 * (1 - .45 * seca) * V]; I += [j, j + 1, j + 3, j, j + 3, j + 2, j + 2, j + 3, j + 5, j + 2, j + 5, j + 4, j + 4, j + 5, j + 6]
    b = M._b(mat); b['p'].append(np.array(P, np.float32)); b['n'].append(np.array(Q, np.float32)); b['u'].append(np.array(U, np.float32)); b['c'].append(np.clip(np.array(K, np.float32), 0, 1)); b['i'].append(np.array(I) + b['q']); b['q'] += len(P)
VD = [hx('33561f'), hx('4f7a2c'), hx('6f9238')]; AM = [hx('3f5f24'), hx('627f30'), hx('87943e')]; OU = [hx('58682c'), hx('7f8438'), hx('a08c48')]; SE = [hx('6a5436'), hx('8a6e46'), hx('9c8054')]
def curva(M, H, lado, barriga, gira):
    """entorta a palmeira inteira: sai deitada do chão, faz barriga e endireita perto da copa"""
    def eixo(z): t = np.clip(z / H, 0, 1); return lado * (t ** 1.6) + barriga * np.sin(t * pi) * (1 - .35 * t) + np.where(z > H, (z - H) / H * lado * .55, 0), gira * np.sin(t * pi * 1.1)
    for b in M.m.values():
        for p, n in zip(b['p'], b['n']):
            z = p[:, 2].astype(np.float64); x, y = eixo(z); x2, y2 = eixo(z + .05); sx, sy = (x2 - x) / .05, (y2 - y) / .05; p[:, 0] += x; p[:, 1] += y; n[:, 2] -= n[:, 0] * sx + n[:, 1] * sy; n /= np.linalg.norm(n, axis=1)[:, None] + 1e-9
    return M
def tamareira(sem, H, nf=46, lado=.9, barriga=.3, gira=.1):
    """palmeira das Canárias: tronco grosso de escamas, o bulbo de tocos cortados embaixo da copa e dezenas de folhas em arco"""
    M = Malha(); r = random.Random(sem); R = .36; P, N, K, I, U = [], [], [], [], []
    def raio(z): return R * (1 + .32 * math.exp(-z * 2.2)) * (1 - .10 * min(1, z / H))
    zb = H - .15; fundo = [(raio(z), z) for z in np.linspace(0, zb, 14)] + [(R * 1.25, H + .05), (R * 1.62, H + .45), (R * 1.66, H + .85), (R * 1.35, H + 1.25), (R * .7, H + 1.5)]
    M.torno('escama', (0, 0, 0), fundo, lados=14, cores=[hx('3a2b1e')] * 14 + [hx('3d2a1a')] * 5)
    def escama(z, g, rr, h, l, sai, c, inc=0):
        V = lambda q, zz, e: np.array([math.cos(g + q) * (rr + e), math.sin(g + q) * (rr + e), zz]); q = l / rr
        of = r.random() * 9; W_ = np.array([[-l, z], [l, z], [0, z - h], [0, z + h * .8], [0, z + h * .22]]) + [of, 0]; a, b, d, u, ap = V(-q, z, .004), V(q, z, .004), V(0, z - h, .002), V(0, z + h * .8, .0), V(0, z + h * .22, sai); v = r.uniform(.78, 1.15); c = np.array(c)
        for t, k, w in (((a, d, ap), 1.0, (0, 2, 4)), ((d, b, ap), .92, (2, 1, 4)), ((b, u, ap), .70, (1, 3, 4)), ((u, a, ap), .70, (3, 0, 4))):
            n = np.cross(t[1] - t[0], t[2] - t[0]); n /= np.linalg.norm(n) + 1e-9
            if n @ [math.cos(g), math.sin(g), 0] < 0: n = -n; t = (t[0], t[2], t[1]); w = (w[0], w[2], w[1]) # todas as escamas viradas para fora
            n = n * .6 + np.array([math.cos(g), math.sin(g), 0]) * .5; n /= np.linalg.norm(n); j = len(P); P.extend(t); U.extend(W_[list(w)]); N.extend([n] * 3); K.extend([c * v * k * .74, c * v * k * .74, c * v * k * 1.12]); I.extend([j, j + 1, j + 2])
    n = 11; p = .118; z = .10; l = 0
    while z < H - .1:
        for i in range(n): escama(z + r.uniform(-.012, .012), (i + .5 * (l % 2)) * 2 * pi / n + .05 * l, raio(z), .13, raio(z) * pi / n * 1.02, r.uniform(.035, .062), hx('a98a66') if r.random() < .8 else hx('8a7158'))
        z += p; l += 1
    for k in range(11): # bulbo: tocos das folhas podadas, cor de palha e laranja
        zz = H + .02 + k * .125; rr = np.interp(zz, [q[1] for q in fundo], [q[0] for q in fundo])
        for i in range(15): escama(zz, (i + .5 * (k % 2)) * 2 * pi / 15, rr, .12, rr * pi / 15 * .95, r.uniform(.10, .19), hx('c98f52') if r.random() < .55 else hx('a56a38') if r.random() < .6 else hx('d8b27c'))
    b = M._b('escama'); b['p'].append(np.array(P, np.float32)); b['n'].append(np.array(N, np.float32)); b['u'].append(np.array(U, np.float32)); b['c'].append(np.clip(np.array(K, np.float32), 0, 1)); b['i'].append(np.array(I) + b['q']); b['q'] += len(P)
    for k in range(7): # cachos alaranjados entre as folhas
        g = k * .9 + r.random() * .4; o = np.array([math.cos(g) * .35, math.sin(g) * .35, H + 1.25]); M.tubo('escama', [o, o + [math.cos(g) * .5, math.sin(g) * .5, .45], o + [math.cos(g) * 1.0, math.sin(g) * 1.0, .30], o + [math.cos(g) * 1.25, math.sin(g) * 1.25, -.10]], [.03, .035, .07, .03], hx('c9742c'), 5)
    for k in range(nf):
        f = (k + .5) / nf; g = k * 2.39996 + r.uniform(-.12, .12); cs = [hx('3b5526'), hx('57763a'), hx('7d9450')] if f < .72 else [hx('4a5c2c'), hx('6f7f42'), hx('98975a')]
        folha(M, (math.cos(g) * .22, math.sin(g) * .22, H + 1.42 - .35 * f), g, 1.42 - 1.95 * f ** 1.15 + r.uniform(-.07, .07), r.uniform(3.7, 4.3) * (.90 + .14 * math.sin(f * pi)), 44, 1.15 + .35 * f + r.uniform(-.1, .1), .58, cs, r, gros=.80, rijo=1)
    return curva(M, H, lado, barriga, gira)
def tronco(M, pts, R, cor, r, lados=11):
    """anéis de cicatriz, mancha clara e escura, pé inchado com raízes"""
    P, N, U, C = [], [], [], []; n = len(pts)
    for k, p in enumerate(pts):
        v = (.68 + .26 * (k % 2)) * r.uniform(.9, 1.08); rr = R[k] + (.012 if k % 2 else 0)
        for i in range(lados + 1): g = i / lados * 2 * pi; d = np.array([math.cos(g), math.sin(g), 0]); inch = 1 + (.22 * abs(math.sin(g * 2.5)) if k == 0 else 0); P.append(np.array(p) + d * rr * inch); N.append(d); U.append((g * .2, p[2])); C.append(np.array(cor) * v * (1 - .18 * (math.sin(g * 3 + k * .7) > .55)) * (.72 if k == 0 else 1))
    M.grade('tronco', P, N, U, np.clip(C, 0, 1), lados, n - 1)
def coqueiro(sem, H, incl, nf=30, giro=0):
    nf += 7
    M = Malha(); r = random.Random(sem); N = 34; s = lambda t: np.array([incl * t ** 1.7, .22 * math.sin(t * 3.2 + sem), H * t]); pts = [s(k / N) for k in range(N + 1)]; tronco(M, pts, [.20 * (1 + 1.1 * math.exp(-k / 1.6)) * (1 - .34 * k / N) for k in range(N + 1)], (.60, .53, .45), r); T = pts[-1]
    M.torno('tronco', (T[0], T[1], T[2] - .25), [(.11, 0), (.17, .15), (.19, .4), (.12, .7), (.03, .9)], hx('8a6a3c'), 9)
    for k in range(nf):
        f = k / (nf - 1); a = k * 2.39996 + r.uniform(-.2, .2); cs = SE if f > .96 else OU if f > .89 else AM if f > .62 else VD; folha(M, T + np.array([math.cos(a) * .08, math.sin(a) * .08, .45 - .4 * f]), a, 1.25 - 1.75 * f + r.uniform(-.12, .12), r.uniform(3.5, 4.4) * (.84 + .24 * math.sin(f * pi)), 38, 1.25 + .5 * f + r.uniform(-.2, .2), .92, cs, r)
    for k in range(9): a = k * .72 + r.random() * .4; q = .22 + .05 * (k % 2); M.torno('coco', (T[0] + math.cos(a) * q, T[1] + math.sin(a) * q, T[2] + .02 - .17 * (k % 2)), [(.01, -.16), (.1, -.1), (.13, 0), (.09, .11), (.01, .15)], hx('b59a34') if k % 3 else hx('8fa03a'), 8)
    return M
def real(sem, H, nf=18):
    nf += 7
    M = Malha(); r = random.Random(sem); N = 30; pts = [np.array([0, 0, H * k / N]) for k in range(N + 1)]; tronco(M, pts, [.235 * (1 + .5 * math.exp(-k / 1.4)) * (1 + .18 * math.sin(k / N * pi) ** 2) * (1 - .3 * k / N) for k in range(N + 1)], (.80, .78, .73), r, 13); M.torno('palmito', (0, 0, H), [(.16, 0), (.205, .1), (.19, .55), (.14, 1.2), (.06, 1.7)], lados=12, cores=[hx('6f8c48'), hx('86a854'), hx('8fb25c'), hx('84a44c'), hx('66883c')])
    for k in range(nf): f = k / (nf - 1); folha(M, (0, 0, H + 1.5 - .3 * f), k * 2.39996 + r.uniform(-.2, .2), 1.2 - 1.45 * f + r.uniform(-.1, .1), r.uniform(3.4, 4.1), 42, 1.25 + .45 * f, .86, AM if f > .88 else VD, r)
    M.tubo('palma', [(0, 0, H + 1.5), (.06, .03, H + 3.2)], [.05, .01], hx('8cab52'), 5); return M
def leque(M, c, R, n, cor, r, blades=13):
    """palmeto prateado: folhas em leque saindo de um ponto"""
    for k in range(n):
        a = k * 2.39996; e = r.uniform(.25, 1.25); d = np.array([math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e)]); b = np.array(c) + d * R * r.uniform(.45, .62); M.tubo('folhagem', [c, b], [.010, .007], np.array(cor) * .8, 3); s = np.cross(d, [0, 0, 1.]); s /= np.linalg.norm(s) + 1e-6; up = np.cross(s, d); V = r.uniform(.72, 1.15); P, N, K, I = [], [], [], []
        for q in range(blades):
            g = (q / (blades - 1) - .5) * 3.6; v = d * math.cos(g) + s * math.sin(g); v = v + up * .16 * abs(math.sin(g)); l = R * .52 * (1 - .18 * abs(g) / 1.8) * r.uniform(.9, 1.08); w = np.cross(v, up) * .020; j = len(P); nn = up * .9 + v * .1; P += [b, b + v * l * .55 - w, b + v * l * .55 + w, b + v * l + np.array([0, 0, -.06])]; N += [nn] * 4; K += [np.array(cor) * V * .7, np.array(cor) * V, np.array(cor) * V, np.array(cor) * V * 1.18]; I += [j, j + 1, j + 2, j + 1, j + 3, j + 2]
        m = M._b('folhagem'); m['p'].append(np.array(P, np.float32)); m['n'].append(np.array(N, np.float32)); m['u'].append(np.zeros((len(P), 2), np.float32)); m['c'].append(np.clip(np.array(K, np.float32), 0, 1)); m['i'].append(np.array(I) + m['q']); m['q'] += len(P)
def bola(M, c, R, cor, mat='folhagem', k=.75): M.torno(mat, (c[0], c[1], c[2] - R * k), [(R * math.sin(t), R * k * (1 - math.cos(t))) for t in np.linspace(.02, pi - .02, 7)], cor, 9)
def cartao(M, p, t, n, qual, cor, r):
    """ramo com folhas de verdade (um quarto da folha de texturas), virado para fora"""
    n = np.array(n, float); n /= np.linalg.norm(n); u = np.cross(n, [r.gauss(0, 1), r.gauss(0, 1), r.gauss(0, 1)]); u /= np.linalg.norm(u); w = np.cross(n, u); p = np.array(p, float); m = M._b('copa'); x, y = (qual & 1) * .5, (1 - (qual >> 1)) * .5
    P = [p - u * t - w * t, p + u * t - w * t, p + u * t + w * t, p - u * t + w * t]; m['p'].append(np.array(P, np.float32)); m['n'].append(np.array([n * .45 + (np.array(q) - p) / t * .25 + [0, 0, .35] for q in P], np.float32)); m['u'].append(np.array([(x + .004, y + .004), (x + .496, y + .004), (x + .496, y + .496), (x + .004, y + .496)], np.float32)); m['c'].append(np.clip(np.array([cor] * 4, np.float32), 0, 1)); m['i'].append(np.array([0, 1, 2, 0, 2, 3]) + m['q']); m['q'] += 4
def novas(P):
    r = random.Random(21); P['coco1'] = coqueiro(2, 7.2, 1.5); P['coco2'] = coqueiro(9, 8.8, .7, 32); P['coco3'] = coqueiro(12, 5.6, 2.3, 26); P['coco4'] = coqueiro(17, 4.2, .5, 26); P['coco5'] = coqueiro(23, 10.2, -1.5, 30); P['tamara1'] = tamareira(3, 4.9, 46, 1.15, .34, .16); P['tamara2'] = tamareira(8, 6.2, 50, -1.5, -.42, .22); P['tamara3'] = tamareira(14, 3.8, 44, .75, .42, -.20); M = P['holofote'] = Malha(); M.torno('metal', (0, 0, 0), [(.09, 0), (.10, .03), (.085, .13), (.095, .16), (.075, .165)], CIN, 10); M.torno('lampada', (0, 0, .166), [(.072, 0), (.05, .006), (.005, .008)], (1, .84, .60), 10); P['real1'] = real(1, 9.6); P['real2'] = real(5, 11.4, 20)
    M = P['palmeto'] = Malha(); leque(M, (0, 0, .05), 1.15, 30, hx('9db0a0'), r); M = P['palmeto2'] = Malha(); leque(M, (0, 0, .05), 1.3, 26, hx('5f8c3c'), r)
    M = P['sebe'] = Malha(); M.caixa('folhagem', -.27, .27, -1.03, 1.03, 0, .90, hx('1c3312'), .5)
    for k in range(64):
        f = r.random(); y = r.uniform(-1.02, 1.02)
        p, nn = ((-.36 + .72 * r.random(), y, .93), (0, 0, 1)) if f < .36 else ((-.33, y, r.uniform(.12, .86)), (-1, 0, .25)) if f < .66 else ((.33, y, r.uniform(.12, .86)), (1, 0, .25)) if f < .94 else ((r.uniform(-.25, .25), 1.02 * (1 if r.random() < .5 else -1), r.uniform(.15, .85)), (0, 1, .25))
        cartao(M, p, r.uniform(.24, .34), np.array(nn) + [r.gauss(0, .22), r.gauss(0, .22), r.gauss(0, .2)], 1 if r.random() < .6 else 3, np.array((1, 1, .9)) * (.62 + .45 * p[2]) * r.uniform(.85, 1.15), r)
    M = P['canteiro'] = Malha(); [folhudo(M, (x, y, .02), .42, 75, hx('4f7f33'), .12, r, achata=.75) for x, y in ((-.05, -.75), (.08, 0), (-.06, .75))]; flor(M, (0, -.6, .32), 12, .4, ['ff5f8a', 'ffd05a', 'fff4f0'], r, .045); flor(M, (0, .5, .32), 12, .4, ['ff7a4a', 'fff4f0'], r, .045)
    M = P['vasao'] = Malha(); M.torno('reboco', (0, 0, 0), [(.40, 0), (.42, .04), (.56, .78), (.60, .80), (.60, .90), (.52, .90), (.50, .80), (.01, .78)], hx('ded6c8'), 24); leque(M, (0, 0, .8), 1.25, 16, hx('4f8236'), r, 11); folhudo(M, (0, 0, .8), .5, 110, hx('3f7030'), .18, r); flor(M, (0, 0, 1.05), 14, .45, ['ff4f7a', 'fff0f4'], r, .05)
    # poste antigo de ferro preto com globo
    M = P['posteA'] = Malha(); M.torno('ferro', (0, 0, 0), [(.24, 0), (.24, .06), (.20, .10), (.19, .22), (.14, .32), (.125, .62), (.15, .66), (.15, .72), (.085, .80), (.065, 1.1), (.050, 3.25), (.075, 3.29), (.075, 3.35), (.05, 3.40), (.12, 3.52), (.13, 3.58)], PRETO, 16); [M.tubo('ferro', [(math.cos(a) * .125, math.sin(a) * .125, .30), (math.cos(a) * .112, math.sin(a) * .112, .62)], .016, PRETO, 4) for a in np.linspace(0, 2 * pi, 11)[:-1]]; [M.tubo('ferro', [(math.cos(a) * .058, math.sin(a) * .058, 1.0), (math.cos(a) * .047, math.sin(a) * .047, 3.25)], .010, hx('2a2d30'), 3) for a in np.linspace(0, 2 * pi, 9)[:-1]]
    M.torno('lampada', (0, 0, 3.58), [(.11, 0), (.165, .10), (.185, .22), (.165, .36), (.10, .46)], hx('fff0d2'), 14); M.torno('ferro', (0, 0, 4.03), [(.125, 0), (.12, .03), (.05, .09), (.02, .13), (.025, .17), (.005, .22)], PRETO, 12)
    # poste de aço com chapa e parafusos, tampa de inspeção, braço e luminária
    M = P['postao'] = Malha(); M.caixa('galva', -.24, .24, -.24, .24, 0, .035, GALV, 0); [(M.torno('galva', (x, y, .035), [(.032, 0), (.032, .035), (.014, .04), (.014, .08), (.001, .08)], hx('77797a'), 6)) for x in (-.18, .18) for y in (-.18, .18)]; M.torno('galva', (0, 0, .035), [(.155, 0), (.150, .1), (.145, 1.0), (.082, 8.3), (.082, 8.45), (.02, 8.5)], GALV, 12); M.caixa('galva', -.06, .06, .135, .162, .5, .85, hx('8b8e8d'), 0); M.tubo('galva', [(0, 0, 8.1), (.5, 0, 8.55), (1.2, 0, 8.8), (2.1, 0, 8.9)], [.045, .042, .036, .03], GALV, 8); M.tubo('galva', [(0, 0, 7.5), (.7, 0, 8.3), (1.2, 0, 8.78)], .018, GALV, 5)
    M.torno('galva', (2.35, 0, 8.86), [(.01, .09), (.10, .08), (.14, .02), (.13, -.02)], hx('a9adab'), 12); M.caixa('galva', 2.05, 2.72, -.12, .12, 8.84, 8.93, hx('a9adab'), 0); M.quad('lampada', (2.12, .1, 8.835), (2.66, .1, 8.835), (2.66, -.1, 8.835), (2.12, -.1, 8.835), hx('ffe2b4'), 0)
    M = P['flamula'] = Malha(); [M.tubo('galva', [(0, .1, z), (0, .95, z)], .014, GALV, 5) for z in (5.0, 3.4)]
    for s, n in ((1, 1), (-1, -1)): q = lambda a, b: (n * .006, .15 + a * .75, 3.42 + b * 1.56); qq = lambda a0, a1, b0, b1, c, d=0: M.quad('pano', *(((n * (.006 + d), .15 + a * .75, 3.42 + b * 1.56)) for a, b in (((a0, b0), (a1, b0), (a1, b1), (a0, b1)) if n > 0 else ((a1, b0), (a0, b0), (a0, b1), (a1, b1)))), hx(c), .3); qq(0, 1, 0, 1, 'e0487c'); qq(0, 1, .0, .22, 'f2a03c', .002); qq(0, 1, .22, .30, 'fbe3b0', .002); qq(.46, .54, .30, .72, '4a1f5a', .003); [qq(.5 + min(0, d), .5 + max(0, d), .70 + k * .035, .735 + k * .035, '4a1f5a', .003) for k, d in enumerate((.34, -.34, .26, -.26, .14))]
    # semáforo: poste no canto, braço sobre a rua (+x), dois focos com viseira, sinal de pedestre com botão
    M = P['sinal'] = Malha(); M.caixa('galva', -.26, .26, -.26, .26, 0, .04, GALV, 0); [M.torno('galva', (x, y, .04), [(.034, 0), (.034, .04), (.015, .045), (.015, .09), (.001, .09)], hx('77797a'), 6) for x in (-.19, .19) for y in (-.19, .19)]; M.torno('galva', (0, 0, .04), [(.17, 0), (.16, .8), (.11, 6.6), (.11, 6.75), (.02, 6.8)], GALV, 14); M.caixa('galva', -.07, .07, .15, .18, .45, .85, hx('8b8e8d'), 0); M.tubo('galva', [(0, 0, 6.0), (3, 0, 6.22), (7.4, 0, 6.35)], [.085, .07, .045], GALV, 10, True)
    def foco(x, y, z, a):
        ca, sa = math.cos(a), math.sin(a); F = lambda u, v, w: (x + u * ca - v * sa, y + u * sa + v * ca, z + w); cx = lambda mat, u0, u1, v0, v1, w0, w1, c: [M.quad(mat, *(F(*p) for p in q), c, 0) for q in (((u1, v0, w0), (u1, v1, w0), (u1, v1, w1), (u1, v0, w1)), ((u0, v1, w0), (u0, v0, w0), (u0, v0, w1), (u0, v1, w1)), ((u0, v0, w0), (u1, v0, w0), (u1, v0, w1), (u0, v0, w1)), ((u1, v1, w0), (u0, v1, w0), (u0, v1, w1), (u1, v1, w1)), ((u0, v0, w1), (u1, v0, w1), (u1, v1, w1), (u0, v1, w1)), ((u0, v1, w0), (u1, v1, w0), (u1, v0, w0), (u0, v0, w0)))]
        cx('ferro', -.02, .0, -.31, .31, -.68, .68, PRETO); cx('ferro', -.1, .1, -.17, .17, -.55, .55, hx('232628')); M.tubo('ferro', [F(0, 0, .55), F(0, 0, .78)], .022, ESC, 6)
        for w, mt, c in ((.36, 'farolg', hx('8a2018')), (0, 'pisca', hx('ffb02a')), (-.36, 'farolg', hx('1c6a3a'))): M.disco(mt, F(.105, 0, w), .125, (ca, sa, 0), c, 16); M.torno('ferro', F(.10, 0, w), [(.14, 0), (.145, .20)], PRETO, 14, eixo=(ca, sa, 0))
    for x in (3.6, 6.7): foco(x, 0, 5.55, pi / 2); foco(x, -.0, 5.55, -pi / 2) if x < 4 else None
    for a, y in ((0, 0),): # caixa do pedestre e botão
        M.caixa('ferro', .15, .40, -.24, .24, 2.35, 2.85, PRETO, 0); M.caixa('ferro', .40, .52, -.25, .25, 2.83, 2.86, PRETO, 0); W = hx('f4f6ff'); D = lambda p, q, w=.017: M.tubo('lampada', [(.405, *p), (.405, *q)], w, W, 5); M.disco('lampada', (.41, .0, 2.75), .038, (1, 0, 0), W, 12); D((0, 2.70), (.01, 2.56), .028); D((.01, 2.56), (-.07, 2.42)); D((.01, 2.56), (.07, 2.48)); D((.07, 2.48), (.08, 2.41)); D((0, 2.69), (-.08, 2.62)); D((0, 2.69), (.08, 2.63))
        M.caixa('tinta', .145, .155, -.15, .15, 1.62, 2.02, hx('f1f0ea'), 0); [M.caixa('tinta', .156, .157, -.10, .10 - .04 * (k % 2), 1.68 + k * .07, 1.71 + k * .07, ESC, 0) for k in range(4)]; M.caixa('tinta', .14, .20, -.07, .07, 1.05, 1.28, hx('e0b030'), 0); M.disco('galva', (.202, 0, 1.16), .035, (1, 0, 0), CIN, 12)
    M = P['fita'] = Malha(); M.caixa('tinta', -.7, .7, -.012, .012, -.20, .20, hx('0f6b45'), 0) # chapa da placa de rua (a letra vem do jogo)
    # poste de madeira: cruzeta, isoladores, transformador, luminária e a faixa de alumínio
    M = P['posteM'] = Malha(); w = hx('c2a584'); M.torno('madeira', (0, 0, 0), [(.17, 0), (.16, 1), (.115, 10.3), (.01, 10.32)], w, 10); M.caixa('madeira', -.06, .06, -1.25, 1.25, 9.55, 9.68, np.array(w) * .85, 0); [M.tubo('metal', [(0, s * .1, 9.0), (.0, s * .8, 9.55)], .014, CIN, 4) for s in (-1, 1)]
    for y in (-1.15, -.55, .55, 1.15): M.torno('louca', (0, y, 9.68), [(.02, 0), (.05, .03), (.03, .06), (.055, .09), (.03, .12), (.045, .15), (.01, .2)], hx('6a4a3a'), 8)
    M.torno('metal', (-.38, 0, 7.5), [(.01, 0), (.24, .01), (.25, .05), (.25, .85), (.22, .9), (.01, .95)], hx('aab0b0'), 14); [M.torno('louca', (-.38, y, 8.43), [(.03, 0), (.045, .06), (.03, .1), (.04, .15), (.01, .22)], hx('7a5a48'), 7) for y in (-.1, .1)]; M.tubo('borracha', [(-.38, .1, 8.65), (-.15, .4, 9.2), (0, .55, 9.85)], .011, ESC, 4); M.tubo('borracha', [(.12, 0, .3), (.13, 0, 6.4)], .022, hx('6c6c6c'), 5); M.caixa('metal', .1, .24, -.12, .12, 2.2, 2.75, hx('8f9492'), 0); M.torno('metal', (0, 0, 1.5), [(.166, 0), (.166, .14)], hx('c8c8c4'), 10)
    M.tubo('metal', [(.1, 0, 7.0), (.9, 0, 7.4), (1.6, 0, 7.45)], .024, CIN, 6); M.torno('metal', (1.75, 0, 7.36), [(.16, 0), (.15, .08), (.05, .14), (.01, .15)], hx('b4b8b6'), 12); M.torno('lampada', (1.75, 0, 7.27), [(.01, 0), (.10, .03), (.13, .09)], hx('ffdca6'), 12); M.quad('papel', (.165, -.12, 1.15), (.165, .1, 1.15), (.166, .1, 1.45), (.166, -.12, 1.45), hx('d8d2c2'), 0); M.quad('papel', (.168, -.06, 1.3), (.168, .12, 1.3), (.168, .12, 1.52), (.168, -.06, 1.52), hx('e0a0a8'), 0)
    # lixeira de ripas verdes com tampa redonda
    M = P['lixeira'] = Malha(); v = hx('17503c'); M.torno('ferro', (0, 0, 0), [(.20, .05), (.235, .06), (.26, .84)], hx('0f1f1a'), 16)
    for k in range(26):
        a = k / 26 * 2 * pi; c, s = math.cos(a), math.sin(a); q = lambda R, t, z: (c * R - s * t, s * R + c * t, z); A = [(.262, .03), (.262, .2), (.272, .55), (.305, .80), (.345, .90)]
        for (r0, z0), (r1, z1) in zip(A, A[1:]): M.quad('ferro', q(r0, -.021, z0), q(r0, .021, z0), q(r1, .021, z1), q(r1, -.021, z1), v, 0); M.quad('ferro', q(r0 - .012, .021, z0), q(r0 - .012, -.021, z0), q(r1 - .012, -.021, z1), q(r1 - .012, .021, z1), np.array(v) * .6, 0)
    M.torno('ferro', (0, 0, .02), [(.27, 0), (.275, .02), (.27, .04)], v, 20); M.torno('ferro', (0, 0, .89), [(.35, 0), (.355, .02), (.33, .05), (.24, .13), (.14, .17), (.13, .15), (.13, .05)], v, 22)
    M = P['saco'] = Malha()
    for x, y, R, s in ((0, 0, .30, 1), (.1, .48, .26, 2), (-.32, .22, .22, 3)):
        q = random.Random(s); n = 12; L = [(.02, .74), (.06, .68), (.035, .62)][::-1]; F = [(R * math.sin(t) ** .7 * (1.05 if t < 1.4 else .9), R * .95 * (1 - math.cos(t))) for t in np.linspace(.05, 2.75, 8)] + [(R * .10, R * 1.95), (R * .2, R * 2.1)]; b0 = len(M._b('borracha')['p']); M.torno('borracha', (x, y, 0), F, hx('1b1c1f'), n); p = M._b('borracha')['p'][b0]; k = np.arange(len(p)) % (n + 1); a = k / n * 2 * pi; am = 1 + .09 * np.sin(a * 5 + s + p[:, 2] * 9) + .05 * np.sin(a * 8 + p[:, 2] * 15); p[:, 0] = x + (p[:, 0] - x) * am; p[:, 1] = y + (p[:, 1] - y) * am
    M = P['sujeira'] = Malha()
    for k in range(13): a = r.random() * 2 * pi; d = r.random() ** .6 * 1.5; x, y = math.cos(a) * d, math.sin(a) * d; t = r.random() * 6; l = r.uniform(.05, .11); w_ = l * r.uniform(.35, .8); c = hx(r.choice(['c8a24a', 'a8763c', '8a5a30', 'b8903c', 'e8e4da', 'd8d2c2', '9aa04a'])); q = lambda u, v, z: (x + u * math.cos(t) - v * math.sin(t), y + u * math.sin(t) + v * math.cos(t), z); M.quad('papel', q(-l, 0, .012), q(0, -w_, .018 + .02 * r.random()), q(l, 0, .012), q(0, w_, .02), c, 0)
    M = P['palhaS'] = Malha(); folha(M, (-1.1, 0, .10), .2, .05, 2.3, 30, .1, .5, SE, r) # folha de coqueiro caída
    # caixas de jornal: corpo arredondado, visor com a capa do dia, puxador, moedeiro e pés
    M = P['jornal'] = Malha()
    for q, (c, c2) in enumerate((('b8322c', 'f2efe6'), ('1f5f9a', 'f2efe6'), ('e9e4d6', '2a2622'))):
        y = (q - 1) * .56; C = hx(c); a, b = y - .24, y + .24; M.caixa('tinta', -.20, .18, a, b, .30, .98, C, 0, 'xXyYz'); M.quad('tinta', (.18, a, .98), (.18, b, .98), (.06, b, 1.12), (.06, a, 1.12), C, 0); M.quad('tinta', (.06, a, 1.12), (.06, b, 1.12), (-.20, b, 1.12), (-.20, a, 1.12), C, 0); M.quad('tinta', (-.20, b, .98), (-.20, a, .98), (-.20, a, 1.12), (-.20, b, 1.12), C, 0)
        for s_, yy in ((-1, a), (1, b)): L_ = [(-.20, yy, .98), (.18, yy, .98), (.06, yy, 1.12), (-.20, yy, 1.12)]; M.quad('tinta', *(L_ if s_ < 0 else [L_[1], L_[0], L_[3], L_[2]]), C, 0)
        M.caixa('ferro', .18, .195, a + .03, b - .03, .52, .93, PRETO, 0); M.caixa('papel', .196, .198, a + .06, b - .06, .55, .90, hx('ece7da'), 0); M.caixa('papel', .199, .2, a + .08, b - .08, .82, .87, hx(c if q < 2 else '2a2622'), 0); M.caixa('papel', .199, .2, a + .08, y + .02, .62, .78, hx('7d8a90'), 0); [M.caixa('papel', .199, .2, y + .05, b - .08, z, z + .012, hx('6a665e'), 0) for z in (.64, .67, .70, .73, .76)]
        M.tubo('metal', [(.19, a + .08, .48), (.225, a + .1, .48), (.225, b - .1, .48), (.19, b - .08, .48)], .010, CIN, 5); M.caixa('metal', .18, .2, b - .12, b - .05, .955, .975, CIN, 0); M.caixa('tinta', .181, .183, a + .05, b - .05, .34, .43, hx(c2), 0); M.caixa('metal', -.06, .04, y - .05, y + .05, .03, .30, CIN, 0); M.caixa('metal', -.16, .14, y - .16, y + .16, 0, .03, CIN, 0)
    # ponto de ônibus com vidro, banco e anúncio
    M = P['ponto'] = Malha(); A = hx('c9cdcc'); [M.caixa('metal', x - .04, x + .04, y - .04, y + .04, 0, 2.35, A, 0) for x in (-.65,) for y in (-1.8, 0, 1.8)]; M.caixa('tinta', -.85, .75, -2.05, 2.05, 2.35, 2.45, hx('3fb0b8'), 0, 'xXyYZz'); [M.tubo('metal', [(-.65, y, 2.1), (.5, y, 2.35)], .022, A, 5) for y in (-1.8, 1.8)]; M.caixa('vidroc', -.66, -.64, -1.76, 1.76, .25, 2.2, hx('bfe0e4'), 0); M.caixa('madeira', -.5, -.1, -1.2, .9, .44, .49, hx('a8794a'), 0); [M.caixa('metal', -.45, -.15, y - .02, y + .02, 0, .44, A, 0) for y in (-1.0, .7)]
    M.caixa('ferro', -.62, .48, 1.78, 1.92, .2, 2.1, PRETO, 0); [(M.quad('lampada', (.42, s, .3), (-.56, s, .3), (-.56, s, 2.0), (.42, s, 2.0), hx('f08a9c'), 0) if s > 1.9 else M.quad('lampada', (-.56, s, .3), (.42, s, .3), (.42, s, 2.0), (-.56, s, 2.0), hx('f08a9c'), 0)) for s in (1.77, 1.93)]; [M.quad('tinta', (-.56, 1.765, z), (.42, 1.765, z), (.42, 1.765, z + h), (-.56, 1.765, z + h), hx(c), 0) for z, h, c in ((.3, .5, '2b4a8a'), (.8, .12, 'f6c544'))]
    return P
if __name__ == '__main__':
    P = novas({}); print({k: sum(len(v['i']) // 3 for v in m.fecha().values()) for k, m in P.items()})
