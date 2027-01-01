# Formas básicas para montar a cidade: tudo vira triângulos separados por material, com cor por vértice e medidas em metros.
# Eixos: x = para o mar, y = ao longo da rua (norte), z = altura.
import math, random
import numpy as np

class Malha:
    def __init__(s): s.m = {}
    def _b(s, mat): return s.m.setdefault(mat, dict(p=[], n=[], u=[], c=[], i=[], q=0))
    def grade(s, mat, P, N, U, cor, nx, ny):
        """malha (nx+1)x(ny+1) de pontos já prontos"""
        b = s._b(mat); q = b['q']; k = (nx + 1) * (ny + 1)
        b['p'].append(np.asarray(P, np.float32).reshape(-1, 3)); b['n'].append(np.asarray(N, np.float32).reshape(-1, 3)); b['u'].append(np.asarray(U, np.float32).reshape(-1, 2))
        c = np.asarray(cor, np.float32); b['c'].append(np.broadcast_to(c, (k, 3)).copy() if c.ndim == 1 else c.reshape(-1, 3))
        i, j = np.meshgrid(np.arange(nx), np.arange(ny)); a = (j * (nx + 1) + i).ravel() + q
        b['i'].append(np.stack([a, a + 1, a + nx + 2, a, a + nx + 2, a + nx + 1], 1).reshape(-1)); b['q'] += k
    def quad(s, mat, a, b, c, d, cor=(1, 1, 1), sub=.6, uv=None, vira=False):
        """a-b-c-d no sentido anti-horário visto de fora"""
        a, b, c, d = (np.asarray(v, np.float64) for v in (a, b, c, d))
        n = np.cross(b - a, d - a); l = np.linalg.norm(n)
        if l < 1e-9: n = np.cross(c - a, d - a); l = np.linalg.norm(n) or 1
        n = n / l; lu = max(np.linalg.norm(b - a), np.linalg.norm(c - d)); lv = max(np.linalg.norm(d - a), np.linalg.norm(c - b))
        nx = max(1, int(round(lu / sub))) if sub else 1; ny = max(1, int(round(lv / sub))) if sub else 1
        S, T = np.meshgrid(np.linspace(0, 1, nx + 1), np.linspace(0, 1, ny + 1)); S = S[..., None]; T = T[..., None]
        P = (a * (1 - S) + b * S) * (1 - T) + (d * (1 - S) + c * S) * T
        if uv is None:
            k = np.argmax(np.abs(n)); U = P[..., [0, 1]] if k == 2 else P[..., [1, 2]] if k == 0 else P[..., [0, 2]]
        else: U = np.concatenate([S * uv[0], T * uv[1]], -1)
        s.grade(mat, P, np.broadcast_to(n, P.shape), U, cor, nx, ny)
    def caixa(s, mat, x0, x1, y0, y1, z0, z1, cor=(1, 1, 1), sub=.7, faces='xXyYZ'):
        if 'x' in faces: s.quad(mat, (x0, y1, z0), (x0, y0, z0), (x0, y0, z1), (x0, y1, z1), cor, sub)
        if 'X' in faces: s.quad(mat, (x1, y0, z0), (x1, y1, z0), (x1, y1, z1), (x1, y0, z1), cor, sub)
        if 'y' in faces: s.quad(mat, (x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1), cor, sub)
        if 'Y' in faces: s.quad(mat, (x1, y1, z0), (x0, y1, z0), (x0, y1, z1), (x1, y1, z1), cor, sub)
        if 'Z' in faces: s.quad(mat, (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1), cor, sub)
        if 'z' in faces: s.quad(mat, (x0, y1, z0), (x1, y1, z0), (x1, y0, z0), (x0, y0, z0), cor, sub)
    def torno(s, mat, c, perfil, cor=(1, 1, 1), lados=12, eixo=None, a0=0, a1=2 * math.pi, cores=None):
        """gira um perfil [(raio, altura)] em volta do eixo z (ou de outro eixo)"""
        r = np.array([p[0] for p in perfil]); h = np.array([p[1] for p in perfil]); A = np.linspace(a0, a1, lados + 1)
        P = np.stack([np.outer(r, np.cos(A)), np.outer(r, np.sin(A)), np.repeat(h[:, None], lados + 1, 1)], -1)
        dr = np.gradient(r); dh = np.gradient(h); n = np.stack([np.outer(dh, np.cos(A)), np.outer(dh, np.sin(A)), np.repeat(-dr[:, None], lados + 1, 1)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True) + 1e-9
        acc = np.concatenate([[0], np.cumsum(np.hypot(np.diff(r), np.diff(h)))]); U = np.stack([np.outer(np.full(len(r), max(r.max(), .01)), A), np.repeat(acc[:, None], lados + 1, 1)], -1)
        if eixo is not None: M = base(eixo); P = P @ M; n = n @ M
        C = np.asarray(cor, float) if cores is None else np.repeat(np.asarray(cores, float)[:, None], lados + 1, 1)
        s.grade(mat, P + np.asarray(c, float), n, U, C, lados, len(r) - 1)
    def tubo(s, mat, pts, r, cor=(1, 1, 1), lados=8, tampa=False):
        pts = [np.asarray(p, float) for p in pts]; R = r if isinstance(r, (list, tuple)) else [r] * len(pts); P = []; N = []; U = []; L = 0; ref = None
        for k, p in enumerate(pts):
            t = pts[min(k + 1, len(pts) - 1)] - pts[max(k - 1, 0)]; t /= np.linalg.norm(t) + 1e-9
            if ref is None: ref = np.array([0, 0, 1.]) if abs(t[2]) < .9 else np.array([1., 0, 0])
            a = np.cross(t, ref) if k == 0 else a - t * (a @ t); a /= np.linalg.norm(a) + 1e-9; b = np.cross(t, a) # o giro acompanha a curva: nunca achata
            if k: L += np.linalg.norm(p - pts[k - 1])
            for i in range(lados + 1): g = i / lados * 2 * math.pi; n = a * math.cos(g) + b * math.sin(g); P.append(p + n * R[k]); N.append(n); U.append((g * R[0], L))
        s.grade(mat, P, N, U, cor, lados, len(pts) - 1)
        if tampa:
            for k, sg in ((0, -1), (len(pts) - 1, 1)): s.disco(mat, pts[k], R[k], (pts[-1] - pts[-2] if k else pts[0] - pts[1]), cor, lados)
    def disco(s, mat, c, r, n=(0, 0, 1), cor=(1, 1, 1), lados=16, r0=0):
        M = base(n); A = np.linspace(0, 2 * math.pi, lados + 1); O = np.stack([np.cos(A), np.sin(A), A * 0], 1); P = np.stack([O * r0, O * r]) ; n = np.asarray(n, float); n = n / np.linalg.norm(n)
        # de fora para dentro para a face olhar para n
        s.grade(mat, P[::-1] @ M + np.asarray(c, float), np.broadcast_to(n, P.shape), P[::-1][..., :2], cor, lados, 1)
    def poligono(s, mat, pts, z, cor=(1, 1, 1), sub=0):
        """polígono convexo deitado"""
        c = np.mean(pts, 0)
        for k in range(len(pts)):
            a, b = pts[k], pts[(k + 1) % len(pts)]; s.quad(mat, (*c, z), (*a, z), (*b, z), (*c, z), cor, sub)
    def junta(s, o, M=None, t=(0, 0, 0), esc=1, cor=None):
        """copia outra malha para dentro desta"""
        M = np.eye(3) if M is None else M
        for mat, b in o.m.items():
            d = s._b(mat); q = d['q']; P = np.concatenate(b['p']) * esc @ M + np.asarray(t, float); C = np.concatenate(b['c']); C = C * np.asarray(cor) if cor is not None else C
            d['p'].append(P.astype(np.float32)); d['n'].append((np.concatenate(b['n']) @ M).astype(np.float32)); d['u'].append(np.concatenate(b['u'])); d['c'].append(C.astype(np.float32)); d['i'].append(np.concatenate(b['i']) + q); d['q'] += len(P)
    def fecha(s):
        return {k: dict(p=np.concatenate(b['p']).astype(np.float32), n=np.concatenate(b['n']).astype(np.float32), u=np.concatenate(b['u']).astype(np.float32), c=np.concatenate(b['c']).astype(np.float32), i=np.concatenate(b['i']).astype(np.uint32)) for k, b in s.m.items() if b['q']}

def base(n):
    """linhas = eixos x, y, z de um sistema cujo z aponta para n"""
    n = np.asarray(n, float); n = n / np.linalg.norm(n); a = np.array([1., 0, 0]) if abs(n[0]) < .9 else np.array([0, 1., 0]); x = np.cross(a, n); x /= np.linalg.norm(x); return np.stack([x, np.cross(n, x), n])
def giro(a): c, s = math.cos(a), math.sin(a); return np.array([[c, s, 0], [-s, c, 0], [0, 0, 1.]])

class Rumo:
    """caminho da parede visto de cima. s = metros ao longo; fora = lado direito de quem anda."""
    def __init__(r, pts, arco=None):
        r.p = np.asarray(pts, float); d = np.diff(r.p, axis=0); l = np.hypot(d[:, 0], d[:, 1]); r.s = np.concatenate([[0], np.cumsum(l)]); r.L = r.s[-1]; r.d = d / l[:, None]
        nf = np.stack([r.d[:, 1], -r.d[:, 0]], 1); r.nf = nf; r.nv = np.empty_like(r.p); r.nv[0] = nf[0]; r.nv[-1] = nf[-1]; r.e = np.ones(len(r.p))
        for k in range(1, len(r.p) - 1): m = nf[k - 1] + nf[k]; m /= np.linalg.norm(m); r.nv[k] = m; r.e[k] = 1 / max(.3, m @ nf[k])
        r.liso = [False] + [nf[k - 1] @ nf[k] > .8 for k in range(1, len(r.p) - 1)] + [False]
    def cortes(r, a, b, passo): # quebra nos cantos e a cada passo
        q = [a] + [x for x in r.s if a + 1e-4 < x < b - 1e-4] + [b]; o = [a]
        for x, y in zip(q, q[1:]): n = max(1, int(round((y - x) / passo))) if passo else 1; o += [x + (y - x) * (k + 1) / n for k in range(n)]
        return o
    def em(r, s, o, lado=0):
        """ponto a s metros, afastado o da parede"""
        k = int(np.clip(np.searchsorted(r.s, s, 'right') - 1, 0, len(r.d) - 1))
        if lado < 0 and k and s - r.s[k] < 1e-6: k -= 1
        t = (s - r.s[k]) / (r.s[k + 1] - r.s[k]); a = r.p[k] + r.nv[k] * r.e[k] * o; b = r.p[k + 1] + r.nv[k + 1] * r.e[k + 1] * o
        na = r.nv[k] if r.liso[k] else r.nf[k]; nb = r.nv[k + 1] if r.liso[k + 1] else r.nf[k]; n = na * (1 - t) + nb * t; return a * (1 - t) + b * t, n / np.linalg.norm(n)
    def face(r, M, mat, a, b, z0, z1, o, cor, sub=.7):
        C = r.cortes(a, b, sub); nz = max(1, int(round((z1 - z0) / sub))) if sub else 1; Z = np.linspace(z0, z1, nz + 1)
        for x, y in zip(C, C[1:]):
            p, n = r.em(x, o); q, m = r.em(y, o, -1); P = []; N = []; U = []
            for z in Z: P += [(*p, z), (*q, z)]; N += [(*n, 0), (*m, 0)]; U += [(x, z), (y, z)]
            M.grade(mat, P, N, U, cor, 1, nz)
    def barra(r, M, mat, a, b, z0, z1, o0, o1, cor, sub=.9, tampas=True, baixo=True, cima=True):
        """friso, marquise, faixa: um volume que acompanha a parede"""
        r.face(M, mat, a, b, z0, z1, o1, cor, sub); C = r.cortes(a, b, sub)
        for x, y in zip(C, C[1:]):
            p0, _ = r.em(x, o0); p1, _ = r.em(x, o1); q0, _ = r.em(y, o0, -1); q1, _ = r.em(y, o1, -1)
            if cima: M.quad(mat, (*p1, z1), (*q1, z1), (*q0, z1), (*p0, z1), cor, 0)
            if baixo: M.quad(mat, (*p0, z0), (*q0, z0), (*q1, z0), (*p1, z0), cor, 0)
        if tampas:
            p0, _ = r.em(a, o0); p1, _ = r.em(a, o1); q0, _ = r.em(b, o0, -1); q1, _ = r.em(b, o1, -1)
            M.quad(mat, (*p0, z0), (*p1, z0), (*p1, z1), (*p0, z1), cor, 0); M.quad(mat, (*q1, z0), (*q0, z0), (*q0, z1), (*q1, z1), cor, 0)
    def parede(r, M, mat, z0, z1, furos, cor, sub=.7, a=0, b=None, fundo=.2, corF=None, o=0):
        """parede com aberturas [(s0, s1, z0, z1)] e a espessura delas"""
        b = r.L if b is None else b; furos = [f for f in furos if f[1] > a and f[0] < b and f[2] < z1 and f[3] > z0]
        S = sorted({round(x, 4) for x in [a, b] + [f[0] for f in furos] + [f[1] for f in furos]}); Z = sorted({round(x, 4) for x in [z0, z1] + [f[2] for f in furos] + [f[3] for f in furos]})
        for s0, s1 in zip(S, S[1:]):
            k = 0
            while k < len(Z) - 1: # junta as faixas cheias na vertical
                livre = lambda j: not any(f[0] - 1e-3 <= s0 and s1 <= f[1] + 1e-3 and f[2] - 1e-3 <= Z[j] and Z[j + 1] <= f[3] + 1e-3 for f in furos)
                if not livre(k): k += 1; continue
                j = k
                while j < len(Z) - 1 and livre(j): j += 1
                r.face(M, mat, s0, s1, Z[k], Z[j], o, cor, sub); k = j
        cf = corF or cor
        for f in furos:
            C = r.cortes(f[0], f[1], sub); A = [(r.em(x, o)[0], r.em(x, o - fundo)[0]) for x in C]
            for (p, pi), (q, qi) in zip(A, A[1:]): M.quad(mat, (*pi, f[2]), (*p, f[2]), (*q, f[2]), (*qi, f[2]), cf, 0) if False else M.quad(mat, (*p, f[2]), (*q, f[2]), (*qi, f[2]), (*pi, f[2]), cf, 0); M.quad(mat, (*pi, f[3]), (*qi, f[3]), (*q, f[3]), (*p, f[3]), cf, 0)
            (p, pi), (q, qi) = A[0], A[-1]; M.quad(mat, (*p, f[2]), (*pi, f[2]), (*pi, f[3]), (*p, f[3]), cf, 0); M.quad(mat, (*qi, f[2]), (*q, f[2]), (*q, f[3]), (*qi, f[3]), cf, 0)

def frente(x, y0, y1, raio0=0, raio1=0, fundo=6, n=7):
    """contorno da frente: volta do lado sul, frente para o mar (+x), volta do lado norte. Anda de sul para norte com o lado de fora em +x"""
    P = [(x - fundo, y0)]
    if raio0: P += [(x - raio0 + raio0 * math.sin(t), y0 + raio0 - raio0 * math.cos(t)) for t in np.linspace(0, math.pi / 2, n)]
    else: P.append((x, y0))
    if raio1: P += [(x - raio1 + raio1 * math.cos(t), y1 - raio1 + raio1 * math.sin(t)) for t in np.linspace(0, math.pi / 2, n)]
    else: P.append((x, y1))
    P.append((x - fundo, y1)); return Rumo(P)
