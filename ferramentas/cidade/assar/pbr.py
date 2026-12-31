# Completa cada textura da cidade para PBR: a partir da cor e do relevo calcula altura, oclusão nas frestas e rugosidade ponto a ponto.
# Saída: <nome>_p.webp com R = oclusão, G = rugosidade, B = altura (na porta de aço B = metal). Quem não tinha relevo (concreto, terra, grama, cerca) ganha <nome>_n.webp.
# uso: python3 pbr.py <pasta tex>
import sys, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as gf
D = sys.argv[1]; S = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def le(n, t): return np.asarray(Image.open(f'{D}/{n}.webp').convert('RGB').resize((t, t), Image.LANCZOS)).astype(float) / 255
def altura(nm):  # soma as inclinações de volta em altura, por Fourier (a textura se repete, então fecha certinho)
    v = nm * 2 - 1; z = np.maximum(v[..., 2], .2); gx, gy = -v[..., 0] / z, v[..., 1] / z; n = len(gx); f = np.fft.fftfreq(n) * 2 * np.pi; X, Y = np.meshgrid(f, f); q = X * X + Y * Y; q[0, 0] = 1
    H = (-1j * X * np.fft.fft2(gx) - 1j * Y * np.fft.fft2(gy)) / q; H[0, 0] = 0; return np.real(np.fft.ifft2(H))
def relevo(n, h, f): 
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * f; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * f; l = np.sqrt(dx * dx + dy * dy + 1); Image.fromarray(((np.dstack([-dx / l, dy / l, 1 / l]) * .5 + .5) * 255).astype('uint8')).save(f'{D}/{n}_n.webp', quality=88)
# nome: rugosidade média, quanto varia, o que a altura faz (alto e pisado = mais liso), o que o escuro faz, força da oclusão
F = dict(asfalto=(.86, .07, -.10, -.10, .28), calcada=(.84, .07, -.06, .10, .7), paulista=(.70, .06, -.16, .05, 1), reboco=(.90, .05, -.03, .04, .22), telha=(.80, .08, -.05, .10, 1), tijolo=(.90, .05, -.05, .04, 1), baiano=(.88, .06, -.06, .04, 1), bloco=(.92, .04, -.04, .04, 1), aco=(.42, .05, -.06, .30, 1), casca=(.92, .05, -.06, .05, 1.2), madeira=(.52, .08, -.10, .18, 1), pedra=(.84, .07, -.08, .05, 1.2), porcelana=(.15, .03, -.03, .06, .8), concreto=(.86, .07, -.06, .08, .35), terra=(.95, .04, 0, -.04, .6), grama=(.88, .06, -.04, .08, 1.2))
R = np.random.default_rng(77)
for n, (r0, va, ka, ke, ao) in F.items():
    c = le(n, 512); lum = c @ [.3, .59, .11]
    if n in ('concreto', 'terra', 'grama'): h = gf(lum, .8, mode='wrap') - gf(lum, 22, mode='wrap'); h /= h.std(); relevo(n, h, dict(concreto=.22, terra=.55, grama=.6)[n])
    else: h = altura(le(n + '_n', 512)); h -= gf(h, 70, mode='wrap') * .8; h /= h.std() + 1e-6
    lo, hi = np.percentile(h, [1, 99]); hn = np.clip((h - lo) / (hi - lo), 0, 1)
    fresta = sum(np.maximum(gf(h, s, mode='wrap') - h, 0) * p for s, p in ((2, .5), (6, .35), (16, .25))); oc = np.exp(-fresta * .62 * ao)
    e = gf(lum, 1.2, mode='wrap'); e = (e - e.mean()) / (e.std() + 1e-6); g = gf(R.standard_normal((512, 512)), 1.1, mode='wrap'); g /= g.std(); m = gf(R.standard_normal((512, 512)), 26, mode='wrap'); m /= m.std()
    ru = r0 + va * (.45 * g + .55 * m) + ka * (hn - .5) - ke * .5 * np.clip(e, -2, 2); b = hn
    if n == 'aco': fer = S(c[..., 0] - c[..., 2], .06, .20); ru = ru * (1 - fer) + .92 * fer; b = 1 - fer
    Image.fromarray((np.clip(np.dstack([oc, ru, b]), 0, 1) * 255).astype('uint8')).save(f'{D}/{n}_p.webp', quality=86)
    print(n, 'ao %.2f rug %.2f..%.2f' % (oc.mean(), *np.percentile(ru, [2, 98])))
