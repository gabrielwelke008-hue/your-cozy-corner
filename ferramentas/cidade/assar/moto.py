"""Prepara a moto que o usuário trouxe (fica fora do repositório) para moto.js.
uso: <python com bpy, numpy e PIL> -I moto.py <modelo.fbx> <pasta das texturas> <pasta dados de saída>
Sai dados/moto.bin e dados/moto/atlas.webp e atlas_orm.webp. Peças: pint e tampa (pintadas), resto, garfo (tudo que vira com o guidão), roda, rodaT, frente e tras (luzes)."""
import bpy, sys, os, json, struct
import numpy as np
from PIL import Image
from collections import defaultdict
arq, ptex, dados = sys.argv[1:4]; bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.fbx(filepath=arq); os.makedirs(os.path.join(dados, 'moto'), exist_ok=True)
T = 2048; A = np.zeros((T, T, 3)); O = np.zeros((T, T, 3)); O[..., 0] = 1; le = lambda n: Image.open(os.path.join(ptex, n + '.png'))
masc = np.asarray(le('bike_ducati_xdiavel_s_occ_mk1').convert('L')) / 255.
LUG = {'occ': ('bike_ducati_xdiavel_s_occ', 0, 0, 1024), 'df': ('bike_ducati_xdiavel_s_df', 1024, 0, 1024), 'pneu': ('bike_tyre_df', 0, 1032, 512), 'luz': ('bike_ducati_xdiavel_s_glows', 520, 1032, 256)}
for k, (n, x, y, s) in LUG.items():
    I = np.asarray(le(n).convert('RGB').resize((s, s), Image.LANCZOS)) / 255.; A[y:y + s, x:x + s] = I if k != 'pneu' else I * .55; l = I.max(-1)
    O[y:y + s, x:x + s, 1] = .9 if k == 'pneu' else np.clip(.55 - l * .3, .2, .6); O[y:y + s, x:x + s, 2] = 0 if k in ('pneu', 'luz') else np.clip((l - .12) * 2.2, 0, .9)
CEL = {'branco': ((1, 1, 1), .5, 0), 'vidro': ((.03, .035, .04), .06, .1), 'cromo': ((.75, .76, .78), .15, 1), 'preto': ((.04, .04, .045), .5, 0)}
for i, (k, (c, r, m)) in enumerate(CEL.items()): A[1600:1632, i * 40:i * 40 + 32] = c; O[1600:1632, i * 40:i * 40 + 32, 1:] = r, m
cel = {k: np.array([i * 40 + 16, 1616]) / T for i, k in enumerate(CEL)}
def ilhas(w, n):
    p = np.arange(n)
    while True:
        a = p[w].min(1); q = p.copy(); [np.minimum.at(q, w[:, j], a) for j in range(3)]; q = q[q]
        if (q == p).all(): return p[w[:, 0]]
        p = q
OUT = defaultdict(list)
for ob, NV in [(o, nv) for nv in ('', 'L') for o in bpy.data.objects if o.type == 'MESH' and len(o.data.polygons)]:     # L: versão leve, para o trânsito
    if NV and len(ob.data.polygons) > 200: ob.modifiers.new('d', 'DECIMATE').ratio = .24
    me = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); me.calc_loop_triangles(); g = lambda o, k, c, t: (lambda a: (o.foreach_get(k, a), a)[1])(np.empty(len(o) * c, t)); M = np.array(ob.matrix_world); v = g(me.vertices, 'co', 3, 'f').reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]; e = np.array([1, 1, -1]); v = v[:, [0, 2, 1]] * e
    t = g(me.loop_triangles, 'vertices', 3, 'i').reshape(-1, 3); L = g(me.loop_triangles, 'loops', 3, 'i').reshape(-1, 3); n = g(me.corner_normals, 'vector', 3, 'f').reshape(-1, 3) @ np.linalg.inv(M[:3, :3]); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12; n = n[:, [0, 2, 1]] * e
    if np.linalg.det(M[:3, :3]) < 0: t, L = t[:, ::-1], L[:, ::-1]
    u = (g(me.uv_layers[0].data, 'uv', 2, 'f').reshape(-1, 2) * [1, -1] + [0, 1])[L] if me.uv_layers else np.zeros((len(t), 3, 2)); P, N = v[t], n[L]; _, w = np.unique(np.round(v, 4), axis=0, return_inverse=True); w = w.ravel()[t]; I = ilhas(w, w.max() + 1); nm = ob.name; q = u.mean(1) % 1; u = u - np.floor(u.mean(1, keepdims=True))
    onde = {'Material.001': 'occ', 'Material.002': 'df', 'Material.003': 'pneu', 'Material.004': 'luz'}.get(ob.material_slots[0].material.name if ob.material_slots and ob.material_slots[0].material else '', None)
    if onde: _, x, y, s = LUG[onde]; uv = (np.clip(u, 0, 1) * (s - 1) + [x + .5, y + .5]) / T
    else: uv = np.zeros_like(u); uv[:] = cel['vidro' if 'glass' in nm else 'cromo' if 'chrome' in nm else 'preto']
    pt = np.zeros(len(t), bool)
    if onde == 'occ': pt = masc[(q[:, 1] * 511).astype(int), (q[:, 0] * 511).astype(int)] > .5
    for i in np.unique(I):
        k = I == i; a, b = P[k].min((0, 1)), P[k].max((0, 1)); c = (a + b) / 2
        if 'glows' in nm:
            if b[2] > 1 or b[0] - a[0] > .45 or b[1] - a[1] > .3 or 'reverse' in nm or 'back' in nm and 'front' not in nm: continue
            gr = 'frente' if c[2] > .4 else 'tras' if c[2] < -.4 and 'brakes' in nm else None
            if not gr: continue
            OUT[gr + NV].append((P[k], N[k], uv[k])); continue
        if 'Wheel' in nm: gr = 'roda' if 'Wheel_F' in nm else 'rodaT'; OUT[gr + NV].append((P[k] - [0, .3, .807] if gr == 'roda' else P[k] - [0, .323, -.808], N[k], uv[k])); continue
        if 'licenseplate' in nm: uv[k] = cel['branco']
        vira = nm.startswith(('skinned', 'glass')) and (c[1] > .9 and c[2] > .1 or c[2] > .42); f = pt & k
        for z, gr in ((f, 'tampa' if vira else 'pint'), (k & ~f, 'garfo' if vira else 'resto')):
            if z.any(): OUT[gr + NV].append((P[z], N[z], uv[z]))
H, L, off, tot = {}, [], 0, 0
def soma(a):
    global off
    x = a.tobytes(); x += b'\0' * (-len(x) % 4); r = [off, a.size]; L.append(x); off += len(x); return r
for g_, l in OUT.items():
    P, N, U = (np.concatenate([a[i] for a in l]).reshape(-1, 3 if i < 2 else 2) for i in range(3)); _, i, q = np.unique(np.concatenate([np.round(P, 5), np.round(N, 2), np.round(U, 4)], 1), axis=0, return_index=True, return_inverse=True); q = q.ravel(); tot += len(q) // 3
    H[g_] = {'m': {'i': soma(q.astype('<u2')), 'b': False, 'p': soma(P[i].astype('<f4')), 'n': soma((np.clip(N[i], -1, 1) * 32767).astype('<i2')), 'u': soma(U[i].astype('<f4'))}}; assert len(i) < 65536; print(g_, len(q) // 3, P.min(0).round(2), P.max(0).round(2))
h = json.dumps(H).encode(); h += b' ' * (-len(h) % 4); open(os.path.join(dados, 'moto.bin'), 'wb').write(struct.pack('<I', len(h)) + h + b''.join(L)); print('triangulos', tot)
D = os.path.join(dados, 'moto'); A[666:702, 1938:1980] = A[255:304, 966:1023] = A[158:178, 978:1023] = .06; Image.fromarray((A * 255).astype('u1')).save(os.path.join(D, 'atlas.webp'), quality=90); Image.fromarray((O * 255).astype('u1')).save(os.path.join(D, 'atlas_orm.webp'), quality=90)
