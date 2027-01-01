"""Cabelo em mechas esculpidas: cada mecha nasce no couro, acompanha a cabeça, cai com o peso e afina na ponta. Várias camadas se sobrepõem."""
from base import *
from scipy.spatial import cKDTree
class Corpo:
    """superfície que o cabelo e a roupa não podem atravessar"""
    def __init__(s, V, F):
        N = np.zeros_like(V); s.V = V; u = set()
        for f in F: n = np.cross(V[f[1]] - V[f[0]], V[f[2]] - V[f[0]]); N[list(f)] += n; u.update(f)
        i = np.array(sorted(u)); N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12); M = np.array([V[list(f)].mean(0) for f in F]); Nm = np.array([N[list(f)].mean(0) for f in F]); s.P = np.vstack([V[i], M]); s.N = np.vstack([N[i], Nm]); s.t = cKDTree(s.P)
    def fora(s, p, folga):
        """empurra os pontos para fora até a folga"""
        d, i = s.t.query(p, k=4); w = 1 / (d + 1e-4) ** 2; w /= w.sum(1, keepdims=True); q = (s.P[i] * w[..., None]).sum(1); n = (s.N[i] * w[..., None]).sum(1); n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9); h = ((p - q) * n).sum(1); return p + n * np.maximum(0, folga - h)[:, None], n
def fio(C, raiz, rumo, comp, folga, peso=.9, n=22, alvo=None, onda=(0, 0, 0), fim=1.):
    """um fio guia: sai da raiz no rumo dado, cola na cabeça e vai caindo"""
    P = [np.array(raiz, float)]; d = np.array(rumo, float); d /= np.linalg.norm(d); h = comp / (n - 1)
    for j in range(1, n):
        s = j / (n - 1); g = np.array([0, -1., 0]); d = d + g * peso * .42
        if alvo is not None: w = alvo(s, P[-1]); d = d + w
        d /= np.linalg.norm(d); p = P[-1] + d * h; q, nn = C.fora(p[None], folga * (.55 + .45 * min(1, s * 4)) * (1 if s < .9 else 1)); q = q[0]; d = q - P[-1]; d /= np.linalg.norm(d); P.append(P[-1] + d * h)
    P = np.array(P); s = np.linspace(0, 1, n)[:, None]; a, f, fase = onda
    if a: P[:, 0] += a * np.sin(s[:, 0] * f * 6.283 + fase) * s[:, 0]; P[:, 2] += a * .7 * np.cos(s[:, 0] * f * 6.283 + fase) * s[:, 0]
    return P
def mecha(P, C, larg, gros, perfil=None, torce=0, lados=8):
    """transforma o fio guia em mecha com volume: seção em lente, mais larga no meio, ponta fina"""
    n = len(P); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); _, N = C.fora(P, 0)
    for _ in range(3): N[1:-1] = (N[:-2] + N[1:-1] * 2 + N[2:]) / 4
    N -= T * (N * T).sum(1, keepdims=True); N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9); B = np.cross(T, N); s = np.linspace(0, 1, n); pf = perfil(s) if perfil else np.minimum(1, .55 + 1.6 * s) * (1 - np.clip((s - .55) / .45, 0, 1) ** 1.7) + .02; Vs, U, Fs = [], [], []
    for j in range(n):
        t = torce * s[j]; b = B[j] * np.cos(t) + N[j] * np.sin(t); m = -B[j] * np.sin(t) + N[j] * np.cos(t)
        for k in range(lados + 1): a = k / lados * 2 * np.pi; cx = np.cos(a); sy = np.sin(a); Vs.append(P[j] + b * cx * larg * pf[j] + m * (sy * gros * (1 if sy > 0 else .55)) * (pf[j] ** .7)); U.append((k / lados, s[j]))
    L = lados + 1
    for j in range(n - 1):
        for k in range(lados): Fs.append((j * L + k, j * L + k + 1, (j + 1) * L + k + 1, (j + 1) * L + k))
    return np.array(Vs), Fs, np.array(U)
def junta(L):
    V, F, U, k = [], [], [], 0
    for v, f, u in L: V.append(v); F += [tuple(a + k for a in q) for q in f]; U.append(u); k += len(v)
    U = np.vstack(U); return np.vstack(V), F, [[U[a] for a in f] for f in F]
def textura(saida, cor, brilho, n=1024, seed=1):
    """fios: risca fina ao longo da mecha, cor variando por fio, raiz escura e ponta mais clara"""
    from PIL import Image
    from scipy.ndimage import gaussian_filter1d
    r = np.random.default_rng(seed); a = gaussian_filter1d(r.random(n), 1.0, mode='wrap'); b = gaussian_filter1d(r.random(n), 6, mode='wrap'); a = (a - a.min()) / np.ptp(a); b = (b - b.min()) / np.ptp(b); f = a * .55 + b * .45; f = np.repeat(f[None], n, 0); y = np.linspace(1, 0, n)[:, None]; c = np.array(cor) * (.45 + 1.1 * f)[..., None]; c = c * (.62 + .55 * S(0, .5, 1 - y) * 1)[..., None]; c = c + np.array(brilho) * (S(.45, 1, 1 - y) * f * .55)[..., None]
    h = gaussian_filter1d(f, .7, axis=1, mode='wrap'); hx = np.gradient(h, axis=1) * 9; N = np.stack([-hx, np.zeros_like(hx), np.ones_like(hx)], -1); N /= np.linalg.norm(N, axis=-1, keepdims=True)
    g = lambda a: np.where(a < .0031308, a * 12.92, 1.055 * np.maximum(a, 1e-9) ** (1 / 2.4) - .055); w = lambda a, s: Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).save(saida + s); w(g(c), '_cor.png'); w(N * .5 + .5, '_n.png')
def longo_de_lado(C, ey, seed=5):
    """comprido, liso com ondas largas: uma parte cai pela frente do ombro, o resto pelas costas"""
    r = np.random.default_rng(seed); L = []; c = np.array([0, ey[1] + .035, ey[2] - .078]); 
    # de trás para a frente em volta da cabeça; az 0 = frente, pi = nuca
    for cam, (alt, n, lg, gr, fo, co) in enumerate([(-.018, 26, .019, .0055, .006, .50), (.012, 26, .019, .006, .013, .52), (.040, 24, .018, .006, .019, .53), (.058, 20, .013, .005, .024, .50)]):
        for i in range(n):
            u = (i + .5 + (cam % 2) * .5) / n; az = -np.pi + 2 * np.pi * u
            if abs(az) < .98 + .1 * (cam < 1): continue
            d = np.array([np.sin(az) * .078, 0, np.cos(az) * .098]); raiz = c + d + [0, alt, 0]; raiz = C.fora(raiz[None], .002)[0][0]; lado = 1 if az > 0 else -1; fr = abs(az) < 1.75 and lado > 0; comp = co * (.86 + .22 * r.random()) * (.86 if fr else 1)
            if fr: alvo = lambda s, p, k=r.normal(0, .05): np.array([(.085 - p[0]) * 2.2 * S(.25, .5, s) + k, 0, .55 * S(.18, .36, s) * (p[2] < .115 - .0)])
            elif abs(az) < 1.75: alvo = lambda s, p, k=r.normal(0, .05): np.array([.1 * S(.2, .5, s) + k, 0, -.55 * S(.05, .3, s)])
            else: alvo = lambda s, p, k=r.normal(0, .06): np.array([-p[0] * .8 * S(.3, .9, s) + k, 0, -.12 * S(.1, .4, s)])
            on = (.007 * (1 + r.random()), 1.3 + .4 * r.random(), 2 * lado + r.normal(0, .5)); P = fio(C, raiz, d * .6 + [0, -.05, 0], comp, fo, 1., 24, alvo, on); L.append(mecha(P, C, lg * (.8 + .5 * r.random()), gr * (.8 + .5 * r.random()), torce=r.normal(0, .35)))
    # fios soltos finos, que quebram a borda lisa
    for i in range(46):
        az = r.choice([-1, 1]) * r.uniform(1.0, 3.1); d = np.array([np.sin(az) * .08, 0, np.cos(az) * .1]); raiz = C.fora((c + d + [0, r.uniform(0, .05), 0])[None], .004)[0][0]; fr = 0 < az < 1.75; al = (lambda s, p: np.array([(.085 - p[0]) * 2 * S(.25, .5, s), 0, .5 * S(.18, .36, s) * (p[2] < .12)])) if fr else (lambda s, p: np.array([0, 0, -.3 * S(.05, .3, s)])); P = fio(C, raiz, d + [0, -.04, 0], r.uniform(.3, .56), r.uniform(.022, .034), 1., 20, al, (.012, 1.5, r.uniform(0, 6))); L.append(mecha(P, C, .0022, .0012, lados=4))
    return junta(L)
def touca(C, V, F, ey, folga=.004):
    """couro cabeludo coberto, para nunca aparecer pele entre as mechas"""
    fs = [f for f in F if all(V[a][1] > ey[1] - .055 + .5 * max(0, V[a][2] - ey[2] + .075) * (1 if V[a][2] > ey[2] - .075 else 0) + (.10 if V[a][2] > ey[2] - .03 else 0) and not (abs(V[a][0]) > .066 and -.115 < V[a][2] - ey[2] < -.055 and V[a][1] < ey[1] + .02) for a in f)]; u = sorted({a for f in fs for a in f}); m = {a: i for i, a in enumerate(u)}; P, n = C.fora(V[u], folga); return P, [tuple(m[a] for a in f) for f in fs], [[(P[m[a]][0] * 9 + .5, P[m[a]][1] * 2) for a in f] for f in fs]
def bone(V, ey, n=72, m=14):
    """boné de seis gomos com costura, abertura atrás e aba curva. Devolve {parte: (V, F)}"""
    b = V[grupo('body')]; cr = b[(b[:, 1] > ey[1] + .03)]; w = cr[:, 0].max() + .017; top = cr[:, 1].max() + .018; z0, z1 = cr[:, 2].min() - .020, cr[:, 2].max() + .012; cz, rz = (z0 + z1) / 2, (z1 - z0) / 2
    def rim(az): return ey[1] + .052 * (.5 + .5 * np.cos(az)) ** .8 + .004 - .004 * np.cos(az)
    def pt(az, t, e=0):
        a = t * np.pi / 2; k = np.cos(a) ** .78; h = np.sin(a) ** .96; gomo = abs(((az + np.pi / 6) / (np.pi / 3)) % 1 - .5) * 2; co = -.0016 * np.exp(-((1 - gomo) / .05) ** 2) + .0022 * np.sin(np.pi * min(1, gomo)) ** .5 * 0; y = rim(az) + (top - rim(az)) * h; fr = 1 + .03 * np.exp(-(az / .8) ** 2) * np.sin(np.pi * min(1, t * 1.25)); return np.array([np.sin(az) * (w * k * fr + e + co), y + e * h, cz + np.cos(az) * (rz * k * fr + e + co)])
    Vs = [pt(-np.pi + 2 * np.pi * i / n, j / m) for j in range(m + 1) for i in range(n)]; Fs = []
    for j in range(m):
        for i in range(n):
            az = -np.pi + 2 * np.pi * (i + .5) / n; az = az if az < np.pi else az - 2 * np.pi; da = np.pi - abs(az)
            if da < .62 and j / m < .36 * np.sqrt(max(0, 1 - (da / .62) ** 2)): continue
            Fs.append((j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i))
    P = {'copa': (np.array(Vs), Fs)}
    A, B = 36, 12; Va, Fa = [], []
    for j in range(B + 1):
        for i in range(A + 1):
            u = i / A * 2 - 1; v = j / B; az = u * 1.02; p = pt(az, 0.02, .0005); L = .078 * (1 - abs(u) ** 3.2) ** .62; o = np.array([np.sin(az) * .35, 0, 1]); o /= np.linalg.norm(o); q = p + o * L * v; q[1] += -.010 * v - .030 * v * 0 - .024 * (u * u) * v ** .6 + .004; Va.append(q)
    for j in range(B):
        for i in range(A): a = j * (A + 1) + i; Fa.append((a, a + 1, a + A + 2, a + A + 1))
    P['aba'] = (np.array(Va), Fa)
    St = [pt(np.pi - .72 + 1.44 * i / 24, .0 + .085 * j / 3, .0015) for j in range(4) for i in range(25)]; P['tira'] = (np.array(St), [(j * 25 + i, j * 25 + i + 1, (j + 1) * 25 + i + 1, (j + 1) * 25 + i) for j in range(3) for i in range(24)])
    from rosto import esfera; a, f, _ = esfera(np.array([0, top + .0005, cz]), .0075, 20, 10); a[:, 1] = top + (a[:, 1] - top) * .55; P['botao'] = (a, f); P['rim'] = rim; P['emblema_em'] = (pt(0, .42, .001), pt(0, .52, .001)); return P
def _cat(P, t):
    """curva lisa pelos pontos"""
    from scipy.interpolate import PchipInterpolator; P = np.asarray(P, float); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; return PchipInterpolator(d / d[-1], P)(t)
def massa(C, c, aro, az, trilho, larg, gros, eixo, seed=1, nu=110, nt=64, gomos=8, chega=(.04, .46), pontas=16, soltos=14):
    """um volume inteiro de cabelo, esculpido: sai do contorno da cabeça entre az[0] e az[1], junta e desce pelo trilho. Sulcos grandes e pequenos correm de cima a baixo"""
    r = np.random.default_rng(seed); t = np.linspace(0, 1, nt); Q = _cat(trilho, t); b = S(chega[0], chega[1], t)[:, None]; u = np.linspace(0, 1, nu)[None]; A = np.interp(t, np.linspace(0, 1, len(larg)), larg)[:, None]; B = np.interp(t, np.linspace(0, 1, len(gros)), gros)[:, None]
    T = np.gradient(Q, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); X = np.stack([np.interp(t, np.linspace(0, 1, len(eixo)), np.array(eixo, float)[:, k]) for k in range(3)], 1); X -= T * (X * T).sum(1, keepdims=True); X /= np.linalg.norm(X, axis=1, keepdims=True); N = np.cross(X, T); N *= np.sign((N * (Q - c))[:, [0, 2]].sum(1, keepdims=True) + 1e-9)
    az0 = az[0] + (az[1] - az[0]) * u; H = np.array([aro(a) for a in az0[0]]); r0 = np.hypot(H[:, 0] - c[0], H[:, 2] - c[2])[None]
    def sup(dentro):
        th = np.pi * u; e = Q[:, None] + X[:, None] * (A * np.cos(th))[..., None] + N[:, None] * (B * np.sin(th) * (-.5 if dentro else 1))[..., None]; aE = np.arctan2(e[..., 0] - c[0], e[..., 2] - c[2]); m = (az[0] + az[1]) / 2; aE = aE + 2 * np.pi * np.round((m - aE) / (2 * np.pi)); rE = np.hypot(e[..., 0] - c[0], e[..., 2] - c[2]); a = az0 * (1 - b) + aE * b; rr = (r0 - (.010 if dentro else 0) + .006 * np.sin(np.pi * np.clip(t * 2.2, 0, 1))[:, None]) * (1 - b) + rE * b; y = (H[None, :, 1] + (Q[:, None, 1] - Q[0, 1])) * (1 - b) + e[..., 1] * b; return np.stack([c[0] + np.sin(a) * rr, y, c[2] + np.cos(a) * rr], -1)
    def gomo(n, prof, s):
        q = np.sort(np.r_[0, (np.arange(1, n) + r.uniform(-.28, .28, n - 1)) / n, 1]); d = np.zeros((nt, nu)); fa = r.uniform(0, 6, n + 1); am = r.uniform(.6, 1.2, n)
        for j in range(nt): k = q + .22 / n * np.sin(t[j] * s + fa) * (q > 0) * (q < 1); i = np.clip(np.searchsorted(k, u[0], 'right') - 1, 0, n - 1); f = (u[0] - k[i]) / (k[i + 1] - k[i]); d[j] = prof * am[i] * (np.sqrt(np.clip(1 - (2 * f - 1) ** 2, 0, 1)) - .55)
        return d
    O = sup(False); I = sup(True); sh = O.shape; O = C.fora(O.reshape(-1, 3), .011)[0].reshape(sh); I = C.fora(I.reshape(-1, 3), .002)[0].reshape(sh)
    for _ in range(6): O[1:-1, 1:-1] = (O[1:-1, 1:-1] * 2 + O[:-2, 1:-1] + O[2:, 1:-1] + O[1:-1, :-2] + O[1:-1, 2:]) / 6
    no = np.cross(np.gradient(O, axis=1), np.gradient(O, axis=0)); no /= np.maximum(np.linalg.norm(no, axis=-1, keepdims=True), 1e-9); no *= np.sign(((O - I) * no).sum(-1, keepdims=True).mean() + 1e-12); k = (.55 + .45 * S(0, .3, t))[:, None]; O = O + no * ((gomo(gomos, .0062, 5) + gomo(gomos * 3, .0026, 7) + gomo(gomos * 8, .0009, 9)) * k)[..., None]
    M = np.concatenate([O, I[:, ::-1]], 1); w = 2 * nu; V = M.reshape(-1, 3); F = [(j * w + i, j * w + (i + 1) % w, (j + 1) * w + (i + 1) % w, (j + 1) * w + i) for j in range(nt - 1) for i in range(w)] + [tuple((nt - 1) * w + i for i in range(w))]; U = np.stack(np.meshgrid(np.linspace(0, 1.6, w), t), -1).reshape(-1, 2); a = V[F[0][1]] - V[F[0][0]]; L = [(V, F, U)]
    for i in range(pontas + soltos):
        so = i >= pontas; q = (i + .5) / pontas if not so else r.random(); ui = int(np.clip(q * (nu - 1) + r.normal(0, 2), 0, nu - 1)); j0 = int(nt * (r.uniform(.55, .78) if not so else r.uniform(.02, .5))); p = O[j0:, ui] + no[j0:, ui] * (.0015 if not so else np.linspace(0, r.uniform(.006, .016), nt - j0)[:, None]); d = p[-1] - p[-4]; d = d / np.linalg.norm(d); ex = r.uniform(.035, .11) if not so else r.uniform(0, .05); s = np.linspace(.15, 1, 9)[:, None]; cv = (Q[-1] - p[-1]) * .5; p = np.vstack([p, p[-1] + d * ex * s + cv * s ** 2 + np.array([0, -.01, 0]) * s ** 2]); p = p[::max(1, len(p) // 26)]; L.append(mecha(p, C, r.uniform(.007, .013) if not so else .0016, r.uniform(.003, .005) if not so else .001, None if not so else (lambda s: 1 - s ** 3 * .9), 0, 8 if not so else 4))
    return L
def dois_lados(C, V, BF, ey, yo, rim):
    """comprido, jogado para a frente do ombro esquerdo; uma parte menor no direito. yo = altura do ombro"""
    c = np.array([0, ey[1], ey[2] - .078]); K = Corpo(V, BF)
    def aro(a): p = c + [np.sin(a) * .084, rim(a) - ey[1] + .020, np.cos(a) * .104]; return K.fora(p[None], .010)[0][0]
    z = c[2]; y = ey[1]; L = massa(C, c, aro, (1.22, 4.15), [(.088, y + .01, z), (.100, y - .07, z + .005), (.112, yo + .055, z + .050), (.112, yo - .02, z + .125), (.108, yo - .14, z + .165), (.112, yo - .25, z + .170), (.100, yo - .33, z + .160)], [.07, .060, .050, .050, .052, .046, .020], [.03, .030, .028, .028, .030, .026, .010], [(-.1, 0, 1), (-.1, 0, 1), (-.5, 0, .9), (-1, 0, .3), (-1, 0, .1), (-1, 0, 0), (-1, 0, 0)], 3)
    L += massa(C, c, aro, (-1.22, -2.45), [(-.088, y + .01, z), (-.098, y - .07, z + .005), (-.110, yo + .05, z + .045), (-.112, yo - .02, z + .115), (-.112, yo - .12, z + .150), (-.104, yo - .20, z + .150)], [.06, .046, .036, .034, .032, .012], [.022, .022, .020, .020, .019, .006], [(.1, 0, 1), (.1, 0, 1), (.5, 0, .9), (1, 0, .3), (1, 0, .1), (1, 0, 0)], 7, 80, 56, 5, pontas=10, soltos=9)
    return junta(L)
