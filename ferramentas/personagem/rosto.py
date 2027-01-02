"""Receitas de rosto e corpo. Cada pessoa é uma lista de controles; depois vem a escultura que dá o estilo."""
from base import *
CORPO_F = {'X/macrodetails/universal-female-young-averagemuscle-averageweight': .55, 'X/macrodetails/universal-female-young-maxmuscle-averageweight': .45, 'X/macrodetails/proportions/female-young-averagemuscle-averageweight-idealproportions': .9, 'X/breast/female-young-averagemuscle-averageweight-averagecup-averagefirmness': 0}
CORPO_M = {'X/macrodetails/universal-male-young-averagemuscle-averageweight': .85, 'X/macrodetails/universal-male-young-maxmuscle-averageweight': .15, 'X/macrodetails/proportions/male-young-averagemuscle-averageweight-idealproportions': .9}
ROSTO_F = {'X/expression/units/caucasian/eye-left-closure': .20, 'X/expression/units/caucasian/eye-right-closure': .20, 'X/macrodetails/caucasian-female-young': .55, 'X/macrodetails/african-female-young': .25, 'X/macrodetails/asian-female-young': .2,
  'head/head-oval': 0, 'X/head/head-oval': .5, 'X/head/head-invertedtriangular': .35, 'X/chin/chin-triangle': .35, 'chin/chin-width': -.25, 'chin/chin-height': -.15,
  'eyes/l-eye-scale': .55, 'eyes/l-eye-height2': .25, 'eyes/l-eye-height1': -.1, 'eyes/l-eye-corner2': .55, 'eyes/l-eye-corner1': -.15, 'eyes/l-eye-bag': -.6,
  'nose/nose-scale-horiz': -.35, 'nose/nose-scale-vert': -.25, 'nose/nose-point-width': -.45, 'nose/nose-point': .3, 'nose/nose-width2': -.3, 'nose/nose-nostrils-width': -.3, 'nose/nose-hump': -.3, 'nose/nose-volume': -.2,
  'mouth/mouth-upperlip-volume': .55, 'mouth/mouth-lowerlip-volume': .6, 'mouth/mouth-upperlip-height': .35, 'mouth/mouth-lowerlip-height': .35, 'mouth/mouth-cupidsbow': .4, 'mouth/mouth-scale-horiz': .05, 'mouth/mouth-angles': .2,
  'cheek/l-cheek-bones': .55, 'cheek/l-cheek-inner': -.35, 'cheek/l-cheek-volume': -.1, 'eyebrows/eyebrows-angle': .2, 'eyebrows/eyebrows-trans': .1}
def olhoC(V, l='l'): return V[grupo(f'helper-{l}-eye')].mean(0)
def esculpe(V, E):
    """V em metros. Estilo: olhos maiores, nariz e boca limpos, cabeça um pouco maior, pescoço fino."""
    V = V.copy()
    for l in 'lr':
        c = olhoC(V, l); d = np.linalg.norm((V - c) * [1, 1, .8], axis=1); so = grupo(f'helper-{l}-eye', f'helper-{l}-eyelashes-1', f'helper-{l}-eyelashes-2'); w = np.exp(-np.maximum(0, d - .017) ** 2 / (2 * .0095 ** 2)) * (V[:, 2] > c[2] - .03); w[so] = 1; sg = 1 if l == 'l' else -1
        q = V - c; V += (q * (E['olho'] - 1) * [1, 1, 1] + np.array([sg * E.get('afasta', 0), E.get('desce', 0), E.get('fundo', -.003)])) * w[:, None]
    p = centro(V, 'neck'); k = E['cabeca'] - 1; w = S(p[1] + .0, p[1] + .075, V[:, 1]) * (abs(V[:, 0]) < .14); V += (V - (p + [0, .03, 0])) * k * w[:, None]
    pc = S(p[1] - .05, p[1] + .01, V[:, 1]) * S(p[1] + .10, p[1] + .04, V[:, 1]) * (abs(V[:, 0]) < .09); V[:, 0] *= 1 - E.get('pescoco', 0) * pc
    return V
def borda(V, l, cima):
    """linha da pálpebra, do canto de dentro para o de fora"""
    g = grupo(f'helper-{l}-eyelashes-{2 if cima else 1}'); c = olhoC(V, l); P = V[g]; d = np.linalg.norm(P - c, axis=1); P = P[d < np.quantile(d, .5)]; P = P[np.argsort(abs(P[:, 0]))]; x = abs(P[:, 0]); n = 9; b = np.linspace(x.min(), x.max(), n + 1); return np.array([P[(x >= b[i]) & (x <= b[i + 1])].mean(0) for i in range(n) if ((x >= b[i]) & (x <= b[i + 1])).any()])
def cilios(V, l, cima=True, n=30, comp=.0062):
    """cada cílio é um fio curvo e afinado"""
    from scipy.interpolate import interp1d
    B = borda(V, l, cima); c = olhoC(V, l); t = np.linspace(0, 1, len(B)); f = interp1d(t, B, axis=0, kind='quadratic'); Vs, Fs = [], []; sg = 1 if l == 'l' else -1; rng = np.random.default_rng(3)
    for i in range(n):
        u = (i + .5) / n; p = f(u); r = (p - c) / np.linalg.norm(p - c); L = comp * (.45 + .75 * S(0, .8, u)) * (.85 + .3 * rng.random()) * (1 if cima else .5); lado = np.array([sg * (-.35 + 1.25 * u), 0, 0]); cm = np.array([0, 1 if cima else -1, 0]); tg = f(min(1, u + .02)) - f(max(0, u - .02)); tg /= np.linalg.norm(tg); k = len(Vs); K = 6
        for j in range(K):
            s = j / (K - 1); q = p - r * .0002 + (r * .75 * s + lado * .55 * s * s + cm * (.10 * s + .85 * s * s)) * L; w = .00042 * (1 - s) ** .7 + .00003; Vs += [q - tg * w, q + tg * w + cm * .00015 * (1 - s)]
        Fs += [(k + 2 * j, k + 2 * j + 1, k + 2 * j + 3, k + 2 * j + 2) for j in range(K - 1)]
    return np.array(Vs), Fs
def faixa(V, l, n=24, larg=.0014):
    """linha escura grossa na raiz dos cílios de cima"""
    from scipy.interpolate import interp1d
    B = borda(V, l, True); c = olhoC(V, l); f = interp1d(np.linspace(0, 1, len(B)), B, axis=0, kind='quadratic'); Vs = []; 
    for i in range(n): u = i / (n - 1); p = f(u); r = (p - c) / np.linalg.norm(p - c); w = larg * (.3 + .9 * S(0, .75, u)) * (1 - .6 * S(.9, 1, u)); Vs += [p + r * .0001, p + r * .0011, p + r * .0006 + np.array([0, w, 0])]
    return np.array(Vs), [q for i in range(n - 1) for q in ((3 * i, 3 * i + 1, 3 * i + 4, 3 * i + 3), (3 * i + 1, 3 * i + 2, 3 * i + 5, 3 * i + 4))]
def esfera(c, r, n=32, m=24):
    Vs, Fs, U = [], [], []
    for j in range(m + 1):
        for i in range(n): a, b = i / n * 2 * np.pi, j / m * np.pi; d = np.array([np.sin(b) * np.cos(a), np.sin(b) * np.sin(a), np.cos(b)]); d2 = d * [1, 1, 1 + .05 * S(.86, .95, d[2])]; Vs.append(c + d2 * r); U.append((d[0] * .5 + .5, d[1] * .5 + .5) if d[2] > 0 else (.5 + .5 * np.cos(a), .5 + .5 * np.sin(a)))
    for j in range(m):
        for i in range(n): q = (j * n + i, (j + 1) * n + i, (j + 1) * n + (i + 1) % n, j * n + (i + 1) % n); Fs.append(q)
    return np.array(Vs), Fs, [[U[a] for a in f] for f in Fs]
MULHER = {'esc': {'olho': 1.30, 'cabeca': 1.09, 'pescoco': .10, 'fundo': -.0035, 'desce': -.0015, 'afasta': .0015}, 'iris': (.20, .085, .03),
  'pele': {'pele': (.60, .285, .165), 'rubor': (1.0, .66, .62), 'corada': .9, 'sombra': (.62, .42, .38), 'delineado': (.018, .010, .009), 'gatinho': 1, 'labio': (.46, .095, .085), 'contorno': 1, 'sobr': {'pts': [(-.92, 1.02), (-.1, 1.22), (.75, 1.42), (1.42, 1.10)], 'larg': .17, 'cor': (.045, .022, .015)}}}
ROSTO_M = {'X/expression/units/caucasian/eye-left-closure': .10, 'X/expression/units/caucasian/eye-right-closure': .10, 'X/macrodetails/caucasian-male-young': .5, 'X/macrodetails/african-male-young': .35, 'X/macrodetails/asian-male-young': .15,
  'X/head/head-oval': .45, 'X/head/head-rectangular': .15, 'X/chin/chin-triangle': .2, 'chin/chin-width': -.10, 'chin/chin-bones': .35, 'chin/chin-prominent': .3, 'chin/chin-height': .1, 'forehead/forehead-scale-vert': -.15,
  'eyes/l-eye-scale': .35, 'eyes/l-eye-corner2': .25, 'eyes/l-eye-bag': -.5, 'eyebrows/eyebrows-trans': -.35, 'eyebrows/eyebrows-angle': -.1,
  'nose/nose-scale-horiz': -.2, 'nose/nose-point-width': -.3, 'nose/nose-hump': -.05, 'nose/nose-nostrils-width': -.25, 'nose/nose-width2': -.15, 'nose/nose-scale-vert': -.15,
  'mouth/mouth-upperlip-volume': -.15, 'mouth/mouth-lowerlip-volume': .15, 'mouth/mouth-scale-horiz': .1, 'cheek/l-cheek-bones': .5, 'cheek/l-cheek-inner': -.45, 'cheek/l-cheek-volume': -.3}
HOMEM = {'esc': {'olho': 1.18, 'cabeca': 1.07, 'pescoco': -.06, 'fundo': -.003, 'desce': -.0005, 'afasta': .001}, 'iris': (.10, .05, .022),
  'pele': {'pele': (.56, .275, .165), 'rubor': (1.0, .74, .68), 'corada': .45, 'sombra': (.66, .5, .46), 'delineado': (.05, .028, .022), 'forca_del': .55, 'labio': (.43, .16, .125), 'forca_labio': .7, 'contorno': .9, 'couro': (.045, .026, .019), 'barba': {'cor': (.16, .085, .055), 'forca': .22}, 'cavanhaque': {'cor': (.040, .021, .015), 'forca': .93}, 'sobr': {'pts': [(-.92, 1.02), (-.1, 1.16), (.85, 1.32), (1.52, 1.00)], 'larg': .25, 'cor': (.030, .016, .011)}}}
