"""Corpo e rosto do personagem: malha livre (CC0, MakeHuman/MPFB) moldada por controles e depois esculpida no estilo do jogo.
Unidades finais: metros, x = esquerda do corpo, y = cima, z = frente. MPFB = pasta mpfb2 do pacote 'anny'."""
import numpy as np, gzip, os, json, functools
MP = os.environ.get('MPFB', '/tmp/claude-0/s/274475215661/scratchpad/pipt/an/anny/data/mpfb2')
@functools.lru_cache(None)
def obj():
    V, T, F, FT, G, g = [], [], [], [], [], ''
    for l in open(MP + '/3dobjs/base.obj'):
        p = l.split()
        if not p: continue
        if p[0] == 'v': V.append([float(a) for a in p[1:4]])
        elif p[0] == 'vt': T.append([float(a) for a in p[1:3]])
        elif p[0] == 'g': g = p[1]
        elif p[0] == 'f':
            q = [a.split('/') for a in p[1:]]; F.append([int(a[0]) - 1 for a in q]); FT.append([int(a[1]) - 1 for a in q]); G.append(g)
    return np.array(V), np.array(T), F, FT, np.array(G)
@functools.lru_cache(None)
def alvo(nome):
    p = f'{MP}/targets/{nome}.target.gz'
    a = [l.split() for l in gzip.open(p, 'rt') if l.strip() and l[0] != '#']
    return np.array([int(q[0]) for q in a], int), np.array([[float(b) for b in q[1:4]] for q in a], float).reshape(-1, 3)
def molda(P, lados=True):
    """P: {'nose/nose-scale-horiz': -.4}: positivo usa -incr/-up/-out, negativo o contrário. 'X/' no começo = nome exato."""
    V = obj()[0].copy(); par = {'incr': 'decr', 'up': 'down', 'out': 'in', 'forward': 'backward', 'convex': 'concave', 'uncompress': 'compress'}
    for k, w in P.items():
        if not w: continue
        d, n = k.split('/', 1)
        if d == 'X': i, D = alvo(n); V[i] += D * w; continue
        nomes = [n] if n[:2] != 'l-' else [n, 'r-' + n[2:]]
        for m in nomes:
            for a, b in par.items():
                s = a if w > 0 else b
                if os.path.exists(f'{MP}/targets/{d}/{m}-{s}.target.gz') : i, D = alvo(f'{d}/{m}-{s}'); V[i] += D * abs(w); break
            else: raise KeyError(k)
    return V
def S(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def grupo(*ns):
    _, _, F, _, G = obj(); s = set()
    for f, g in zip(F, G):
        if g in ns: s.update(f)
    return np.array(sorted(s))
def centro(V, junta): return V[grupo('joint-' + junta)].mean(0)
