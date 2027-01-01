"""Roupa de verdade: nasce do corpo, ganha folga e cai com simulação de tecido. Punho, barra, capuz, bolso, cordão e tênis são peças próprias."""
from base import *
import json
from scipy.spatial import cKDTree
from cabelo import Corpo, fio
@__import__('functools').lru_cache(None)
def pesos():
    """pesos do esqueleto por vértice: nomes e matriz"""
    W = json.load(open(MP + '/rigs/standard/weights.mixamo.json'))['weights']; n = list(W); M = np.zeros((len(obj()[0]), len(n)), np.float32)
    for j, k in enumerate(n):
        for i, w in W[k]: M[int(i), j] = w
    M /= np.maximum(M.sum(1, keepdims=True), 1e-6); return [a.split(':')[1] for a in n], M
def ossos(V):
    R = json.load(open(MP + '/rigs/standard/rig.mixamo.json')); R = R.get('bones', R); onde = lambda h: V[h['vertex_indices']].mean(0) if 'vertex_indices' in h else centro(V, h['cube_name'][6:]); return {k.split(':')[1]: (onde(R[k]['head']), R[k]['parent'].split(':')[-1] if R[k]['parent'] else None) for k in R}
def W(*ns): n, M = pesos(); return M[:, [i for i, a in enumerate(n) if any(q in a for q in ns)]].sum(1)
def recorta(V, fs, ok):
    """faces cujo todos os vértices passam; devolve vértices próprios, faces e de onde vieram"""
    f = [q for q in fs if all(ok[a] for a in q)]; u = sorted({a for q in f for a in q}); m = {a: i for i, a in enumerate(u)}; return V[u].copy(), [tuple(m[a] for a in q) for q in f], np.array(u)
def viz(F, n):
    import scipy.sparse as sp; I, J = [], []
    for f in F:
        for k in range(len(f)): a, b = f[k], f[(k + 1) % len(f)]; I += [a, b]; J += [b, a]
    A = sp.csr_matrix((np.ones(len(I)), (I, J)), (n, n)); A.data[:] = 1; return sp.diags(1 / np.maximum(np.asarray(A.sum(1)).ravel(), 1)) @ A
def beira(F):
    """laços de borda, cada um em ordem"""
    from collections import Counter; c = Counter(); d = {}
    for f in F:
        for k in range(len(f)): a, b = f[k], f[(k + 1) % len(f)]; c[frozenset((a, b))] += 1; d[frozenset((a, b))] = (a, b)
    nx = {d[e][0]: d[e][1] for e, n in c.items() if n == 1}; L = []
    while nx:
        a = next(iter(nx)); l = [a]; 
        while l[-1] in nx: b = nx.pop(l[-1]); (l.append(b) if b != a else None); 
        L.append(l)
    return [l for l in L if len(l) > 6]
def divide(V, F, extra=None):
    """divide cada face em quatro, com curva suave"""
    import bpy; import bmesh
    m = bpy.data.meshes.new('t'); m.from_pydata(V.tolist(), [], F); b = bmesh.new(); b.from_mesh(m); bmesh.ops.subdivide_edges(b, edges=b.edges[:], cuts=1, use_grid_fill=True, smooth=.6); b.verts.index_update(); P = np.array([v.co[:] for v in b.verts]); Q = [tuple(v.index for v in f.verts) for f in b.faces]; b.free(); return P, Q
def solta(V, F, C, folga, voltas=25, minimo=.007):
    """tira a roupa da pele: folga por vértice, alisa as curvas do corpo e mantém para fora"""
    A = viz(F, len(V)); P, N = C.fora(V, 0); P = V + N * np.asarray(folga)[:, None]; bo = [np.array(l) for l in beira(F)]; fixa = []
    for l in bo:
        q = P[l].copy()
        for _ in range(14): q = (np.roll(q, 1, 0) + q * 2 + np.roll(q, -1, 0)) / 4
        fixa.append(q)
    for i in range(voltas):
        P = P * .45 + (A @ P) * .55
        for l, q in zip(bo, fixa): P[l] = q
        P = C.fora(P, np.maximum(minimo, np.asarray(folga) * .55))[0]
    return P
def apara(V, F, y, cima=False):
    """deixa a borda na altura y, em linha reta"""
    V = V.copy()
    for l in beira(F):
        if abs(V[l].mean(0)[0]) < .05 and abs(V[l].mean(0)[1] - y) < .05: V[l, 1] = y
    return V
def simula(V, F, corpoV, corpoF, pino, sobra=.10, quadros=42, rigido=6, grav=.6):
    """tecido caindo sobre o corpo. pino 1 = preso; sobra = quanto pano a mais, que vira dobra"""
    import bpy; s = bpy.context.scene; o = []
    def m(nome, V, F): a = bpy.data.meshes.new(nome); a.from_pydata([(float(v[0]), -float(v[2]), float(v[1])) for v in V], [], [list(map(int, f)) for f in F]); a.update(); b = bpy.data.objects.new(nome, a); s.collection.objects.link(b); o.append(b); return b
    b = m('sb', corpoV, corpoF); b.modifiers.new('c', 'COLLISION'); b.collision.thickness_outer = .004; b.collision.cloth_friction = 12
    p = m('sp', V, F); g = p.vertex_groups.new(name='pino'); [g.add([i], float(w), 'REPLACE') for i, w in enumerate(pino) if w > 0]; k = p.modifiers.new('t', 'CLOTH'); q = k.settings; q.quality = 7; q.mass = .35; q.tension_stiffness = q.compression_stiffness = 22; q.shear_stiffness = 8; q.bending_stiffness = rigido; q.tension_damping = q.compression_damping = 12; q.air_damping = 3; q.vertex_group_mass = 'pino'; q.pin_stiffness = 1; q.shrink_min = -sobra; q.effector_weights.gravity = grav; k.collision_settings.distance_min = .004; k.collision_settings.collision_quality = 3; k.collision_settings.use_self_collision = False; k.point_cache.frame_end = quadros
    for i in range(1, quadros + 1): s.frame_set(i)
    e = p.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); R = np.array([(v.co.x, v.co.z, -v.co.y) for v in e.vertices])
    for a in o: bpy.data.objects.remove(a, do_unlink=True)
    s.frame_set(1); return R
def tubo(P, r, lados=8, ponta=True):
    P = np.asarray(P); T = np.gradient(P, axis=0); T /= np.maximum(np.linalg.norm(T, axis=1, keepdims=True), 1e-9); a = np.cross(T, [.31, .2, .93]); a /= np.linalg.norm(a, axis=1, keepdims=True); b = np.cross(T, a); r = np.broadcast_to(r, len(P)); V = np.vstack([P[j] + r[j] * (a[j] * np.cos(t) + b[j] * np.sin(t)) for j in range(len(P)) for t in np.arange(lados) / lados * 2 * np.pi]); F = [(j * lados + k, j * lados + (k + 1) % lados, (j + 1) * lados + (k + 1) % lados, (j + 1) * lados + k) for j in range(len(P) - 1) for k in range(lados)]
    if ponta: F += [tuple(range(lados))[::-1], tuple((len(P) - 1) * lados + k for k in range(lados))]
    return V, F
def canelado(L, baixo, comp, C, n=128, aper=.86, gros=.0012, fecha=None):
    """barra ou punho canelado: sai do laço L na direção 'baixo', aperta e tem gomos"""
    L = np.asarray(L); d = np.r_[0, np.cumsum(np.linalg.norm(np.roll(L, -1, 0) - L, axis=1))]; t = np.linspace(0, d[-1], n, endpoint=False); Q = np.vstack([L, L[:1]]); R = np.array([np.interp(t, d, Q[:, k]) for k in range(3)]).T; c = R.mean(0); K = 9; Vs = []; b = np.array(baixo, float); b /= np.linalg.norm(b)
    for _ in range(6): R = (np.roll(R, 1, 0) + R * 2 + np.roll(R, -1, 0)) / 4
    for j in range(K):
        s = j / (K - 1); e = aper + (1 - aper) * (1 - min(1, s * 3)) ** 2; q = c + (R - c) * e; q = q + b * comp * s; r = q - (c + b * comp * s); r -= b * (r @ b)[:, None]; r /= np.maximum(np.linalg.norm(r, axis=1, keepdims=True), 1e-9); q = C.fora(q, .0045)[0]; q = q + r * (gros * (np.arange(n) % 2 * 2 - 1) * min(1, s * 5) * min(1, (1 - s) * 6) + .0025 * np.sin(np.pi * min(1, s * 1.1)))[:, None]; Vs.append(q)
    Vs.append(Vs[-1] + b * -.0008 - r * .004); F = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(K) for i in range(n)]; return np.vstack(Vs), F
