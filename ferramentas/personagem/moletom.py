from roupa import *
def moletom(V, BF, C, barra, esc=1.0, folgaT=.022, folgaM=.022, sobra=.12):
    """moletom com capuz. barra = altura da barra (m). Devolve {peça: (V, F)}"""
    J = ossos(V); pun = W('Hand') ; br = W('Arm', 'ForeArm', 'Shoulder'); pe = W('Neck', 'Head'); ok = (V[:, 1] > barra) & (pun < .25) & (pe < .55) & (W('Leg', 'Foot', 'Toe') < .5); P, F, u = recorta(V, BF, ok)
    bw = br[u]; fo = (folgaT * (1 - bw) + folgaM * bw) * esc; fo = np.where(pe[u] > .05, fo * (1 - .7 * np.clip(pe[u] * 2, 0, 1)), fo); P = solta(apara(P, F, barra), F, C, fo, 30); n0 = len(P); D, G = divide(P, F); t = cKDTree(V[u]); _, k = t.query(D); bl = [l for l in beira(G)]; pin = np.zeros(len(D))
    for l in bl: pin[l] = 1
    A = viz(G, len(D)); p2 = np.minimum(1, pin + (A @ pin) * 1.2); D = simula(D, G, V, BF, p2 * (p2 > .2), sobra)
    for _ in range(2): D = D * .6 + (A @ D) * .4
    D = C.fora(D, .005)[0]; R = {}; laços = sorted(beira(G), key=lambda l: D[l].mean(0)[1]); punhos = sorted([l for l in laços if abs(D[l].mean(0)[0]) > .15], key=lambda l: D[l].mean(0)[0]); meio_ = [l for l in laços if abs(D[l].mean(0)[0]) < .1]; b = meio_[0]; gola = meio_[-1]
    R['barra'] = canelado(D[b], (0, -1, 0), .055, C, 180, .97)
    for nome, l, h in (('punhoD', punhos[0], 'Right'), ('punhoE', punhos[-1], 'Left')): d = J[h + 'Hand'][0] - J[h + 'ForeArm'][0]; R[nome] = canelado(D[l], d, .05, C, 72, .80)
    # costura do ombro e da lateral: um vinco fininho
    w = A @ (A @ br[cKDTree(V).query(D)[1]]); _, N = C.fora(D, 0); vin = np.exp(-((w - .5) / .035) ** 2); D = D - N * (vin * .0022)[:, None]; R['corpo'] = (D, G)
    # capuz caído nas costas, aberto em cima
    g = D[gola]; c = g.mean(0); n, K = 56, 18; H = []
    for i in range(n):
        a = -np.pi + 2 * np.pi * i / n; tr = (.5 - .5 * np.cos(a)) ** 1.35; fr = (.5 + .5 * np.cos(a)) ** 3; dr = np.array([np.sin(a), 0, np.cos(a)]); j = np.argmax((g - c) @ dr); r0 = np.hypot(*(g[j] - c)[[0, 2]]); base = np.array([c[0] + dr[0] * r0 * .94, g[j][1], c[2] + dr[2] * r0 * .94]); alto = .030 + .026 * tr - .012 * fr; larg = .020 + .060 * tr; desce = .030 + .175 * tr ** 1.5
        on = .004 * np.sin(a * 5 + 1) * tr + .003 * np.sin(a * 9); pts = []
        for k_ in range(K):
            s = k_ / (K - 1)
            if s < .30: q = s / .30; x = larg * .30 * q ** 1.5; y = alto * np.sin(q * np.pi / 2) - .012 * (1 - q)
            elif s < .55: q = (s - .30) / .25; x = larg * (.30 + .70 * np.sin(q * np.pi / 2)); y = alto * np.cos(q * np.pi / 2 * .9)
            else: q = (s - .55) / .45; x = larg * (1 - .55 * q ** 2) + .016 * tr * np.sin(q * np.pi); y = alto * np.cos(np.pi / 2 * .9) - desce * q
            pts.append(base + dr * (x + on * min(1, s * 2)) + [0, y - .03 * fr * s, 0])
        H.append(pts)
    H = np.array(H).transpose(1, 0, 2).reshape(-1, 3); Fh = [(j * n + i, (j + 1) * n + i, (j + 1) * n + (i + 1) % n, j * n + (i + 1) % n) for j in range(K - 1) for i in range(n)]; Ah = viz(Fh, len(H)); CC = Corpo(np.vstack([D]), G)
    for _ in range(5): H[n:] = (H * .6 + (Ah @ H) * .4)[n:]; H[3 * n:] = CC.fora(H[3 * n:], .005)[0]
    Hp = H.reshape(K, n, 3).copy(); topo_ = Hp[6]; cc = np.array([c[0], topo_[:, 1].mean(), c[2]])
    for j in range(6): Hp[j] = cc + (topo_ - cc) * (j / 6) + [0, .004, 0]
    R['_tampa'] = (Hp.reshape(-1, 3), [f[::-1] for f in Fh]); R['capuz'] = (H, [f[::-1] for f in Fh])
    # cordão
    Co = Corpo(np.vstack([D, H]), G + [tuple(a + len(D) for a in f) for f in R['capuz'][1]])
    for s in (-1, 1): z = D[(abs(D[:, 0] - s * .035) < .012) & (D[:, 1] > c[1] - .09)]; q = z[z[:, 2].argmax()] + [0, .01, .012]; T = fio(Co, q, (s * .25, -.6, .6), .17 + .015 * s, .0045, 1., 26, lambda a, p: np.array([-s * .02, 0, 0])); R[f'cordao{s}'] = tubo(T, .0026, 8); R[f'ponteira{s}'] = tubo([T[-1] + [0, .004, 0], T[-1] - [0, .018, 0]], .0034, 10)
    # bolso canguru: outra camada de pano por cima
    yb = D[b].mean(0)[1]; fr_ = lambda q: abs(q[0]) < .125 - .045 * np.clip((q[1] - yb - .05) / .09, 0, 1) and yb + .004 < q[1] < yb + .145 and q[2] > c[2]; f = [q for q in G if fr_(D[list(q)].mean(0))]
    if len(f) > 20: u2 = sorted({a for q in f for a in q}); m = {a: i for i, a in enumerate(u2)}; _, N = C.fora(D[u2], 0); R['bolso'] = (D[u2] + N * .0045, [tuple(m[a] for a in q) for q in f])
    return R
def legging(V, BF, C, cintura, faixa_=.06):
    """malha justa que passa por cima das curvas, com cós largo e recorte lateral"""
    ok = (V[:, 1] < cintura) & (W('Foot', 'Toe') < .62) & (W('Hand', 'Arm') < .1); P, F, u = recorta(V, BF, ok); A = viz(F, len(P)); P = apara(P, F, cintura); x, y = V[u, 0], V[u, 1]; J = ossos(V); gan = J['LeftUpLeg'][0][1]; meio_ = np.exp(-(x / .035) ** 2) * S(gan - .16, gan - .08, y) * S(cintura + .01, cintura - .06, y); fo = .0035 + .010 * meio_; Q = C.fora(P, 0)[0] + C.fora(P, 0)[1] * fo[:, None]
    for i in range(26): q = Q * .5 + (A @ Q) * .5; w = np.clip(.10 + meio_ * 1.1, 0, .9)[:, None]; Q = Q * (1 - w) + q * w; Q = C.fora(Q, .0028)[0]
    for a in beira(F): Q[a] = C.fora(P[a], .0035)[0]
    D, G = divide(Q, F); _, N = C.fora(D, 0); t = J['LeftFoot'][0][1]; jo = J['LeftLeg'][0][1]; r = lambda f, k: np.sin(D[:, 1] * f + np.sin(D[:, 0] * 40 + D[:, 2] * 55) * k); D += N * (.0011 * r(330, 1.3) * np.exp(-((D[:, 1] - t - .05) / .03) ** 2) + .0007 * r(210, 1.6) * np.exp(-((D[:, 1] - jo) / .035) ** 2) * (D[:, 2] < J['LeftLeg'][0][2]))[:, None]; cx = D[:, 1] > cintura - faixa_; A2 = viz(G, len(D)); cs = np.clip(A2 @ (A2 @ cx.astype(float)), 0, 1); D += N * (.0022 * cs)[:, None]; l = max(beira(G), key=lambda l: D[l].mean(0)[1]); d = D[l].copy(); cs_ = canelado(d - [0, faixa_ * .9, 0], (0, 1, 0), faixa_ * .92, C, 160, 1.0, 0.); q = C.fora(cs_[0], 0); cs_ = (q[0] + q[1] * .0062, cs_[1]); return {'calca': (D, G), 'cos': cs_}
def tenis(V, lado, C, cano=.085):
    """tênis: sola em camadas, cabedal, língua, cadarço, reforços. lado 1 = esquerdo"""
    g = W('LeftFoot', 'LeftToe') if lado > 0 else W('RightFoot', 'RightToe'); p = V[g > .6]; ta = ossos(V)[('Left' if lado > 0 else 'Right') + 'Foot'][0]; pf = p[p[:, 1] < p[:, 1].min() + .05]; dz = pf[pf[:, 2] > np.quantile(pf[:, 2], .9)].mean(0) - pf[pf[:, 2] < np.quantile(pf[:, 2], .1)].mean(0); ang = np.arctan2(dz[0], dz[2]); c, s = np.cos(ang), np.sin(ang); R_ = np.array([[c, 0, -s], [0, 1, 0], [s, 0, c]]); q = (p - ta) @ R_.T; z0, z1 = q[:, 2].min() - .010, q[:, 2].max() + .012; y0 = q[:, 1].min() - .030; comp = z1 - z0; n, m = 40, 30; larg = lambda t: np.interp(t, [0, .06, .2, .42, .62, .78, .90, .97, 1], [.012, .027, .034, .034, .042, .046, .039, .024, .008]); cen = lambda t: -lado * .004 + lado * .010 * np.sin(np.pi * np.clip((t - .25) / .75, 0, 1)) * -1
    topo = lambda t: np.interp(t, [0, .08, .25, .40, .52, .66, .80, .92, 1], [.105, .112, .106, .104, .088, .068, .055, .047, .030])
    def volta(f): return ((f @ R_) + ta)
    R = {}; 
    # sola: contorno em camadas
    L = []
    for h, e in ((0, .90), (.004, .99), (.012, 1.04), (.022, 1.05), (.030, 1.03), (.036, .97)):
        for i in range(2 * n): t = (i / n) if i < n else 2 - i / n; t = .5 - .5 * np.cos(np.pi * t); sg = 1 if i < n else -1; w = larg(t) * e; cur = .012 * max(0, (t - .72) / .28) ** 2; sal = .010 * (1 - t); z = z0 + comp * ((t - .5) * (1 + (e - 1) * .6) + .5); L.append([cen(t) + sg * w, y0 + h * (1 + .35 * (1 - t)) + cur, z])
    k = 2 * n; Fs = [(j * k + i, j * k + (i + 1) % k, (j + 1) * k + (i + 1) % k, (j + 1) * k + i) for j in range(5) for i in range(k)] + [tuple(range(k))[::-1]]; R['sola'] = (volta(np.array(L)), Fs if lado else Fs)
    # cabedal: cortes de lado a lado, com a boca do pé aberta
    U = []; nz, na = 44, 26
    for j in range(nz):
        t = j / (nz - 1); w = larg(t) * .985; b = y0 + .030 * (1 + .35 * (1 - t)) + .012 * max(0, (t - .72) / .28) ** 2; h = y0 + topo(t) * 1.05; z = z0 + comp * (.012 + .976 * t); boca = .40
        for i in range(na): a = i / (na - 1) * np.pi; x = np.cos(a); y = np.sin(a) ** (.62 if t > .45 else .5); est = 1 - .42 * y ** 2 * (1 if t > .5 else .75); U.append([cen(t) + lado * 0 + w * x * est, b + (h - b) * y, z])
    Fu = []
    for j in range(nz - 1):
        for i in range(na - 1):
            t = (j + .5) / (nz - 1); a = (i + .5) / (na - 1)
            if .075 < t < .40 and .27 < a < .73: continue
            Fu.append((j * na + i, j * na + i + 1, (j + 1) * na + i + 1, (j + 1) * na + i))
    Uv = np.array(U); R['cabedal'] = (volta(Uv), Fu)
    sup = lambda t, a, e=0: (lambda j, i: volta((Uv[j * na + i] + (np.array([np.cos(a * np.pi) * .5, np.sin(a * np.pi), .15]) * e))[None])[0])(int(round(t * (nz - 1))), int(round(a * (na - 1))))
    pt = lambda t, a, e: np.array([cen(t) + larg(t) * .985 * np.cos(a * np.pi) * (1 - .42 * (np.sin(a * np.pi) ** (.62 if t > .45 else .5)) ** 2), 0, 0])
    Cs = Corpo(R['cabedal'][0], Fu)
    for i, t in enumerate(np.linspace(.42, .64, 6)):
        pts = [volta(np.array([[cen(t) + larg(t) * .985 * np.cos(a) * (1 - .42 * (np.sin(a) ** .6) ** 2), y0 + .03 + (topo(t) * 1.05 - .03) * np.sin(a) ** .6 + .0035, z0 + comp * (.012 + .976 * (t + .012 * np.sin(a * 6 + i)))]]))[0] for a in np.linspace(.33 * np.pi, .67 * np.pi, 12)]; R[f'cadarco{i}'] = tubo(pts, .0029, 8)
    # colarinho acolchoado e língua
    an = []
    for i in range(36): a = i / 36 * 2 * np.pi; t = .2375 + .165 * np.sin(a); x = np.cos(a) * larg(.25) * .74; an.append([cen(.25) + x, y0 + topo(t) * 1.05 + .004 - .010 * abs(np.cos(a)) + .010 * max(0, -np.sin(a)) ** 2, z0 + comp * t])
    an = volta(np.array(an)); R['colarinho'] = tubo(np.vstack([an, an[:2]]), .0062, 10, False); Li = []
    for j in range(10):
        for i in range(9): s_ = j / 9; x = (i / 8 * 2 - 1); Li.append([cen(.5) + x * (.020 - .003 * s_), y0 + topo(.52 - .17 * s_) * 1.05 + .004 + .030 * s_ ** 2 - .006 * x * x, z0 + comp * (.56 - .19 * s_)])
    R['lingua'] = (volta(np.array(Li)), [(j * 9 + i, j * 9 + i + 1, (j + 1) * 9 + i + 1, (j + 1) * 9 + i) for j in range(9) for i in range(8)]); return R
def poe_pose(V, Wm, J, giros, mexe=None):
    """dobra as juntas: giros = {osso: (rx, ry, rz) em graus}; Wm = pesos dos vértices"""
    n, _ = pesos(); M = {}
    def mat(k):
        if k in M: return M[k]
        h, pai = J[k]; g = giros.get(k, (0, 0, 0)); a, b, c = np.radians(g); X = np.array([[1, 0, 0], [0, np.cos(a), -np.sin(a)], [0, np.sin(a), np.cos(a)]]); Y = np.array([[np.cos(b), 0, np.sin(b)], [0, 1, 0], [-np.sin(b), 0, np.cos(b)]]); Z = np.array([[np.cos(c), -np.sin(c), 0], [np.sin(c), np.cos(c), 0], [0, 0, 1]]); R = Z @ Y @ X; T = np.eye(4); T[:3, :3] = R; T[:3, 3] = h - R @ h; M[k] = (mat(pai) @ T) if pai in J else T; return M[k]
    A = np.stack([mat(k) for k in n]); B = np.einsum('ij,jkl->ikl', Wm, A); return np.einsum('ikl,il->ik', B, np.c_[V, np.ones(len(V))])[:, :3]
