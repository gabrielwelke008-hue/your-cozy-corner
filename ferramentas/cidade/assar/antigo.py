"""Prepara o sedã clássico (modelo que o usuário trouxe; fica fora do repositório) para antigo.js.
uso: python -I antigo.py <modelo.fbx> <pasta das texturas> <saida.bin> <pasta tex de saída>
Coordenadas do jogo: +x esquerda, +y cima, +z frente. O modelo só tem a casca: bancos, painel e volante vêm de gerador.js.
As portas saem pela tira preta que o modelo tem em volta delas. Sem emblemas, nomes nem marca de pneu."""
import bpy, sys, json, struct, os
import numpy as np
from collections import defaultdict
fbx, tx, sai, ptex = sys.argv[1:5]; os.makedirs(ptex, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.fbx(filepath=fbx)
E, DY, DZ, OUT = 1.258, .5957, 2.43, defaultdict(list)     # escala pelo entre-eixos de verdade (2,95 m); recuo que põe o volante na mão do boneco
EF, ET, RAIO, BIT = 1.43, -1.505, .33, .805
def ilhas(P, F):
    _, q = np.unique(np.round(P, 4), axis=0, return_inverse=True); F = q.ravel()[F]; pai = np.arange(F.max() + 1)
    while True:
        a = pai.copy(); mn = pai[F].min(1)
        for c in range(3): np.minimum.at(pai, F[:, c], mn)
        pai = pai[pai]
        if (a == pai).all(): return pai[F[:, 0]]
def ler(n):
    o = bpy.data.objects[n]; m = o.data; m.calc_loop_triangles(); W = np.array(o.matrix_world); k = len(m.loops)
    v = np.array([x.co for x in m.vertices]) @ W[:3, :3].T + W[:3, 3]; P = np.stack([-v[:, 0], v[:, 2] + DY, v[:, 1]], 1) * E + [0, 0, DZ]
    N = np.empty(k * 3); m.corner_normals.foreach_get('vector', N); N = N.reshape(-1, 3) @ np.linalg.pinv(W[:3, :3]); N = np.stack([-N[:, 0], N[:, 2], N[:, 1]], 1)
    U = np.empty(k * 2); m.uv_layers[0].data.foreach_get('uv', U); lv = np.empty(k, int); m.loops.foreach_get('vertex_index', lv)
    T = np.empty(len(m.loop_triangles) * 3, int); m.loop_triangles.foreach_get('loops', T); T = T.reshape(-1, 3); K = np.empty(len(T), int); m.loop_triangles.foreach_get('material_index', K); P = P[lv]
    if np.linalg.det(W[:3, :3]) < 0: T = T[:, ::-1]
    G = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); L = np.linalg.norm(N, axis=1); r = L < 1e-6; N[~r] /= L[~r, None]          # normal perdida (peça achatada): usa a do triângulo
    g = np.zeros_like(P); [np.add.at(g, T[:, c], G) for c in range(3)]; g /= np.linalg.norm(g, axis=1, keepdims=True) + 1e-12; N[r] = g[r]
    return P, N, U.reshape(-1, 2), T, K, [x.name for x in m.materials]
def bota(g, k, P, N, U, T):
    if len(T): i = T.ravel(); OUT[g, k].append((P[i], N[i], U[i]))
def caixas(P, T, I): return {i: (P[T[I == i]].reshape(-1, 3).min(0), P[T[I == i]].reshape(-1, 3).max(0)) for i in np.unique(I)}
naPorta = lambda lo, hi: lo[0] > .5 and lo[2] > -.40 and hi[2] < .80
def separa(k, P, N, U, T):                                  # o que está inteiro dentro da porta do motorista anda com ela
    if not len(T): return
    I = ilhas(P, T); L = caixas(P, T, I); d = np.array([naPorta(*L[i]) for i in I]); bota('porta', k, P, N, U, T[d]); bota('corpo', k, P, N, U, T[~d])
P, N, U, T, K, M = ler('body'); q = K == M.index('M_Black'); bota('corpo', 'fundo', P, N, U, T[q]); A = T[~q]; I = ilhas(P, A)
# a porta da frente ainda está presa pelo peitoril: solta pela linha da tira preta (z em função da altura)
c = P[T[q]].mean(1); f = c[(c[:, 2] > .35) & (c[:, 2] < .80) & (abs(c[:, 0]) > .5)]; f = f[np.argsort(f[:, 1])]; c = P[A].mean(1)
for s, n in ((1, -1), (-1, -2)): I[(c[:, 0] * s > .55) & (c[:, 1] > .345) & (c[:, 1] < 1.012) & (c[:, 2] > -.33) & (c[:, 2] < np.interp(c[:, 1], f[:, 1], f[:, 2])) & (I != -1)] = n
L = caixas(P, A, I)
print('pedaços da lataria', [(int((I == i).sum()), a.round(2).tolist(), b.round(2).tolist()) for i, (a, b) in L.items()])
for i, (lo, hi) in L.items():
    t = A[I == i]; lado = hi[1] - lo[1] > .5 and hi[2] - lo[2] < 1.4 and min(abs(lo[0]), abs(hi[0])) > .5; esq = lado and naPorta(lo, hi); bota('porta' if esq else 'corpo', 'tinta', P, N, U, t)
    if lado: s = np.sign(lo[0]); b = P[t].mean(1); u = t[b[:, 1] < .99]; bota('porta' if esq else 'corpo', 'forroP', P - [s * .05, 0, 0], -N, U, u[:, ::-1])       # forro da porta por dentro
for n, k in (('chrome', 'cromoT'), ('door_handle', 'cromoT'), ('rear-view', 'cromoT'), ('plate-holder', 'cromoT'), ('trim', 'friso'), ('screws', 'friso'), ('Circle.002', 'friso'), ('glass', 'vidro'), ('glass2', 'vidro')): P, N, U, T, K, M = ler(n); separa(k, P, N, U, T)
P, N, U, T, K, M = ler('trim2'); bota('corpo', 'friso', P, N, U, T[K == 0]); z = P[T][..., 2].mean(1); bota('corpo', 'farolT', P, N, U, T[(K == 1) & (z > 0)]); bota('corpo', 'lantT', P, N, U, T[(K == 1) & (z < 0)])
P, N, U, T, K, M = ler('lights'); z = P[T][..., 2].mean(1); bota('corpo', 'farolT', P, N, U, T[z > 0]); bota('corpo', 'lantT', P, N, U, T[z < 0])
P, N, U, T, K, M = ler('lights-glass'); bota('corpo', 'lente', P, N, U, T[P[T][..., 2].mean(1) > 0])
# apoios de cabeça, meio volante e o tampão da cabine saem: o jogo tem os dele
for n in ('black', 'black2'):
    P, N, U, T, K, M = ler(n); I = ilhas(P, T); L = caixas(P, T, I)
    for i, (lo, hi) in L.items():
        d = hi - lo; fora = (n == 'black' and (hi[2] - DZ < -2.7 and lo[2] - DZ > -3.0 or d[1] < .04 and hi[1] < .9)) or (n == 'black2' and hi[1] < 1.1)
        c = P[T].mean(1); frente = (c[:, 1] < 1.0) & (abs(c[:, 0]) < .74) & (c[:, 2] > .3) & (c[:, 2] < .7) & (hi[2] - lo[2] > 1)          # a frente do painel que vinha no forro cobria os ponteiros
        if not fora: bota('corpo', 'fundo', P, N, U, T[(I == i) & ~frente])
P, N, U, T, K, M = ler('wheels'); I = ilhas(P, T); L = caixas(P, T, I); C = P[T].mean(1)
t = np.radians(10); GIRO = np.array([[np.cos(t), 0, np.sin(t)], [0, 1, 0], [-np.sin(t), 0, np.cos(t)]])     # o modelo vem com as rodas da frente viradas 10 graus: torta, a roda bambeia ao girar
for s, g in ((1, 'roda'), (-1, 'rodaD')):                   # só as da frente; as de trás são as mesmas
    q = (C[:, 0] * s > 0) & (C[:, 2] > 0); c = P[T[q]].reshape(-1, 3); c = (c.min(0) + c.max(0)) / 2; print('roda', c.round(3)); pn = np.array([L[i][1][1] - L[i][0][1] > .6 for i in I]); Q = (P - c) @ GIRO.T; d = Q[T[q & pn]].reshape(-1, 3); d = (d.min(0) + d.max(0)) / 2; Q = Q - d; bota(g, 'pneu', Q, N @ GIRO.T, U, T[q & pn]); bota(g, 'aroT', Q, N @ GIRO.T, U, T[q & ~pn])
J, B, off, tot = {}, [], 0, 0
def soma(a):
    global off
    b = a.tobytes(); b += b'\0' * (-len(b) % 4); r = [off, a.size]; B.append(b); off += len(b); return r
for (g, k), l in OUT.items():
    P, N, U = (np.concatenate([a[i] for a in l]) for i in range(3)); _, i, q = np.unique(np.concatenate([np.round(P, 5), np.round(N, 2), np.round(U, 4)], 1), axis=0, return_index=True, return_inverse=True); q = q.ravel(); tot += len(q) // 3; U = U.copy(); U[:, 1] = 1 - U[:, 1]
    J.setdefault(g, {})[k] = {'i': soma(q.astype('<u4' if len(i) > 65535 else '<u2')), 'b': len(i) > 65535, 'p': soma(P[i].astype('<f4')), 'n': soma((np.clip(N[i], -1, 1) * 32767).astype('<i2')), 'u': soma(U[i].astype('<f4'))}; print(g, k, len(q) // 3, len(i), P.min(0).round(2), P.max(0).round(2))
h = json.dumps(J).encode(); h += b' ' * (-len(h) % 4); open(sai, 'wb').write(struct.pack('<I', len(h)) + h + b''.join(B)); print('triangulos', tot, 'bytes', os.path.getsize(sai))
# ---------- texturas. orm: vermelho sombra (AO), verde rugosidade, azul metal
from PIL import Image, ImageDraw, ImageFilter
def img(n, m='RGB', t=None): i = Image.open(os.path.join(tx, n)).convert(m); return i.resize((t, t), Image.LANCZOS) if t and i.size[0] != t else i
def grava(im, n, q=86): im.save(os.path.join(ptex, n + '.webp'), quality=q, method=6)
def orm(p, e, t): b = Image.new('L', (t, t), 255); return Image.merge('RGB', [img(f'M_{p}_Mixed_AO.jpeg', 'L', t) if p != 'Badge' else b, img(f'M_{p}_Roughness.{e}', 'L', t), img(f'M_{p}_Metallic.{e}', 'L', t)])
grava(orm('Body', 'jpeg', 2048), 'corpo_orm'); grava(img('M_Body_Normal.png', t=2048), 'corpo_relevo', 90); grava(img('M_Body_Diffuse.jpeg', t=1024), 'corpo')
# friso: a área dos nomes e do escudo vira cromo liso
W = 512; f, o, r = img('M_Badge_Diffuse.png', t=W), orm('Badge', 'png', W), img('M_Badge_Normal.png', t=W); q = [(0, 0, int(W * .45), W), (0, int(W * .33), int(W * .56), W), (0, int(W * .45), int(W * .64), W)]
for im, c in ((f, (176, 178, 181)), (o, (255, 46, 255)), (r, (128, 128, 255))): d = ImageDraw.Draw(im); [d.rectangle(x, fill=c) for x in q]
grava(f, 'friso'); grava(o, 'friso_orm'); grava(r, 'friso_relevo')
# roda: apaga as letras do pneu (anel branco) nas quatro texturas
W = 1024; a = np.asarray(img('M_Wheel_Diffuse.png', t=W)).astype(float); o = np.asarray(orm('Wheel', 'jpeg', W)).astype(float); r = np.asarray(img('M_Wheel_Normal.jpeg', t=W)).astype(float); Y, X = np.mgrid[:W, :W] / W; d = np.hypot(X - .634, Y - .634); m = (d > .262) & (d < .362); a[m] = (17, 17, 18); o[m] = (255, 205, 0); r[m] = (128, 128, 255)
for x, n in ((a, 'roda'), (o, 'roda_orm'), (r, 'roda_relevo')): grava(Image.fromarray(x.astype('u1')), n, 88)
# luzes: o triângulo da marca no meio do farol vira vidro liso
f = img('M_Lights_Diffuse.png', t=1024); r = img('M_Lights_Normal.png', t=1024); c = (165, 670, 345, 840); mk = Image.new('L', f.size, 0); ImageDraw.Draw(mk).ellipse(c, fill=255); mk = mk.filter(ImageFilter.GaussianBlur(8)); f.paste(f.crop((165, 850, 345, 1010)).resize(f.size).filter(ImageFilter.GaussianBlur(30)), (0, 0), mk); r.paste(Image.new('RGB', r.size, (128, 128, 255)), (0, 0), mk); grava(f, 'luz'); grava(r, 'luz_relevo')
