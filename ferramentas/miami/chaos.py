# Texturas novas do chão: asfalto com a brita aparecendo, calçada de concreto em placas e o mapa de desgaste da rua. Tudo se repete sem emenda.
import sys, numpy as np; from PIL import Image; from scipy.spatial import cKDTree; from scipy import ndimage as nd
qual, sai = sys.argv[1], sys.argv[2]; R = np.random.default_rng({'asfalto': 5, 'placas': 9, 'gasto': 3}[qual]); S = np.clip
def ruido(n, f, a=1.0, b=1.0): # ruído que se repete, f ondas por lado
    k = np.fft.fftfreq(n) * n; X, Y = np.meshgrid(k, k); d = np.hypot(X * a, Y * b); m = np.exp(-((d - f) / (f * .45)) ** 2); z = np.fft.ifft2(np.fft.fft2(R.standard_normal((n, n))) * m).real; return z / z.std()
def sm(a, b, x): t = S((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def pedras(n, q, k=2): # células: distância às duas pedras mais próximas e o número da pedra
    l = int(np.sqrt(q)); g = (np.stack(np.meshgrid(np.arange(l), np.arange(l)), -1).reshape(-1, 2) + R.random((l * l, 2)) * .95) / l * n; c = np.concatenate([g + [dx, dy] for dx in (-n, 0, n) for dy in (-n, 0, n)]); i = np.tile(np.arange(l * l), 9); ok = ((c > -n * .06) & (c < n * 1.06)).all(1); c, i = c[ok], i[ok]; Y, X = np.mgrid[0:n, 0:n]; d, j = cKDTree(c).query(np.stack([X.ravel(), Y.ravel()], 1), k=k, workers=4); return d[:, 0].reshape(n, n), d[:, 1].reshape(n, n), i[j[:, 0]].reshape(n, n), l * l, l
def normal(h, f): dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * f; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * f; l = np.sqrt(dx * dx + dy * dy + 1); return np.stack([-dx / l, dy / l, 1 / l], -1) * .5 + .5
def grava(n, a, q=90): Image.fromarray((S(a, 0, 1) * 255 + .5).astype(np.uint8)).save(f'{sai}/{n}.webp', quality=q, method=4)
srgb = lambda x: np.where(x < .0031, x * 12.92, 1.055 * np.maximum(x, 1e-6) ** (1 / 2.4) - .055)
if qual == 'asfalto': # 3 m de lado: brita de 8 a 20 mm presa no piche, com areia entre elas
    n = 2048; h = np.zeros((n, n)); al = np.full((n, n), .050) + .010 * ruido(n, 300); ro = np.full((n, n), .80)
    for q, alt, lim in ((52000, .6, .62), (17000, 1., .55)):
        a, b, i, m, l = pedras(n, q); raio = n / l * .5; some = R.random(m) < lim; cor = S(R.normal(.215, .085, m), .07, .52); tam = R.uniform(.62, 1.02, m); dentro = sm(0, .30, (b - a) / raio * .9 - .12) * sm(1.0, .72, a / raio / tam[i]) * some[i]; f = alt * R.uniform(.5, 1, m)[i]; novo = dentro * f * (1 - .25 * (a / raio) ** 2); usa = novo > h * .9; al = np.where(usa, al * (1 - dentro) + cor[i] * dentro, al); ro = np.where(usa, ro * (1 - dentro) + R.uniform(.38, .85, m)[i] * dentro, ro); h = np.maximum(h, novo)
    h += .10 * ruido(n, 420); al *= 1 + .10 * ruido(n, 7) * .5 + .05 * ruido(n, 40); q = nd.gaussian_filter(h, 7, mode='wrap'); al *= .80 + .20 * sm(-.25, .25, h - q); tom = ruido(n, 90) * .012
    grava('asfalto2', srgb(np.stack([al * (1.01 + tom), al, al * (.985 - tom)], -1))); grava('asfalto2_n', normal(h, 1.25)); 
    p = np.stack([S(.55 + .45 * h, 0, 1), S(ro, 0, 1), S(.5 + .5 * (h - q), 0, 1)], -1); grava('asfalto2_p', p, 82)
if qual == 'placas': # 6 m de lado: 4 x 4 placas de 1,5 m, cada uma de um dia de obra
    n = 2048; L = n // 4; Y, X = np.mgrid[0:n, 0:n]; fx, fy = (X % L) / L, (Y % L) / L; k = (Y // L) * 4 + X // L; e = np.minimum(np.minimum(fx, 1 - fx), np.minimum(fy, 1 - fy)) * 1500; e = e + .9 * ruido(n, 160) # mm até a junta
    tom = R.normal(1, .065, 16)[k]; qn = R.normal(0, .018, 16)[k]; vas = ruido(n, 900, .25, 1.) * .5 + ruido(n, 700, .2, 1) * .5; gr = ruido(n, 500); man = ruido(n, 9); man2 = ruido(n, 34); al = .335 * tom * (1 + .030 * vas + .045 * gr + .050 * man + .035 * man2); 
    a, b, i, m, l = pedras(n, 30000); poro = (R.random(m) < .16)[i] * sm(3.2, 1.2, a); al *= 1 - .42 * poro; a, b, i, m, l = pedras(n, 64000); seixo = (R.random(m) < .30)[i] * sm(4., 2.2, a); c = R.uniform(.72, 1.30, m)[i]; al *= 1 + (c - 1) * seixo
    junta = sm(9, 4.5, e); borda = sm(75, 12, e); al *= (1 - .13 * borda) * (1 - .70 * junta); h = -1.6 * junta - .35 * sm(16, 7, e) + .10 * vas + .13 * gr - .8 * poro + .05 * seixo
    # chiclete velho e pingos: poucos, apagados, cada um de um formato
    for _ in range(46): x, y, r = R.random() * n, R.random() * n, R.uniform(2.5, 7.5); d = np.hypot((X - x + n / 2) % n - n / 2, ((Y - y + n / 2) % n - n / 2) * R.uniform(.7, 1.4)) + 1.4 * man2; al *= 1 - R.uniform(.12, .34) * sm(r, r * .55, d)
    # rachaduras finas que atravessam uma placa
    for _ in range(5): 
        c0 = R.integers(0, 4, 2) * L; p = np.array([R.uniform(.1, .9), 0.]); v = np.array([R.normal(0, .3), 1.]); pts = []
        for t in range(260): p = p + v / np.hypot(*v) / 250; v = v + [R.normal(0, .22), 0]; v[0] *= .97; pts.append((c0 + p * L) % n)
        m_ = np.zeros((n, n)); P = np.array(pts).astype(int) % n; m_[P[:, 1], P[:, 0]] = 1; m_ = nd.gaussian_filter(nd.maximum_filter(m_, 2, mode='wrap'), .8, mode='wrap'); al *= 1 - .6 * S(m_ * 1.3, 0, 1); h -= .9 * S(m_ * 1.3, 0, 1)
    al3 = np.stack([al * (1.035 + qn), al, al * (.935 - qn)], -1); grava('placas2', srgb(al3)); grava('placas2_n', normal(h, 1.1)); q = nd.gaussian_filter(h, 5, mode='wrap'); grava('placas2_p', np.stack([S(.75 + .25 * h, 0, 1), S(.80 + .05 * gr + .1 * junta - .05 * man, 0, 1), S(.55 + .45 * (h - q), 0, 1)], -1), 82)
if qual == 'gasto': # 24 m de lado: r piche das emendas e das rachaduras, g manchas, b remendo de asfalto novo
    n = 2048; px = n / 24; r = np.zeros((n, n)); on = ruido(n, 40) * .5 + ruido(n, 140) * .3; Y, X = np.mgrid[0:n, 0:n]; bl = np.zeros((n, n)); dl = lambda A, c: (A - c + n / 2) % n - n / 2
    for _ in range(13): # rachadura selada: fita de piche torta
        p = R.random(2) * n; an = R.choice([0, np.pi / 2, np.pi / 2]) + R.normal(0, .22); w = R.uniform(1.6, 3.4); m_ = np.zeros((n, n)); u = an
        for t in range(int(R.uniform(2, 9) * px)): u += R.normal(0, .07); u += (an - u) * .02; p = p + [np.cos(u), np.sin(u)]; m_[int(p[1]) % n, int(p[0]) % n] = 1
        r = np.maximum(r, sm(.30, .48, nd.gaussian_filter(m_, w, mode='wrap') * w * 2.5 + .05 * on) * R.uniform(.6, 1))
    for _ in range(9): # rachadura fina, sem tratar
        p = R.random(2) * n; an = R.uniform(0, 6.3); m_ = np.zeros((n, n)); u = an
        for t in range(int(R.uniform(1, 5) * px)): u += R.normal(0, .16); u += (an - u) * .03; p = p + [np.cos(u), np.sin(u)]; m_[int(p[1]) % n, int(p[0]) % n] = 1
        r = np.maximum(r, S(nd.gaussian_filter(m_, .8, mode='wrap') * 2.2, 0, .8))
    a, b, i, m, l = pedras(n, 1500); teia = sm(2.4, .6, b - a) * sm(1.35, 1.9, ruido(n, 3.5)); r = np.maximum(r, teia * .75); g = sm(.5, 2.1, ruido(n, 7) + .5 * ruido(n, 30))
    for k in range(9): # remendos: retângulos de asfalto novo com piche em volta; dois são valas compridas
        vala = k < 2; w, t = ((R.uniform(.7, 1.0), R.uniform(9, 15)) if vala else (R.uniform(.9, 2.6), R.uniform(1.2, 4.2))); x, y = R.random(2) * n; d = np.maximum(np.abs(dl(X, x)) - w / 2 * px, np.abs(dl(Y, y)) - t / 2 * px) + on * 2.2; bl = np.maximum(bl, sm(1.5, -1.5, d) * R.uniform(.55, 1)); r = np.maximum(r * sm(-3, 0, d), sm(4.2, 2.6, np.abs(d)) * R.uniform(.55, .95))
    grava('gasto', np.stack([r, g, bl], -1), 92)
