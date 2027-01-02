# Prédios novos, feitos a partir das fotos de referência: moderno branco com cobogó, arcos com toldos azuis, cinema de marquise, galeria de tijolinho, torres coloridas.
# A frente olha para +x em x = 0; y de 0 à largura. Cada um devolve a versão completa em G e a simples em G['vista']['malha'].
import math, random
import numpy as np
from formas import Malha, frente
from hoteis import hx, janela, porta, toldo, neon, neonV, telhado, sacada, BR, ESC, CIN
pi = math.pi
def lateral(M, y, s, x0, x1, h, z0, r, mural=None, cor=(.6, .55, .5)):
    """o que existe numa parede de lado: calha, canos, medidores, ar-condicionado com suporte, respiro, mancha de reforma e às vezes um mural. s = -1 parede sul, 1 norte"""
    Q = lambda mat, a, b, c, d, e, co, pr=.0: M.quad(mat, *(((a, y + s * e, c), (b, y + s * e, c), (b, y + s * e, d), (a, y + s * e, d)) if s < 0 else ((b, y + s * e, c), (a, y + s * e, c), (a, y + s * e, d), (b, y + s * e, d))), co, 0)
    cx = lambda mat, a, b, c, d, e0, e1, co: M.caixa(mat, a, b, *sorted((y + s * e0, y + s * e1)), c, d, co, 0, 'xXZz' + ('y' if s < 0 else 'Y'))
    if mural is not None:
        a, b = x1 - 15.5, x1 - 1.2; c, d = z0 + .5, min(h - .8, z0 + 8.6); W, H = b - a, d - c; T = mural; n = 7
        for k in range(n): Q('tinta', a, b, c + H * k / n, c + H * (k + 1) / n + .01, .012, hx(T[min(k, len(T) - 2)]))
        sx, sz, R = a + W * .62, c + H * .46, H * .27; M.disco('tinta', (sx, y + s * .018, sz), R, (0, s, 0), hx(T[-1]), 36); [Q('tinta', sx - R * 1.05, sx + R * 1.05, sz - R * (.25 + .22 * k), sz - R * (.25 + .22 * k) + R * .05 * (k + 1), .022, hx(T[2])) for k in range(4)]
        e = hx('16233a')
        for px, hp, t in ((a + W * .16, H * .78, .9), (a + W * .30, H * .56, .7), (a + W * .90, H * .66, .8)): # silhueta de coqueiros
            P = [(px + .5 * math.sin(k / 6 * 1.4) * t, c + hp * k / 6) for k in range(7)]; [M.quad('tinta', *(((p[0] - .09, y + s * .026, p[1]), (p[0] + .09, y + s * .026, p[1]), (q[0] + .08, y + s * .026, q[1]), (q[0] - .08, y + s * .026, q[1]))[::1 if s < 0 else -1]), e, 0) for p, q in zip(P, P[1:])]
            for k in range(9): g = -.5 + k * .52; u = 1.75 * t; A = [(P[-1][0] + math.cos(g) * u * f, P[-1][1] + math.sin(g) * u * f - .75 * t * f * f) for f in (0, .35, .7, 1)]; [M.quad('tinta', *(((p[0], y + s * .03, p[1] - w0), (q[0], y + s * .03, q[1] - w1), (q[0], y + s * .03, q[1] + w1 * .4), (p[0], y + s * .03, p[1] + w0 * .4))[::1 if (s < 0) == (math.cos(g) > 0) else -1]), e, 0) for (p, w0), (q, w1) in zip(zip(A, (.05, .20, .16)), zip(A[1:], (.20, .16, .01)))]
        for k in range(3): z = c + H * (.05 + .055 * k); [Q('tinta', a + W * i / 14, a + W * (i + .62) / 14, z, z + H * .018, .02, hx('f4efe6')) for i in range(k % 2, 14, 1 + k)]
    for x in ((x1 - 16.6) if mural is not None else x1 - 1.0, x0 + 1.2): M.tubo('galva', [(x, y + s * .09, h - .4), (x, y + s * .09, z0 + .35), (x, y + s * .25, z0 + .15)], .055, np.array(cor) * .9, 7); [M.caixa('galva', x - .08, x + .08, *sorted((y, y + s * .1)), z, z + .05, CIN, 0) for z in np.arange(z0 + 1, h - .6, 2.4)]
    M.tubo('galva', [(x1 - 17.4, y + s * .05, z0 + 1.2), (x1 - 17.4, y + s * .05, h - 1.2)], .025, CIN, 5)
    bx = x1 - 18.4
    for k in range(4): cx('galva', bx - k * .42, bx - k * .42 + .34, z0 + 1.25, z0 + 1.85, 0, .16, hx('b9bcb8')); M.disco('louca', (bx - k * .42 + .17, y + s * .175, z0 + 1.6), .10, (0, s, 0), hx('dfe4e4'), 12)
    cx('galva', bx - 1.3, bx + .5, z0 + 2.05, z0 + 2.17, 0, .12, CIN); cx('tinta', bx - 2.3, bx - 1.7, z0 + .9, z0 + 1.9, 0, .2, hx('8b9a86'))
    for k in range(int((x1 - x0) / 7)): # condensadoras penduradas
        x = x1 - 10 - k * 6.3 + r.uniform(-.8, .8); z = z0 + r.choice([2.9, 5.6, 8.6]); 
        if z > h - 1.4 or x < x0 + 1 or mural is not None and x > x1 - 17: continue
        cx('galva', x - .42, x + .42, z, z + .62, .08, .42, hx('dcdad2')); M.disco('ferro', (x - .1, y + s * .424, z + .31), .25, (0, s, 0), hx('3a3c3c'), 14); M.disco('galva', (x - .1, y + s * .428, z + .31), .07, (0, s, 0), hx('c8c8c2'), 8); [cx('ferro', x + q, x + q + .04, z - .06, z, 0, .42, ESC) for q in (-.3, .26)]; M.tubo('galva', [(x + .44, y + s * .2, z + .2), (x + .56, y + s * .08, z), (x + .56, y + s * .08, z0 + .6)], .035, hx('d6d2c6'), 6)
    for k in range(3): x = x0 + 4 + r.random() * (x1 - x0 - 8); z = z0 + r.uniform(.3, max(.6, h - 3)); (None if mural is not None and x > x1 - 18 else Q('reboco', x - r.uniform(.5, 1.5), x + r.uniform(.5, 1.5), z, z + r.uniform(.6, 1.6), .006, np.array(cor) * r.choice([.86, 1.12])))
MURAIS = [['f2a07a', 'f28a6a', 'ee6f6c', 'd9577a', 'a8508c', '6c4a92', '3e3f84', 'ffd77a'], ['1c8a94', '2fa6a4', '58c0ae', '9ad8b8', 'f5e3b0', 'f7c48a', 'f2956e', 'fff2d0'], ['f6c64e', 'f2a83e', 'ee8a3c', 'e2663e', 'c94a4e', '963e62', '5c3468', 'fff0c0']]
def cobogo(M, R, a, b, z0, z1, o, cor, passo=.32):
    """parede vazada de blocos: caixilhos quadrados com um losango dentro"""
    n = max(1, round((b - a) / passo)); m = max(1, round((z1 - z0) / passo)); w = (b - a) / n; h = (z1 - z0) / m; f = .035
    for i in range(n + 1): R.barra(M, 'reboco', a + i * w - f / 2, a + i * w + f / 2, z0, z1, o, o + .11, cor, 0, baixo=False, cima=False)
    for j in range(m + 1): R.barra(M, 'reboco', a, b, z0 + j * h - f / 2, z0 + j * h + f / 2, o, o + .10, cor, 0, tampas=False)
    for i in range(n):
        for j in range(m):
            p, nn = R.em(a + (i + .5) * w, o + .055); t = np.array([-nn[1], nn[0]]); q = .42; C = [np.array([*(p + t * w * q * c), z0 + (j + .5) * h + h * q * s]) for c, s in ((1, 0), (0, 1), (-1, 0), (0, -1))]; d = np.array([*nn, 0]) * .04
            for u, v in zip(C, C[1:] + C[:1]): k = .72; m_ = (C[0] + C[2]) / 2; M.quad('reboco', u + d, v + d, m_ + (v - m_) * k + d, m_ + (u - m_) * k + d, cor, 0); M.quad('reboco', m_ + (u - m_) * k + d, m_ + (v - m_) * k + d, m_ + (v - m_) * k - d, m_ + (u - m_) * k - d, np.array(cor) * .8, 0)
def casca(G, c, hT, z1, top, mur, r):
    """fundos, laje e laterais"""
    M = G['M']; w = c['y1']; A = hx(c['cor']); xb = -38; h = top + mur
    for y, f, s in ((0, 'y', -1), (w, 'Y', 1)): M.caixa('reboco', xb, -6, min(y, w - .1), max(y, .1), 0, h, [v * .95 for v in A], 1.4, f); lateral(M, y, s, xb, -6, h, .17, r, MURAIS[c['mural']] if c.get('mural') is not None and s == (1 if c['sem'] % 2 else -1) else None, [v * .95 for v in A])
    M.caixa('reboco', xb, -6, 0, w, 0, h, [v * .9 for v in A], 2, 'x'); telhado(M, xb + .2, -.24, .22, w - .22, top + .06, mur, [v * .94 for v in A], r); G['K'].append((xb, 0, 0, w, h))
    for p in range(c['n'] - 1): # janelas do fundo nas laterais, com peitoril
        for q in range(4):
            x = -24.6 - q * 3.6; z = z1 + p * 3.15 + 1
            for y, s in ((0, -1), (w, 1)):
                if x < xb + 1: continue
                a, b = (x - .55, x + .55) if s < 0 else (x + .55, x - .55); e = .012 * s; M.quad('vidro', (a, y + e, z), (b, y + e, z), (b, y + e, z + 1.35), (a, y + e, z + 1.35), (r.random(), 1.1 / 8, 1.35 / 8), 0, (1.1, 1.35)); M.caixa('reboco', x - .68, x + .68, *sorted((y, y + .12 * s)), z - .12, z, BR, 0); [M.caixa('tinta', x + k - .025, x + k + .025, *sorted((y, y + .05 * s)), z, z + 1.35, BR, 0) for k in (-.55, 0, .55)]
def terreo(G, R, a0, a1, zp, z1, cor, r, moldura, pw=2.0, L=3.2):
    M = G['M']; mid = (a0 + a1) / 2; F = [(mid - pw / 2, mid + pw / 2, zp, zp + 2.8, 'p')]; lat = (a1 - a0 - pw - 1.2) / 2; q = max(1, round(lat / L))
    for b in (a0 + .3, mid + pw / 2 + .3): F += [(b + k * lat / q + .15, b + (k + 1) * lat / q - .15, zp + .35, zp + 3.0, 'v') for k in range(q)]
    R.parede(M, 'reboco', zp, z1, [f[:4] for f in F], cor, .6, fundo=.25, corF=moldura)
    for f in F: porta(M, R, *f[:4], .22, ESC) if f[4] == 'p' else janela(M, R, *f[:4], .22, ESC, r, 'vitrine')
    return F
def simples(c, R, A, D, jan, topo, extra=None):
    """versão de longe: caixa, janelas e faixas"""
    M = Malha(); r = random.Random(c['sem'] + 5); w = c['y1']; R.face(M, 'reboco', 0, R.L, 0, topo, 0, A, 0)
    for y, f in ((0, 'y'), (w, 'Y')): M.caixa('reboco', -38, -6, min(y, w - .1), max(y, .1), 0, topo, [q * .95 for q in A], 0, f)
    M.caixa('reboco', -38, -6, 0, w, 0, topo, [q * .9 for q in A], 0, 'x'); M.quad('laje', (-38, 0, topo - .5), (-.3, 0, topo - .5), (-.3, w, topo - .5), (-38, w, topo - .5), hx('d9d2c4'), 0)
    if c.get('mural') is not None:
        s = 1 if c['sem'] % 2 else -1; y = w if s > 0 else 0; T = MURAIS[c['mural']]; H = min(topo - .8, 8.8) - .67
        for k in range(7): a, b, z, zz = -21.5, -7.2, .67 + H * k / 7, .67 + H * (k + 1) / 7; P = ((a, y + s * .03, z), (b, y + s * .03, z), (b, y + s * .03, zz), (a, y + s * .03, zz)); M.quad('reboco', *(P if s < 0 else (P[1], P[0], P[3], P[2])), hx(T[k]), 0)
    for (s0, s1, z0, z1) in jan: p, n = R.em(s0, .03); q, m = R.em(s1, .03, -1); M.grade('vidro', [(*p, z0), (*q, z0), (*p, z1), (*q, z1)], [(*n, 0), (*m, 0)] * 2, [(0, 0), (s1 - s0, 0), (0, z1 - z0), (s1 - s0, z1 - z0)], (r.random(), (s1 - s0) / 8, (z1 - z0) / 8), 1, 1)
    extra and extra(M); return M
def moderno(G, c):
    """anos 50: lajes que avançam, varanda com cobogó, pilar inclinado, painel colorido"""
    M, L = G['M'], G['L']; r = random.Random(c['sem']); w = c['y1']; n = c['n']; A, B, D = hx(c['cor']), hx(c['ac']), hx(c.get('ac2', 'f8f5ee')); R = frente(0, 0, w, 0, 0, 6); zp = .17; z1 = 4.0; hA = 3.15; top = z1 + (n - 1) * hA; topo = top + .9; a0, a1 = 6, 6 + w; lado = 3.2 if w > 15 else 2.6; jan = []
    F = terreo(G, R, a0 + lado, a1, zp, z1 - .3, hx('efe9dc'), r, D) if not c.get('res') else []
    if c.get('res'): f = [(a0 + lado + 1 + k * 2.9, a0 + lado + 2.9 + k * 2.9, zp + .9, zp + 2.5) for k in range(int((w - lado - 1) / 2.9))]; R.parede(M, 'reboco', zp, z1 - .3, f + [(a0 + .7, a0 + lado - .7, zp, zp + 2.5)], A, .6, fundo=.2, corF=D); [janela(M, R, *q, .2, ESC, r) for q in f]; porta(M, R, a0 + .7, a0 + lado - .7, zp, zp + 2.5, .2, ESC); jan += f
    else: R.parede(M, 'pedra', zp, z1 - .3, [(a0 + .8, a0 + lado - .6, zp, zp + 2.6)], hx('b98f6a'), .6, a0, a0 + lado, fundo=.2); R.parede(M, 'reboco', zp, z1 - .3, [], A, .6, 0, a0); R.parede(M, 'reboco', zp, z1 - .3, [], A, .6, a1, R.L); porta(M, R, a0 + .8, a0 + lado - .6, zp, zp + 2.6, .2, hx('8a5a34')); jan += [q[:4] for q in F if q[4] == 'v']
    R.barra(M, 'reboco', a0 - .01, a1, z1 - .3, z1, -.3, 1.5, D, .8); R.barra(M, 'tinta', a0, a1, z1 - .24, z1 - .06, 1.5, 1.52, B, 0) # marquise
    for k in np.linspace(a0 + lado + 1.2, a1 - 1, 4): p, _ = R.em(k, .85); M.disco('lampada', (*p, z1 - .305), .09, (0, 0, -1), hx('ffdca6'), 10)
    nb = max(2, round((w - lado) / 4.4)); l = (w - lado) / nb; torre = c.get('torre', 1)
    R.parede(M, 'reboco', z1, top, [], A, .8, 0, a0); R.parede(M, 'reboco', z1, top, [], A, .8, a1, R.L)
    f = [(a0 + lado / 2 - .5, a0 + lado / 2 + .5, z1 + p * hA + 1, z1 + p * hA + 2.3) for p in range(n - 1)]; R.barra(M, 'pedra', a0 + .2, a0 + lado, z1, topo + 1.5, -.3, .35, B if c.get('painel') else hx('c9a07a'), .9); [janela(M, R, *q, -.34, D, r, o=.0) for q in f]; jan += [(q[0], q[1], q[2], q[3]) for q in f]
    for p in range(n - 1):
        z = z1 + p * hA; fu = []
        for k in range(nb): a = a0 + lado + k * l; fu += [(a + .35, a + l * .60, z + .02, z + 2.35), (a + l * .68, a + l - .3, z + .95, z + 2.35)]
        R.parede(M, 'reboco', z, z + hA - .18, fu, A, .8, a0 + lado, a1, fundo=.2, corF=D); [janela(M, R, *q, .18, CIN, r, 'vitrine' if i % 2 == 0 else 'grade') for i, q in enumerate(fu)]; jan += fu
        R.barra(M, 'reboco', a0 + lado, a1, z + hA - .18, z + hA, -.2, 1.35, D, .9); R.barra(M, 'tinta', a0 + lado, a1, z + hA - .13, z + hA - .05, 1.35, 1.365, B, 0)
        for k in range(nb): # guarda-corpo: um vão de cobogó, um de ferro
            a = a0 + lado + k * l; b = a + l
            if (k + p * c.get('xadrez', 0)) % 2 == 0: cobogo(M, R, a + .08, b - .08, z + .02, z + 1.06, 1.2, D)
            else: [R.barra(M, 'ferro', x - .009, x + .009, z + .05, z + 1.0, 1.27, 1.29, BR, 0) for x in np.arange(a + .1, b, .13)]; R.barra(M, 'ferro', a, b, z + 1.0, z + 1.05, 1.25, 1.31, BR, 0)
            R.barra(M, 'reboco', b - .07, b + .07, z, z + hA - .18, 0, 1.3, A, .9) if k < nb - 1 else None
            if r.random() < .5: p_, _ = R.em(a + l * .8, .7); M.torno('barro', (*p_, z + .02), [(.12, 0), (.2, .34), (.17, .34), (.01, .3)], hx('b8623c'), 9); [M.quad('folhagem', (p_[0], p_[1], z + .3), (p_[0] + math.cos(g) * .3 - .05, p_[1] + math.sin(g) * .3, z + .75), (p_[0] + math.cos(g) * .42, p_[1] + math.sin(g) * .42, z + .95), (p_[0] + math.cos(g) * .3 + .05, p_[1] + math.sin(g) * .3, z + .7), hx('4f8a34'), 0) for g in np.arange(0, 6.2, .55)]
    R.parede(M, 'reboco', top, topo, [], A, .9); R.barra(M, 'reboco', 0, R.L, topo, topo + .1, -.24, .06, D, 1.4); casca(G, c, 4, z1, top, .9, r)
    p, _ = R.em(a0 + lado - .1, 0); zl = topo - .6; L.append(dict(t=c['nome'], x=.36, y=(lado + w) / 2, z=topo - .28, w=min((w - lado) * .6, 7), h=.62, tipo='letra', cor=c.get('neon', 'ffd28a')))
    def longe(M_):
        for p in range(n - 1): z = z1 + p * hA; R.barra(M_, 'reboco', a0 + lado, a1, z - .18, z, 0, 1.35, D, 0, True); R.face(M_, 'reboco', a0 + lado, a1, z, z + 1.0, 1.28, np.array(D) * .82, 0)
        R.barra(M_, 'reboco', a0, a1, z1 - .3, z1, 0, 1.5, D, 0); R.barra(M_, 'reboco', a0 + .2, a0 + lado, z1, topo + 1.5, -.3, .35, B if c.get('painel') else hx('c9a07a'), 0)
    G['vista'] = dict(topo=topo, malha=simples(c, R, A, D, [(q[0], q[1], q[2], q[3]) for q in jan], topo, longe))
def arcos(G, c):
    """arcada no térreo, janelas altas com toldo de lona, cornija com dentes, balaustrada e frontão"""
    M, L = G['M'], G['L']; r = random.Random(c['sem']); w = c['y1']; n = c['n']; A, B, D = hx(c['cor']), hx(c['ac']), hx('fbf7ee'); R = frente(0, 0, w, 0, 0, 6); zp = .17; z1 = 4.6; hA = 3.3; top = z1 + (n - 1) * hA; topo = top + 1.1; a0, a1 = 6, 6 + w; nb = max(3, round(w / 3.3)); l = w / nb; jan = []
    Rf = lambda s, z, o: (*R.em(s, o)[0], z); raio = l * .36; zm = zp + 2.35
    R.parede(M, 'reboco', zp, z1, [], A, .8, 0, a0); R.parede(M, 'reboco', zp, z1, [], A, .8, a1, R.L)
    for k in range(nb): # arco: dois lados retos, o leque por cima e a espessura
        m = a0 + (k + .5) * l; a, b = m - raio, m + raio; R.face(M, 'reboco', m - l / 2, a, zp, z1, 0, A, .8); R.face(M, 'reboco', b, m + l / 2, zp, z1, 0, A, .8); T = np.linspace(0, pi, 13); P = [(m - raio * math.cos(t), zm + raio * math.sin(t)) for t in T]
        for (s0, h0), (s1, h1) in zip(P, P[1:]): M.quad('reboco', Rf(s0, h0, 0), Rf(s1, h1, 0), Rf(s1, z1, 0), Rf(s0, z1, 0), A, 0); M.quad('reboco', Rf(s0, h0, -.45), Rf(s1, h1, -.45), Rf(s1, h1, .06), Rf(s0, h0, .06), D, 0); k_ = 1.13; q = lambda s, h: (m + (s - m) * k_, zm + (h - zm) * k_); (u0, v0), (u1, v1) = q(s0, h0), q(s1, h1); M.quad('reboco', Rf(s0, h0, .06), Rf(s1, h1, .06), Rf(u1, v1, .06), Rf(u0, v0, .06), D, 0); M.quad('reboco', Rf(u0, v0, .06), Rf(u1, v1, .06), Rf(u1, v1, 0), Rf(u0, v0, 0), D, 0)
        for s_, sg in ((a, 1), (b, -1)): q0, q1 = (Rf(s_, zp, .06), Rf(s_, zp, -.45)); z_ = lambda q, z: (q[0], q[1], z); M.quad('reboco', *((q0, q1, z_(q1, zm), z_(q0, zm)) if sg > 0 else (q1, q0, z_(q0, zm), z_(q1, zm))), D, 0); R.barra(M, 'reboco', *sorted((s_, s_ - sg * .13 * raio)), zp, zm, 0, .06, D, 0)
        pt = k == nb // 2; janela(M, R, a, b, zp + (0 if pt else .5), zm + raio * .02, .45, ESC, r, 'vitrine') if not pt else porta(M, R, a, b, zp, zm, .45, ESC); R.barra(M, 'reboco', a, b, zp, zp + .5, -.45, -.38, D, 0) if not pt else None; C_ = Rf(m, zm, -.43); [M.grade('vidro', [C_, Rf(s0, h0, -.43), C_, Rf(s1, h1, -.43)], [(1, 0, 0)] * 4, [(raio, 2.2), (s0 - a, 2.2 + h0 - zm), (raio, 2.2), (s1 - a, 2.2 + h1 - zm)], (.3, 2 * raio / 8, 3.1 / 8), 1, 1) for (s1, h1), (s0, h0) in zip(P, P[1:])]; [M.tubo('tinta', [Rf(m, zm, -.42), Rf(m - raio * math.cos(t), zm + raio * math.sin(t), -.42)], .025, ESC, 4) for t in (pi / 4, pi / 2, 3 * pi / 4)]; R.barra(M, 'tinta', a, b, zm - .03, zm + .04, -.45, -.38, ESC, 0); jan.append((a, b, zp + .5, zm + raio * .7))
        p, _ = R.em(m - l / 2, .1); M.caixa('bronze', p[0], p[0] + .14, p[1] - .08, p[1] + .08, 2.7, 3.05, ESC, 0) if k else None; M.caixa('lampada', p[0] + .02, p[0] + .16, p[1] - .06, p[1] + .06, 2.74, 3.0, hx('ffdca6'), 0) if k else None
    R.barra(M, 'reboco', 0, R.L, z1, z1 + .28, 0, .22, D, 1); R.barra(M, 'reboco', 0, R.L, z1 + .28, z1 + .36, 0, .30, D, 1); fu = []
    for p in range(n - 1):
        z = z1 + .36 + p * hA; fu += [(a0 + (k + .5) * l - .62, a0 + (k + .5) * l + .62, z + (.35 if p == 0 else .7), z + 2.55) for k in range(nb)]
    R.parede(M, 'reboco', z1 + .36, top, fu, A, .7, fundo=.22, corF=D); jan += fu
    for i, q in enumerate(fu):
        janela(M, R, *q, .2, D, r); R.barra(M, 'reboco', q[0] - .12, q[1] + .12, q[2] - .14, q[2], 0, .14, D, 0); p = i // nb
        if c.get('toldos', 1) and (p < n - 2 or n < 4): toldo(M, R, q[0] - .15, q[1] + .15, q[3] + .18, .85, .75, B, hx('f6f3ea') if c.get('listra') else None, .2, .16)
        else: [M.caixa('tinta', *sorted((.0, .05)), *sorted((R.em(s_, 0)[0][1], R.em(s_ + t, 0)[0][1])), q[2], q[3], B, 0) for s_, t in ((q[0] - .04, -.42), (q[1] + .04, .42))]
        if p == 0: sacada(M, R, q[0] - .25, q[1] + .25, q[2] - .12, .55, D)
    for z, e, h in ((top - .3, .25, .12), (top - .18, .42, .2)): R.barra(M, 'reboco', 0, R.L, z, z + h, 0, e, D, 1)
    [R.barra(M, 'reboco', s - .07, s + .07, top - .46, top - .3, 0, .2, D, 0) for s in np.arange(a0 + .2, a1, .42)]
    R.barra(M, 'reboco', 0, R.L, top, top + .25, -.24, .05, D, 1); R.barra(M, 'reboco', 0, R.L, topo - .14, topo, -.24, .08, D, 1); m0, m1 = (a0 + a1) / 2 - 2.2, (a0 + a1) / 2 + 2.2
    for s in np.arange(a0 + .2, a1, .26): (None if m0 < s < m1 else M.torno('reboco', (*R.em(s, -.1)[0], top + .25), [(.05, 0), (.085, .16), (.05, .36), (.045, .6), (.07, topo - top - .39)], D, 6))
    for s in np.linspace(a0 + .15, a1 - .15, nb + 1): R.barra(M, 'reboco', s - .17, s + .17, top, topo + .1, -.24, .1, D, 0); M.torno('reboco', (*R.em(s, -.06)[0], topo + .1), [(.05, 0), (.17, .16), (.15, .32), (.03, .46)], D, 9)
    R.barra(M, 'reboco', m0, m1, top, topo + .5, -.24, .14, A, .8); R.barra(M, 'reboco', m0 - .1, m1 + .1, topo + .5, topo + .64, -.28, .24, D, .8); R.barra(M, 'reboco', m0 + .6, m1 - .6, topo + .64, topo + 1.15, -.24, .12, A, .8); R.barra(M, 'reboco', m0 + .5, m1 - .5, topo + 1.15, topo + 1.27, -.28, .2, D, .8)
    casca(G, c, 4, z1, top, 1.1, r); L.append(dict(t=c['nome'], x=.16, y=w / 2, z=topo + .02, w=3.9, h=.55, tipo='letra', cor=c.get('neon', 'ffd28a')))
    def longe(M_): R.barra(M_, 'reboco', 0, R.L, z1, z1 + .36, 0, .3, D, 0, False); R.barra(M_, 'reboco', 0, R.L, top - .3, top + .05, 0, .42, D, 0, False); R.barra(M_, 'reboco', m0, m1, top, topo + 1.1, -.24, .14, A, 0); [R.barra(M_, 'pano', q[0] - .15, q[1] + .15, q[3] - .55, q[3] + .18, 0, .6, B, 0) for i, q in enumerate(fu) if c.get('toldos', 1) and (i // nb < n - 2 or n < 4)]
    G['vista'] = dict(topo=topo, malha=simples(c, R, A, D, jan, topo, longe))
def cinema(G, c):
    """cinema de rua: marquise em cunha cheia de lâmpadas, painel vertical, caneluras, bilheteria e cartazes"""
    M, L = G['M'], G['L']; r = random.Random(c['sem']); w = c['y1']; A, B, D = hx(c['cor']), hx(c['ac']), hx('fbf3e2'); R = frente(0, 0, w, 0, 0, 6); zp = .17; z1 = 4.3; top = 13.2; topo = top + 1; a0, a1 = 6, 6 + w; m = (a0 + a1) / 2; O = hx('ffcf8a'); jan = []
    R.parede(M, 'reboco', zp, topo, [], A, 1, 0, a0); R.parede(M, 'reboco', zp, topo, [], A, 1, a1, R.L)
    F = [(m - 4.2, m + 4.2, zp, z1 - .4), (a0 + .5, m - 4.7, zp + .5, z1 - .6), (m + 4.7, a1 - .5, zp + .5, z1 - .6)]; R.parede(M, 'granilite', zp, z1, F, hx('2e3a44'), .8, a0, a1, fundo=1.6 if 0 else .25, corF=D); [janela(M, R, *f, .25, ESC, r, 'vitrine') for f in F[1:]]; jan += F[1:]
    for k in range(4): s = m - 4.2 + k * 2.1; porta(M, R, s, s + 2.1, zp, zp + 2.5, .25, hx('b08a4a')); janela(M, R, s, s + 2.1, zp + 2.5, z1 - .4, .25, hx('b08a4a'), r, 'vitrine'); jan.append((s, s + 2.1, zp, z1 - .4))
    M.torno('granilite', (.9, w / 2, zp), [(.75, 0), (.75, 1.0), (.82, 1.02), (.82, 1.1)], B, 16); M.torno('vidro', (.9, w / 2, zp), [(.72, 1.1), (.72, 2.2)], (.96, .2, .2), 16); M.torno('bronze', (.9, w / 2, zp), [(.8, 2.2), (.85, 2.3), (.5, 2.42), (.01, 2.5)], hx('c8a050'), 16) # bilheteria
    for s in (m - 4.45, m + 4.45): # cartazes acesos
        for t in (-1,): R.barra(M, 'bronze', s - .18, s + .18, zp + .7, zp + 2.6, 0, .08, hx('c8a050'), 0)
    zc, hc = z1 - .1, 1.25; P = [(0, -5.2), (2.7, -3.9), (3.1, -2), (3.1, 2), (2.7, 3.9), (0, 5.2)] # marquise em cunha
    for (x0, y0), (x1, y1) in zip(P, P[1:]):
        y0 += w / 2; y1 += w / 2; M.quad('tinta', (x0, y0, zc), (x1, y1, zc), (x1, y1, zc + hc), (x0, y0, zc + hc), B, 1); ln = math.hypot(x1 - x0, y1 - y0); nx, ny = (y1 - y0) / ln, -(x1 - x0) / ln; q = lambda t, z, o=.02: (x0 + (x1 - x0) * t + nx * o, y0 + (y1 - y0) * t + ny * o, z); M.quad('lampada', q(.05, zc + .26), q(.95, zc + .26), q(.95, zc + hc - .26), q(.05, zc + hc - .26), hx('fff1d6'), 1)
        for z in (zc + .1, zc + hc - .1): [M.torno('lampada', q(t, z, .02), [(.045, 0), (.05, .03), (.01, .07)], O, 6, eixo=(nx, ny, 0)) for t in np.linspace(.02, .98, max(3, int(ln / .24)))]
        for z in (zc + .5, zc + .76): [M.quad('tinta', q(t, z, .03), q(t + .55 * .12 / ln, z, .03), q(t + .55 * .12 / ln, z + .16, .03), q(t, z + .16, .03), ESC, 0) for t in np.arange(.12, .86, .17 / ln) if r.random() < .78]
    PT = [(x, y + w / 2) for x, y in P]; M.poligono('tinta', PT, zc + hc, D); [M.quad('tinta', (.0, w / 2, zc), (*b, zc), (*a, zc), (.0, w / 2, zc), D, 0) for a, b in zip(PT, PT[1:])]; [M.disco('lampada', (x, w / 2 + y, zc - .01), .06, (0, 0, -1), O, 8) for x in (.6, 1.3, 2.0, 2.6) for y in np.arange(-4.2, 4.3, .7) if abs(y) < 5 - x * .5]
    R.parede(M, 'reboco', z1, topo, [], A, .9, a0, a1); R.barra(M, 'reboco', 0, R.L, topo, topo + .16, -.24, .1, D, 1.4); casca(G, dict(c, n=1), 4, z1, top, 1, r)
    for s in np.arange(a0 + .5, a1 - .2, .62): (None if abs(s - m) < 2.9 else R.barra(M, 'reboco', s - .13, s + .13, z1 + 1.4, top - .3 - .25 * abs(s - m) / w * 4, 0, .16, D, 1.2)) # caneluras
    for q, (b_, e, z) in enumerate(((2.7, .30, topo + .6), (2.0, .50, topo + 1.9), (1.1, .72, topo + 3.4))): M.caixa('reboco', -.8, e, w / 2 - b_, w / 2 + b_, zc + hc + .1, z, [A, D, B][q], .9, 'xXyYZ'); [neonV(M, (e + .0, w / 2 + s * (b_ - .12)), (1, 0), zc + hc + .5, z - .3, hx(c['neon'])) for s in (-1, 1)]
    zl = topo + .2; L.append(dict(t=c['nome'], x=1.45, y=w / 2, z=zl, h=6.6, tipo='lamina', cor=c['neon'], fundo=c['ac'])); M.caixa('reboco', .7, 2.25, w / 2 - .13, w / 2 + .13, zl - 3.3, zl + 3.3, B, .9); R.barra(M, 'reboco', a0, a1, z1 + 1.15, z1 + 1.35, 0, .3, D, 1)
    for s in (-1, 1): neon(M, R, *sorted((m + s * 3.1, m + s * (w / 2 - .4))), top - .05, hx(c['neon']), .1); M.torno('reboco', (.05, w / 2 + s * (w / 2 - 2.1) * .8, 9.2), [(.9, 0), (.95, .05), (.9, .1), (.78, .1), (.74, .03)], D, 24, eixo=(1, 0, 0)); M.disco('vidro', (.09, w / 2 + s * (w / 2 - 2.1) * .8, 9.2), .76, (1, 0, 0), (.4, .2, .2), 24)
    def longe(M_): M_.caixa('reboco', 0, 2.9, w / 2 - 4.3, w / 2 + 4.3, zc, zc + hc, hx('fff1d6'), 0); M_.caixa('reboco', -.8, .5, w / 2 - 2.2, w / 2 + 2.2, zc + hc, topo + 1.9, D, 0); M_.caixa('reboco', .5, 2.2, w / 2 - .13, w / 2 + .13, zl - 3.3, zl + 3.3, B, 0); R.barra(M_, 'reboco', 0, R.L, topo, topo + .16, -.24, .1, D, 0, False)
    G['vista'] = dict(topo=topo, malha=simples(c, R, A, D, jan, topo, longe))
def torreN(G, c):
    """torre: 'vidro' = pele de vidro com montantes; 'cor' = grelha colorida com varandas recuadas e coroa em degraus"""
    M = G['M']; r = random.Random(c['sem']); w = c['y1']; n = c['n']; A, B, D = hx(c['cor']), hx(c['ac']), hx(c.get('ac2', 'f6f2e8')); xb = -30; h = 3.4; z1 = 7.2; cv = c.get('curva', 0); R = frente(0, 0, w, cv, cv, 24); a0 = 24 - cv + (cv * pi / 4 if cv else 0); a1 = R.L - a0; topo = z1 + n * h; V = Malha()
    R.face(M, 'vidro', 0, R.L, .15, z1 - .8, -1.3, (.9, .55, 6.2 / 8), 2.5); R.barra(M, 'reboco', 0, R.L, z1 - .8, z1, -1.6, .7, D, 1.6); R.face(V, 'vidro', 0, R.L, .15, z1 - .8, -.6, (.9, .55, .7), 0); R.barra(V, 'reboco', 0, R.L, z1 - .8, z1, -.6, .7, D, 0, False)
    for s in np.arange(.8, R.L, 4.6): p, _ = R.em(s, -.2); M.torno('granilite', (*p, 0), [(.38, .15), (.38, z1 - .8)], D, 12)
    toldo(M, R, a0 + 3, a0 + 7, 3.6, 1.8, .1, B, None, 4, .3); M.caixa('reboco', xb, -24, 0, w, 0, topo, [v * .93 for v in A], 3, 'xyY'); V.caixa('reboco', xb, -24, 0, w, 0, topo, [v * .93 for v in A], 0, 'xyY')
    if c['modo'] == 'vidro':
        C = R.cortes(0, R.L, 1.55)
        for p in range(n):
            z = z1 + p * h
            for a, b in zip(C, C[1:]): q, m = R.em(a, 0); u, k = R.em(b, 0, -1); M.grade('vidro', [(*q, z), (*u, z), (*q, z + h), (*u, z + h)], [(*m, 0), (*k, 0)] * 2, [(0, 0), (b - a, 0), (0, h), (b - a, h)], (r.random(), (b - a) / 8, 2.2 / 8), 1, 1)
            R.barra(M, 'galva', 0, R.L, z - .07, z + .07, 0, .10, B, 3, False); R.face(V, 'vidro', 0, R.L, z, z + h, 0, (r.random(), .2, .28), 0); R.barra(V, 'reboco', 0, R.L, z - .1, z + .1, 0, .06, B, 0, False)
        for s in C[1:-1]: R.barra(M, 'galva', s - .035, s + .035, z1, topo, 0, .16, D, 0, False, False, False)
        for s in (a0, (a0 + a1) / 2, a1): R.barra(M, 'reboco', s - .5, s + .5, z1, topo + 3, 0, .5, D, 2.4); R.barra(V, 'reboco', s - .5, s + .5, z1, topo + 3, 0, .5, D, 0)
    else:
        rl = random.Random(c['sem'] + 9); nb = max(4, round(R.L / 3.6)); l = R.L / nb
        for p in range(n):
            z = z1 + p * h; alt = (p // 3) % 2
            for k in range(nb):
                a, b = k * l, (k + 1) * l; var = (k + p // 2 * 1) % 3 == 0; o = -1.3 if var else -.25; C = R.cortes(a + .28, b - .28, 0); cheio = not var and (k + p) % 5 == 0
                for s0, s1 in zip(C, C[1:]): q, m = R.em(s0, o); u, j = R.em(s1, o, -1); M.grade('reboco' if cheio else 'vidro', [(*q, z), (*u, z), (*q, z + h - .3), (*u, z + h - .3)], [(*m, 0), (*j, 0)] * 2, [(0, 0), (s1 - s0, 0), (0, h - .3), (s1 - s0, h - .3)], B if cheio else (r.random(), (s1 - s0) / 8, 2.3 / 8), 1, 1)
                if var and rl.random() < .34: R.barra(M, 'lampada', (a + b) / 2 - .16, (a + b) / 2 + .16, z + h - .345, z + h - .31, -.75, -.5, rl.choice([(1, .60, .26), (1, .66, .34), (1, .88, .70)]), 0) # varanda acesa
                if var: R.face(M, 'vidroc', a + .28, b - .28, z + .02, z + 1.05, -.02, (.6, .85, .85), 0); R.barra(M, 'galva', a + .28, b - .28, z + 1.05, z + 1.1, -.05, .02, CIN, 0)
            R.barra(M, 'reboco', 0, R.L, z + h - .3, z + h, -1.3, .06, A if not alt else D, 3); R.face(V, 'vidro', 0, R.L, z, z + h - .3, -.3, (r.random(), .3, .28), 0); R.barra(V, 'reboco', 0, R.L, z + h - .45, z + h + .12, -.3, .06, A if not alt else D, 0, False)
        for k in range(nb + 1): R.barra(M, 'reboco', max(0, k * l - .28), min(R.L, k * l + .28), z1, topo, -1.3, .14 if k % 3 else .5, A if k % 3 else B, 3.4); R.barra(V, 'reboco', max(0, k * l - .28), min(R.L, k * l + .28), z1, topo, -.3, .14 if k % 3 else .5, A if k % 3 else B, 0) if k % 3 == 0 else None
    for q, (e, hh) in enumerate(((0, 1.4), (2.6, 4.4), (5.2, 7.6))):
        for X in (M, V): X.caixa('reboco', xb + e, -e - .01, e, w - e, topo - .1, topo + hh, [A, D, B][q], 4 if X is M else 0, 'xXyYZ'); (q and X is M) and [M.caixa('reboco', xb + e - .15, -e + .15, e - .15, w - e + .15, topo + hh - .35, topo + hh, D, 4, 'xXyYZz')]
    M.tubo('metal', [(-12, w / 2, topo + 7), (-12, w / 2, topo + 17)], [.16, .03], CIN, 6); V.tubo('metal', [(-12, w / 2, topo + 7), (-12, w / 2, topo + 17)], [.16, .03], CIN, 3); M.torno('neon', (-12, w / 2, topo + 17), [(.01, 0), (.12, .1), (.01, .25)], hx('ff3020'), 6)
    G['K'].append((xb, 0, 0, w, topo)); G['vista'] = dict(topo=topo, malha=V)
NOVOS = [dict(nome='TROPICANA', y1=22, n=5, faz=moderno, cor='fbf9f2', ac='2fa39a', sem=61, tipo='loja', neon='60f0e0', mural=1), dict(nome='SEABREEZE', y1=16, n=4, faz=moderno, cor='f7ead2', ac='e8765a', sem=62, tipo='loja', painel=1, xadrez=1, neon='ff8a60'), dict(nome='CASA AZUL', y1=20, n=4, faz=arcos, cor='fdf6ea', ac='2c6fb4', sem=63, tipo='loja', neon='ffe0a0', mural=0),
 dict(nome='ALHAMBRA', y1=26, n=5, faz=arcos, cor='f4b9a4', ac='1f7f86', sem=64, tipo='loja', listra=1, neon='ffd28a'), dict(nome='DOMINO', y1=24, n=3, faz=cinema, cor='f3c9b4', ac='c23a4e', sem=65, tipo='loja', neon='ff4f8a', mural=2), dict(nome='PARAISO', y1=14, n=3, faz=arcos, cor='f6dc8e', ac='c8553a', sem=66, tipo='loja', listra=1, neon='ffb060'),
 dict(nome='BISCAYNE', y1=18, n=4, faz=moderno, cor='d8efe9', ac='f08a7a', sem=67, tipo='casa', res=1, xadrez=1), dict(nome='LAGUNA', y1=22, n=3, faz=moderno, cor='fdf3e4', ac='3a86b0', sem=68, tipo='casa', res=1, painel=1, mural=1), dict(nome='VERACRUZ', y1=16, n=3, faz=arcos, cor='f0a890', ac='2f6b57', sem=69, tipo='casa', toldos=0, neon='ffd28a'),
 dict(nome='CORAL TOWER', y1=28, n=15, faz=torreN, modo='cor', cor='f29a92', ac='2fa6a4', sem=71, tipo='torre', curva=5), dict(nome='OCEANIC', y1=30, n=21, faz=torreN, modo='vidro', cor='e8eef0', ac='6fb0c0', sem=72, tipo='torre', curva=6), dict(nome='SOLARIS', y1=24, n=18, faz=torreN, modo='cor', cor='fbf1dc', ac='f0a04a', sem=73, tipo='torre', curva=0), dict(nome='MERIDIAN', y1=26, n=25, faz=torreN, modo='vidro', cor='f4f0e8', ac='c8a070', sem=74, tipo='torre', curva=0)]
