# Objetos que se repetem: palmeiras, mesas, cadeiras, guarda-sóis, postes, bancos, plantas...
import math, random
import numpy as np
from formas import Malha, base, giro
from hoteis import hx, BR, ESC, CIN
pi = math.pi
def fronde(M, o, a, ergue, C, pares, cai, larg, cor, seca=0, mat='palma', r=random):
    """uma folha de palmeira: nervura curvada e folíolos finos dos dois lados, dobrados em V"""
    d = np.array([math.cos(a), math.sin(a), 0]); lado = np.array([-d[1], d[0], 0]); N = 9; E = []; th = ergue
    p = np.array(o, float); E.append(p.copy())
    for k in range(N): th2 = th - cai * (k / N) ** 1.3 * 1.0; p = p + (d * math.cos(th2) + np.array([0, 0, 1]) * math.sin(th2)) * C / N; E.append(p.copy())
    E = np.array(E); eixo = lambda t: (lambda q, f: E[q] * (1 - f) + E[min(q + 1, N)] * f)(min(int(t * N), N - 1), min(t * N - min(int(t * N), N - 1), 1))
    c0 = np.array(cor); M.tubo(mat, [E[k] for k in (0, 2, 5, 9)], [.035, .026, .016, .005], c0 * (1.5, 1.35, 1.1), 3)
    P = []; Nn = []; U = []; Cc = []; I = []
    for k in range(pares):
        t = .12 + .88 * (k + .5) / pares; q = eixo(t); q2 = eixo(min(1, t + .05)); tg = (q2 - q) / (np.linalg.norm(q2 - q) + 1e-6); L = larg * math.sin(min(1, t * .95 + .12) * pi) ** .55 * (1 if t < .93 else .7); nf = np.cross(lado, tg); nf = nf if nf[2] > 0 else -nf
        for s in (-1, 1):
            v = lado * s * .86 + tg * .55 + np.array([0, 0, -.28 - .3 * r.random()]) + nf * .12; v /= np.linalg.norm(v); w = tg * .024 * (1 + .4 * math.sin(t * pi)); m = q + v * L * .55; f = q + v * L + np.array([0, 0, -.16 * L]); V = .78 + .44 * r.random(); cc = c0 * V * (1 + .25 * t); j = len(P); nn = nf * .6 + np.array([0, 0, .55]) + v * .15; nn /= np.linalg.norm(nn)
            P += [q - w, q + w, m + w * 1.1, m - w * 1.1, f]; Nn += [nn] * 5; U += [(0, 0), (1, 0), (1, .5), (0, .5), (.5, 1)]; Cc += [cc * .72, cc * .72, cc, cc, cc * 1.25]; I += [j, j + 1, j + 2, j, j + 2, j + 3, j + 3, j + 2, j + 4]
    b = M._b(mat); b['p'].append(np.array(P, np.float32)); b['n'].append(np.array(Nn, np.float32)); b['u'].append(np.array(U, np.float32)); b['c'].append(np.array(Cc, np.float32)); b['i'].append(np.array(I) + b['q']); b['q'] += len(P)

def palmeira_real(sem=1, H=9.5):
    M = Malha(); r = random.Random(sem); pf = []; cs = []
    for k in range(30): # tronco liso, cinza-claro, com anéis e barriga no meio
        t = k / 29; rr = .25 * (1 + .35 * math.exp(-t * 16)) * (1 + .16 * math.sin(t * pi) ** 2) * (1 - .32 * t) + (.006 if k % 2 else 0); pf.append((rr, H * t)); v = .46 + .07 * r.random() - .05 * (k % 2); cs.append((v, v * .965, v * .9))
    M.torno('tronco', (0, 0, 0), pf, lados=12, cores=cs); M.torno('palmito', (0, 0, H), [(.165, 0), (.2, .12), (.185, .6), (.13, 1.25), (.07, 1.6)], lados=12, cores=[hx('6d8a4a'), hx('7fa050'), hx('84a655'), hx('7c9c48'), hx('66883c')])
    for k in range(19): f = k / 19; fronde(M, (0, 0, H + 1.35 + .2 * (1 - f)), k * 2.39996 + r.random() * .3, 1.35 - 1.55 * f + r.uniform(-.1, .1), 3.3 + r.random() * .5, 30, 1.5 + .5 * f, .78, hx('3f6a2a') if f < .85 else hx('6a7a35'), r=r)
    M.tubo('palma', [(0, 0, H + 1.4), (.05, .03, H + 3.4)], [.05, .012], hx('86a050'), 5); return M
def coqueiro(sem=2, H=7.5, incl=1.6):
    M = Malha(); r = random.Random(sem); N = 20; pts = [(incl * (k / N) ** 1.8, .2 * math.sin(k / N * 3), H * k / N) for k in range(N + 1)]; M.tubo('tronco', pts, [.2 * (1.7 if k == 0 else 1.15 if k == 1 else 1) * (1 - .42 * k / N) + (.01 if k % 2 else 0) for k in range(N + 1)], (.36, .31, .25), 10); T = pts[-1]
    for k in range(23): f = k / 23; sc = f > .9; fronde(M, T, k * 2.39996 + r.random() * .4, 1.2 - 1.95 * f + r.uniform(-.12, .12), 3.5 + r.random() * .7, 30, 1.5, .86, hx('8a6c3a') if sc else hx('4a7430') if f < .6 else hx('637c34'), r=r)
    for k in range(7): a = k * .9 + .3; M.torno('coco', (T[0] + math.cos(a) * .2, T[1] + math.sin(a) * .2, T[2] - .32), [(.01, -.14), (.1, -.09), (.13, 0), (.09, .1), (.01, .14)], hx('7f8a34') if k % 3 else hx('9a7a3a'), 8)
    return M
def folhudo(M, c, R, n, cor, tam, r, mat='folhagem', achata=.8):
    """moita: muitas folhas soltas em volta de um volume"""
    for k in range(n):
        u = np.array([r.gauss(0, 1), r.gauss(0, 1), abs(r.gauss(0, 1))]); u /= np.linalg.norm(u); p = np.array(c) + u * R * (1, 1, achata) * r.uniform(.72, 1.05); d = u + np.array([r.gauss(0, .5), r.gauss(0, .5), r.gauss(.1, .4)]); d /= np.linalg.norm(d); s = np.cross(d, [0, 0, 1]); s /= np.linalg.norm(s) + 1e-6; t = tam * r.uniform(.7, 1.3); V = r.uniform(.65, 1.25) * (.55 + .5 * max(0, u[2])); cc = np.array(cor) * V; n_ = u * .8 + np.array([0, 0, .5]); n_ /= np.linalg.norm(n_); a, b, e, f = p, p + d * t * .5 + s * t * .32, p + d * t, p + d * t * .5 - s * t * .32
        m = M._b(mat); m['p'].append(np.array([a, b, e, f], np.float32)); m['n'].append(np.array([n_] * 4, np.float32)); m['u'].append(np.array([(0, 0), (1, .5), (0, 1), (-1, .5)], np.float32)); m['c'].append(np.array([cc * .7, cc, cc * 1.15, cc], np.float32)); m['i'].append(np.array([0, 1, 2, 0, 2, 3]) + m['q']); m['q'] += 4
def espada(M, c, n, L, cor, r, mat='folhagem', abre=.5, larg=.03, cor2=None):
    for k in range(n):
        a = r.random() * 2 * pi; d = np.array([math.cos(a), math.sin(a), 0]); s = np.array([-d[1], d[0], 0]); l = L * r.uniform(.6, 1.1); ab = abre * r.uniform(.3, 1.2); P = []; C = []; V = r.uniform(.7, 1.2)
        for q in range(5): t = q / 4; p = np.array(c) + d * (.04 + l * ab * t ** 1.6) + np.array([0, 0, l * (t - .28 * ab * t ** 3)]); w = larg * (1 - t ** 2.2) + .002; P += [p - s * w, p + s * w]; C += [np.array(cor2 if cor2 is not None and t > .6 else cor) * V * (.6 + .5 * t)] * 2
        n_ = np.array([-d[0] * .3, -d[1] * .3, .9]); M.grade(mat, P, [n_ / np.linalg.norm(n_)] * 10, [(0, 0)] * 10, C, 1, 4)
def flor(M, c, n, R, cores, r, tam=.05):
    for k in range(n):
        a = r.random() * 2 * pi; q = R * math.sqrt(r.random()); p = (c[0] + math.cos(a) * q, c[1] + math.sin(a) * q, c[2] + r.uniform(-.03, .1)); nn = (r.gauss(0, .5), r.gauss(0, .5), 1); M.disco('folhagem', p, tam * r.uniform(.7, 1.2), nn, hx(r.choice(cores)), 5)

def pecas():
    P = {}; r = random.Random(7)
    P['real1'] = palmeira_real(1, 9.6); P['real2'] = palmeira_real(5, 11.2); P['coco1'] = coqueiro(2, 7.4, 1.7); P['coco2'] = coqueiro(9, 8.8, .9); P['coco3'] = coqueiro(12, 6.2, 2.5)
    # cadeira de bistrô (encosto para -x), mesa, guarda-sol de café
    M = P['cadeira'] = Malha(); c = hx('e9e2d2')
    for x, y in ((-.2, -.2), (-.2, .2), (.2, -.2), (.2, .2)): M.tubo('metal', [(x * 1.12, y * 1.1, 0), (x, y, .45)], .013, c, 5)
    M.caixa('palhinha', -.22, .22, -.22, .22, .44, .475, hx('d8b98a'), 0); [M.tubo('metal', [(-.2, y, .45), (-.27, y, .88)], .013, c, 5) for y in (-.2, .2)]; M.tubo('metal', [(-.27, -.2, .88), (-.29, 0, .92), (-.27, .2, .88)], .014, c, 5); M.quad('palhinha', (-.215, -.19, .55), (-.215, .19, .55), (-.265, .19, .86), (-.265, -.19, .86), hx('d8b98a'), 0); M.quad('palhinha', (-.265, -.19, .86), (-.265, .19, .86), (-.215, .19, .55), (-.215, -.19, .55), hx('d8b98a'), 0)
    M = P['mesa'] = Malha(); M.torno('pedra', (0, 0, 0), [(.01, .722), (.36, .72), (.37, .735), (.36, .75), (.01, .751)], hx('f2eee6'), 20); M.tubo('ferro', [(0, 0, .04), (0, 0, .72)], .03, ESC, 7); M.torno('ferro', (0, 0, 0), [(.24, 0), (.24, .02), (.05, .05), (.03, .08)], ESC, 14)
    M.torno('vidroc', (.14, .05, .75), [(.03, 0), (.036, .12), (.033, .12)], hx('e8a040'), 8); M.torno('louca', (-.12, -.1, .75), [(.02, 0), (.1, .012), (.11, .02), (.02, .014)], BR, 12); M.torno('louca', (.02, .18, .75), [(.025, 0), (.03, .09), (.012, .12), (.012, .15), (.001, .15)], hx('c43a2c'), 8); M.caixa('papel', -.05, .1, -.28, -.17, .751, .757, hx('f6f2e8'), 0)
    def sol(c1, c2, R=1.35, H=2.35, g=8, aba=.2, mad=True):
        M = Malha(); M.tubo('madeira' if mad else 'metal', [(0, 0, 0), (0, 0, H)], .022, hx('b98d5c') if mad else CIN, 7); z1 = H - .42
        for k in range(g):
            a, b = k * 2 * pi / g, (k + 1) * 2 * pi / g; q = lambda t, R_, z: (math.cos(t) * R_, math.sin(t) * R_, z); c = hx(c1 if k % 2 == 0 else c2); m = (a + b) / 2; M.quad('pano', q(a, R, z1), q(b, R, z1), q(b, .06, H), q(a, .06, H), c, .35); M.quad('pano', q(a, .06, H - .01), q(b, .06, H - .01), q(b, R, z1 - .01), q(a, R, z1 - .01), [v * .7 for v in c], .35); M.quad('pano', q(a, R, z1 - aba), q(b, R, z1 - aba), q(b, R, z1), q(a, R, z1), c, 0); M.quad('pano', q(b, R * .99, z1 - aba), q(a, R * .99, z1 - aba), q(a, R * .99, z1), q(b, R * .99, z1), [v * .7 for v in c], 0); M.tubo('madeira', [q(a, .04, H - .05), q(a, R * .97, z1)], .008, hx('b98d5c'), 4)
        M.torno('madeira', (0, 0, H), [(.05, 0), (.045, .05), (.01, .1)], hx('b98d5c'), 8); return M
    P['sol1'] = sol('f2684e', 'fdf6ea'); P['sol2'] = sol('2f9fb0', 'fdf6ea'); P['sol3'] = sol('f6c544', 'fdf6ea'); P['solcafe'] = sol('fdf6ea', 'fdf6ea', 1.5, 2.6, 8, .18); P['solbar'] = sol('ef6f9a', 'ef6f9a', 1.45, 2.55, 8, .18)
    # espreguiçadeira de praia (cabeça para -x)
    for nm, cc in (('esp1', 'f2684e'), ('esp2', '2f9fb0'), ('esp3', 'f6c544')):
        M = P[nm] = Malha(); w = hx('f4efe4')
        for y in (-.3, .3): M.caixa('madeira', -.95, .95, y - .025, y + .025, .28, .34, w, .6); [M.caixa('madeira', x - .025, x + .025, y - .025, y + .025, 0, .28, w, 0) for x in (-.8, .85)]
        for k in range(9): x = -.35 + k * .145; M.caixa('madeira', x, x + .1, -.3, .3, .34, .36, w, 0)
        M.quad('pano', (-.35, -.28, .385), (.95, -.28, .385), (.95, .28, .385), (-.35, .28, .385), hx(cc), .3); M.caixa('pano', -.35, .95, -.28, .28, .36, .384, [v * .8 for v in hx(cc)], .5, 'xXyY'); M.quad('pano', (-.98, -.28, .82), (-.35, -.28, .39), (-.35, .28, .39), (-.98, .28, .82), hx(cc), .3); M.quad('madeira', (-.98, .28, .79), (-.35, .28, .36), (-.35, -.28, .36), (-.98, -.28, .79), w, .3); M.torno('pano', (-.86, 0, .8), [(.01, -.24), (.07, -.22), (.075, 0), (.07, .22), (.01, .24)], BR, 8, eixo=(0, 1, 0))
    # jardineira da varanda, vaso grande, moitas
    M = P['jardineira'] = Malha(); folhudo(M, (0, 0, .05), .24, 46, hx('3f7a2c'), .13, r); flor(M, (0, 0, .24), 9, .17, ['ff4f7a', 'ff8a5a', 'fff0f4'], r, .04)
    M = P['vaso'] = Malha(); M.torno('barro', (0, 0, 0), [(.01, .01), (.34, 0), (.4, .12), (.5, .62), (.55, .68), (.55, .78), (.49, .78), (.47, .7), (.01, .7)], hx('b8643c'), 20); folhudo(M, (0, 0, .78), .5, 150, hx('3c7030'), .17, r); flor(M, (0, 0, 1.08), 26, .46, ['d83040', 'f2c83a', 'fff8ea'], r, .05); espada(M, (0, 0, .75), 26, .95, hx('7a9a4a'), r, abre=.6, larg=.022, cor2=hx('c8cf8a'))
    M = P['vaso2'] = Malha(); M.torno('reboco', (0, 0, 0), [(.3, 0), (.3, .05), (.36, .6), (.4, .62), (.4, .7), (.34, .7), (.01, .64)], hx('f4efe6'), 20); espada(M, (0, 0, .64), 44, 1.15, hx('4f8040'), r, abre=.75, larg=.035, cor2=hx('7fa85a'))
    M = P['moita'] = Malha(); folhudo(M, (0, 0, .15), .62, 210, hx('4a7434'), .2, r)
    M = P['uva'] = Malha(); folhudo(M, (0, 0, .2), 1.0, 230, hx('5a7a38'), .26, r, achata=.95); folhudo(M, (.5, .3, .1), .7, 90, hx('7a6a34'), .24, r)
    M = P['agave'] = Malha(); espada(M, (0, 0, 0), 40, .95, hx('6a9080'), r, abre=.95, larg=.055, cor2=hx('9ab8a0'))
    for q in (1, 2): M = P['aveia%d' % q] = Malha(); espada(M, (0, 0, 0), 34, 1.05 if q == 1 else .8, hx('8a8a48'), r, abre=.62, larg=.009, cor2=hx('c8ac6a')); [M.tubo('folhagem', [(0, 0, .2), (math.cos(a) * .15, math.sin(a) * .15, 1.05), (math.cos(a) * .32, math.sin(a) * .32, 1.28)], [.005, .012, .018], hx('d8bc7a'), 4) for a in (r.random() * 6 for _ in range(5))]
    for q in (1, 2, 3): M = P['tufo%d' % q] = Malha(); espada(M, (0, 0, 0), 15, .17 if q < 3 else .26, hx('5f8a34') if q < 3 else hx('84903f'), r, abre=.8, larg=.007, cor2=hx('93ad4a'))
    # banco do parque, lixeira, poste, hidrante, parquímetro, placa, jornal, bebedouro, patinete, bicicletário
    M = P['banco'] = Malha(); m = hx('9a6a42')
    for y in (-.75, .75): M.tubo('ferro', [(-.28, y, 0), (-.2, y, .42), (.24, y, .42), (.28, y, 0)], .025, ESC, 6); M.tubo('ferro', [(-.2, y, .42), (-.32, y, .86)], .022, ESC, 6); M.tubo('ferro', [(-.27, y, .62), (.2, y, .64), (.24, y, .42)], .018, ESC, 6)
    for k in range(5): x = -.19 + k * .095; M.caixa('madeira', x, x + .075, -.85, .85, .435, .465, m, .6)
    for k in range(4): z = .53 + k * .095; x = -.235 - k * .026; M.caixa('madeira', x, x + .028, -.85, .85, z, z + .075, m, .6)
    M = P['lixeira'] = Malha(); M.torno('ferro', (0, 0, 0), [(.01, 0), (.25, .0), (.28, .85), (.3, .87), (.3, .93), (.16, 1.0), (.16, .98)], hx('1f4a48'), 18); [M.tubo('ferro', [(math.cos(a) * .27, math.sin(a) * .27, .06), (math.cos(a) * .3, math.sin(a) * .3, .84)], .011, hx('2c6a66'), 4) for a in np.linspace(0, 2 * pi, 19)[:-1]]
    M = P['poste'] = Malha(); v = hx('e8e2d4'); M.torno('tinta', (0, 0, 0), [(.2, 0), (.2, .1), (.14, .18), (.12, .7), (.07, .8), (.055, 3.9), (.08, 3.95), (.08, 4.05), (.04, 4.1)], v, 12)
    for s in (-1, 1): M.tubo('tinta', [(0, 0, 3.8), (0, s * .25, 4.05), (0, s * .55, 4.0)], .025, v, 6); M.torno('tinta', (0, s * .55, 3.98), [(.05, 0), (.09, -.05), (.1, -.08)], v, 10); M.torno('lampada', (0, s * .55, 3.66), [(.01, 0), (.1, .02), (.155, .1), (.155, .16), (.1, .24)], hx('ffdca6'), 12)
    M = P['postao'] = Malha(); M.torno('metal', (0, 0, 0), [(.16, 0), (.16, .35), (.1, .42), (.06, 8.4)], hx('a8aaa8'), 10); M.tubo('metal', [(0, 0, 8.2), (.6, 0, 8.7), (2.2, 0, 8.85)], [.05, .04, .035], hx('a8aaa8'), 7); M.caixa('metal', 1.9, 2.6, -.14, .14, 8.78, 8.9, hx('8f9290'), 0); M.quad('lampada', (1.98, .1, 8.775), (2.54, .1, 8.775), (2.54, -.1, 8.775), (1.98, -.1, 8.775), hx('ffe2b4'), 0)
    M = P['hidrante'] = Malha(); M.torno('tinta', (0, 0, 0), [(.15, 0), (.15, .04), (.1, .06), (.1, .5), (.13, .52), (.13, .57), (.1, .6), (.07, .7), (.03, .74), (.03, .79), (.01, .8)], hx('d8b43a'), 12); [M.torno('tinta', (0, s * .08, .4), [(.05, 0), (.05, .07), (.06, .07), (.06, .11), (.01, .12)], hx('c8c8c0'), 8, eixo=(0, s, 0)) for s in (-1, 1)]; M.torno('tinta', (.08, 0, .36), [(.065, 0), (.065, .06), (.075, .07), (.075, .12), (.01, .13)], hx('c8c8c0'), 10, eixo=(1, 0, 0))
    M = P['parquimetro'] = Malha(); M.caixa('tinta', -.16, .16, -.2, .2, 0, 1.45, hx('2c5f8a'), .6); M.caixa('tinta', -.14, .17, -.17, .17, 1.45, 1.5, hx('1f4464'), 0); M.quad('vidroc', (.161, -.12, 1.1), (.161, .12, 1.1), (.161, .12, 1.3), (.161, -.12, 1.3), hx('20302c'), 0); M.caixa('tinta', .16, .165, -.15, .15, .7, 1.0, hx('e8e4da'), 0)
    M = P['jornal'] = Malha(); [(M.caixa('tinta', -.18, .18, k * .46 - .68, k * .46 - .26, .18, 1.05, hx(cc), .6), M.caixa('vidroc', .18, .185, k * .46 - .64, k * .46 - .3, .6, .98, hx('30343a'), 0), [M.caixa('tinta', x - .02, x + .02, k * .46 - .66, k * .46 - .62, 0, .18, ESC, 0) for x in (-.14, .14)]) for k, cc in enumerate(('d83a34', '2f6fb0', 'f0c030'))]
    M = P['bicicletario'] = Malha(); [M.tubo('metal', [(-.35, y, 0), (-.35, y, .6), (-.2, y, .8), (.2, y, .8), (.35, y, .6), (.35, y, 0)], .024, hx('c4c6c4'), 7) for y in (-.8, 0, .8)]
    def bici(M, y, cor):
        for x in (-.52, .52): M.torno('borracha', (x, y, .34), [(.315, -.016), (.34, -.012), (.34, .012), (.315, .016), (.315, -.016)], ESC, 22, eixo=(0, 1, 0)); [M.tubo('metal', [(x, y, .34), (x + math.cos(a) * .32, y, .34 + math.sin(a) * .32)], .0025, CIN, 3) for a in np.linspace(0, 2 * pi, 13)[:-1]]
        t = lambda a, b, w=.015, c=cor: M.tubo('tinta', [(a[0], y, a[1]), (b[0], y, b[1])], w, c, 6)
        t((-.52, .34), (-.05, .32)); t((-.05, .32), (-.2, .78)); t((-.2, .7), (.36, .74)); t((-.05, .32), (.38, .66)); t((-.52, .34), (-.2, .7)); t((.52, .34), (.36, .86)); t((-.2, .78), (-.23, .9), .012, CIN); M.caixa('borracha', -.36, -.1, y - .07, y + .07, .9, .95, ESC, 0); M.tubo('metal', [(.28, y - .28, .98), (.36, y - .1, .92), (.36, y + .1, .92), (.28, y + .28, .98)], .012, CIN, 6); M.caixa('palhinha', .42, .68, y - .15, y + .15, .66, .84, hx('b98d5c'), 0)
    bici(P['bicicletario'], -.72, hx('3fb0a8')); bici(P['bicicletario'], .08, hx('f0704e'))
    M = P['patinete'] = Malha(); [M.torno('borracha', (x, 0, .11), [(.07, -.022), (.11, -.018), (.11, .018), (.07, .022), (.01, .022)], ESC, 12, eixo=(0, 1, 0)) for x in (-.42, .46)]; M.caixa('tinta', -.4, .3, -.085, .085, .1, .15, hx('2a2c2e'), 0); M.tubo('tinta', [(.46, 0, .12), (.36, 0, .4), (.27, 0, 1.15)], .024, hx('58d048'), 7); M.tubo('borracha', [(.27, -.25, 1.15), (.27, .25, 1.15)], .018, ESC, 6)
    M = P['placa'] = Malha(); M.tubo('metal', [(0, 0, 0), (0, 0, 2.9)], .028, CIN, 6); M.caixa('tinta', .03, .035, -.16, .16, 2.3, 2.75, hx('f4f2ec'), 0); M.caixa('tinta', .036, .037, -.13, .13, 2.6, 2.7, hx('c02a28'), 0); M.caixa('tinta', .036, .037, -.13, .13, 2.35, 2.55, hx('2a7a44'), 0)
    M = P['menu'] = Malha(); M.caixa('madeira', -.03, .03, -.3, .3, .1, 1.1, hx('5a3a24'), 0); M.quad('papel', (.031, -.25, .18), (.031, .25, .18), (.031, .25, 1.04), (.031, -.25, 1.04), hx('24302c'), 0); [M.caixa('papel', .032, .033, -.2, .2 - r.random() * .15, .3 + k * .1, .33 + k * .1, hx('e8e2d2'), 0) for k in range(7)]; [M.tubo('madeira', [(0, y, .1), (-.22 if k else .1, y, 0)], .018, hx('5a3a24'), 4) for y in (-.28, .28) for k in (0, 1)]
    M = P['barraca'] = Malha(); [M.tubo('madeira', [(x, y, 0), (x, y, 2.3)], .035, BR, 6) for x in (-1.3, 1.3) for y in (-1.3, 1.3)]; M.quad('pano', (-1.5, -1.5, 2.3), (1.5, -1.5, 2.3), (.05, 0, 3.0), (-.05, 0, 3.0), BR, .5); M.quad('pano', (1.5, 1.5, 2.3), (-1.5, 1.5, 2.3), (-.05, 0, 3.0), (.05, 0, 3.0), BR, .5); M.quad('pano', (1.5, -1.5, 2.3), (1.5, 1.5, 2.3), (.05, .05, 3.0), (.05, -.05, 3.0), BR, .5); M.quad('pano', (-1.5, 1.5, 2.3), (-1.5, -1.5, 2.3), (-.05, -.05, 3.0), (-.05, .05, 3.0), BR, .5)
    for s in (-1, 1): # cortina lateral da cabana, com dobras
        C = [(x, s * (1.33 + .05 * math.sin(x * 17))) for x in np.linspace(-1.3, 1.3, 27)]; [M.quad('pano', (*a, .15), (*b, .15), (*b, 2.3), (*a, 2.3), [v * .96 for v in BR], .8) for a, b in zip(C, C[1:])]; [M.quad('pano', (*b, .15), (*a, .15), (*a, 2.3), (*b, 2.3), [v * .9 for v in BR], .8) for a, b in zip(C, C[1:])]
    for s in (-.5, .5): M.caixa('madeira', -.9, 1.0, s - .36, s + .36, .22, .3, hx('b98d5c'), 0); M.caixa('pano', -.9, 1.0, s - .34, s + .34, .3, .42, hx('fdf6ea'), .6); M.caixa('pano', -.9, -.55, s - .28, s + .28, .42, .54, hx('2f9fb0'), 0)
    M = P['cone'] = Malha(); M.caixa('borracha', -.18, .18, -.18, .18, 0, .03, ESC, 0); M.torno('tinta', (0, 0, .03), [(.13, 0), (.1, .2), (.085, .32), (.03, .66), (.01, .66)], lados=12, cores=[hx('ff5a1c'), hx('ff5a1c'), BR, hx('ff5a1c'), hx('ff5a1c')])
    M = P['caixad'] = Malha(); M.caixa('tinta', -.3, .3, -.5, .5, 0, 1.25, hx('7c8478'), .6)
    return P
if __name__ == '__main__':
    P = pecas(); t = {k: sum(len(v['i']) // 3 for v in m.fecha().values()) for k, m in P.items()}; print(t)
