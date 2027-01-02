"""Pintura da pele do rosto: cada ponto da textura sabe onde fica no rosto, então a maquiagem acompanha a forma."""
from base import *
from PIL import Image
RET = (.636, .139, .999, .826)   # recorte da textura original onde mora a cabeça
def da_cabeca():
    """índices das faces da cabeça (menos o interior da boca)"""
    V, T, F, FT, G = obj(); return [i for i, g in enumerate(G) if g == 'body' and all(T[a][0] > RET[0] and T[a][1] > RET[1] for a in FT[i])]
def uvr(t): return np.stack([(t[..., 0] - RET[0]) / (RET[2] - RET[0]), (t[..., 1] - RET[1]) / (RET[3] - RET[1])], -1)
def mapa(A, UV, tris, n):
    """desenha os triângulos na textura guardando o atributo A interpolado"""
    M = np.zeros((n, n, A.shape[1]), np.float32); ok = np.zeros((n, n), bool)
    for (a, b, c), (p, q, r) in tris:
        P = np.array([UV[p], UV[q], UV[r]]) * n; P[:, 1] = n - P[:, 1]; x0, y0 = np.floor(P.min(0) - 1.5).astype(int); x1, y1 = np.ceil(P.max(0) + 1.5).astype(int); x0 = max(x0, 0); y0 = max(y0, 0); x1 = min(x1, n); y1 = min(y1, n)
        if x1 <= x0 or y1 <= y0: continue
        X, Y = np.meshgrid(np.arange(x0, x1) + .5, np.arange(y0, y1) + .5); d = (P[1, 1] - P[2, 1]) * (P[0, 0] - P[2, 0]) + (P[2, 0] - P[1, 0]) * (P[0, 1] - P[2, 1])
        if abs(d) < 1e-9: continue
        u = ((P[1, 1] - P[2, 1]) * (X - P[2, 0]) + (P[2, 0] - P[1, 0]) * (Y - P[2, 1])) / d; v = ((P[2, 1] - P[0, 1]) * (X - P[2, 0]) + (P[0, 0] - P[2, 0]) * (Y - P[2, 1])) / d; w = 1 - u - v; e = -1.3 / max(1, abs(d) ** .5); m = (u >= e) & (v >= e) & (w >= e)
        M[y0:y1, x0:x1][m] = (u[..., None] * A[a] + v[..., None] * A[b] + w[..., None] * A[c])[m]; ok[y0:y1, x0:x1] |= m
    return M, ok
def ruido(p, f, s=0):
    """ruído suave 3D"""
    q = p * f + s * 17.3; i = np.floor(q).astype(np.int64); t = q - i; t = t * t * (3 - 2 * t); r = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1):
                h = np.sin((i[..., 0] + a) * 127.1 + (i[..., 1] + b) * 311.7 + (i[..., 2] + c) * 74.7) * 43758.5453; h -= np.floor(h)
                r = r + h * (t[..., 0] if a else 1 - t[..., 0]) * (t[..., 1] if b else 1 - t[..., 1]) * (t[..., 2] if c else 1 - t[..., 2])
    return r
def mis(a, b, t): return a + (np.asarray(b) - a) * np.clip(t, 0, 1)[..., None]
def curva(x, y, pts):
    """distância até uma linha curva: devolve (posição 0..1, distância com sinal)"""
    P = np.array(pts, float); from_ = np.linspace(0, 1, len(P)); s = np.linspace(0, 1, 60)
    from numpy.polynomial import polynomial as pl
    k = min(3, len(P) - 1); cx = np.polyfit(from_, P[:, 0], k); cy = np.polyfit(from_, P[:, 1], k); X, Y = np.polyval(cx, s), np.polyval(cy, s); dx, dy = np.gradient(X), np.gradient(Y); D = np.full(x.shape, 9.); SS = np.zeros(x.shape); DD = np.zeros(x.shape)
    for j in range(60):
        d = np.hypot(x - X[j], y - Y[j]); m = d < D; D[m] = d[m]; SS[m] = s[j]; l = np.hypot(dx[j], dy[j]); DD[m] = (((x - X[j]) * -dy[j] + (y - Y[j]) * dx[j]) / l)[m]
    return SS, DD, D
def pinta_rosto(V, saida, C, n=2048):
    _, T, F, FT, G = obj(); fs = da_cabeca(); UV = uvr(T); tris = []; N = np.zeros_like(V)
    for i in fs:
        f, t = F[i], FT[i]; nn = np.cross(V[f[1]] - V[f[0]], V[f[2]] - V[f[0]])
        for a in f: N[a] += nn
        for k in range(1, len(f) - 1): tris.append(((f[0], f[k], f[k + 1]), (t[0], t[k], t[k + 1])))
    N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
    lab = np.array(Image.open(MP + '/textures/mpfb_lips.jpg').convert('L'), np.float32) / 255; L = np.zeros(len(T)); ix = np.clip((T[:, 0] * 2048).astype(int), 0, 2047), np.clip(((1 - T[:, 1]) * 2048).astype(int), 0, 2047)
    M, ok = mapa(np.hstack([V, N]), UV, tris, n); P, Nn = M[..., :3], M[..., 3:]; x, y, z = P[..., 0], P[..., 1], P[..., 2]; ax = abs(x)
    gy, gx = np.mgrid[0:n, 0:n]; u = (gx + .5) / n * (RET[2] - RET[0]) + RET[0]; v = (n - gy - .5) / n * (RET[3] - RET[1]) + RET[1]
    from scipy.ndimage import map_coordinates, gaussian_filter, distance_transform_edt
    labio = gaussian_filter(map_coordinates(gaussian_filter(lab, 1.2), [(1 - v) * 2048 - .5, u * 2048 - .5], order=1), 5)
    e = V[grupo('helper-l-eye')].mean(0); re = np.linalg.norm(V[grupo('helper-l-eye')] - e, axis=1).max(); dx, dy, dz = ax - e[0], y - e[1], z - e[2]; olho = np.sqrt(dx ** 2 + dy ** 2 + dz ** 2) / re; frente = S(-.01, .02, z - e[2] + .03)
    r1 = ruido(P, 90); r2 = ruido(P, 260, 1); r3 = ruido(P, 1200, 2); pele = np.array(C['pele']); c = np.ones((n, n, 3), np.float32) * pele; c *= (1 + ((r1 - .5) * .05 + (r2 - .5) * .05 + (r3 - .5) * .045) * S(e[1] - .125, e[1] - .10, y))[..., None]
    nariz = V[grupo('body')]; nb = nariz[(abs(nariz[:, 0]) < .004) & (nariz[:, 1] < e[1]) & (nariz[:, 1] > e[1] - .07)]; ponta = nb[nb[:, 2].argmax()]; g = lambda a, b, d, sx, sy: np.exp(-((a - b[0]) / sx) ** 2 - ((d - b[1]) / sy) ** 2)
    rubor = np.array(C['rubor']); bochecha = g(ax, (e[0] + .016, e[1] - .030), y, .020, .014) * frente; c = mis(c, c * rubor, bochecha * C.get('corada', .8)); c = mis(c, c * rubor, .5 * np.exp(-((P - ponta) ** 2).sum(-1) / .010 ** 2)); c = mis(c, c * rubor, .55 * S(.062, .072, ax) * S(-.02, 0, .02 - abs(y - e[1] + .02)))
    c = mis(c, c * np.array([.80, .68, .64]), .55 * g(ax, (e[0] + .030, e[1] - .046), y, .022, .012) * frente * C.get('contorno', 1))   # contorno embaixo da maçã
    c = mis(c, np.minimum(1, c * 1.16 + .02), .55 * (g(ax, (e[0] + .020, e[1] - .020), y, .014, .006) + np.exp(-(x / .0045) ** 2) * S(ponta[1] - .004, ponta[1] + .004, y) * S(e[1] + .012, e[1] - .002, y)) * frente)   # luz na maçã e no dorso do nariz
    sombra = np.array(C['sombra']); up = S(-.15, .35, dy / re); c = mis(c, c * sombra, .75 * S(1.95, 1.02, olho) * (.35 + .65 * up) * frente)
    linha = S(1.16, 1.03, olho); c = mis(c, np.array(C['delineado']), linha * (.25 + .75 * up) * C.get('forca_del', .95) * frente)
    gat = C.get('gatinho', 0)
    if gat: ss, dd, D = curva(ax, y, [(e[0] + re * .86, e[1] + re * .10), (e[0] + re * 1.12, e[1] + re * .26), (e[0] + re * 1.40, e[1] + re * .50)]); c = mis(c, np.array(C['delineado']), S(.0013, .0004, D - .0011 * (1 - ss)) * gat * frente)
    b = C['sobr']; ss, dd, D = curva(ax, y, [(e[0] + p[0] * re, e[1] + p[1] * re) for p in b['pts']]); ss = np.clip(ss + 0, 0, 1); larg = b['larg'] * re * (1 - .78 * S(.45, 1, ss)) * (.75 + .25 * S(0, .15, ss)); fio = ruido(np.stack([ss * 30 + dd / re * 9, dd / re * 1.1, x * 0 + (x > 0)], -1), 1); al = S(1.05, .62, abs(dd) / larg) * S(-.001, .002, .004 - (D - abs(dd))) * (.82 + .3 * fio) * (.55 + .45 * S(0, .22, ss)); c = mis(c, np.array(b['cor']), np.clip(al, 0, 1) * .95 * frente)
    cor = np.array(C['labio']); ly = y - ponta[1]; lm = labio > .5; boca = y[lm & ok]; my = np.median(boca) if len(boca) else 0; cl = cor * (1 + (ruido(np.stack([x * 900, y * 110, z * 0], -1), 1, 4) - .5)[..., None] * .14); cl = mis(cl, np.minimum(1, cl * 1.28 + .03), np.exp(-((y - (my - .0045)) / .0028) ** 2 - (x / .011) ** 2) * .8); cl = mis(cl, cl * .55, np.exp(-((y - my) / .0012) ** 2) * .5); c = mis(c, cl, S(.25, .75, labio) * C.get('forca_labio', .95)); c = mis(c, c * .78, S(.08, .4, labio) * S(.85, .5, labio) * .35)
    if C.get('barba'): q = C['barba']; zona = S(ponta[1] - .004, ponta[1] - .016, y) * S(-.055, -.02, z - e[2] + .0) * S(.45, .1, labio) * S(.2, -.5, -Nn[..., 2] * 0 + 0 * y); zona *= S(-.12, -.085, y - e[1]); bx = S(.5, .62, ruido(P, 1500, 7)) * .5 + .5; c = mis(c, np.array(q['cor']), zona * bx * q['forca'])
    if C.get('cavanhaque'):
        q = C['cavanhaque']; lo = my - .0165; ql = ponta[1]; cm_ = my + .0150 - .30 * np.maximum(0, ax - .009); big = np.exp(-((y - cm_) / (.0036 * S(.034, .006, ax) + .0009)) ** 2) * S(.031, .020, ax) * (.45 + .55 * S(.0005, .004, ax)) * 1.25; queixo = S(.0205, .013, ax + .9 * np.maximum(0, y - lo + .006) + .25 * np.maximum(0, lo - .018 - y)) * S(lo + .003, lo - .007, y) * S(e[1] - .135, e[1] - .120, y); mosca = S(.006, .0035, ax) * S(my - .008, my - .0105, y) * S(lo - .008, lo, y); liga = np.exp(-((ax - .0255 - .10 * np.maximum(0, my - y)) / .0022) ** 2) * S(my + .004, my - .006, y) * S(my - .034, my - .020, y) * .30
        al = np.clip(np.maximum.reduce([big, queixo, mosca, liga]), 0, 1) * S(.5, .15, labio) * S(-.055, -.02, z - e[2]); pe_ = .80 + .20 * S(.35, .6, ruido(np.stack([x * 1500, y * 420, z * 700], -1), 1, 5)); c = mis(c, np.array(q['cor']), al * pe_ * q['forca'])
    if C.get('sardas'): h = ruido(P, 700, 9); c = mis(c, c * np.array([.72, .55, .45]), S(.80, .88, h) * np.maximum(bochecha, .7 * g(ax, (0, e[1] - .022), y, .018, .012)) * C['sardas'])
    if C.get('couro') is not None: c = mis(c, np.array(C['couro']), S(.0, .012, (z * -1 + e[2] - .004) * .30 + (y - e[1] - .048)) * .92)
    bom = distance_transform_edt(~ok, return_distances=False, return_indices=True); c = c[bom[0], bom[1]]; ru = np.full((n, n), C.get('rug', .47), np.float32); ru += (r2 - .5) * .10; ru = np.where(labio > .4, .30, ru); ru = .47 + (ru - .47) * S(ponta[1] - .075, ponta[1] - .055, y); ru = ru[bom[0], bom[1]]
    por = r3 * .5 + ruido(P, 2600, 3) * .5; por += .9 * np.where(labio > .5, ruido(np.stack([x * 900, y * 110, z * 0], -1), 1, 4), 0); por *= S(ponta[1] - .075, ponta[1] - .055, y); por = por[bom[0], bom[1]]; hx = np.gradient(por, axis=1); hy = np.gradient(por, axis=0); nn = np.stack([-hx * 1.6, hy * 1.6, np.ones_like(hx)], -1); nn /= np.linalg.norm(nn, axis=-1, keepdims=True)
    sv = lambda a, s: Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).save(saida + s); srgb = lambda a: np.where(a < .0031308, a * 12.92, 1.055 * np.maximum(a, 1e-9) ** (1 / 2.4) - .055); sv(srgb(c), '_cor.png'); sv(ru, '_rug.png'); sv(nn * .5 + .5, '_n.png')
def pinta_olho(saida, iris, n=768, r=.47, pup=.38):
    y, x = np.mgrid[0:n, 0:n]; x = (x + .5) / n * 2 - 1; y = 1 - (y + .5) / n * 2; d = np.hypot(x, y); a = np.arctan2(y, x); iris = np.array(iris); c = np.ones((n, n, 3)) * [.80, .775, .76]; c = mis(c, c * [1, .74, .70], S(.62, 1, d) * .6); P = np.stack([np.cos(a) * 9, np.sin(a) * 9, d * 2.2], -1); f = ruido(P, 2.6) * .6 + ruido(P, 5.5, 1) * .4; q = d / r; i = np.ones((n, n, 3)) * iris * (.55 + .95 * f)[..., None]; i = mis(i, i * 1.9 + .02, np.exp(-((q - .62) / .20) ** 2) * (.5 + .5 * np.clip(-y / r + .4, 0, 1))); i = mis(i, iris * .12, S(.78, .99, q)); i = mis(i, i * .45, S(-.1, .75, y / r)); i = mis(i, np.array([.006, .005, .005]), S(pup + .03, pup - .03, q)); c = mis(c, i, S(1.03, .96, q)); c = mis(c, c * .45, S(.15, .85, y) * .8)
    i = lambda X, Y, R: S(R, R * .7, np.hypot(x - X, y - Y)); c = mis(c, np.array([1, 1, 1.]), i(-.17, .20, .105)); c = mis(c, np.array([.75, .85, 1.]), i(.17, -.19, .05) * .55)
    Image.fromarray((np.clip(np.where(c < .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - .055), 0, 1) * 255).astype(np.uint8)).save(saida)
