from roupa import *
def moletom(V, BF, C, barra, esc=1.0, folgaT=.022, folgaM=.022, sobra=.12, gola_=.55, aberto=0.):
    """moletom com capuz. barra = altura da barra (m). Devolve {peça: (V, F)}"""
    J = ossos(V); pun = W('Hand') ; br = W('Arm', 'ForeArm', 'Shoulder'); pe = W('Neck', 'Head'); ok = (V[:, 1] > barra) & (pun < .25) & (pe < gola_) & (W('Leg', 'Foot', 'Toe') < .5); P, F, u = recorta(V, BF, ok)
    bw = br[u]; fo = (folgaT * (1 - bw) + folgaM * bw) * esc; fo = np.where(pe[u] > .05, fo * (1 - .7 * np.clip(pe[u] * 2, 0, 1)), fo); P = solta(apara(P, F, barra), F, C, fo, 30); n0 = len(P); D, G = divide(P, F); t = cKDTree(V[u]); _, k = t.query(D); bl = [l for l in beira(G)]; pin = np.zeros(len(D))
    for l in bl: pin[l] = 1
    A = viz(G, len(D)); p2 = np.minimum(1, pin + (A @ pin) * 1.2); D = simula(D, G, V, BF, p2 * (p2 > .2), sobra)
    for _ in range(2): D = D * .6 + (A @ D) * .4
    if gola_ < .5: # gola sem serrilha
        lg = max([l for l in beira(G) if abs(D[l].mean(0)[0]) < .1], key=lambda l: D[l].mean(0)[1]); q = D[l_ := np.array(lg)].copy(); d0 = cKDTree(q)
        for _ in range(40): q = (np.roll(q, 1, 0) + q * 2 + np.roll(q, -1, 0)) / 4
        dq = q - D[l_]; ds, kq = d0.query(D); D = D + dq[kq] * S(.035, 0, ds)[:, None]
    D = C.fora(D, .005)[0]; R = {}; laços = sorted(beira(G), key=lambda l: D[l].mean(0)[1]); punhos = sorted([l for l in laços if abs(D[l].mean(0)[0]) > .15], key=lambda l: D[l].mean(0)[0]); meio_ = [l for l in laços if abs(D[l].mean(0)[0]) < .1]; b = meio_[0]; gola = meio_[-1]
    R['barra'] = canelado(D[b], (0, -1, 0), .055, C, 180, .97)
    for nome, l, h in (('punhoD', punhos[0], 'Right'), ('punhoE', punhos[-1], 'Left')): d = J[h + 'Hand'][0] - J[h + 'ForeArm'][0]; R[nome] = canelado(D[l], d, .05, C, 72, .80)
    # costura do ombro e da lateral: um vinco fininho
    w = A @ (A @ br[cKDTree(V).query(D)[1]]); _, N = C.fora(D, 0); vin = np.exp(-((w - .5) / .035) ** 2); D = D - N * (vin * .0022)[:, None]; R['corpo'] = (D, G)
    # capuz caído nas costas, aberto em cima
    g = D[gola].copy(); c = g.mean(0); g[:, 1] -= aberto * S(0, .06, g[:, 2] - c[2]); n, K = 56, 18; H = []
    for i in range(n):
        a = -np.pi + 2 * np.pi * i / n; tr = (.5 - .5 * np.cos(a)) ** 1.35; fr = (.5 + .5 * np.cos(a)) ** 3; dr = np.array([np.sin(a), 0, np.cos(a)]); j = np.argmax((g - c) @ dr); r0 = np.hypot(*(g[j] - c)[[0, 2]]); base = np.array([c[0] + dr[0] * r0 * .94, g[j][1], c[2] + dr[2] * r0 * .94]); alto = .030 + .026 * tr - (.012 + aberto * .25) * fr; larg = .020 + .060 * tr; desce = .030 + .175 * tr ** 1.5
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
    for s in (-1, 1): z = D[(abs(D[:, 0] - s * .035) < .012) & (D[:, 1] > c[1] - .09)]; q = z[z[:, 2].argmax()] + [0, .01, .012]; T = fio(Co, q, (s * .25, -.6, .6), .17 + .015 * s, .0045, 1., 26, lambda a, p: np.array([-s * .02, 0, 0])); R[f'cordao{s}'] = tubo(T, .0034, 8); R[f'ponteira{s}'] = tubo([T[-1] + [0, .004, 0], T[-1] - [0, .020, 0]], .0042, 10)
    # bolso canguru: outra camada de pano por cima
    yb = D[b].mean(0)[1]; fr_ = lambda q: abs(q[0]) < .125 - .045 * np.clip((q[1] - yb - .05) / .09, 0, 1) and yb + .004 < q[1] < yb + .145 and q[2] > c[2]; f = [q for q in G if fr_(D[list(q)].mean(0))]
    if len(f) > 20: u2 = sorted({a for q in f for a in q}); m = {a: i for i, a in enumerate(u2)}; _, N = C.fora(D[u2], 0); R['bolso'] = (D[u2] + N * .0045, [tuple(m[a] for a in q) for q in f])
    return R
def legging(V, BF, C, cintura, faixa_=.06):
    """malha justa que passa por cima das curvas, com cós largo e recorte lateral"""
    ok = (V[:, 1] < cintura) & (W('Foot', 'Toe') < .62) & (W('Hand', 'Arm') < .1); P, F, u = recorta(V, BF, ok); A = viz(F, len(P)); P = apara(P, F, cintura); x, y = V[u, 0], V[u, 1]; J = ossos(V); gan = J['LeftUpLeg'][0][1]; meio_ = np.exp(-(x / .035) ** 2) * S(gan - .16, gan - .08, y) * S(cintura + .01, cintura - .06, y); fo = .0035 + .010 * meio_; Q = C.fora(P, 0)[0] + C.fora(P, 0)[1] * fo[:, None]
    for i in range(26): q = Q * .5 + (A @ Q) * .5; w = np.clip(.10 + meio_ * 1.1, 0, .9)[:, None]; Q = Q * (1 - w) + q * w; Q = C.fora(Q, .0028)[0]
    for a in beira(F): Q[a] = C.fora(P[a], .0035)[0]
    D, G = divide(Q, F); _, N = C.fora(D, 0); t = J['LeftFoot'][0][1]; jo = J['LeftLeg'][0][1]; r = lambda f, k: np.sin(D[:, 1] * f + np.sin(D[:, 0] * 40 + D[:, 2] * 55) * k); D += N * (.0011 * r(330, 1.3) * np.exp(-((D[:, 1] - t - .05) / .03) ** 2) + .0007 * r(210, 1.6) * np.exp(-((D[:, 1] - jo) / .035) ** 2) * (D[:, 2] < J['LeftLeg'][0][2]))[:, None]; cx = D[:, 1] > cintura - faixa_; A2 = viz(G, len(D)); cs = np.clip(A2 @ (A2 @ cx.astype(float)), 0, 1); D += N * (.0022 * cs)[:, None]; l = max(beira(G), key=lambda l: D[l].mean(0)[1]); d = D[l].copy(); cs_ = canelado(d - [0, faixa_ * .9, 0], (0, 1, 0), faixa_ * .92, C, 160, 1.0, 0.); q = C.fora(cs_[0], 0); cs_ = (q[0] + q[1] * np.interp(cs_[0][:, 1], [cs_[0][:, 1].min(), cs_[0][:, 1].min() + .012], [.0040, .0062])[:, None], cs_[1]); G = [q for q in G if max(D[a][1] for a in q) < cintura - .014]; return {'calca': (D, G), 'cos': cs_}
def tenis(V, lado, C, cano=.085, gordo=1.0):
    """tênis: sola em camadas, cabedal, língua, cadarço, reforços. lado 1 = esquerdo"""
    g = W('LeftFoot', 'LeftToe') if lado > 0 else W('RightFoot', 'RightToe'); p = V[g > .6]; ta = ossos(V)[('Left' if lado > 0 else 'Right') + 'Foot'][0]; pf = p[p[:, 1] < p[:, 1].min() + .05]; dz = pf[pf[:, 2] > np.quantile(pf[:, 2], .9)].mean(0) - pf[pf[:, 2] < np.quantile(pf[:, 2], .1)].mean(0); ang = np.arctan2(dz[0], dz[2]); c, s = np.cos(ang), np.sin(ang); R_ = np.array([[c, 0, -s], [0, 1, 0], [s, 0, c]]); q = (p - ta) @ R_.T; z0, z1 = q[:, 2].min() - .010, q[:, 2].max() + .012; y0 = q[:, 1].min() - .030; comp = z1 - z0; n, m = 40, 30; larg = lambda t: np.interp(t, [0, .06, .2, .42, .62, .78, .90, .97, 1], [.012, .027, .034, .034, .042, .046, .039, .024, .008]) * gordo; cen = lambda t: -lado * .004 + lado * .010 * np.sin(np.pi * np.clip((t - .25) / .75, 0, 1)) * -1
    topo = lambda t: np.interp(t, [0, .08, .25, .40, .52, .66, .80, .92, 1], [.105, .112, .106, .104, .088, .068, .055, .047, .030])
    def volta(f): return ((f @ R_) + ta)
    R = {}; 
    # sola: contorno em camadas
    L = []
    for h, e in ((0, .93), (.003, 1.0), (.012, 1.045), (.013, 1.03), (.015, 1.03), (.016, 1.05), (.030, 1.06), (.036, 1.03), (.038, .97)):
        for i in range(2 * n): t = (i / n) if i < n else 2 - i / n; t = .5 - .5 * np.cos(np.pi * t); sg = 1 if i < n else -1; w = larg(t) * e; cur = .012 * max(0, (t - .72) / .28) ** 2; sal = .010 * (1 - t); z = z0 + comp * ((t - .5) * (1 + (e - 1) * .6) + .5); L.append([cen(t) + sg * w, y0 + h * (1 + .35 * (1 - t)) + cur, z])
    k = 2 * n; Fs = [(j * k + i, j * k + (i + 1) % k, (j + 1) * k + (i + 1) % k, (j + 1) * k + i) for j in range(8) for i in range(k)] + [tuple(range(k))[::-1]]; R['sola'] = (volta(np.array(L)), Fs if lado else Fs)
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
    Fu.append(tuple(range(na)))
    Uv = np.array(U); R['cabedal'] = (volta(Uv), Fu)
    sup = lambda t, a, e=0: (lambda j, i: volta((Uv[j * na + i] + (np.array([np.cos(a * np.pi) * .5, np.sin(a * np.pi), .15]) * e))[None])[0])(int(round(t * (nz - 1))), int(round(a * (na - 1))))
    pt = lambda t, a, e: np.array([cen(t) + larg(t) * .985 * np.cos(a * np.pi) * (1 - .42 * (np.sin(a * np.pi) ** (.62 if t > .45 else .5)) ** 2), 0, 0])
    Cs = Corpo(R['cabedal'][0], Fu)
    # reforços costurados por cima: biqueira, calcanhar e faixa lateral própria
    def ponto(t, a, e=.0016): a = np.pi * a; ex = .62 if t > .45 else .5; w_ = larg(t) * .985; b = y0 + .030 * (1 + .35 * (1 - t)) + .012 * max(0, (t - .72) / .28) ** 2; h_ = y0 + topo(t) * 1.05; yy = np.sin(a) ** ex; est = 1 - .42 * yy ** 2 * (1 if t > .5 else .75); n_ = np.array([np.cos(a), np.sin(a) * .9, .0]); return np.array([cen(t) + w_ * np.cos(a) * est, b + (h_ - b) * yy, z0 + comp * (.012 + .976 * t)]) + n_ / np.linalg.norm(n_) * e
    def remendo(f, nu, nv, e): return volta(np.array([ponto(*f(i / (nu - 1), j / (nv - 1)), e) for j in range(nv) for i in range(nu)])), [(j * nu + i, j * nu + i + 1, (j + 1) * nu + i + 1, (j + 1) * nu + i) for j in range(nv - 1) for i in range(nu - 1)]
    for k_, lado_ in (('a', 0), ('b', 1)):
        g_ = lambda a: a if lado_ == 0 else 1 - a
        R['faixa' + k_] = remendo(lambda u, v: (.20 + .34 * u + .13 * v * (1 - .55 * u), g_(.035 + .21 * u ** 1.5)), 20, 8, .0036)
        R['faixa2' + k_] = remendo(lambda u, v: (.41 + .23 * u + .05 * v * (1 - .5 * u), g_(.035 + .17 * u ** 1.4)), 18, 5, .0036)
        R['cabedal_ilhos' + k_] = remendo(lambda u, v: (.40 + .29 * u, g_(.23 + .075 * v + .03 * u)), 18, 5, .0022)
        R['cabedal_talao' + k_] = remendo(lambda u, v: (.015 + (.16 - .07 * v) * u, g_(.01 + .24 * v)), 10, 8, .0022)
    R['cabedal_bico'] = remendo(lambda u, v: (.80 + .185 * v - .05 * (2 * u - 1) ** 2 * (1 - v), .02 + .96 * u), 26, 8, .0020)
    for i, t in enumerate(np.linspace(.42, .64, 6)):
        pts = [volta(np.array([[cen(t) + larg(t) * .985 * np.cos(a) * (1 - .42 * (np.sin(a) ** .6) ** 2), y0 + .03 + (topo(t) * 1.05 - .03) * np.sin(a) ** .6 + .0035, z0 + comp * (.012 + .976 * (t + .012 * np.sin(a * 6 + i)))]]))[0] for a in np.linspace(.33 * np.pi, .67 * np.pi, 12)]; R[f'cadarco{i}'] = tubo(pts, .0036, 8)
    # colarinho acolchoado e língua
    an = []
    for i in range(36): a = i / 36 * 2 * np.pi; t = .2375 + .165 * np.sin(a); x = np.cos(a) * larg(.25) * .74; an.append([cen(.25) + x, y0 + topo(t) * 1.05 + .004 - .010 * abs(np.cos(a)) + .010 * max(0, -np.sin(a)) ** 2, z0 + comp * t])
    an = volta(np.array(an)); R['colarinho'] = tubo(np.vstack([an, an[:2]]), .0062, 10, False); Li = []
    for j in range(10):
        for i in range(9): s_ = j / 9; x = (i / 8 * 2 - 1); Li.append([cen(.5) + x * (.020 - .003 * s_), y0 + topo(.52 - .17 * s_) * 1.05 + .004 + .016 * s_ ** 2 - .006 * x * x, z0 + comp * (.56 - .19 * s_)])
    R['lingua'] = (volta(np.array(Li)), [(j * 9 + i, j * 9 + i + 1, (j + 1) * 9 + i + 1, (j + 1) * 9 + i) for j in range(9) for i in range(8)]); return R
def poe_pose(V, Wm, J, giros, mexe=None):
    """dobra as juntas: giros = {osso: (rx, ry, rz) em graus}; Wm = pesos dos vértices"""
    n, _ = pesos(); M = {}
    def mat(k):
        if k in M: return M[k]
        h, pai = J[k]; g = giros.get(k, (0, 0, 0)); R = np.asarray(g, float)
        if R.shape == (3, 3): T = np.eye(4); T[:3, :3] = R; T[:3, 3] = h - R @ h; M[k] = (mat(pai) @ T) if pai in J else T; return M[k]
        a, b, c = np.radians(g); X = np.array([[1, 0, 0], [0, np.cos(a), -np.sin(a)], [0, np.sin(a), np.cos(a)]]); Y = np.array([[np.cos(b), 0, np.sin(b)], [0, 1, 0], [-np.sin(b), 0, np.cos(b)]]); Z = np.array([[np.cos(c), -np.sin(c), 0], [np.sin(c), np.cos(c), 0], [0, 0, 1]]); R = Z @ Y @ X; T = np.eye(4); T[:3, :3] = R; T[:3, 3] = h - R @ h; M[k] = (mat(pai) @ T) if pai in J else T; return M[k]
    A = np.stack([mat(k) for k in n]); B = np.einsum('ij,jkl->ikl', Wm, A); return np.einsum('ikl,il->ik', B, np.c_[V, np.ones(len(V))])[:, :3]

def alisa_z(P, sel, sig, h=.004):
    """alisa a frente do tronco como um relevo visto de frente: não depende de quantos pontos a malha tem ali"""
    from scipy.interpolate import griddata; from scipy.ndimage import gaussian_filter, map_coordinates
    Q = P[sel]; x0, y0 = Q[:, 0].min(), Q[:, 1].min(); nx, ny = int(np.ptp(Q[:, 0]) / h) + 2, int(np.ptp(Q[:, 1]) / h) + 2; X, Y = np.meshgrid(x0 + np.arange(nx) * h, y0 + np.arange(ny) * h); Z = griddata(Q[:, :2], Q[:, 2], (X, Y)); m = np.isfinite(Z); Z = np.where(m, Z, 0); k = sig / h; G = gaussian_filter(Z, k) / np.maximum(gaussian_filter(m * 1., k), 1e-6); z = P[:, 2].copy(); z[sel] = map_coordinates(G, [(Q[:, 1] - y0) / h, (Q[:, 0] - x0) / h], order=1, mode='nearest'); return z
def bolso_limpo(D, c, yb, alto=.150, base=.112, topo=.070, nx=40, ny=26):
    """bolso canguru de pano inteiro, com a boca cortada na diagonal"""
    from scipy.interpolate import griddata; m = (D[:, 2] > c[2]) & (abs(D[:, 0]) < .2) & (D[:, 1] > yb - .03) & (D[:, 1] < yb + alto + .04); V = []
    for j in range(ny):
        t = j / (ny - 1); l = base if t < .28 else base + (topo - base) * ((t - .28) / .72) ** .9
        for i in range(nx): V.append([(i / (nx - 1) * 2 - 1) * l, yb + alto * t])
    V = np.array(V); z = griddata(D[m][:, :2], D[m][:, 2], V, method='linear'); n = griddata(D[m][:, :2], D[m][:, 2], V, method='nearest'); z = np.where(np.isfinite(z), z, n).reshape(ny, nx)
    from scipy.ndimage import gaussian_filter; z = gaussian_filter(z, 2.2, mode="nearest") + .0075 + .004 * np.sin(np.pi * np.linspace(0, 1, ny))[:, None]; return np.c_[V, z.ravel()], [(j * nx + i, j * nx + i + 1, (j + 1) * nx + i + 1, (j + 1) * nx + i) for j in range(ny - 1) for i in range(nx - 1)]
def liso_no_peito(D, G, C, J, voltas=60, folga=.016):
    """o pano de moletom não marca o corpo: passa reto de um lado ao outro do peito"""
    y0 = J['Spine1'][0][1] - .01; y1 = J['LeftArm'][0][1]; c = J['Spine2'][0]; w = S(y0 - .03, y0 + .03, D[:, 1]) * S(y1 + .02, y1 - .05, D[:, 1]) * S(c[2] - .01, c[2] + .05, D[:, 2]) * S(.19, .14, abs(D[:, 0])); A = viz(G, len(D)); Q = D.copy(); frente = D[:, 2] * 0
    # perfil liso: em cada altura, a frente vira um arco único entre as axilas
    for y in np.linspace(y0 - .03, y1 + .02, 40):
        m = (abs(D[:, 1] - y) < .006) & (w > .02)
        if m.sum() < 4: continue
        x = D[m, 0]; z = D[m, 2]; zm = np.quantile(z, .93); arco = zm + .004 - (np.clip(abs(x) / .15, 0, 1) ** 2.6) * (zm - c[2] - .02) * .75; Q[m, 2] = np.maximum(z, arco)
    D = D + (Q - D) * w[:, None]
    for _ in range(voltas): q = D * .4 + (A @ D) * .6; D = D + (q - D) * w[:, None]; r = C.fora(D, folga * .6)[0]; D = D + (r - D) * w[:, None]
    s = np.nonzero((D[:, 2] > c[2] - .01) & (abs(D[:, 0]) < .21) & (D[:, 1] > y0 - .07) & (D[:, 1] < y1 + .05))[0]; z = alisa_z(D, s, .016); D[:, 2] += (z - D[:, 2]) * w; return D
def sem_marca(V, BF, J, voltas=90):
    """corpo de prova da roupa: peito liso e sem pontas, só para o pano cair em cima"""
    A = viz(BF, len(V)); c = J['Spine2'][0]; y0 = J['Spine1'][0][1] - .04; y1 = J['LeftArm'][0][1]; w = S(y0 - .03, y0 + .04, V[:, 1]) * S(y1 + .01, y1 - .06, V[:, 1]) * S(c[2] - .02, c[2] + .03, V[:, 2]) * S(.19, .13, abs(V[:, 0])); ix = np.unique(np.concatenate([np.array(q) for q in BF])); m = np.zeros(len(V)); m[ix] = 1; w = (w * m)[:, None]; Q = V.copy()
    for _ in range(voltas): Q = Q + ((A @ Q) - Q) * w * .8
    s = np.nonzero((m > 0) & (V[:, 2] > c[2] - .01) & (abs(V[:, 0]) < .21) & (V[:, 1] > y0 - .07) & (V[:, 1] < y1 + .05))[0]; z = alisa_z(Q, s, .024); Q[:, 2] += (z - Q[:, 2]) * w[:, 0]; return Q
def barra_limpa(a, C, folga, n=180):
    """refaz a barra por fora da calça: anéis lisos, canelado regular e a beirada dobrada para dentro"""
    R = C.fora(a, folga)[0].reshape(-1, n, 3); K = len(R); O = []
    for j in range(K - 1):
        q = R[j]; y = a.reshape(-1, n, 3)[j, :, 1].mean()
        for _ in range(10): q = (np.roll(q, 1, 0) + q * 2 + np.roll(q, -1, 0)) / 4
        r = q - q.mean(0); r[:, 1] = 0; r /= np.linalg.norm(r, axis=1, keepdims=True); q = q + r * (.0016 * (np.arange(n) % 2 * 2 - 1) * (0 < j < K - 2))[:, None]; q[:, 1] = y; O.append(q)
    O.append(O[-1] - r * .007 + [0, .001, 0]); q = O[0]; r = q - q.mean(0); r[:, 1] = 0; r /= np.linalg.norm(r, axis=1, keepdims=True); O[0] = q - r * .009 + [0, .022, 0]; return np.vstack(O)
def cai_reto(D, G, C, V, yb):
    """o moletom desce reto da axila até a barra, sem marcar a cintura"""
    br = W('Arm', 'ForeArm', 'Shoulder')[C.t.query(D)[1].clip(0, len(V) - 1)] * 0; J = ossos(V); ya = J['LeftArm'][0][1] - .13; A = viz(G, len(D)); ba = W('Arm', 'ForeArm', 'Hand')[cKDTree(V).query(D)[1]]; t = (ba < .3) & (D[:, 1] < ya + .03); ys = np.linspace(yb, ya, 24); lx = np.array([abs(D[t & (abs(D[:, 1] - y) < .012), 0]).max() for y in ys]); a, b = lx[-1], lx[0]; al = np.interp(ys, [yb, yb + .05, ya], [b * 1.0, max(a, b) * 1.0, a]); al = np.maximum(al, lx); from scipy.ndimage import gaussian_filter1d as gf; k = gf(al / lx, 1.5); f = np.interp(D[:, 1], ys, k); w = t * S(ya + .03, ya - .01, D[:, 1]); D = D.copy(); D[:, 0] *= 1 + (f - 1) * w
    zc = J['Spine1'][0][2]; zb = np.array([D[t & (abs(D[:, 1] - y) < .012), 2].min() for y in ys]); alz = np.minimum(zb, np.interp(ys, [yb, ya], [zb[0], zb[-1]])); kz = gf((alz - zc) / (zb - zc), 1.5); f = np.interp(D[:, 1], ys, kz); tr = D[:, 2] < zc; D[:, 2] = np.where(tr, zc + (D[:, 2] - zc) * (1 + (f - 1) * w), D[:, 2])
    for _ in range(4): D = D + ((A @ D) - D) * (w * S(yb + .005, yb + .03, D[:, 1]))[:, None] * .5
    l = [l for l in beira(G) if abs(D[l].mean(0)[0]) < .05][0 if True else 0]; l = min([l for l in beira(G) if abs(D[l].mean(0)[0]) < .05], key=lambda l: D[l].mean(0)[1]); q = D[l]
    for _ in range(14): q = (np.roll(q, 1, 0) + q * 2 + np.roll(q, -1, 0)) / 4
    q[:, 1] = q[:, 1].mean(); D[l] = q; return D
def jogger(V, BF, C, cintura, sobra=.09):
    """calça de moletom: reta na coxa, afina até o tornozelo, embola em cima do punho canelado"""
    J = ossos(V); t = J['LeftFoot'][0][1]; cano = t + .060; ok = (V[:, 1] < cintura) & (V[:, 1] > t + .02) & (W('Hand', 'Arm') < .1); P, F, u = recorta(V, BF, ok); P = apara(P, F, cintura); fo = np.interp(P[:, 1], [cano, J['LeftLeg'][0][1], J['LeftUpLeg'][0][1], cintura], [.018, .013, .010, .009]); P = solta(P, F, C, fo, 30)
    for h, s_ in (('Left', 1), ('Right', -1)):
        k, a = J[h + 'Leg'][0], J[h + 'Foot'][0]; m = (P[:, 0] * s_ > 0) & (P[:, 1] < k[1] + .12); q = np.clip((k[1] - P[:, 1]) / (k[1] - cano), -1, 1); ce = k + (a - k) * np.clip((k[1] - P[:, 1]) / (k[1] - a[1]), -.3, 1)[:, None] + [0, 0, -.006]; d = P - ce; d[:, 1] = 0; r = np.linalg.norm(d, axis=1, keepdims=True); alvo = np.interp(q, [-.3, 0, .35, .7, .9, 1], [.076, .066, .066, .062, .058, .049])[:, None]; w = (S(-.35, .1, q) * m)[:, None]; novo = ce + d / np.maximum(r, 1e-6) * np.maximum(alvo, np.minimum(r, alvo * 1.05)); novo[:, 1] = P[:, 1]; P = P + (novo - P) * w
    for l in beira(F):
        if P[l].mean(0)[1] < t + .1:
            P[l, 1] = cano - .004
            for _ in range(8): P[l] = (np.roll(P[l], 1, 0) + P[l] * 2 + np.roll(P[l], -1, 0)) / 4
    D, G = divide(P, F); A = viz(G, len(D)); y = D[:, 1]; pin = S(cintura - .10, cintura - .03, y); ba = [l for l in beira(G) if D[l].mean(0)[1] < t + .12]
    for l in ba: pin[l] = 1
    D = simula(D, G, V, BF, pin * (pin > .05), sobra, rigido=5)
    for _ in range(2): D = D * .6 + (A @ D) * .4
    # pano embolado em cima do punho: ondas tortas em volta da perna
    for h, s_ in (('Left', 1), ('Right', -1)):
        k, a = J[h + 'Leg'][0], J[h + 'Foot'][0]; q = (D[:, 1] - cano); m = (D[:, 0] * s_ > 0) * S(0, .012, q) * S(.16, .05, q); ce = k + (a - k) * ((k[1] - D[:, 1]) / (k[1] - a[1]))[:, None]; d = D - ce; an = np.arctan2(d[:, 0], d[:, 2]); d[:, 1] = 0; d /= np.maximum(np.linalg.norm(d, axis=1, keepdims=True), 1e-6); D = D + d * (m * (.0045 * np.sin(q * 175 + 1.1 * np.sin(an + s_) + .7 * np.sin(2 * an + 1)) + .003 * np.sin(q * 300 + 2 * np.sin(an * 2 + s_ * 2)) + .004))[:, None]
        kj = (D[:, 0] * s_ > 0) * np.exp(-((D[:, 1] - k[1]) / .05) ** 2); D = D + d * (kj * .0028 * np.sin((D[:, 1] - k[1]) * 150 + 1.5 * np.sin(an * 1.0 + s_)))[:, None]
    D = C.fora(D, .005)[0]; R = {'jeans': (D, G)}
    for l in ba:
        c = D[l].mean(0); h = 'Left' if c[0] > 0 else 'Right'; a = J[h + 'Foot'][0] - J[h + 'Leg'][0]; L = c + (D[l] - c) * .90; L[:, 1] = cano + .004; R['punhoP' + h[0]] = canelado(L, a, .082, C, 88, .80)
    # braguilha e costura da lateral: linha de pesponto em relevo
    Cd = Corpo(D, G); fr = J['Hips'][0][1]; li = [np.array([x, cintura + yy, .12]) for x, yy in [(.026, -.03), (.026, -.06), (.025, -.085), (.020, -.102), (.010, -.112), (.001, -.116)]]; li = np.array(li)
    from scipy.interpolate import griddata; f_ = D[:, 2] > 0
    def cola(x): z = griddata(D[f_][:, :2], D[f_][:, 2], x[:, :2]); x = x.copy(); x[:, 2] = np.where(np.isfinite(z), z, x[:, 2]) + .0006; return x
    from cabelo import _cat; R['pesponto1'] = tubo(cola(_cat(li, np.linspace(0, 1, 30))), .0008, 6); R['pesponto2'] = tubo(cola(np.array([[0., cintura - .03 - .088 * q, .1] for q in np.linspace(0, 1, 20)])), .0008, 6)
    return R
def calca_larga(V, BF, C, cintura, folga=(.010, .020, .026), sobra=.06):
    """jeans ou calça cargo: folga crescente até a barra, dobras atrás do joelho e no tornozelo"""
    J = ossos(V); t = J['LeftFoot'][0][1]; ok = (V[:, 1] < cintura) & (W('Foot', 'Toe') < .75) & (W('Hand', 'Arm') < .1); P, F, u = recorta(V, BF, ok); P = apara(P, F, cintura); fo = np.interp(P[:, 1], [t, J['LeftLeg'][0][1], J['LeftUpLeg'][0][1], cintura], [folga[2], folga[1] + .003, folga[1], folga[0]]); P = solta(P, F, C, fo, 30)
    for l in beira(F):
        if P[l].mean(0)[1] < t + .1: P[l, 1] = t - .012
    # perna reta: abaixo do joelho o pano não segue a batata
    for h, s_ in (('Left', 1), ('Right', -1)):
        k, a = J[h + 'Leg'][0], J[h + 'Foot'][0] - [0, .012, 0]; m = (P[:, 0] * s_ > 0) & (P[:, 1] < k[1] + .12); q = np.clip((k[1] - P[:, 1]) / (k[1] - a[1]), -1, 1); ce = k + (a - k) * np.clip(q, -.3, 1)[:, None] + [0, 0, -.004]; d = P - ce; d[:, 1] = 0; r = np.linalg.norm(d, axis=1, keepdims=True); alvo = np.interp(q, [-.3, 0, .5, 1], [.088, .080, .080, .080])[:, None]; w = (S(-.35, .1, q) * m)[:, None]; novo = ce + d / np.maximum(r, 1e-6) * np.maximum(alvo, np.minimum(r, alvo * 1.08)); novo[:, 1] = P[:, 1]; P = P + (novo - P) * w
    for l in beira(F):
        if P[l].mean(0)[1] < t + .1:
            for _ in range(8): P[l] = (np.roll(P[l], 1, 0) + P[l] * 2 + np.roll(P[l], -1, 0)) / 4
    D, G = divide(P, F); A = viz(G, len(D)); y = D[:, 1]; pin = S(cintura - .10, cintura - .03, y); ba = [l for l in beira(G) if D[l].mean(0)[1] < t + .1]
    for l in ba: pin[l] = 1
    D = simula(D, G, V, BF, pin * (pin > .05), sobra, rigido=14)
    for _ in range(2): D = D * .6 + (A @ D) * .4
    D = C.fora(D, .005)[0]; cs = np.clip((D[:, 1] - cintura + .045) / .004, 0, 1); _, N = C.fora(D, 0); D += N * (.0018 * cs)[:, None]; R = {'jeans': (D, G)}
    for i, l in enumerate(ba): c = D[l].mean(0); R['bainha' + ('E' if c[0] > 0 else 'D')] = (np.vstack([D[l], c + (D[l] - c) * .90 + [0, .004, 0]]), [(a, (a + 1) % len(l), (a + 1) % len(l) + len(l), a + len(l)) for a in range(len(l))])
    return R
