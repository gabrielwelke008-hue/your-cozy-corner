# Árvores de copa cheia: o galho cresce procurando espaço, e a copa é feita de bolsões cobertos de ramos em camadas.
# A luz de cada ramo é a fração do céu que ele enxerga através dos outros: escuro por dentro, claro por fora — é isso que dá volume.
import math, random, numpy as np
from formas import Malha
pi = math.pi
def cresce(A, base, passo, alcance, mata, r, tronco): # colonização de espaço
    P = [np.array(p, float) for p in tronco]; pai = [-1] + list(range(len(P) - 1)); A = np.array(A)
    for _ in range(90):
        if not len(A): break
        Q = np.array(P); d = np.linalg.norm(A[:, None] - Q[None], axis=2); k = d.argmin(1); m = d[np.arange(len(A)), k]; ok = m < alcance
        if not ok.any(): ok = m < m.min() + .3
        novo = 0
        for i in np.unique(k[ok]):
            v = A[(k == i) & ok] - Q[i]; v = (v / np.linalg.norm(v, axis=1)[:, None]).sum(0) + [r.gauss(0, .25), r.gauss(0, .25), .15]; v /= np.linalg.norm(v) + 1e-9
            if pai[i] >= 0: w = Q[i] - Q[pai[i]]; v = v * .7 + w / (np.linalg.norm(w) + 1e-9) * .5; v /= np.linalg.norm(v)
            p = Q[i] + v * passo
            if np.linalg.norm(Q - p, axis=1).min() > passo * .4: P.append(p); pai.append(int(i)); novo += 1
        A = A[np.linalg.norm(A[:, None] - np.array(P)[None], axis=2).min(1) > mata]
        if not novo: break
    return np.array(P), pai
def copada(sem, lobos, tr, raio, nc, tam, quais, cor, cai=.25, n2=.3, chato=0., cm=(.20, .155, .115)):
    """lobos: bolsões (x, y, z, rx, rz); tr: pontos do tronco; quais: (ramo de folhas, peso)"""
    M = Malha(); r = random.Random(sem); R = np.random.RandomState(sem); L = np.array(lobos, float); A = []
    for x, y, z, a, b in L:
        v = R.normal(size=(34, 3)); v /= np.linalg.norm(v, axis=1)[:, None]; A += list(v * (R.rand(34, 1) ** .5) * .78 * [a, a, b] + [x, y, z])
    P, pai = cresce(A, tr[-1], .34, 2.6, .55, r, tr); n = len(P); F = [[] for _ in range(n)]; [F[p].append(i) for i, p in enumerate(pai) if p >= 0]; g = np.zeros(n)
    for i in range(n - 1, -1, -1): g[i] = sum(g[j] for j in F[i]) if F[i] else 1.
    G = raio * np.clip(g / g[0], 1e-4, 1) ** .46; G = np.maximum(G, .010)
    # troncos e galhos: cada linha segue sempre o filho mais grosso
    pend = [(0, -1)]
    while pend:
        i, de = pend.pop(); c = ([de] if de >= 0 else []) + [i]
        while F[i]:
            f = sorted(F[i], key=lambda j: -g[j]); pend += [(j, i) for j in f[1:]]; i = f[0]; c.append(i)
        if len(c) < 2 or G[c[min(1, len(c) - 1)]] < .0135: continue
        pts = [P[k] for k in c]; rs = [G[k] for k in c]; 
        if de >= 0: rs[0] = min(rs[1] * 1.25, G[de])
        else: rs[0] *= 1.5; rs[1] *= 1.12
        rs[-1] *= .5; q = rs[min(1, len(rs) - 1)]; M.tubo('galho', pts, rs, np.array(cm) * r.uniform(.85, 1.1), 10 if q > .12 else 7 if q > .06 else 5 if q > .025 else 4)
    # ramos: na casca de cada bolsão, em três camadas
    area = L[:, 3] * (L[:, 3] + L[:, 4]); cota = (nc * area / area.sum()).astype(int); C = []; cen = (L[:, :3] * area[:, None]).sum(0) / area.sum()
    for (x, y, z, a, b), k in zip(L, cota):
        for i in range(k):
            t = (i + .5) / k; ph = math.acos(1 - 2 * (t * .93)); th = i * 2.39996 + r.uniform(-.4, .4); u = np.array([math.sin(ph) * math.cos(th), math.sin(ph) * math.sin(th), math.cos(ph)]); f = (.92, .72, .50)[i % 3] * r.uniform(.9, 1.1); p = np.array([x, y, z]) + u * f * [a, a, b]
            if any((((p - o[:3]) / [o[3], o[3], o[4]]) ** 2).sum() < .30 for o in L if (o[0], o[1], o[2]) != (x, y, z)): continue # enterrado noutro bolsão: ninguém vê
            C.append((p, u, f))
    V = np.array([c[0] for c in C]); S = []
    D = [(math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e)) for e, m in ((.15, 7), (.6, 7), (1.1, 5), (1.55, 1)) for a in np.linspace(0, 2 * pi, m, endpoint=False) + e]
    def ve(q, s=.62): # quanto do céu chega em q
        v = 0.; w = 0.
        for d in D: d = np.array(d); z = V - q; t = z @ d; o = np.linalg.norm(z - t[:, None] * d, axis=1); h = .35 + .65 * d[2]; v += h * math.exp(-.30 * ((t > .25) & (o < s)).sum()); w += h
        return v / w
    def ramo(mat, p, d, nn, t, q, cor, luz):
        d = d / np.linalg.norm(d); w = np.cross(d, nn); w /= np.linalg.norm(w) + 1e-9; nn = np.cross(w, d); m = M._b(mat); x, y = (q & 1) * .5, (1 - (q >> 1)) * .5; e = .004; O = []; N = []; U = []; K = []
        for v, h in ((0, 0), (.55, -.02), (1, -cai * .5)):
            for s in (-.5, .5): z = p + d * t * v * .97 + w * t * s + nn * t * (h - .10 * (abs(s) * 2) * (v > 0) * cai * 2); O.append(z); o = (z - cen) / (L[:, 3].max() + np.ptp(L[:, :2])) * 1.2; l = luz[1] * .6; N.append(luz[0] * .62 + nn * .30 + o * .35 + [0, 0, .18]); U.append((x + e + (s + .5) * (.5 - 2 * e), y + e + v * (.5 - 2 * e))); K.append(cor * (.86 + .22 * v))
        N = np.array(N); N /= np.linalg.norm(N, axis=1)[:, None]; m['p'].append(np.array(O, np.float32)); m['n'].append(N.astype(np.float32)); m['u'].append(np.array(U, np.float32)); m['c'].append(np.clip(np.array(K, np.float32), 0, 1)); m['i'].append(np.array([0, 1, 3, 0, 3, 2, 2, 3, 5, 2, 5, 4]) + m['q']); m['q'] += 6; LZ.setdefault(mat, []).extend([luz[1]] * 6)
    LZ = {}; qs = [q for q, w in quais for _ in range(w)]
    for j, (p, u, f) in enumerate(C):
        v = ve(p + u * .15); l = .05 + 1.14 * v ** 1.25; t = tam * r.uniform(.82, 1.18); tg = np.cross(u, [r.gauss(0, 1), r.gauss(0, 1), r.gauss(0, 1)]); tg /= np.linalg.norm(tg); d = tg + u * r.uniform(.25, .8) + [0, 0, -cai * r.uniform(.2, 1.2)]; d[2] *= 1 - chato; nn = u * (1 - .45 * chato) + np.array([r.gauss(0, .3), r.gauss(0, .3), .25 + .9 * chato]); nn = nn - d * (nn @ d) / (d @ d); nn /= np.linalg.norm(nn); tom = (.60 + .45 * min(1, v * 1.3)) * r.uniform(.86, 1.14); k = np.array(cor) * tom * (1, 1 - .05 * (f > .8), 1 - .12 * (f > .8)); q = r.choice(qs)
        if q == 2 and (f < .8 or u[2] < .05): q = 0
        ramo('copa', p - d / np.linalg.norm(d) * t * .42, d, nn, t, q, k, (u, l))
        if f > .8 and r.random() < n2 * 3 or f < .6 and r.random() < .12: ramo('copaL', p - d / np.linalg.norm(d) * t * .75, d, nn, t * 1.75, q, k, (u, l))
    M.luz = {k: np.array(v, np.float32) for k, v in LZ.items()}; M.ve = lambda q: ve(q, .7); return M
def roda(n, R, z, a, b, r, j=.25): return [(math.cos(k / n * 2 * pi + r.uniform(-.2, .2)) * R * r.uniform(1 - j, 1 + j * .4), math.sin(k / n * 2 * pi + r.uniform(-.2, .2)) * R * r.uniform(1 - j, 1 + j * .4), z * r.uniform(.94, 1.06), a * r.uniform(.88, 1.12), b * r.uniform(.9, 1.1)) for k in range(n)]
def solta(cores, n, R, r, c0, c1, mancha=0): # folhas e pétalas caídas: cada uma com um pouco de curva e inclinação
    M = Malha(); m = M._b('folhagem')
    for _ in range(n):
        a = r.random() * 6.283; d = R * r.random() ** (.5 + mancha); x, y = math.cos(a) * d, math.sin(a) * d * 1.25; c = r.uniform(c0, c1); g = r.random() * 6.283; u = np.array([math.cos(g), math.sin(g), r.uniform(-.1, .2)]); w = np.array([-math.sin(g), math.cos(g), r.uniform(-.25, .25)]) * .42; p = np.array([x, y, .012 + r.random() * .012]); cor = np.array(r.choice(cores)) * r.uniform(.7, 1.15)
        O = [p - u * c * .5, p + w * c * .5 + [0, 0, c * .12], p + u * c * .5 + [0, 0, c * .10], p - w * c * .5 + [0, 0, c * .12]]; m['p'].append(np.array(O, np.float32)); m['n'].append(np.tile([0, 0, 1.], (4, 1)).astype(np.float32)); m['u'].append(np.zeros((4, 2), np.float32)); m['c'].append(np.clip(np.tile(cor, (4, 1)), 0, 1).astype(np.float32)); m['i'].append(np.array([0, 3, 2, 0, 2, 1]) + m['q']); m['q'] += 4
    return M
def capim(r, n, h, cores): # touceira alta de beira de estrada
    M = Malha(); m = M._b('folhagem')
    for _ in range(n):
        a = r.random() * 6.283; d = .22 * r.random() ** .5; b = np.array([math.cos(a) * d, math.sin(a) * d, 0]); g = a + r.gauss(0, .7); u = np.array([math.cos(g), math.sin(g), 0]); w = np.array([-u[1], u[0], 0]) * .007; H = h * r.uniform(.6, 1.1); q = H * r.uniform(.15, .6); O = []; K = []; c = np.array(r.choice(cores)) * r.uniform(.8, 1.15)
        for i, t in enumerate((0, .4, .75, 1)): z = b + u * q * t * t + [0, 0, H * (t - .22 * t ** 3)]; l = 1 - t * .85; O += [z - w * l, z + w * l]; K += [c * (.45 + .6 * t)] * 2
        m['p'].append(np.array(O, np.float32)); m['n'].append(np.tile(u * .35 + [0, 0, .9], (8, 1)).astype(np.float32)); m['u'].append(np.zeros((8, 2), np.float32)); m['c'].append(np.clip(np.array(K), 0, 1).astype(np.float32)); m['i'].append(np.concatenate([np.array([0, 1, 3, 0, 3, 2]) + 2 * i for i in range(3)]) + m['q']); m['q'] += 8
    return M
def plantar(P):
    r = random.Random(77); V1, V2, V3 = (1, 1, .9), (.93, 1, .9), (1.06, 1, .8)
    P['arvore1'] = copada(3, roda(6, 2.05, 5.2, 1.65, 1.35, r) + roda(3, 1.0, 6.9, 1.5, 1.25, r) + [(0, 0, 5.6, 1.7, 1.5)], [(0, 0, 0), (.16, .03, .5), (.42, .10, 1.0), (.62, .20, 1.55), (.60, .30, 2.1), (.38, .30, 2.6), (.14, .20, 3.1)], .25, 760, 1.12, ((1, 4), (3, 1)), V1)
    P['arvore2'] = copada(8, roda(7, 2.5, 4.3, 1.45, 1.10, r) + roda(4, 1.1, 5.4, 1.45, 1.10, r), [(0, 0, 0), (-.18, .05, .45), (-.44, .08, .9), (-.50, .06, 1.35), (-.28, .0, 1.8), (.0, -.05, 2.2)], .27, 760, 1.10, ((3, 3), (1, 1)), V2, chato=.15)
    P['arvore3'] = copada(14, roda(7, 2.6, 6.3, 1.85, 1.5, r) + roda(4, 1.5, 8.3, 1.7, 1.45, r) + [(0, 0, 9.4, 1.4, 1.2), (0, 0, 6.8, 1.8, 1.6)], [(0, 0, 0), (-.20, .05, .7), (-.52, .14, 1.4), (-.66, .2, 2.1), (-.50, .22, 2.8), (-.16, .16, 3.4), (.05, .1, 3.9)], .33, 980, 1.28, ((1, 3), (3, 2)), (.90, 1, .88))
    P['arvore4'] = copada(21, roda(8, 3.5, 5.0, 1.55, .80, r, .12) + roda(5, 1.7, 5.75, 1.6, .85, r) + [(0, 0, 6.1, 1.5, .8)], [(0, 0, 0), (.26, .05, .45), (.62, .12, .9), (.84, .10, 1.4), (.78, -.02, 1.9), (.50, -.12, 2.4), (.22, -.12, 2.8)], .30, 1250, 1.0, ((3, 3), (0, 1), (2, 3)), V3, cai=.45, chato=.75, cm=(.17, .125, .09))
    P['arvore5'] = copada(29, roda(7, 3.0, 5.7, 1.60, .95, r, .15) + roda(4, 1.4, 6.7, 1.55, .9, r), [(0, 0, 0), (-.20, .10, .5), (-.54, .20, 1.0), (-.78, .18, 1.5), (-.74, .04, 2.05), (-.44, -.08, 2.6), (-.14, -.06, 3.1)], .28, 1150, 1.0, ((3, 5), (0, 2), (2, 1)), (1.02, 1, .85), cai=.45, chato=.65, cm=(.17, .125, .09))
    for n, s, h, R, q in (('arbusto1', 5, 1.15, .85, 1), ('arbusto2', 6, 1.7, 1.15, 3)): P[n] = copada(s, roda(4, R * .55, h * .48, R * .62, h * .46, r) + [(0, 0, h * .62, R * .6, h * .42)], [(0, 0, -.1), (0, 0, .1)], .05, 190, .62 * (h / 1.3) ** .5, ((q, 1),), V1 if q == 1 else V2)
    VM = [(.62, .03, .02)] * 5 + [(.75, .12, .03), (.70, .38, .08), (.35, .38, .07)]; SE = [(.42, .26, .09), (.55, .40, .13), (.30, .18, .08), (.38, .40, .10), (.20, .13, .07), (.62, .46, .18)]
    for i in (1, 2, 3): P[f'petala{i}'] = solta(VM, 190, 1.5, r, .028, .062, .15 * i)
    for i in (1, 2): P[f'caida{i}'] = solta(SE, 110, 1.5, r, .05, .12, .2 * i)
    P['capim1'] = capim(r, 60, .75, [(.30, .32, .08), (.42, .38, .12), (.24, .30, .06)]); P['capim2'] = capim(r, 46, 1.05, [(.46, .40, .16), (.38, .36, .10), (.55, .46, .20)])
