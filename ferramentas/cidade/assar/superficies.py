# Madeira, pedra natural e porcelanato, desenhados por conta (nada de foto de terceiros). Cor em <nome>.webp e relevo em <nome>_n.webp.
# uso: python3 superficies.py <pasta tex>
import sys, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as gf
N = 1024; R = np.random.default_rng(12); Y, X = np.mgrid[0:N, 0:N] / N
def ruido(sy, sx=None): a = gf(R.standard_normal((N, N)), (sy, sx or sy), mode='wrap'); return (a - a.mean()) / a.std()
def salva(nome, cor, h, forca):
    Image.fromarray((np.clip(cor, 0, 1) * 255).astype('uint8')).save(f'{sys.argv[1]}/{nome}.webp', quality=88)
    dx = (np.roll(h, 1, 1) - np.roll(h, -1, 1)) * forca; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * forca; l = np.sqrt(dx * dx + dy * dy + 1)
    Image.fromarray((np.dstack([dx / l, dy / l, 1 / l]) * 127.5 + 127.5).astype('uint8')).save(f'{sys.argv[1]}/{nome}_n.webp', quality=90)
mist = lambda a, b, t: np.array(a)[None, None] * (1 - t[..., None]) + np.array(b)[None, None] * t[..., None]
# madeira: 8 tábuas em pé, veio alongado, nó de vez em quando
n = 8; t = (X * n).astype(int); fx = X * n - t; veio = np.zeros((N, N)); tom = np.zeros((N, N)); g1, g2, g3 = ruido(90, 3), ruido(40, 1.2), ruido(12, .7)
for k in range(n):
    m = t == k; s = int(R.integers(0, N)); no = [(R.random(), .25 + R.random() * .5) for _ in range(int(R.integers(0, 3)))]; q = np.roll(g1, s, 0) * .55 + np.roll(g2, s // 2, 0) * .35; u = fx + .16 * np.roll(ruido(120, 20), s, 0)
    for (ny, nx) in no: d = np.hypot((np.abs(Y - ny) + 0) * 9, (fx - nx) * 2.2); u = u + np.exp(-d * 3) * .55
    veio[m] = (np.sin(u * 34 + q * 1.2) * .5 + q * .4)[m]; tom[m] = R.uniform(-.16, .16)
junta = np.minimum(fx, 1 - fx); fr = np.clip(junta / .022, 0, 1); v = np.clip(.5 + veio * .26 + g3 * .05 + tom, 0, 1); cor = mist((.40, .25, .14), (.74, .54, .35), v) * (.30 + .70 * fr[..., None]); salva('madeira', cor, veio * .10 + g3 * .10 + fr * 1.6, 1.5)
# pedra: fiadas de altura desigual, cada pedra com seu tom e sua face
alt = []; s = 0
while s < 1: a = R.choice([.055, .075, .10, .125]); alt.append(a); s += a
alt = np.array(alt) / s; y0 = np.concatenate([[0], np.cumsum(alt)]); cor = np.zeros((N, N, 3)); h = np.zeros((N, N)); P = np.array([(.60, .56, .49), (.53, .50, .46), (.67, .62, .53), (.49, .46, .42), (.62, .54, .45), (.58, .57, .54)]); gr, fi, mi = ruido(22), ruido(5), ruido(1.1); W = ruido(30) * .0035
for j in range(len(alt)):
    x = R.random() * .1; xs = [x]
    while xs[-1] < 1 + xs[0]: xs.append(xs[-1] + R.uniform(.10, .30))
    xs = np.array(xs); xs = xs[0] + (xs - xs[0]) / (xs[-1] - xs[0]); yy = Y + W; mj = (yy % 1 >= y0[j]) & (yy % 1 < y0[j + 1])
    for i in range(len(xs) - 1):
        xx = (X + np.roll(W, 200, 0) - xs[0]) % 1 + xs[0]; m = mj & (xx >= xs[i]) & (xx < xs[i + 1]); d = np.minimum(np.minimum(xx - xs[i], xs[i + 1] - xx), np.minimum(yy % 1 - y0[j], y0[j + 1] - yy % 1)); b = np.clip(d / .0085, 0, 1) ** .6; c = P[R.integers(0, len(P))] * R.uniform(.82, 1.12); inc = R.uniform(-1, 1) * (xx - xs[i]) * 6 + R.uniform(-1, 1) * (yy - y0[j]) * 9
        f = (1 + .10 * gr + .07 * fi + .06 * mi) * (.34 + .66 * b); cor[m] = (c[None, None] * f[..., None])[m]; h[m] = (b * 3.2 + R.uniform(0, 1.6) + inc + gr * .55 + fi * .35 + mi * .10)[m]
salva('pedra', cor, h, .62)
# porcelanato claro: placas de 60 cm com veio de mármore e junta fina
n = 4; fx, fy = X * n % 1, Y * n % 1; j = np.minimum(np.minimum(fx, 1 - fx), np.minimum(fy, 1 - fy)); fr = np.clip(j / .006, 0, 1); q = ruido(90) * .8 + ruido(34) * .28 + ruido(10) * .07; ap = np.clip(ruido(60) * .5 + .25, 0, 1); o = (np.floor(X * n) * 3.7 + np.floor(Y * n) * 5.3); ve = np.exp(-np.abs(np.sin(q * 1.6 + o + X * 5)) * 9); ve2 = np.exp(-np.abs(np.sin(q * 3.1 + o * 2 + Y * 9)) * 16); T = R.uniform(-.02, .02, (n, n))[(Y * n).astype(int) % n, (X * n).astype(int) % n]
cor = mist((.86, .84, .80), (.60, .57, .53), np.clip(gf(ve, 2.2, mode='wrap') * .5 * ap + ve2 * .16 * ap + gf(ve, 14, mode='wrap') * .30, 0, 1)) + T[..., None] + ruido(1)[..., None] * .006; cor *= (.55 + .45 * fr[..., None]); salva('porcelana', cor, fr * 1.2 + ruido(60) * .04, 1.2)
