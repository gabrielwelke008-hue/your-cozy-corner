# Texturas próprias da quadra: placas da calçada, piso do calçadão, granilite, pedra coral e areia pisada. Nada de foto de terceiros.
# <nome>.webp = cor; <nome>_n.webp = relevo; <nome>_p.webp = oclusão, rugosidade e altura. uso: python3 texturas.py <pasta tex>
import sys, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as gf, distance_transform_edt as edt, zoom
N = 1024; R = np.random.default_rng(21); Y, X = np.mgrid[0:N, 0:N] / N; cl = lambda a, x, y: np.clip((a - x) / (y - x), 0, 1)
def ru(s, t=None): a = gf(R.standard_normal((N, N)), (s, t or s), mode='wrap'); return (a - a.mean()) / a.std()
def salva(n, cor, h, k, ru_, ao=None):
    Image.fromarray((np.clip(cor, 0, 1) * 255).astype('uint8')).save(f'{sys.argv[1]}/{n}.webp', quality=90); dx = (np.roll(h, 1, 1) - np.roll(h, -1, 1)) * k; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k; l = np.sqrt(dx * dx + dy * dy + 1)
    Image.fromarray((np.dstack([dx / l, dy / l, 1 / l]) * 127.5 + 127.5).astype('uint8')).save(f'{sys.argv[1]}/{n}_n.webp', quality=92); hh = (h - h.min()) / (h.max() - h.min()); ao = np.clip(1 - (gf(h, 9, mode='wrap') - h) * 1.1, .25, 1) if ao is None else ao
    Image.fromarray((np.dstack([ao, np.clip(ru_, 0, 1), hh]) * 255).astype('uint8')).save(f'{sys.argv[1]}/{n}_p.webp', quality=90)
def mi(a, b, t): return np.array(a)[None, None] * (1 - t[..., None]) + np.array(b)[None, None] * t[..., None]
f1, f2, f3, f4 = ru(90), ru(22), ru(5), ru(.9)
def pontos(n, raio, forma=1): # manchas e pedrinhas
    a = np.ones((N, N), bool); p = R.integers(0, N, (n, 2)); a[p[:, 0], p[:, 1]] = False; d = edt(np.tile(a, (3, 3)) if n < 400 else np.pad(a, 64, mode='wrap')); return d[N:2 * N, N:2 * N] if n < 400 else d[64:-64, 64:-64]
# calçada (3 m): placas de 1,5 m com junta serrada, vassourado fino, chicletes, manchas e uma ou outra trinca
q = 2; gx, gy = X * q % 1, Y * q % 1; bo = np.minimum(np.minimum(gx, 1 - gx), np.minimum(gy, 1 - gy)) * 1.5; junta = 1 - cl(bo, .006, .012); larg = cl(bo, .012, .07); id_ = ((X * q).astype(int) + (Y * q).astype(int) * 2); tom = np.choose(id_, [0, .035, -.03, .012]); vas = ru(.8, 14) * ((id_ % 2) == 0) + ru(14, .8) * ((id_ % 2) == 1)
ch = pontos(70, 1); chic = 1 - cl(ch + f3 * 1.2, 4, 6.5); man = cl(f2 * .6 + f1 * .8, .8, 2.2); cor = mi((.70, .68, .645), (.80, .78, .745), cl(f2 * .18 + f1 * .22 + f4 * .11 + .5 + tom * 3, 0, 1)); cor *= (1 - man * .16)[..., None]; cor *= (1 - (1 - larg) * .10)[..., None]; cor = cor * (1 - chic[..., None] * .55); cor = cor * (1 - junta[..., None] * .62)
ver = np.abs(ru(34) + .35 * ru(7)); tr = (ver < .012) & (ru(120) > .9); tr = gf(tr.astype(float), .7); cor *= (1 - np.clip(tr * 1.4, 0, 1) * .6)[..., None]; areinha = cl(f1 * .5 + f3 * .25 - bo * 5, .1, 1) * .35; cor = cor * (1 - areinha[..., None]) + np.array((.80, .71, .56)) * areinha[..., None]
salva('placas', cor, vas * .05 + f4 * .05 - junta * 1.5 - (1 - larg) * .25 - tr * .7 + tom * 2, 1.5, .84 + f3 * .03 - man * .1)
# calçadão (2 m): bloquinhos de concreto em espinha, três tons rosados
n = 10; bx, by = X * n * 2, Y * n * 2; cor = np.zeros((N, N, 3)); h = np.zeros((N, N)); i, j = np.floor(bx).astype(int), np.floor(by).astype(int); k = (i - j) % 4; hor = k < 2; ox = np.where(hor, np.where(k == 0, i, i - 1), i); oy = np.where(hor, j, np.where(k == 2, j, j - 1)); oy = np.where(~hor & (k == 2), j, oy); oy = np.where(~hor & (k == 3), j, oy)
# em espinha: k 0/1 = deitado (começo/fim); k 3/2 = em pé (começo/fim)
ox = np.where(k == 1, i - 1, i); oy = np.where(k == 2, j - 1, j); w = np.where(hor, 2, 1); al = np.where(hor, 1, 2); u = bx - ox; v = by - oy; e = np.minimum(np.minimum(u, w - u), np.minimum(v, al - v)) * .1; T = R.random((N, N)); tt = T[(oy % (2 * n)), (ox % (2 * n))]; fr = 1 - cl(e, .0025, .006); ch_ = cl(e, .004, .014)
pal = np.array([(.74, .56, .47), (.80, .66, .55), (.68, .50, .43), (.78, .70, .60)]); cor = pal[(tt * 3.999).astype(int)] * (1 + (T[(oy % (2 * n)) + 40, (ox % (2 * n))] - .5) * .16)[..., None]; cor *= (1 + f4 * .035 + f2 * .03)[..., None]; cor = cor * (1 - fr[..., None]) + np.array((.58, .50, .40)) * fr[..., None] * (1 + f4 * .1)[..., None]; cor *= (1 - cl(f1, .7, 2.3) * .14)[..., None]
salva('pavers', cor, ch_ * 1.1 + tt * .18 + f4 * .04, 1.6, .8 + f3 * .03 + fr * .1)
# granilite (1 m): pedrinhas polidas em massa clara
d1 = pontos(9000, 1); a = np.ones((N, N), bool); p = R.integers(0, N, (5200, 2)); a[p[:, 0], p[:, 1]] = False; d, ix = edt(np.pad(a, 64, mode='wrap'), return_indices=True); d = d[64:-64, 64:-64]; idn = (ix[0] * 7919 + ix[1] * 104729)[64:-64, 64:-64] % 997 / 997; idn = np.abs(np.sin(idn * 77.7)); raio = 2 + 5.5 * (idn * 7 % 1); ped = 1 - cl(d + f4 * .5, raio - .8, raio + .4); pal = np.array([(.42, .36, .33), (.86, .60, .50), (.55, .64, .60), (.93, .90, .84), (.72, .55, .36), (.30, .33, .34)]); cor = mi((.86, .83, .78), (.90, .875, .83), cl(f2 * .3 + .5, 0, 1)); cor = cor * (1 - ped[..., None]) + pal[(idn * 5.999).astype(int)] * ped[..., None]
g = np.minimum(np.minimum(X, 1 - X), np.minimum(Y, 1 - Y)); lat = 1 - cl(g, .0018, .003); cor = cor * (1 - lat[..., None]) + np.array((.74, .60, .34)) * lat[..., None]; salva('granilite', cor, f3 * .02 - lat * .1, .5, .24 + f2 * .03 + (1 - ped) * .05, np.ones((N, N)))
# pedra coral (1,6 m): blocos de calcário furadinho
q = 3; lin = (Y * q).astype(int); xx = (X + (lin % 2) * .25) * 2; gx, gy = xx % 1, Y * q % 1; bo = np.minimum(np.minimum(gx, 1 - gx) * .8, np.minimum(gy, 1 - gy) * .53); jt = 1 - cl(bo + f3 * .002, .006, .014); furo = cl(ru(3.2) * .6 + ru(1.6) * .7 + f2 * .3, .95, 1.5); tb = T[lin + 90, xx.astype(int) % 2 + 7]; cor = mi((.79, .71, .58), (.90, .84, .72), cl(f2 * .25 + f3 * .14 + tb * .9, 0, 1)); cor *= (1 - furo * .42)[..., None]; cor *= (1 - jt * .35)[..., None]
salva('coral', cor, -furo * 1.5 - jt * 1.5 + f3 * .18 + f4 * .05 + tb * .3, 1.5, .93 + f4 * .02)
# areia (4 m): grão, ondinhas de vento e marcas antigas de pé
peg = np.zeros((N, N)); 
for _ in range(95):
    x, y, t = R.random() * N, R.random() * N, R.random() * 6.28; s = R.uniform(.75, 1.05); dx = (X * N - x + N / 2) % N - N / 2; dy = (Y * N - y + N / 2) % N - N / 2; u = (dx * np.cos(t) + dy * np.sin(t)) / (30 * s); v = (-dx * np.sin(t) + dy * np.cos(t)) / (12.5 * s); r = np.hypot(u, v * (1 + .25 * u)); peg += (-np.exp(-(r ** 4) * 1.2) + .42 * np.exp(-((r - 1.3) / .22) ** 2)) * R.uniform(.5, 1)
ond = np.sin((Y * 46 + ru(60) * .5 + ru(25) * .18) * 6.2832) * cl(f1 * .5 + .4, 0, 1); cor = mi((.80, .70, .54), (.93, .85, .71), cl(f4 * .13 + f2 * .09 + f1 * .07 + .55 + peg * .12 + ond * .04, 0, 1)); gr = R.random((N, N)); cor *= (1 - (gr > .992) * .35)[..., None]; cor = np.where((gr < .004)[..., None], np.array((.97, .95, .9)), cor)
salva('areiam', cor, peg * 1.7 + ond * .4 + f4 * .10 + ru(12) * .5, 1.25, .95 + f4 * .02)
