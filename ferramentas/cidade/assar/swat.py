"""Camburão que o usuário trouxe (fora do repositório) para swat.js. uso: <python com bpy, numpy e PIL> -I swat.py <Vehicle.fbx> <textura.png> <pasta dados>
Sai dados/swat.bin (corpo, sirE, sirD, roda) e dados/swat/cor.webp. As portas vêm abertas no modelo: aqui elas fecham."""
import bpy, sys, os, json, struct
import numpy as np
from PIL import Image
arq, tex, dados = sys.argv[1:4]; bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.fbx(filepath=arq); os.makedirs(os.path.join(dados, 'swat'), exist_ok=True); K = .86; OUT = {}; info = {}
for ob in [o for o in bpy.data.objects if o.type == 'MESH']:
    me = ob.data; me.calc_loop_triangles(); g = lambda o, k, c, t: (lambda a: (o.foreach_get(k, a), a)[1])(np.empty(len(o) * c, t)); M = np.array(ob.matrix_world); v = g(me.vertices, 'co', 3, 'f').reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]; T = g(me.loop_triangles, 'vertices', 3, 'i').reshape(-1, 3); L = g(me.loop_triangles, 'loops', 3, 'i').reshape(-1, 3); n = g(me.corner_normals, 'vector', 3, 'f').reshape(-1, 3) @ np.linalg.inv(M[:3, :3]); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9; uv = g(me.uv_layers[0].data, 'uv', 2, 'f').reshape(-1, 2) * [1, -1] + [0, 1]
    if np.linalg.det(M[:3, :3]) < 0: T, L = T[:, ::-1], L[:, ::-1]
    nm = ob.name.replace('_LOD0', ''); print(nm, 'origem', M[:3, 3].round(2), v.min(0).round(2), v.max(0).round(2))
    if nm.startswith('Door'):
        s = 1 if v[:, 0].mean() > 0 else -1; fr = 'F' in nm; h = np.array([v[:, 0].min() if s > 0 else v[:, 0].max(), v[:, 1].min() if fr else v[:, 1].min(), 0]); h = np.array([M[0, 3], M[1, 3], 0]); a = s * np.pi / 2; R = np.array([[np.cos(a), -np.sin(a), 0], [np.sin(a), np.cos(a), 0], [0, 0, 1]]); v = (v - h) @ R.T + h; n = n @ R.T; print('  fechada', v.min(0).round(2), v.max(0).round(2))
    e = np.array([1, 1, -1]); v = v[:, [0, 2, 1]] * e * K; n = n[:, [0, 2, 1]] * e; P, N, U = v[T], n[L], uv[L]; gr = 'corpo'
    if nm.startswith('Wheel'):
        if 'R_' in ob.name.replace('Wheel_', ''): pass
        c = (v.min(0) + v.max(0)) / 2; info[nm] = [round(float(x), 3) for x in (*c, (v[:, 1].max() - v[:, 1].min()) / 2)]
        if nm != 'Wheel_FL': continue
        gr = 'roda'; P = P - c
    if 'siren' in nm:
        for q, w in (('sirE', P.mean(1)[:, 0] > 0), ('sirD', P.mean(1)[:, 0] <= 0)): OUT.setdefault(q, []).append((P[w], N[w], U[w]))
        continue
    OUT.setdefault(gr, []).append((P, N, U))
chao = min(info[k][1] - info[k][3] for k in info); H, S, off = {}, [], 0
def soma(a):
    global off
    x = a.tobytes(); x += b'\0' * (-len(x) % 4); r = [off, a.size]; S.append(x); off += len(x); return r
for g_, l in OUT.items():
    P, N, U = (np.concatenate([a[i] for a in l]).reshape(-1, 3 if i < 2 else 2) for i in range(3)); P = P - ([0, chao, 0] if g_ != 'roda' else 0)
    if g_ == 'corpo':                                          # chapa grande demais não amassa: divide até 45 cm
        t = np.concatenate([P, N, U], 1).reshape(-1, 3, 8)
        for _ in range(8):
            d = np.stack([np.linalg.norm(t[:, i, :3] - t[:, (i + 1) % 3, :3], axis=1) for i in range(3)], 1); m = d.max(1) > .45
            if not m.any(): break
            i = d[m].argmax(1); r = np.arange(m.sum()); A, B, C = t[m][r, i], t[m][r, (i + 1) % 3], t[m][r, (i + 2) % 3]; X = (A + B) / 2; t = np.concatenate([t[~m], np.stack([A, X, C], 1), np.stack([X, B, C], 1)])
        t = t.reshape(-1, 8); P, N, U = t[:, :3], t[:, 3:6], t[:, 6:]
    _, i, q = np.unique(np.concatenate([P.round(4), N.round(2), U.round(4)], 1), axis=0, return_index=True, return_inverse=True); H[g_] = {'m': {'i': soma(q.ravel().astype('<u2')), 'b': False, 'p': soma(P[i].astype('<f4')), 'n': soma((np.clip(N[i], -1, 1) * 32767).astype('<i2')), 'u': soma(U[i].astype('<f4'))}}; assert len(i) < 65536; print(g_, len(q.ravel()) // 3, P.min(0).round(2), P.max(0).round(2))
for k in info: info[k][1] -= chao
h = json.dumps(H).encode(); h += b' ' * (-len(h) % 4); open(os.path.join(dados, 'swat.bin'), 'wb').write(struct.pack('<I', len(h)) + h + b''.join(S)); Image.open(tex).convert('RGB').save(os.path.join(dados, 'swat', 'cor.webp'), quality=90); print('INFO', json.dumps(info))
