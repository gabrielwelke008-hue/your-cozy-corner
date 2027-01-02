"""Prepara motos em GLB que o usuário trouxe (ficam fora do repositório) para moto.js, sem Blender.
uso: python -I moto_glb.py <crf|cbx|cbr|s1000> <modelo.glb> <pasta dados de saída>     depois: node reduz.mjs
Centro, escala e altura saem dos dois pneus e da distância real entre eixos. Sem marcas, nomes nem adesivos.
Créditos: crf, Jacobdesigns (CC BY); cbx, DevanirGrau (CC BY); cbr e s1000, VTX (CC BY-NC-SA).
Peças: pint e tampa (pintadas; tampa vira com o guidão), resto, garfo, roda, rodaT, frente e tras (luzes), vidro (bolha), painel (tela). m = de perto, L = leve."""
import sys, os, re, json, struct
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from PIL import Image, ImageDraw
from collections import defaultdict
from glb import Glb
nome, arq, dados = sys.argv[1:4]; D = os.path.join(dados, nome); os.makedirs(D, exist_ok=True); G = Glb(arq); k = lambda rx, t: re.search(rx, t) is not None
srgb = lambda c: np.where(np.asarray(c) <= .0031308, np.asarray(c) * 12.92, 1.055 * np.clip(c, 0, 1) ** (1 / 2.4) - .055); lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
I3 = [[1, 0, 0], [0, 1, 0], [0, 0, 1]]; RE = [[-1, 0, 0], [0, 1, 0], [0, 0, -1]]
# eixo: altura, z e inclinação da mesa de direção. tex: imagem -> tamanho no atlas
C = {'crf': dict(pneu='^TIRE', wb=1.48, R=I3, eixo=(1.0, .355, .45), tex={0: 1024, 2: 1024, 4: 1024, 6: 256}),
     'cbx': dict(pneu='HondaTire', wb=1.445, R=[[0, 0, -1], [0, 1, 0], [1, 0, 0]], eixo=(.9, .37, .46), tex={2: 256, 3: 512, 6: 128, 17: 256, 19: 512}),
     'cbr': dict(pneu='^tire11', wb=1.45, R=RE, eixo=(.9, .385, .445), tex={1: 512, 5: 512, 28: 256, 42: 128}),
     's1000': dict(pneu='^tire$', wb=1.441, R=RE, eixo=(.9, .43, .41), tex={3: 512, 5: 512, 11: 1024, 12: 1024, 19: 128, 23: 512, 24: 256, 33: 512, 34: 512})}[nome]
PE = list(G.pecas()); R3 = np.array(C['R'], float); V = np.concatenate([P.reshape(-1, 3) for o, m, P, N, U in PE if k(C['pneu'], m['nome'])]) @ R3.T; zm = (V[:, 2].min() + V[:, 2].max()) / 2; a, b = V[V[:, 2] > zm], V[V[:, 2] < zm]
ca, cb = (a.min(0) + a.max(0)) / 2, (b.min(0) + b.max(0)) / 2; S = C['wb'] / (ca[2] - cb[2]); o0 = np.array([(ca[0] + cb[0]) / 2, V[:, 1].min(), (ca[2] + cb[2]) / 2]); CF, CT = (ca - o0) * S, (cb - o0) * S; CF[0] = CT[0] = 0; RF, RT = np.ptp(a[:, 2]) * S / 2, np.ptp(b[:, 2]) * S / 2; CF[1], CT[1] = np.ptp(a[:, 1]) * S / 2, np.ptp(b[:, 1]) * S / 2
# imagens: um atlas só
T = 2048; A = np.full((T, T, 3), .05); O = np.zeros((T, T, 3)); O[..., 0] = 1; O[..., 1] = .5; LUG = {}; x = y = lin_h = 0; med = {}
def imagem(t): return Image.fromarray(G.imagem(t)[1]).convert('RGB')
def limpa(t, im):                                              # tira letras e emblemas pintando por cima
    d = ImageDraw.Draw(im); w, h = im.size; q = lambda *b: [b[0] * w, b[1] * h, b[2] * w, b[3] * h]
    if nome == 'crf' and t == 4:
        M = np.array(im)
        for b in ((.108, .15, .168, .575), (.605, .35, .678, .79)): x0, y0, x1, y1 = (int(v) for v in q(*b)); s = M[y0:y1, x0:x1]; s[(s[..., 1] > 40)] = (10, 10, 11)
        im = Image.fromarray(M)
    if nome == 'crf' and t == 2: d.rectangle(q(.575, .905, .675, .955), fill=(12, 12, 13))
    if nome == 's1000' and t == 11: [d.ellipse(q(*b), fill=f) for b, f in (((.115, .345, .21, .445), (12, 12, 13)), ((.215, .675, .32, .785), (12, 12, 13)), ((.69, .785, .775, .88), (12, 12, 13)))]
    if nome == 's1000' and t == 11:
        e = lambda L, f: [d.polygon([((z if l else 1252 - z) * w / 1024, y * h / 1024) for z, y in L], fill=f) for l in (1, 0)]; e([(544, 182), (600, 130), (609, 133), (609, 152), (556, 196)], (182, 182, 182)); e([(607, 190), (607, 236), (494, 322), (496, 290), (512, 246), (548, 222)], (26, 56, 255)); d.rectangle(q(.08, .89, .125, .915), fill=(2, 2, 3)); d.rectangle(q(.762, .68, .785, .715), fill=(182, 182, 182)); d.rectangle(q(.38, .705, .43, .735), fill=(70, 70, 70))
    if nome == 's1000' and t == 33: d.rectangle(q(.44, .27, .65, .48), fill=im.getpixel((int(.3 * w), int(.4 * h))))
    if nome == 'cbx' and t == 19:
        from PIL import ImageFont
        try: f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', int(h * .17))
        except OSError: f = ImageFont.load_default()
        d.rectangle(q(.14, .32, .7, .68), fill=(226, 224, 218)); d.text((w * .5, h * .42), 'BCX', font=f, fill=(20, 20, 24), anchor='mm'); d.text((w * .5, h * .60), '5H21', font=f, fill=(20, 20, 24), anchor='mm')
    return im
for t, s in sorted(C['tex'].items(), key=lambda q: -q[1]):
    if x + s > T: x = 0; y += lin_h; lin_h = 0
    im = limpa(t, imagem(t)); A[y:y + s, x:x + s] = np.asarray(im.resize((s, s), Image.LANCZOS)) / 255.; LUG[t] = (x, y, s); x += s; lin_h = max(lin_h, s)
PY = T - 96; PAL = {}
def pal(c, r, m):
    q = (*np.round(srgb(np.clip(np.array(c, float), 0, 1)) * 40).astype(int), round(r * 20), round(m * 10))
    if q not in PAL: i = len(PAL); PAL[q] = i; X, Y = i % 128 * 16, PY + i // 128 * 16; A[Y:Y + 16, X:X + 16] = np.array(q[:3]) / 40; O[Y:Y + 16, X:X + 16, 1:] = max(.05, q[3] / 20), q[4] / 10
    i = PAL[q]; return np.array([i % 128 * 16 + 8, PY + i // 128 * 16 + 8]) / T
def media(t):
    if t not in med: q = G.imagem(t)[1]; al = q[..., 3:] / 255.; med[t] = (lin(q[..., :3] / 255.) * al).sum((0, 1)) / max(1e-6, al.sum())
    return med[t]
def ilhas(P):
    _, w = np.unique(np.round(P.reshape(-1, 3), 4), axis=0, return_inverse=True); w = w.ravel().reshape(-1, 3); p = np.arange(w.max() + 1)
    while True:
        a = p[w].min(1); q = p.copy(); [np.minimum.at(q, w[:, j], a) for j in range(3)]; q = q[q]
        if (q == p).all(): return np.unique(p[w[:, 0]], return_inverse=True)[1]
        p = q
EY, EZ, IN = C['eixo']; frente = lambda c: c[:, 2] - (EZ + (EY - c[:, 1]) * np.tan(IN))
FORA = {'crf': r'zz', 'cbx': r'HondaDecal|^logo|BlankDecal|Bag|NylonStrap', 'cbr': r'hondalogo1|1honda|abslogo|^Material.001$|^redhonda1', 's1000': r'^vehicle_generic_smallspecmap_PRIMARY|^ex_1'}[nome]
TINTA = {'crf': r'^(SHROUDS|FENDERS|NUMBERPLATES)', 'cbx': r'^azul', 'cbr': r'^bakablack.003$', 's1000': r'^Material.002$'}[nome]
VIDRO = {'crf': r'zz', 'cbx': r'^vidro|^Glass', 'cbr': r'^windows1', 's1000': r'^vehicle_generic_glasswindows2'}[nome]; TELA = r'^Painel_imagem|^script_rt_dials|^dital1tt'
RODA = {'crf': r'\|(RIMS|brakes|TIRE)', 'cbx': r'FrontWheel007|RearWheel007|CircPattern', 'cbr': r'wheel_lf|GLTF', 's1000': r'wheel_lf|GLTF'}[nome]
OUT = defaultdict(list)
def poe(g, P, N, U): OUT[g].append((P, N, U))
for o, m, P, N, U in PE:
    n = m['nome']; P = (P @ R3.T - o0) * S; N = N @ R3.T
    if k(FORA, n): continue
    il = ilhas(P); q = il.max() + 1; lo, hi = np.full((q, 3), 9e9), np.full((q, 3), -9e9); np.minimum.at(lo, il, P.min(1)); np.maximum.at(hi, il, P.max(1)); c = (lo + hi) / 2; dim = hi - lo; on = o + '|' + n
    t = m['tex'][0] if isinstance(m['tex'], (tuple, list)) else m['tex']; cor = np.array(m['cor'][:3], float); asp, met = min(.95, max(.14, m['asp'])), m['met']
    # cor: do atlas quando a imagem está lá; senão a média dela vezes a cor do material
    if t in LUG: X, Y, s = LUG[t]; u = U - np.floor(U.mean(1, keepdims=True)); uv = (np.clip(u, 0, 1) * (s - 2) + [X + 1, Y + 1]) / T; O[Y:Y + s, X:X + s, 1:] = (asp, met if nome != 'crf' else 0)
    else:
        cc = cor * (media(t) if t is not None else 1); cc = np.maximum(cc, .006); z = met
        if nome == 'cbx' and met > .5 and cc.max() < .12: z = .25                                             # no original é metal preto, que some à noite
        if nome in ('cbr', 's1000') and cc.max() < .1: z = min(met, .4)
        if nome == 'crf' and n == 'TIRE' or k(r'^tire|sidewall|HondaTire', n): cc, asp, z = np.full(3, .012), .93, 0
        if k(r'^(FORK|EXHAUST_(FLAT|SHINE))$', n): z = .9; cc = np.array([.42, .24, .06]) if n == 'FORK' else cc * 2.2
        if k(r'mostarda', n): cc = np.array([.45, .25, .05])
        uv = np.zeros_like(U); uv[:] = pal(cc, asp, z)
    g = np.array(['resto'] * q, dtype=object); d1, d2 = (np.hypot(c[:, 1] - w[1], c[:, 2] - w[2]) for w in (CF, CT)); dentro = [np.hypot(np.maximum(abs(lo[:, 1] - w[1]), abs(hi[:, 1] - w[1])) * .72, np.maximum(abs(lo[:, 2] - w[2]), abs(hi[:, 2] - w[2])) * .72) < r * 1.06 for w, r in ((CF, RF), (CT, RT))]
    # o que vira com o guidão
    f = frente(c)
    if nome == 'crf': vira = np.full(q, k('HANDLEBAR|BARPAD|FORK|Circle.01[012]|Cylinder.001|BezierCurve.00[5678]', on)) & (c[:, 2] > .12) | (c[:, 2] > .2) & k('FENDERS|NUMBERPLATES', n)
    elif nome == 'cbx': vira = np.full(q, k('FrontWheel|Handlebar|ControllerStickers|GripEnds|GRIP|protetor_mao', o))
    else: vira = (c[:, 1] < .66) & (f > -.1) & (lo[:, 2] > .46) & (abs(c[:, 0]) < .17) & (hi[:, 1] < .9) | (c[:, 1] > .8) & (c[:, 1] < 1.04) & (lo[:, 2] > .27) & (hi[:, 2] < .6) & (np.maximum(abs(lo[:, 0]), abs(hi[:, 0])) > .125) & (dim[:, 1] < .22) & (dim[:, 0] < (.8 if nome == 's1000' and n == 'hand' else .32)) | (abs(abs(c[:, 0]) - .1) < .025) & (dim[:, 0] < .075) & (dim[:, 1] > .2) & (abs(f - .04) < .06)
    g[vira] = 'garfo'
    if k(TINTA, n): g = np.where(vira, 'tampa', 'pint').astype(object)
    if k(VIDRO, n): g[:] = 'vidro'
    if k(TELA, n): g[:] = 'painel'
    if nome == 'cbx':
        if n == 'material_62' or n == 'Chrome_M': g[:] = 'frente'
        if n in ('Lanterna', 'faixas_cromadas'): g[:] = 'tras'; uv[:] = pal((.5, .01, .008), .3, 0) if n == 'Lanterna' else uv
        if k('PiscaAlerta', n) and 'Glass' not in n: g[:] = 'resto'; uv[:] = pal((.7, .25, .02), .3, 0)
    if nome == 's1000': g[:] = 'frente' if n == 'lights_f' else 'tras' if n == 'light_t' else g
    if nome == 's1000' and n == 'light_t': uv[:] = pal((.5, .01, .008), .3, 0)
    if nome == 'cbr' and n in ('handc.001', 'stopreflector1'): g[c[:, 2] < -.6] = 'tras'; g[c[:, 2] > .6] = 'frente'; g[abs(c[:, 2]) <= .6] = 'nada'; uv[:] = pal((.5, .01, .008), .3, 0); uv[(c[:, 2] > .6)[il]] = pal((.9, .92, .95), .25, 0)
    if k(RODA, on):                                            # roda: o que está no centro do eixo, e o que é de roda e cabe dentro dela
        prop = not k('GLTF', on) or k('wheel_lf|disk|^abs1|^Material.0(10|08)$', on) and not k('FORK LOWERS', on)
        for w, e, r, kk in ((d1, CF, 'roda', 0), (d2, CT, 'rodaT', 1)): z = (((w < .02) & (abs(c[:, 0]) < .09) & (dim[:, 0] < .24) | prop & dentro[kk] & (abs(c[:, 0]) < .1)) & (np.maximum(dim[:, 1], dim[:, 2]) < .75)); z &= not k('FORK LOWERS', on); g[z] = r
    gt = g[il]
    if nome == 'cbr' and n in ('Material.010', 'Material.008'): al = G.imagem(t)[1]; M_ = al[..., 3] > 90 if al[..., 3].min() < 90 else al[..., :3].max(-1) > 24; h_, w_ = M_.shape; uc = U.mean(1) % 1; gt = np.where(M_[(uc[:, 1] * (h_ - 1)).astype(int), (uc[:, 0] * (w_ - 1)).astype(int)], gt, 'nada')
    for r in np.unique(gt):
        if r == 'nada': continue
        z = gt == r; poe(r, P[z] - (CF if r == 'roda' else CT if r == 'rodaT' else 0), N[z], uv[z])
# tela: coordenadas de 0 a 1 vistas pelo piloto
if 'painel' in OUT:
    P, N = (np.concatenate([a[i] for a in OUT['painel']]) for i in (0, 1)); nn = N.mean((0, 1)); nn[0] = 0; nn /= np.linalg.norm(nn); nn *= -np.sign(nn[2]) or 1; up = np.array([0, -nn[2], nn[1]]); up *= np.sign(up[1]); x_, v_ = P[..., 0], P @ up; OUT['painel'] = [(P - nn * -.0015, N, np.stack([(x_.max() - x_) / np.ptp(x_), 1 - (v_ - v_.min()) / np.ptp(v_)], -1))]; print('INFO tela', P.min((0, 1)).round(3), P.max((0, 1)).round(3))
H, L, off = defaultdict(dict), [], 0
def soma(a):
    global off
    x = a.tobytes(); x += b'\0' * (-len(x) % 4); r = [off, a.size]; L.append(x); off += len(x); return r
for g_, l in OUT.items():
    P, N, U = (np.concatenate([a[i] for a in l]).reshape(-1, 3 if i < 2 else 2) for i in range(3)); _, i, q = np.unique(np.concatenate([np.round(P, 5), np.round(N, 2), np.round(U, 4)], 1), axis=0, return_index=True, return_inverse=True); q = q.ravel(); g32 = len(i) > 65535
    e = {'i': soma(q.astype('<u4' if g32 else '<u2')), 'b': g32, 'p': soma(P[i].astype('<f4')), 'n': soma((np.clip(N[i], -1, 1) * 32767).astype('<i2')), 'u': soma(U[i].astype('<f4'))}; H[g_]['m'] = H[g_]['L'] = e; print(g_, len(q) // 3, P.min(0).round(2), P.max(0).round(2))
h = json.dumps(H).encode(); h += b' ' * (-len(h) % 4); open(os.path.join(dados, nome + '.bin'), 'wb').write(struct.pack('<I', len(h)) + h + b''.join(L)); assert len(PAL) < 128 * 6, len(PAL)
Image.fromarray((A * 255).clip(0, 255).astype('u1')).save(os.path.join(D, 'atlas.webp'), quality=88); Image.fromarray((O * 255).astype('u1')).save(os.path.join(D, 'atlas_orm.webp'), quality=88); print('INFO', nome, 'RF', round(RF, 3), 'RT', round(RT, 3), 'ZF', round(CF[2], 3), 'ZT', round(CT[2], 3), 'cores', len(PAL))
