#!/usr/bin/env python3
"""Personagem principal detalhado: pele com poro e brilho, cabelo feito fio a fio em mechas, camisa e bermuda estampadas, óculos, relógio e corrente.
Corpo e roupas de base: MakeHuman (CC0). Estampas, cabelo e acessórios: feitos aqui.
uso: heroi_praia.py <pasta dos dados> <esqueleto.json> <pasta de saída> <roupas.json>   -> praia.glb (cru) + texturas em webp
"""
import sys, json, io, numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import gaussian_filter as gf
from scipy.spatial import cKDTree
import boneco as B, pecas as P
R = np.random.default_rng(2024); un = lambda a: a / np.maximum(1e-9, np.linalg.norm(a, axis=-1, keepdims=True)); S = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
TEX = {}  # nome -> (cor, relevo, brilho[rugosidade])

def ruido(n, s): a = gf(R.standard_normal((n, n)), s, mode='wrap'); return (a - a.mean()) / a.std()
def relevo(h, f): dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * f; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * f; l = np.sqrt(dx * dx + dy * dy + 1); return np.dstack([-dx / l, dy / l, 1 / l])
def soma(a, b): n = np.dstack([a[..., 0] + b[..., 0], a[..., 1] + b[..., 1], a[..., 2] * b[..., 2]]); return n / np.linalg.norm(n, axis=2, keepdims=True)
img = lambda n: Image.fromarray(((n * .5 + .5) * 255).astype('uint8'))

# ---------- estampas ----------
def folhagem(n, fundo, cores, q, esc):  # folhas de costela e flores, espalhadas sem emenda
    SS = 2; im = Image.new('RGB', (n * SS, n * SS), fundo); d = ImageDraw.Draw(im); N = n * SS
    def poli(p, c):
        for ox in (-N, 0, N):
            for oy in (-N, 0, N):
                z = p + [ox, oy]
                if (z.max(0) > 0).all() and (z.min(0) < N).all(): d.polygon([tuple(v) for v in z], fill=c)
    for i in range(q):
        c, a = R.random(2) * N, R.random() * 6.28; ca, sa = np.cos(a), np.sin(a); M = np.array([[ca, sa], [-sa, ca]]); L = esc * SS * R.uniform(.75, 1.25); cor = cores[R.integers(len(cores))]
        if i % 7 == 3:  # flor de cinco pétalas
            for k in range(5): t = k * 1.2566; e = np.linspace(0, 6.283, 22); p = np.stack([.30 + .26 * np.cos(e), .17 * np.sin(e) * (1 + .25 * np.cos(e))], 1) * L; m = np.array([[np.cos(t), np.sin(t)], [-np.sin(t), np.cos(t)]]); poli(p @ m @ M + c, cores[-1])
            e = np.linspace(0, 6.283, 14); poli(np.stack([np.cos(e), np.sin(e)], 1) * L * .085 + c, cores[0])
        else:  # folha de palmeira: talo com lâminas
            for k in range(-9, 10):
                u = abs(k) / 9; s = np.sign(k) or 1; x0 = (.95 - u * .9) * L; w = .035 * L; l = L * .42 * np.sin(np.pi * (1 - u * .82)) + .05 * L; p = np.array([[x0 - w, 0], [x0 + w, 0], [x0 + l * .72, s * l * .80], [x0 + l * .60, s * l * .84]]); poli(p @ M + c, cor)
            poli(np.array([[-.12 * L, -.012 * L], [1.0 * L, -.004 * L], [1.0 * L, .004 * L], [-.12 * L, .012 * L]]) @ M + c, cor)
    return np.asarray(im.resize((n, n), Image.LANCZOS)).astype(float)
def trama(n, p): y, x = np.mgrid[0:n, 0:n]; return np.sin(x * 2 * np.pi / p) * np.sin(y * 2 * np.pi / p)

def trata(q, im):
    n = 2048; a = np.asarray(im.convert('RGB').resize((n, n), Image.LANCZOS)).astype(float)
    if q['nome'] == 'camisa':
        e = folhagem(n, (24, 47, 56), [(188, 158, 98), (52, 98, 94), (206, 194, 168), (176, 98, 78)], 1150, 104); t = trama(n, 5); mv = ruido(n, 40); c = e * (.93 + .015 * t + .035 * mv)[..., None]; TEX['camisa'] = [None, img(soma(relevo(t, .07), relevo(gf(ruido(n, 9), 3), 1.6))), .74 + .05 * mv]; return Image.fromarray(np.uint8(np.clip(c, 0, 255)))
    if q['nome'] == 'bermuda':
        lum = a.mean(2); lum = gf(lum, 1) - gf(lum, 60); e = folhagem(n, (226, 214, 190), [(196, 172, 138), (120, 134, 128), (206, 190, 160), (158, 104, 84)], 900, 74); t = trama(n, 5); TEX['bermuda'] = [None, img(soma(relevo(t, .06), relevo(gf(lum / 30, 2), 2.2))), .80 + .04 * ruido(n, 30)]; return Image.fromarray(np.uint8(np.clip(e * (1 + np.clip(lum, -45, 30) / 330 + .03 * t)[..., None], 0, 255)))
    if q['nome'] == 'tenis':
        l = a.mean(2); l = np.where(l < 40, l * 1.1 + 70, l); c = np.clip(118 + l * .62, 0, 246)[..., None] * [1, .985, .955]; TEX['tenis'] = [None, img(relevo(gf(l / 60, 1.5), 1.6)), .55 + .06 * ruido(n, 20) - .1 * S(l, 120, 200)]; return Image.fromarray(np.uint8(np.clip(c, 0, 255)))
    return im
P.trata = trata

pele0 = P.pele_img
def pele_img(r, v, T, U, uv):
    a = pele0(r, v, T, U, uv); n = 2048; l = a.mean(2); fino = l - gf(l, 3); medio = gf(l, 2) - gf(l, 14)
    # sol na pele, sardas leves e veias quase nada; o vermelho da foto sai um pouco
    y = np.arange(n)[:, None] / n; x = np.arange(n)[None] / n; corpo_ = 1 - S(x + 0 * y, .60, .64) * (1 - S(y + 0 * x, .80, .84)); b_ = np.dstack([gf(a[..., k], 45) for k in range(3)]); a = a * (1 + ((b_[300:900, 300:1100].mean((0, 1)) / b_) - 1) * .72 * corpo_[..., None])  # pernas e tronco no mesmo tom
    m = a.mean(axis=2, keepdims=True); a = m + (a - m) * .93; a *= [.90, .845, .80]; sard = S(ruido(n, 2.2), 2.1, 3.0) * S(ruido(n, 60), -.6, 1); a = a * (1 - .13 * sard[..., None] * [.6, 1, 1.15]); a *= (1 + .035 * ruido(n, 30))[..., None] * [1, .99, .97]
    fora = 1 - S(gf(np.abs(fino), 9), 3.0, 6.0); fino = fino * fora; medio = np.clip(medio * fora, -9, 9); poro = -S(ruido(n, 1.15), .9, 2.2) * .8 + ruido(n, .9) * .18; linhas = ruido(n, 3) * .12; TEX['corpo'] = [None, img(soma(relevo(fino / 16, .55), soma(relevo(medio / 14, .30), relevo(gf(poro, .5) + linhas, .13)))), np.clip(.50 + .05 * ruido(n, 18) - .03 * poro - .10 * S(gf(a[..., 0] - a[..., 1], 6), 62, 95), .3, .75)]
    return np.clip(a, 0, 255)
P.pele_img = pele_img

# ---------- cabelo ----------
def tex_cabelo(n=1024, col=8):  # oito mechas: fios que se abrem para a ponta; cor clareia do pé para a ponta
    A = np.zeros((n, n)); L = np.zeros((n, n)); w = n // col; y = np.arange(n) / n
    for c in range(col):
        den = 58 if c < 5 else 24
        for i in range(den):
            x0 = R.normal(.5, .17); aber = R.normal(0, .13); f = R.uniform(.5, 2.2); o = R.random() * 6.28; amp = R.uniform(.01, .05); fim = R.uniform(.62, 1.0); ini = R.uniform(.0, .10) if R.random() < .85 else R.uniform(0, .3); x = c * w + w * np.clip(x0 + aber * y ** 1.4 + amp * np.sin(y * 6.28 * f + o) * y, .03, .97); tom = R.uniform(.55, 1.2); lar = R.uniform(.6, 1.15)
            for d in range(-2, 3):
                xi = np.clip(np.round(x + d).astype(int), c * w, c * w + w - 1); k = np.exp(-((xi - x) / lar) ** 2) * (y < fim) * S(y, ini - .02, ini + .05) * (1 - S(y, fim - .12, fim) * .7); r = np.arange(n); g = k > A[r, xi]; L[r[g], xi[g]] = tom; A[r, xi] = np.maximum(A[r, xi], k)
    g = S(y, .0, .75)[:, None]; cor = (np.array([[[58, 41, 29]]]) * (1 - g[..., None]) + np.array([[[146, 112, 76]]]) * g[..., None]) * np.where(L > 0, L, .8)[..., None] * (.55 + .45 * S(y, 0, .16))[:, None, None]
    return Image.merge('RGBA', [*Image.fromarray(np.uint8(np.clip(cor, 0, 255))).split(), Image.fromarray(np.uint8(np.clip(A * 1.25, 0, 1) * 255))])

def cabelo(p, n, T, uv, U, capa, quantas=4400, seg=7):
    al = (255 - np.asarray(capa)[..., 3].astype(float)) / 135; H = al.shape[0]; tri = p[T]; q = uv[U]; ce = q.mean(1); f = al[np.clip(((1 - ce[:, 1]) * H).astype(int), 0, H - 1), np.clip((ce[:, 0] * H).astype(int), 0, H - 1)]
    cab = np.where(f > .2)[0]; ar = np.linalg.norm(np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]), axis=1); pr = ar[cab] * f[cab]; e = R.choice(cab, quantas, p=pr / pr.sum()); b = R.random((quantas, 2)); s = np.sqrt(b[:, 0]); b = np.stack([1 - s, s * (1 - b[:, 1]), s * b[:, 1]], 1); x = np.einsum('ij,ijk->ik', b, tri[e]); nr = un(np.einsum('ij,ijk->ik', b, n[T[e]]))
    topo = p[:, 1].max(); C = np.array([0, topo - 1.05, np.median(tri[cab].reshape(-1, 3)[:, 2])]); fr = x[:, 2] - C[2]; alt = S(x[:, 1], C[1] - .5, C[1] + .75); tras = S(-fr, -.1, .75); lado = S(np.abs(x[:, 0]), .35, .75) * (1 - alt)
    # corpo da cabeça para o fio não entrar nela
    pt = np.concatenate([p[T].mean(1), p[np.unique(T)]]); pn = np.concatenate([un(n[T].sum(1)), n[np.unique(T)]]); perto = pt[:, 1] > topo - 4.2; K = cKDTree(pt[perto]); pn = pn[perto]; pt = pt[perto]
    comp = (.36 + .52 * alt) * (1 - .3 * lado) + .42 * tras * (1 - alt * .75); comp *= R.uniform(.72, 1.15, quantas); g = cKDTree(x); cent = x[R.choice(quantas, 230, replace=False)]; mecha = cKDTree(cent).query(x)[1]; fase = R.random(230) * 6.28; fr_ = R.uniform(.75, 1.35, 230); ampl = R.uniform(.55, 1.25, 230); giro = np.where(R.random(230) < .5, -1, 1); desv = R.normal(0, .10, (230, 3))
    pente = un(np.stack([np.tanh((x[:, 0] + .30) * 3) * (.20 + .25 * lado), .10 + .15 * alt - .55 * tras - .25 * lado, -np.ones(quantas)], 1) + desv[mecha]); d = un(nr * (.20 + .22 * alt)[:, None] + pente * 1.1 + R.normal(0, .05, (quantas, 3))); pos = [x - nr * .02]; dire = [d]; passo = comp / seg; cam = R.uniform(.02, .13, quantas) + .05 * alt
    for i in range(1, seg + 1):
        t = i / seg; w = (fase[mecha] + giro[mecha] * t * 6.28 * fr_[mecha] * (comp / 1.05))[:, None]; a1 = un(np.cross(d, nr)); a2 = np.cross(a1, d); c = (np.cos(w) * a1 + np.sin(w) * a2) * (.26 * ampl[mecha] * S(t, .2, .8))[:, None]
        d = un(d * .62 + pente * (.40 * (1 - t * .5)) + np.array([0, -1, 0]) * (.16 + .62 * t * (.45 + tras))[:, None] + c); y = pos[-1] + d * passo[:, None]; ds, k = K.query(y, 3); m = pt[k].mean(1); nn = un(pn[k].sum(1)); h = np.einsum('ij,ij->i', y - m, nn); falta = np.maximum(0, (cam * S(np.full(quantas, t), 0, .3) + .015) - h); y = y + nn * falta[:, None]; d = un(y - pos[-1]); pos.append(y); dire.append(d)
    # tira as quinas do fio
    for _ in range(3):
        q = [a.copy() for a in pos]
        for i in range(1, seg): pos[i] = q[i] * .5 + (q[i - 1] + q[i + 1]) * .25
    dire = [un(pos[min(i + 1, seg)] - pos[max(i - 1, 0)]) for i in range(seg + 1)]
    X, N, V, F = [], [], [], []; larg = R.uniform(.055, .11, quantas); col = R.integers(0, 8, quantas); vira = R.normal(0, .5, quantas)
    for i in range(seg + 1):
        t = i / seg; y = pos[i]; dr = dire[i]; fora = un(y - C - [0, -.2, 0]); s_ = un(np.cross(dr, fora)); s_ = un(s_ + fora * (np.sin(vira) * .55)[:, None]); w = (larg * (1 - .45 * t))[:, None] / 2; nm = un(fora * .75 + np.cross(s_, dr) * .5)
        for lado_ in (-1, 1): X.append(y + s_ * w * lado_); N.append(un(nm + s_ * lado_ * .35)); V.append(np.stack([(col + .5 + lado_ * .47) / 8, 1 - np.full(quantas, t * .985 + .005)], 1))
    ix = np.arange(quantas)
    for i in range(seg): a, b_, c, e_ = (ix + quantas * (2 * i + k) for k in range(4)); F += [np.stack([a, b_, c], 1), np.stack([b_, e_, c], 1)]
    return np.concatenate(X), np.concatenate(N), np.concatenate(V), np.concatenate(F)

# ---------- acessórios ----------
def tubo(C, r, n=8, fecha=True):  # tubo de seção redonda (ou achatada) ao longo de uma linha
    C = np.array(C, float); m = len(C); d = un(np.roll(C, -1, 0) - np.roll(C, 1, 0)) if fecha else un(np.gradient(C, axis=0)); up = np.array([0, 1, .013]); a = un(np.cross(d, up)); b = np.cross(a, d); t = np.arange(n) / n * 6.28319; r = np.broadcast_to(np.array(r, float), (2,)); N = np.cos(t)[None, :, None] * a[:, None] + np.sin(t)[None, :, None] * b[:, None]; X = C[:, None] + np.cos(t)[None, :, None] * a[:, None] * r[0] + np.sin(t)[None, :, None] * b[:, None] * r[1]; F = []
    for i in range(m if fecha else m - 1):
        for j in range(n): p, q, s, u = i * n + j, i * n + (j + 1) % n, (i + 1) % m * n + j, (i + 1) % m * n + (j + 1) % n; F += [(p, s, q), (q, s, u)]
    return X.reshape(-1, 3), un(N.reshape(-1, 3)), np.array(F)
def junta(L):
    X, N, F, o = [], [], [], 0
    for x, n, f in L: X.append(x); N.append(n); F.append(f + o); o += len(x)
    return np.concatenate(X), np.concatenate(N), np.concatenate(F)

def dobra(X, N, UV, W, T, U):  # cada triângulo vira quatro; o ponto do meio sai para a curva da superfície (Phong)
    a = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); ch = np.sort(a, 1); un_, inv = np.unique(ch, axis=0, return_inverse=True); inv = inv.ravel(); i, j = un_[:, 0], un_[:, 1]; n = len(X); m = (X[i] + X[j]) / 2; pr = lambda k: m - ((m - X[k]) * N[k]).sum(1, keepdims=True) * N[k]; m = m * .45 + (pr(i) + pr(j)) / 2 * .55
    b = np.concatenate([U[:, [0, 1]], U[:, [1, 2]], U[:, [2, 0]]]); cu = np.sort(b, 1); uu, iu = np.unique(cu, axis=0, return_inverse=True); iu = iu.ravel(); nu = len(UV); k = len(T); f = lambda T, v, n: np.concatenate([np.stack([T[:, 0], n + v[:k], n + v[2 * k:]], 1), np.stack([T[:, 1], n + v[k:2 * k], n + v[:k]], 1), np.stack([T[:, 2], n + v[2 * k:], n + v[k:2 * k]], 1), np.stack([n + v[:k], n + v[k:2 * k], n + v[2 * k:]], 1)])
    return np.concatenate([X, m]), un(np.concatenate([N, un(N[i] + N[j])])), np.concatenate([UV, (UV[uu[:, 0]] + UV[uu[:, 1]]) / 2]), np.concatenate([W, (W[i] + W[j]) / 2]), f(T, inv, n), f(U, iu, nu)

grava0 = P.gravar
def gravar(arq, E, J, ordem, lista, bits, para, leva, clipes):
    if not any(s[0]['nome'] == 'corpo' for s, _ in lista): return
    por = {s[0]['nome']: (s, p) for s, p in lista}; s, (p, n) = por['corpo']; T, U, uv = s[3], s[4], s[5]; W = s[10]; n = un(n); capa = s[7]; TEX['corpo'][0] = capa
    esc = leva(np.array([1., 0, 0]))[0] - leva(np.zeros(3))[0]; volta = lambda x: (x - leva(np.zeros(3))) / esc
    def poe(nome, X, N, V, F, w, tipo='extra', ref=None): lista.append((({'nome': nome, 'tipo': tipo, 'tam': 64, 'tri': len(F)}, X, N, F, F, V, None, Image.new('RGB', (64, 64), (200, 200, 200)), None, {}, w), (X, N)))
    topo = np.argmax(p[:13380, 1]); wC = lambda k: np.repeat(W[topo:topo + 1], k, 0); X, N, V, F = cabelo(p, n, T, uv, U, capa); poe('cabelo', X, N, V, F, wC(len(X))); TEX['cabelo'] = [tex_cabelo(), None, None]
    # óculos aviador: aro fino, lente escura curva, ponte e hastes até a orelha
    o = por['olho'][1][0]; eL, eR = o[o[:, 0] > 0].mean(0), o[o[:, 0] < 0].mean(0); zf = o[:, 2].max(); rosto = p[:13380]; nariz = rosto[(np.abs(rosto[:, 0]) < .06) & (np.abs(rosto[:, 1] - eL[1]) < .08)][:, 2].max(); orelha = rosto[(np.abs(rosto[:, 1] - eL[1]) < .25) & (np.abs(rosto[:, 0]) > np.abs(rosto[np.abs(rosto[:, 1] - eL[1]) < .25][:, 0]).max() * .93)]; xo, zo = np.abs(orelha[:, 0]).max() - .10, orelha[:, 2].mean() + .12
    aro, lente = [], []
    for c, sg in ((eL, 1), (eR, -1)):
        a = np.linspace(0, 6.28319, 40, endpoint=False); rx, ry = .262, .212; xx = rx * np.cos(a) * (1 + .10 * np.sin(a)); yy = ry * np.sin(a) * (1 + .12 * (np.sin(a) < 0)) ; cx = c[0] * 1.04; z = lambda x: max(zf, nariz) + .10 - .24 * ((np.abs(x)) / .75) ** 2; L = np.stack([cx + sg * xx, c[1] - .03 + yy, z(cx + sg * xx)], 1); aro.append(tubo(L, .011, 6)); m = np.array([[cx, c[1] - .03, z(cx) + .02]]); X2 = np.concatenate([m, m + (L - m) * .55 + [0, 0, .008], L]); k = 40; i = np.arange(k); j = (i + 1) % k; F2 = np.concatenate([np.stack([i * 0, 1 + i, 1 + j], 1), np.stack([1 + i, 1 + k + i, 1 + j], 1), np.stack([1 + j, 1 + k + i, 1 + k + j], 1)]); F2 = F2 if sg > 0 else F2[:, ::-1]; lente.append((X2, un((X2 - m) * [.6, .35, 0] + [0, 0, 1]), F2))
        q = np.array([[sg * (abs(cx) + rx * .97), c[1] + .02, z(cx + sg * rx)], [sg * (xo + .05), c[1] + .02, z(cx + sg * rx) - .25], [sg * (xo + .08), c[1] + .01, zo + .25], [sg * (xo + .06), c[1] - .03, zo - .05], [sg * (xo + .03), c[1] - .28, zo - .28]]); aro.append(tubo(q, (.009, .015), 6, False))
    a = np.linspace(-1, 1, 7); aro.append(tubo(np.stack([a * (eL[0] * 1.04 - .25), eL[1] + .02 + .05 * (1 - a * a), np.full(7, max(zf, nariz) + .10)], 1), .010, 6, False)); X, N, F = junta(aro); poe('oculos', X, N, X[:, :2] * 0 + .5, F, wC(len(X))); X, N, F = junta(lente); poe('lente', X, N, X[:, :2] * 0 + .5, F, wC(len(X)))
    # relógio no pulso esquerdo: caixa, mostrador, pulseira de elos
    pu, co = volta(J['Wrist.L']), volta(J['LowerArm.L']); ex = un(pu - co); c = pu - ex * .32; d = (p[:13380] - c); m = np.abs(d @ ex) < .10; pt = d[m]; pt = pt[np.linalg.norm(pt, axis=1) < 1]; pt = pt - (pt @ ex)[:, None] * ex; up = un(np.array([0, 1., 0]) - ex * ex[1]); la = np.cross(ex, up); ry, rz = np.abs(pt @ up).max() + .025, np.abs(pt @ la).max() + .025; t = np.arange(44) / 44 * 6.28319; w1 = W[:13380][m][np.argmin(np.linalg.norm(d[m], axis=1))][None]; L = c + (pt.max(0) + pt.min(0)) / 2 + np.cos(t)[:, None] * up * ry + np.sin(t)[:, None] * la * rz
    def pulseira(): 
        X, N, F = [], [], []; k = 44
        for j, (e, g) in enumerate(((-.085, .0), (-.085, .035), (.085, .035), (.085, .0))): X.append(L + ex * e + un(L - L.mean(0)) * g); N.append(un(L - L.mean(0)) + ex * np.sign(e) * .4)
        for j in range(3):
            for i in range(k): p_, q_, s_, u_ = j * k + i, j * k + (i + 1) % k, (j + 1) * k + i, (j + 1) * k + (i + 1) % k; F += [(p_, q_, s_), (q_, u_, s_)]
        return np.concatenate(X), un(np.concatenate(N)), np.array(F)
    def disco(c, r, h0, h1, k=28): a = np.arange(k) / k * 6.28319; an = np.cos(a)[:, None] * ex + np.sin(a)[:, None] * la; X = np.concatenate([c + an * r + up * h0, c + an * r + up * h1, c + an * r * .86 + up * (h1 + .012), [c + up * (h1 + .012)]]); N = un(np.concatenate([an, an + up, up + an * .1, [up]])); i = np.arange(k); j = (i + 1) % k; return X, N, np.concatenate([np.stack([i, i + k, j], 1), np.stack([j, i + k, j + k], 1), np.stack([i + k, i + 2 * k, j + k], 1), np.stack([j + k, i + 2 * k, j + 2 * k], 1), np.stack([i + 2 * k, i * 0 + 3 * k, j + 2 * k], 1)])
    cc = L.mean(0) + up * ry; X, N, F = junta([pulseira(), disco(cc, .205, -.03, .075)]); poe('relogio', X, N, X[:, :2] * 0 + .5, F, np.repeat(w1, len(X), 0)); X, N, F = disco(cc + up * .0135, .172, .05, .078); V = np.stack([.5 + (X - cc) @ ex / .36, .5 + (X - cc) @ la / .36], 1); poe('mostrador', X, N, V, F, np.repeat(w1, len(X), 0))
    im = Image.new('RGB', (512, 512), (14, 22, 30)); dw = ImageDraw.Draw(im)
    for i in range(60): a = i * .10472; r0 = 196 if i % 5 else 168; dw.line([(256 + r0 * np.cos(a), 256 + r0 * np.sin(a)), (256 + 216 * np.cos(a), 256 + 216 * np.sin(a))], fill=(226, 226, 218), width=3 if i % 5 else 11)
    for a, r, w in ((-2.6, 118, 15), (-.52, 172, 10)): dw.line([(256, 256), (256 + r * np.cos(a), 256 + r * np.sin(a))], fill=(236, 234, 224), width=w)
    dw.line([(256, 256), (256 + 178 * np.cos(1.9), 256 + 178 * np.sin(1.9))], fill=(226, 104, 60), width=4); TEX['mostrador'] = [im, None, None]
    maos = [i for i, k in enumerate(para) if ordem[k].split('.')[0] in ('LowerArm', 'Wrist') or ordem[k][:-3] in ('Thumb', 'Index', 'Middle', 'Ring', 'Pinky')]; ANTEB = lambda W: W[:, maos].sum(1)
    cinza = Image.new('RGB', (64, 64), (200, 200, 200))
    for i, (s, (X, N)) in enumerate(lista):  # as texturas saem à parte; aqui fica só a malha
        q = dict(s[0]); q['parte'] = q['tipo']; q['tipo'] = 'corpo' if q['nome'] == 'corpo' else 'extra'; q['tam'] = 64
        if q['nome'] not in TEX: TEX[q['nome']] = [None] * 3
        if s[7].size[0] > 64 and TEX[q['nome']][0] is None: TEX[q['nome']][0] = s[7]
        T, U, uv, W = s[3], s[4], s[5], s[10]; N = un(N)
        if q['nome'] == 'camisa': f = ANTEB(W)[T].max(1) < .5; T, U = T[f], U[f]
        for _ in range({'camisa': 1, 'bermuda': 2, 'tenis': 1}.get(q['nome'], 0)): X, N, uv, W, T, U = dobra(X, N, uv, W, T, U)
        lista[i] = ((q, X, N, T, U, uv, None, cinza, None, {}, W), (X, N))
    grava0(arq, E, J, ordem, lista, bits, para, leva, None)
P.gravar = gravar

if __name__ == '__main__':
    dados, esq, sai, rec = sys.argv[1:5]; r = json.load(open(rec)); f = r['corpo']['formas']; f.update({'cheek/l-cheek-volume-decr': 0, 'cheek/r-cheek-volume-decr': 0, 'cheek/l-cheek-volume-incr': .18, 'cheek/r-cheek-volume-incr': .18, 'cheek/l-cheek-bones-incr': .22, 'cheek/r-cheek-bones-incr': .22, 'head/head-oval': .55}); r['corpo'].update(barba=.30, tri=26000, tomPele=[1, 1, 1], pele={'young_caucasian_male': .55, 'young_caucasian_male2': .45}, olhos='brownlight', nasce='culturalibre_hair_02')
    r['pecas'] = [{'nome': 'camisa', 'tipo': 'camisa', 'de': 'male_casualsuit03', 'regata': 1.55, 'tri': 20000, 'base': 1, 'tam': 2048, 'folga': .075}, {'nome': 'bermuda', 'tipo': 'calca', 'de': 'male_casualsuit06', 'corta': .75, 'tri': 20000, 'base': 1, 'tam': 2048, 'folga': .045}, {'nome': 'tenis', 'tipo': 'sapato', 'de': 'shoes05', 'tri': 20000, 'base': 1, 'tam': 1024}]; t = sai + '/r.json'; json.dump(r, open(t, 'w')); P.main(dados, esq, sai + '/praia.glb', sai + '/nada.glb', t)
    for k, (c, n, b) in TEX.items():
        for x, su in ((c, ''), (n, '_relevo'), (b, '_brilho')):
            if x is None: continue
            if su == '_brilho': u = np.uint8(np.clip(x, 0, 1) * 255); x = Image.fromarray(np.dstack([u * 0 + 255, u, u * 0]))
            print(k + su, x.size, x.mode); x.save(f'{sai}/{k}{su}.png')
