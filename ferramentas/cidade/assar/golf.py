"""Prepara o hatch detalhado (modelo que o usuário trouxe; fica fora do repositório) para gerador.js.
uso: python -I golf.py <cena.blend> <pasta das texturas> <saida.bin> <pasta tex de saída>
Coordenadas do jogo: +x esquerda, +y cima, +z frente. Separa porta, volante, rodas e luzes; sem emblemas nem marcas."""
import bpy, sys, json, struct, os
import numpy as np
from collections import defaultdict
cena, tx, sai, ptex = sys.argv[1:5]
bpy.ops.wm.open_mainfile(filepath=cena, use_scripts=False)
DZ, OUT = -.225, defaultdict(list)          # recuo que põe o volante onde a mão do boneco chega
def ler(o):
    m = o.data; m.calc_loop_triangles(); W = np.array(o.matrix_world); n = len(m.loops)
    v = np.empty(len(m.vertices) * 3); m.vertices.foreach_get('co', v); v = v.reshape(-1, 3) @ W[:3, :3].T + W[:3, 3]; v *= 100
    P = np.stack([v[:, 0], v[:, 2], -v[:, 1] + DZ], 1)
    N = np.empty(n * 3); m.corner_normals.foreach_get('vector', N); N = N.reshape(-1, 3) @ np.linalg.inv(W[:3, :3]); N = np.stack([N[:, 0], N[:, 2], -N[:, 1]], 1); N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-12
    U = []
    for l in m.uv_layers: a = np.empty(n * 2); l.data.foreach_get('uv', a); U.append(a.reshape(-1, 2))
    while len(U) < 2: U.append(U[0] if U else np.zeros((n, 2)))
    lv = np.empty(n, int); m.loops.foreach_get('vertex_index', lv); T = np.empty(len(m.loop_triangles) * 3, int); m.loop_triangles.foreach_get('loops', T); T = T.reshape(-1, 3)
    K = np.empty(len(T), int); m.loop_triangles.foreach_get('material_index', K)
    if np.linalg.det(W[:3, :3]) < 0: T = T[:, ::-1]
    # ilhas: pedaços soltos da malha
    _, q = np.unique(np.round(P, 4), axis=0, return_inverse=True); q = q.ravel(); F = q[lv[T]]; pai = np.arange(q.max() + 1)
    while True:
        a = pai.copy(); mn = pai[F].min(1)
        for c in range(3): np.minimum.at(pai, F[:, c], mn)
        pai = pai[pai]
        if (a == pai).all(): break
    I = pai[F[:, 0]]; L = {}
    for i in np.unique(I): p = P[lv[T[I == i]]].reshape(-1, 3); L[i] = (p.min(0), p.max(0))
    return P[lv], N, U, T, K, I, L, [x.name for x in m.materials]
def bota(g, k, P, N, U, T, uv2=False):
    T = T[(np.linalg.norm(P[T] - [0, 0, DZ], axis=2) > .02).all(1)] if g in ('corpo', 'porta') else T # pontos soltos na origem
    if len(T): i = T.ravel(); OUT[g, k].append((P[i], N[i], U[0][i], U[1][i] if uv2 else None))
porta = lambda lo, hi: (lo[0] + hi[0]) / 2 > .55 and lo[2] >= -.53 - .045 and hi[2] <= .90 - .045 and lo[1] >= .27 and hi[1] > .47
for o in bpy.data.objects:
    if o.type != 'MESH' or not len(o.data.polygons): continue
    n = o.name.replace('GTI:', '')
    if n.startswith(('Engine', 'Kit0_Badge', 'Kit0_Manuf', 'WindowInside')): continue
    P, N, U, T, K, I, L, M = ler(o)
    if n.startswith('polySurface'):
        i = int(n[11:])
        if i not in (1, 173, 518, 550): continue
        s = 1 if i in (1, 518) else -1; E = np.array([s * .764, .32, 1.505 + DZ]); Q = P - E
        if i < 500:
            t = np.radians(-1.5 * s); R = np.array([[np.cos(t), -np.sin(t), 0], [np.sin(t), np.cos(t), 0], [0, 0, 1]]); Q = Q @ R.T; N = N @ R.T        # tira a cambagem do modelo: torta, a roda bambeia ao girar
            r = np.hypot(Q[T][..., 1], Q[T][..., 2]).min(1); pn = r > .222; g = 'roda' if s > 0 else 'rodaD'
            bota(g, 'pneu', Q, N, U, T[pn]); bota(g, 'aroT', Q, N, U, T[~pn])
        else: bota('pinca' if s > 0 else 'pincaD', 'pinca', Q, N, U, T)
        continue
    dp = np.array([porta(*L[i]) for i in I]) & (not n.startswith('SeatBelt'))
    if n.startswith('Interior'):
        vo = np.array([L[i][0][0] > .15 and L[i][1][0] < .56 and L[i][0][1] > .75 and L[i][1][1] < 1.10 and L[i][0][2] > .225 and L[i][1][2] < .445 for i in I])
        for c, k in enumerate(('forroT', 'bancoA', 'bancoB')):
            for g, q in (('volante', vo), ('porta', dp & ~vo), ('corpo', ~dp & ~vo)): bota(g, k, P, N, U, T[q & (K == c)], True)
    elif n.startswith('Kit0_Base'): bota('corpo', 'breu', P, N, U, T[np.array([L[i][0][1] < .3 and L[i][1][0] - L[i][0][0] > 1.5 for i in I])])
    elif n.startswith('Light'): z = P[T][..., 2].mean(1); bota('corpo', 'farolT', P, N, U, T[z > 0], True); bota('corpo', 'lantT', P, N, U, T[z <= 0], True)
    elif n.startswith('Window'):
        for c, k in enumerate(('lente', 'vidroR', 'vidro')):
            for g, q in (('porta', dp), ('corpo', ~dp)): bota(g, k, P, N, U, T[q & (K == c)])
    else:
        k = 'tinta' if 'Paint' in n else 'plast' if 'Coloured' in n else 'cinto' if 'SeatBelt' in n else 'grade1' if 'Grille1' in n else 'grade2'
        for g, q in (('porta', dp), ('corpo', ~dp)): bota(g, k, P, N, U, T[q])
# volante: vem para o centro dele, sem a inclinação, para girar no eixo do jogo
Pv = np.concatenate([a[0] for (g, k), l in OUT.items() if g == 'volante' for a in l]); lo, hi = Pv.min(0), Pv.max(0); c = np.array([(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, 0]); X = Pv - Pv.mean(0); aro = Pv[np.hypot(Pv[:, 0] - c[0], Pv[:, 1] - c[1]) > .13]; w, v = np.linalg.eigh(np.cov((aro - aro.mean(0)).T)); nrm = v[:, 0] * np.sign(v[2, 0]); inc = np.arctan2(-nrm[1], nrm[2]); c = aro.mean(0); print('volante', c.round(3), 'incl', round(float(inc), 3), 'raio', np.round((hi[0] - lo[0]) / 2, 3))
C, S = np.cos(-inc), np.sin(-inc); R = np.array([[1, 0, 0], [0, C, -S], [0, S, C]])
for (g, k), l in OUT.items():
    if g == 'volante': OUT[g, k] = [((p - c) @ R.T, n @ R.T, u, u2) for p, n, u, u2 in l]
J, B, off, tot = {}, [], 0, 0
def soma(a):
    global off
    b = a.tobytes(); b += b'\0' * (-len(b) % 4); r = [off, a.size]; B.append(b); off += len(b); return r
for (g, k), l in OUT.items():
    P, N, U = (np.concatenate([a[i] for a in l]) for i in range(3)); dois = l[0][3] is not None; U2 = np.concatenate([a[3] for a in l]) if dois else None
    Z = np.concatenate([np.round(P, 5), np.round(N, 2), np.round(U, 4)] + ([np.round(U2, 4)] if dois else []), 1); _, i, q = np.unique(Z, axis=0, return_index=True, return_inverse=True); tot += len(q) // 3
    U = U.copy(); U[:, 1] = 1 - U[:, 1]; d = {'i': soma(q.ravel().astype('<u4' if len(i) > 65535 else '<u2')), 'b': len(i) > 65535, 'p': soma(P[i].astype('<f4')), 'n': soma((N[i] * 32767).astype('<i2')), 'u': soma(U[i].astype('<f4'))}
    if dois: U2 = U2.copy(); U2[:, 1] = 1 - U2[:, 1]; d['v'] = soma(U2[i].astype('<f4'))
    J.setdefault(g, {})[k] = d; print(g, k, len(q) // 3, len(i), P.min(0).round(2), P.max(0).round(2))
# texturas: apaga emblema, sigla e marca de pneu, e grava em webp
from PIL import Image, ImageDraw
def img(n, m='RGB'): return Image.open(os.path.join(tx, n)).convert(m)
def apaga(im, l, cor=None):
    d = ImageDraw.Draw(im); w, h = im.size
    for x0, y0, x1, y1, f in l: q = (x0 * w, y0 * h, x1 * w, y1 * h); c = cor or im.getpixel((int(max(0, q[0] - 3)), int((q[1] + q[3]) / 2))); (d.ellipse if f else d.rectangle)(q, fill=c)
    return im
def grava(im, n): im.save(os.path.join(ptex, n + '.webp'), quality=88, method=6)
r = img('Wheel1A_DiffuseAOSO.png'); a = np.asarray(r).astype(float); w = r.size[0]; Y, X = np.mgrid[:w, :w] / w; d = np.hypot(X - .5, Y - .5); a[(d > .285) & (d < .385)] = (30, 30, 31); a[(X < .27) & (Y > .73)] = (150, 152, 155); a[(Y < .06) & (X > .25) & (X < .43)] = (60, 60, 60); grava(Image.fromarray(a.astype('u1')), 'aro')
m = np.asarray(img('Volkswagen_GolfGTI_2014_Wheel1A_Material.png').resize((512, 512))).astype(float); mt = (m[..., 0] > m[..., 1] * .95) & (m.max(2) > 60); mt[375:, :140] = True; q = np.zeros((512, 512, 3), 'u1'); q[..., 1] = np.where(mt, 62, 190); q[..., 2] = np.where(mt, 235, 10); grava(Image.fromarray(q), 'aro_brilho')
grava(apaga(img('InteriorA_DiffuseAOSO.png'), [(.94, .07, 1, .24, 0), (.29, .415, .435, .465, 0)], (38, 38, 40)), 'forro')
grava(img('Volkswagen_GolfGTI_2014_InteriorA_Emissive.png'), 'forro_luz'); grava(apaga(img('Volkswagen_GolfGTI_2014_InteriorA_Normal.png'), [(.84, .05, 1, .26, 0), (.29, .415, .435, .465, 0)], (128, 128, 255)), 'forro_relevo')
grava(img('LightA_Diffuse.png'), 'farol'); grava(img('Volkswagen_GolfGTI_2014_LightA_Emissive.png'), 'farol_luz'); img('Global_Texture_Coloured_Diffuse_P.png').save(os.path.join(ptex, 'plast.png')); grava(img('Grrille1AO.png'), 'grade1'); grava(img('Volkswagen_GolfGTI_2014_Grille2A_DiffuseAOSO.png'), 'grade2')
h = json.dumps(J).encode(); h += b' ' * (-len(h) % 4); open(sai, 'wb').write(struct.pack('<I', len(h)) + h + b''.join(B)); print('triangulos', tot, 'bytes', os.path.getsize(sai))
