#!/usr/bin/env python3
"""Personagem trazido pelo usuário (um corpo liso, sem esqueleto, sem textura, sem cabelo e sem roupa) -> personagem do jogo.
1. as juntas são postas dentro dele (medidas à mão em J2); 2. a pessoa que o jogo já tem é levada osso a osso até as proporções dele e depois
encostada na superfície: daí saem os pesos, o que a roupa esconde e a cor da pele; 3. roupa, tênis e cabelo passam pelo mesmo caminho e nunca
entram na pele; 4. o rosto é pintado ponto a ponto no espaço (olho, pálpebra, boca, sobrancelha).
uso: modelo.py <corpo.npz: v,t,uv do modelo> <praia.glb cru> <pasta das texturas da praia> <pasta de saída>
O modelo e o que sai daqui não vão para o repositório."""
import sys, os, json, struct, numpy as np
from PIL import Image
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter as gf
import scipy.sparse as sp
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..')); from glb_leitor import G
un = lambda a: a / np.maximum(1e-9, np.linalg.norm(a, axis=-1, keepdims=True)); S = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); R = np.random.default_rng(5)
modelo, cru, tex, saida = sys.argv[1:5]; os.makedirs(saida, exist_ok=True)
z = np.load(modelo); v = z['v'] * [-1, -1, 1]; B = np.stack([v[:, 0], v[:, 2] - v[:, 2].min(), -v[:, 1]], 1); BT, BU = z['t'], z['uv']
def normais(p, T): n = np.zeros_like(p); f = np.cross(p[T[:, 1]] - p[T[:, 0]], p[T[:, 2]] - p[T[:, 0]]); [np.add.at(n, T[:, k], f) for k in range(3)]; return un(n)
BN = normais(B, BT)
g = G(cru); sk = g.j['skins'][0]; ossos = [g.nome[n] for n in sk['joints']]; I = {n: i for i, n in enumerate(ossos)}; Mi = g.acc(sk['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1); J1 = np.array([np.linalg.inv(m)[:3, 3] for m in Mi]); paiN = [g.pai[n] for n in sk['joints']]; pai = [sk['joints'].index(p) if p in sk['joints'] else -1 for p in paiN]
P = {}
for m in g.j['meshes']:
    q = m['primitives'][0]; a = q['attributes']; j, w = g.acc(a['JOINTS_0']).astype(int), g.acc(a['WEIGHTS_0']); W = np.zeros((len(j), len(ossos))); [np.add.at(W, (np.arange(len(j)), j[:, k]), w[:, k]) for k in range(4)]; W /= W.sum(1, keepdims=True)
    P[m['name']] = dict(p=g.acc(a['POSITION']), n=g.acc(a['NORMAL']), uv=g.acc(a['TEXCOORD_0']), T=g.acc(q['indices']).astype(int).reshape(-1, 3), W=W, o=g.acc(a['_OCULTA'])[:, 0].round().astype(int) if '_OCULTA' in a else None, x=m.get('extras') or q.get('extras') or next((n.get('extras') for n in g.N if n.get('name') == m['name']), None))

# ---------- juntas ----------
J2d = {'Root': (0, 0, 0), 'Body': (0, 1.06, -.12), 'Hips': (0, 1.06, -.12), 'Abdomen': (0, 1.15, -.093), 'Torso': (0, 1.21, -.082), 'Chest': (0, 1.265, -.08), 'Neck': (0, 1.605, -.066), 'Head': (0, 1.71, .0),
 'Shoulder.L': (.022, 1.535, -.085), 'UpperArm.L': (.182, 1.514, -.097), 'LowerArm.L': (.447, 1.468, -.095), 'Wrist.L': (.715, 1.410, -.004), 'UpperLeg.L': (.098, 1.06, -.055), 'LowerLeg.L': (.130, .585, -.046), 'Foot.L': (.152, .095, -.095), 'PT.L': (.13, .585, .45)}
for d, L in {'Index': ((.752, .035), (.830, .069), (.862, .086), (.884, .097)), 'Middle': ((.752, .030), (.835, .045), (.878, .060), (.906, .067)), 'Ring': ((.758, .010), (.835, .018), (.876, .026), (.906, .031)), 'Pinky': ((.758, .004), (.832, -.008), (.865, -.008), (.888, -.007)), 'Thumb': ((.757, .050), (.783, .085), (.801, .110))}.items():
    for i, (x, zz) in enumerate(L): m = np.hypot(B[:, 0] - x, B[:, 2] - zz) < .011; J2d[f'{d}{i + 1}.L'] = (x, (B[m, 1].min() + B[m, 1].max()) / 2, zz)
J2 = np.array([J2d[n] if n in J2d else np.array(J2d[n[:-1] + 'L']) * [-1, 1, 1] for n in ossos], float)

# ---------- leva a pessoa do jogo até as proporções do modelo ----------
def giro(a, b): a, b = un(a), un(b); c = np.cross(a, b); d = a @ b; K = np.array([[0, -c[2], c[1]], [c[2], 0, -c[0]], [-c[1], c[0], 0]]); return np.eye(3) + K + K @ K / (1 + d)
SEG = {'UpperArm': 'LowerArm', 'LowerArm': 'Wrist', 'Wrist': 'Middle2', 'UpperLeg': 'LowerLeg', 'LowerLeg': 'Foot', 'Neck': 'Head', 'Chest': 'Neck', **{f'{d}{i}': f'{d}{i + 1}' for d in ('Index', 'Middle', 'Ring', 'Pinky') for i in (1, 2, 3)}, 'Thumb1': 'Thumb2', 'Thumb2': 'Thumb3'}
GROSSO = {'UpperArm': .95, 'LowerArm': .86, 'Wrist': .9, 'UpperLeg': .87, 'LowerLeg': .85, 'Neck': 1., 'Chest': 1., 'Torso': 1., 'Abdomen': 1.02, 'Hips': 1.04, 'Body': 1.04, 'Head': 1.17, 'Foot': .84}
A = np.zeros((len(ossos), 3, 3)); ult = {}
for i, n in enumerate(ossos):
    b, l = (n.split('.') + [''])[:2]; e = GROSSO.get(b, .85 if b[:-1] in ('Index', 'Middle', 'Ring', 'Pinky', 'Thumb') else 1.)
    if b in SEG:
        f = I[SEG[b] + ('.' + l if l else '')]; d1, d2 = J1[f] - J1[i], J2[f] - J2[i]; Ro = giro(d1, d2); u = un(d1); k = np.linalg.norm(d2) / np.linalg.norm(d1); A[i] = Ro @ (np.eye(3) * e + (k - e) * np.outer(u, u)); ult[b + l] = Ro
    elif b[:-1] in ('Index', 'Middle', 'Ring', 'Pinky', 'Thumb'): A[i] = ult[b[:-1] + str(int(b[-1]) - 1) + l] * .9
    else: A[i] = np.eye(3) * e
    if b == 'Foot': A[i] = np.diag([.84, J2[i][1] / J1[i][1], .84])
def leva(p, W, n=None):
    q = np.einsum('vb,vbk->vk', W, np.einsum('bij,vj->vbi', A, p) - np.einsum('bij,bj->bi', A, J1)[None] + J2[None])
    if n is None: return q
    return q, un(np.einsum('vb,bij,vj->vi', W, np.linalg.inv(A).transpose(0, 2, 1), n))
C = P['corpo']; c1, cn = leva(C['p'], C['W'], C['n']); N = len(c1)
_, junto = np.unique(C['p'].round(5), axis=0, return_inverse=True); junto = junto.ravel(); e = np.concatenate([C['T'][:, [0, 1]], C['T'][:, [1, 2]], C['T'][:, [2, 0]]]); e = np.concatenate([e, e[:, ::-1]]); K = junto.max() + 1; L = sp.csr_matrix((np.ones(len(e)), (junto[e[:, 0]], junto[e[:, 1]])), (K, K)); L.data[:] = 1; L = sp.diags(1 / np.maximum(1, np.asarray(L.sum(1)).ravel())) @ L; um = np.zeros(K, int); um[junto] = np.arange(N)
# superfície do modelo amostrada: pontos, meios das arestas e centros
tri = B[BT]; tn = BN[BT]; bar = np.array([[1, 0, 0], [0, 1, 0], [0, 0, 1], [.5, .5, 0], [0, .5, .5], [.5, 0, .5], [1 / 3] * 3]); SP = np.einsum('kj,tjc->tkc', bar, tri).reshape(-1, 3); SN = un(np.einsum('kj,tjc->tkc', bar, tn).reshape(-1, 3))
def perto(p, n, Pp, Pn, k=10, peso=.03): # ponto da superfície mais próximo que olha para o mesmo lado
    return cKDTree(np.hstack([Pp, Pn * peso])).query(np.hstack([p, n * peso]))[1]
desl = np.zeros((K, 3)); orig = c1[um]; nn = cn[um]
for it in range(14):
    q = orig + desl; i = perto(q, nn, SP, SN, peso=.05 if it < 8 else .02); d = SP[i] - q; desl += d * .8
    for _ in range(max(1, 9 - it)): desl = desl * .35 + (L @ desl) * .65
c2 = orig + desl; print('encosto: média %.1f mm' % (np.linalg.norm(SP[perto(c2, nn, SP, SN, peso=.02)] - c2, axis=1).mean() * 1000)); c2 = c2[junto]

q = P['cabelo']; hm = C['p'][(C['p'][:, 1] > 1.6) & (C['W'][:, I['Head']] > .6)]; c_1 = np.array([0, (1.8 + 1.60) / 2 + .01, hm[:, 2].min() * .5 + .055]); hb = B[(B[:, 1] > 1.66) & (np.abs(B[:, 0]) < .095)]; c_2 = np.array([0, 1.783, (hb[:, 2].min() + .09) / 2 - .003])
def raio(h, c, d): u = un(h - c); r = np.linalg.norm(h - c, axis=1); dd, k = cKDTree(u).query(d, 6); w = 1 / (dd + .03) ** 2; return (r[k] * w).sum(1) / w.sum(1)
hm = hm[np.abs(hm[:, 0]) < .079]; d = q['p'] - c_1; r = np.linalg.norm(d, axis=1); dr = un(d); k = r / raio(hm, c_1, dr); k = np.where(k > 1, 1 + (k - 1) * .62 + .012, k); XC = c_2 + dr * (k * raio(hb, c_2, dr))[:, None]; XC[:, 1] -= .010 * S(XC[:, 2], .02, .09); XC[:, 2] += .006 * S(XC[:, 2], .02, .09); NF = 4400; assert len(XC) % NF == 0; fio = np.arange(len(XC)) % NF; r0 = (XC[:NF] + XC[NF:2 * NF]) / 2; fica = ~((r0[:, 2] > .012 + .10 * np.clip(r0[:, 1] - 1.775, 0, .06) / .06) & (r0[:, 1] < 1.835) & (np.abs(r0[:, 0]) > .045)); q['T'] = q['T'][fica[fio[q['T'][:, 0]]]]; us = np.unique(q['T']); nv = np.full(len(XC), -1); nv[us] = np.arange(len(us)); q['T'] = nv[q['T']]; XC = XC[us]; [q.__setitem__(a, q[a][us]) for a in ('n', 'uv', 'W')] # tira os fios que nasciam na têmpora e cobriam o olho
RAIZ = cKDTree(XC[q['uv'][:, 1] < .08]) # menos armado que o original, e a linha da testa um pouco mais baixa
cabelo = ('cabelo', XC, q['n'], q['uv'], q['T'], q['W'])


# ---------- pesos, cor e partes escondidas do corpo ----------
nw = un(cn * .5 + normais(c2, C['T']) * .5); Tk = cKDTree(np.hstack([c2, nw * .02])); dd, kk = Tk.query(np.hstack([B, BN * .02]), 6); w = 1 / (dd + .002) ** 2; w /= w.sum(1, keepdims=True); BW = np.einsum('vk,vkb->vb', w, C['W'][kk]); eb = np.concatenate([BT[:, [0, 1]], BT[:, [1, 2]], BT[:, [2, 0]]]); eb = np.concatenate([eb, eb[:, ::-1]]); Lb = sp.csr_matrix((np.ones(len(eb)), (eb[:, 0], eb[:, 1])), (len(B),) * 2); Lb.data[:] = 1; Lb = sp.diags(1 / np.asarray(Lb.sum(1)).ravel()) @ Lb
BW = BW * .5 + (Lb @ BW) * .5; oc = C['o'][kk[:, 0]].copy()
cab = [I['Head']]; alto = S(B[:, 1], 1.655, 1.70) * (np.abs(B[:, 0]) < .2); BW *= 1 - alto[:, None]; BW[:, cab[0]] += alto

pele = np.asarray(Image.open(tex + '/corpo.webp').convert('RGB')).astype(float); H, La = pele.shape[:2]
def assa(uvs, T, n): # para cada pixel da imagem nova: que triângulo e onde nele
    tid = np.full((n, n), -1); ba = np.zeros((n, n, 3))
    for i, u in enumerate(uvs * n - .5):
        x0, y0 = np.maximum(0, np.floor(u.min(0)).astype(int)); x1, y1 = np.minimum(n - 1, np.ceil(u.max(0)).astype(int)); den = (u[1, 1] - u[2, 1]) * (u[0, 0] - u[2, 0]) + (u[2, 0] - u[1, 0]) * (u[0, 1] - u[2, 1])
        if abs(den) < 1e-12: continue
        gx, gy = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1)); a = ((u[1, 1] - u[2, 1]) * (gx - u[2, 0]) + (u[2, 0] - u[1, 0]) * (gy - u[2, 1])) / den; b = ((u[2, 1] - u[0, 1]) * (gx - u[2, 0]) + (u[0, 0] - u[2, 0]) * (gy - u[2, 1])) / den; k = (a > -.02) & (b > -.02) & (a + b < 1.02); tid[gy[k], gx[k]] = i; ba[gy[k], gx[k]] = np.stack([a, b, 1 - a - b], -1)[k]
    return tid, ba
def espalha(im, m, vezes=12): # a cor passa da borda, para não aparecer emenda
    for _ in range(vezes):
        q = np.zeros_like(im); c = np.zeros(m.shape)
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)): r = np.roll(m, (dy, dx), (0, 1)); q += np.roll(im, (dy, dx), (0, 1)) * r[..., None]; c += r
        k = ~m & (c > 0); im[k] = q[k] / c[k][:, None]; m = m | k
    im[~m] = im[m].mean(0); return im
def ruido(n, s): a = gf(R.standard_normal((n, n)), s, mode='wrap'); return a / a.std()
cabeca = B[BT][:, :, 1].min(1) > 1.60; BUv = BU * [1, -1] + [0, 1]; ca_u = BUv[cabeca]; u0, u1 = ca_u.min((0, 1)) - .004, ca_u.max((0, 1)) + .004
# as orelhas ficam em ilhas à parte, no mesmo quadro
def pontos(uvs, T, n): tid, ba = assa(uvs, T, n); m = tid >= 0; t = T[tid[m]]; return m, np.einsum('ij,ijk->ik', ba[m], B[t]), un(np.einsum('ij,ijk->ik', ba[m], BN[t]))
F1 = C['T']; fc = c2[F1].mean(1); fn = un(nw[F1].sum(1)); Tf = cKDTree(np.hstack([fc, fn * .01]))
def cor_pele(p, n): # cor da pessoa do jogo no mesmo lugar do corpo
    _, k = Tf.query(np.hstack([p, n * .01]), 4); best = None; bd = np.full(len(p), 1e9); uv = np.zeros((len(p), 2))
    for j in range(4):
        t = F1[k[:, j]]; a, b, c = c2[t[:, 0]], c2[t[:, 1]], c2[t[:, 2]]; e0, e1, e2 = b - a, c - a, p - a; d00, d01, d11, d20, d21 = [(x * y).sum(1) for x, y in ((e0, e0), (e0, e1), (e1, e1), (e2, e0), (e2, e1))]; den = np.maximum(1e-14, d00 * d11 - d01 * d01); s = np.clip((d11 * d20 - d01 * d21) / den, 0, 1); q = np.clip((d00 * d21 - d01 * d20) / den, 0, 1); r = np.maximum(1, s + q); s, q = s / r, q / r; h = np.linalg.norm(a + e0 * s[:, None] + e1 * q[:, None] - p, axis=1); m = h < bd; bd[m] = h[m]; U = C['uv'][t]; uv[m] = (U[:, 0] * (1 - s - q)[:, None] + U[:, 1] * s[:, None] + U[:, 2] * q[:, None])[m]
    return pele[np.clip((uv[:, 1] * H).astype(int), 0, H - 1), np.clip((uv[:, 0] * La).astype(int), 0, La - 1)]
BASE = np.array([206, 158, 130.]) # pele lisa do rosto
seg = lambda p, L: np.interp(p, *np.array(L, float).T)
def _fios():
    L = []
    for sg in (-1, 1):
        for _ in range(330): x = R.uniform(10, 67); ym = np.interp(x, [10, 24, 44, 56, 68], [1775.5, 1779.5, 1783.5, 1782.5, 1775]); e = np.interp(x, [10, 18, 40, 56, 68], [2.6, 3.7, 3.4, 2.4, .6]); a = np.interp(x, [10, 30, 68], [1.25, .6, -.25]) + R.normal(0, .16); u = R.uniform(-1, 1); c = R.uniform(4, 7.5); t = np.linspace(0, 1, 16); L.append(np.stack([sg * (x + np.cos(a - .5 * t * (1 + u)) * c * t), ym + u * e - 1.2 + np.sin(a - .5 * t * (1 + u)) * c * t], 1))
    return cKDTree(np.concatenate(L))
_KF = _fios(); FIOS = lambda p: 1 - S(_KF.query(p[:, :2] * 1000, distance_upper_bound=1)[0].clip(0, 1), .10, .34)
def rosto(p, n, c, uvn): # p em metros; devolve cor, rugosidade e altura (relevo)
    x, y, zz = np.abs(p[:, 0]) * 1000, p[:, 1] * 1000, p[:, 2] * 1000; sx = np.sign(p[:, 0]); fr = S(zz, 5, 45) * S(n[:, 2], -.1, .3); NS = uvn
    base = BASE * (1 + .012 * NS[1] + .008 * NS[2])[:, None] * np.stack([1 + 0 * x, 1 - .012 * NS[2], 1 - .02 * NS[2]], 1); tudo = S(y, 1640, 1672) ; col = c * (1 - tudo)[:, None] + base * tudo[:, None]; ru = .50 + .04 * NS[2]; al = np.zeros(len(p))
    def mistura(m, k): nonlocal col; col = col * (1 - m[:, None]) + np.array(k, float) * m[:, None]
    def vezes(m, k): nonlocal col; col = col * (1 - m[:, None] * (1 - np.array(k, float)))
    # sangue sob a pele: faces, nariz, orelhas; barba feita no queixo e no buço; canto do olho e embaixo dele
    vezes(np.exp(-((x - 46) / 17) ** 2 - ((y - 1722) / 14) ** 2) * fr, [1.02, .87, .86]); vezes(np.exp(-(x / 13) ** 2 - ((y - 1717) / 11) ** 2) * fr, [1.0, .85, .83]); vezes(S(x, 84, 92) * S(1770 - y, 0, 8), [1.0, .82, .78])
    ba_ = (S(1702 - y, 0, 16) * S(y, 1640, 1655) * S(zz, 0, 30) * .8 + np.exp(-(x / 20) ** 2 - ((y - 1701) / 5) ** 2) * .75) * (1 - np.exp(-(x / 23) ** 4 - ((y - 1689) / 8) ** 4)); vezes(ba_, [.90, .915, .94]); vezes(ba_ * (NS[0] > .9), [.62, .64, .68])
    vezes(np.exp(-((x - 40) / 24) ** 2 - ((y - 1737) / 5) ** 2) * fr * .8, [.93, .84, .84]); vezes(np.exp(-((x - 17) / 7) ** 2 - ((y - 1753) / 12) ** 2) * fr, [.90, .78, .76]); vezes(np.exp(-((x - 7.5) / 3.6) ** 2 - ((y - 1708.6) / 2.2) ** 2) * fr * (n[:, 1] < .1), [.32, .20, .18])
    # boca
    xb = np.clip(x / 23.5, 0, 1); cima = 1690.3 + 5.2 * (1 - xb ** 2.2) - 1.5 * np.exp(-(x / 3.5) ** 2); baixo = 1690 - 8.2 * (1 - xb ** 2.0); boca = S(y, baixo - .8, baixo + .8) * (1 - S(y, cima - .7, cima + .7)) * (x < 23.5) * fr; est = np.sin(p[:, 0] * 1000 * 3.1 + NS[2] * 2) * .5 + NS[1] * .4
    mistura(boca * .82, [176, 104, 94]); vezes(boca * (.5 + .5 * est).clip(0, 1) * .5, [.88, .82, .82]); vezes(boca * S(y, 1689.5, 1691), [.86, .82, .82]); ru = ru - boca * .16; vezes(np.exp(-((y - 1690.2) / 1.1) ** 2) * (x < 24) * fr, [.36, .22, .22]); vezes(np.exp(-((y - 1680.5) / 2.5) ** 2 - (x / 15) ** 2) * fr, [.90, .86, .86])
    # sobrancelha fio a fio (feita pelo ruído esticado no sentido do pelo)
    ym = seg(x, [(10, 1775.5), (24, 1779.5), (44, 1783.5), (56, 1782.5), (68, 1775)]); esp = seg(x, [(10, 3.0), (18, 4.0), (40, 3.6), (56, 2.5), (68, .8)]); dy = y - ym; fi = FIOS(p); so = S(esp - np.abs(dy), -1.8, 1.8) * S(x, 9, 15) * (1 - S(x, 64, 70)) * fr
    so = np.maximum(so * .42, fi * fr); mistura(so * .9, [44, 30, 22]); al += so * fi * .4
    # olho: abertura amendoada; a pálpebra de cima cobre o resto do globo redondo do modelo
    tx = np.clip((x - 18.5) / 47, 0, 1); lcima = seg(x, [(18.5, 1747.5), (22, 1752.6), (30, 1757.9), (40, 1760), (50, 1759.2), (59, 1755.8), (65.5, 1751.2)]); lbaixo = seg(x, [(18.5, 1747.5), (23, 1744.6), (32, 1743), (42, 1742.5), (52, 1743.7), (60, 1747), (65.5, 1751.2)])
    den = (x > 18.5) * (x < 65.5) * fr; ab = S(y, lbaixo - .35, lbaixo + .35) * (1 - S(y, lcima - .35, lcima + .35)) * den; ex = x - 41.5; ey = y - 1751.4; r = np.hypot(ex, ey); th = np.arctan2(ey, ex); RI, PU = 8.2, 3.0
    escl = np.array([226, 219, 212.])[None] * (1 - .10 * S(r, 11, 24))[:, None] * (1 - .35 * np.exp(-np.maximum(0, x - 18.5) / 3.5))[:, None] ** np.array([.3, 1.3, 1.3]); escl = escl * (1 - .06 * S(NS[1], .8, 2)[:, None] * [0, 1, 1])
    ray = .5 + .28 * np.sin(th * 34 + 1.5 * np.sin(th * 7)) + .22 * np.sin(th * 61 + 2) ; q = np.clip((r - PU) / (RI - PU), 0, 1); iri = np.array([116, 74, 38.]) * (.55 + .75 * ray * (1 - q * .4))[:, None] * (1 - .72 * S(q, .74, 1))[:, None]; iri = iri * (1 - np.array([0, .12, .25]) * (1 - q)[:, None]) ; iri = iri * (1 + .45 * S(-ey, -2, 7))[:, None]
    olho = escl * S(r, RI - .5, RI + .7)[:, None] + iri * (1 - S(r, RI - .5, RI + .7))[:, None]; olho = olho * S(r, PU - .3, PU + .4)[:, None] + 8 * (1 - S(r, PU - .3, PU + .4))[:, None]; som = 1 - .62 * S(y, lcima - 6.5, lcima - .3); olho = olho * som[:, None]; br = np.exp(-((sx * ex + 3.0) / 1.25) ** 2 - ((ey - 3.6) / 1.4) ** 2) + .25 * np.exp(-((sx * ex - 3.2) / 1.6) ** 2 - ((ey + 3.6) / 1.1) ** 2); olho = olho * (1 - br[:, None]) + 250 * br[:, None]
    pal = (y > lcima) * den * (1 - S(y, 1767, 1772)); vezes(pal * (.35 + .65 * np.exp(-(y - lcima) / 3)), [.86, .74, .70]); vezes(np.exp(-((y - lcima - 5.2) / .9) ** 2) * den, [.62, .48, .44]); vezes(np.exp(-((y - lbaixo + 1.1) / 1.1) ** 2) * den, [.98, .80, .78])
    couro = (1 - S(RAIZ.query(p, 3)[0].mean(1) * 1000, 1.5, 6)) * (1 - S(x, 84, 90)); mistura(couro * .62, [84, 58, 40])
    col = col * (1 - ab[:, None]) + olho * ab[:, None]; ru = ru * (1 - ab) + .07 * ab; ci = np.exp(-np.maximum(0, y - lcima) / (.55 + 1.1 * tx)) * (y > lcima - .75) * den; fc = .75 + .25 * np.sin(x * 5.5 + (y - lcima) * 1.4); mistura(np.clip(ci * fc * 1.15, 0, 1), [20, 13, 11]); mistura(.42 * np.exp(-((y - lbaixo + .3) / .5) ** 2) * den * S(x, 24, 34), [60, 38, 32])
    al = al * (1 - ab); return np.clip(col, 0, 255), ru, al, ab
_c = cor_pele(B[(B[:, 1] > 1.3) & (np.abs(B[:, 0]) > .35) & (np.abs(B[:, 0]) < .7)], BN[(B[:, 1] > 1.3) & (np.abs(B[:, 0]) > .35) & (np.abs(B[:, 0]) < .7)]); GANHO = BASE * [.98, .97, .96] / np.median(_c, axis=0); print('pele', np.median(_c, axis=0), GANHO)
def fotos(nome, f, uvs, n):
    T = BT[f]; m, p, nr = pontos(uvs, T, n); NS = [a[m] for a in (ruido(n, .9), ruido(n, 3), ruido(n, 16))]; c = cor_pele(p, nr) * GANHO; c, ru, al, ab = rosto(p, nr, c, NS); por = -S(NS[0], .8, 2.2) * .5 + NS[0] * .10; por = por * (1 - ab) + al * 1.5
    im = np.zeros((n, n, 3)); im[m] = c; im = espalha(im, m); Image.fromarray(np.uint8(im)).save(f'{saida}/{nome}.webp', quality=93, method=6); h = np.zeros((n, n)); h[m] = por; h = gf(h, .6); dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * .30; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * .30; l = np.sqrt(dx * dx + dy * dy + 1); Image.fromarray(np.uint8((np.dstack([-dx / l, dy / l, 1 / l]) * .5 + .5) * 255)).save(f'{saida}/{nome}_relevo.webp', quality=90); r = np.full((n, n), .5); r[m] = ru; Image.fromarray(np.uint8(np.dstack([r * 0 + 1, gf(r, .5), r * 0]) * 255)).save(f'{saida}/{nome}_brilho.webp', quality=88)

# ---------- roupa, tênis e cabelo ----------
SAI = []
def poe(nome, X, Nn, UV, T, W, o=None, x=None): SAI.append((nome, X, Nn, UV, T, W, o, x))
def corpo(nome, f, uvs):
    T = BT[f]; ch = np.concatenate([T.reshape(-1, 1), (uvs.reshape(-1, 2) * 16384).round().astype(int)], 1); u, i, inv = np.unique(ch, axis=0, return_index=True, return_inverse=True); vi = u[:, 0]; T2 = inv.reshape(-1, 3); X, Nn, UV, W, o = B[vi], BN[vi], uvs.reshape(-1, 2)[i], BW[vi], oc[vi]
    poe(nome, X, Nn, UV, T2, W, o)
pes = (BW[:, [I['Foot.L'], I['Foot.R']]].sum(1) > .55) | (B[:, 1] < .10); bt = P['tenis']['x'] or {}; bit = (bt.get('bit') if bt else None); oc[pes] |= 1 << (bit if bit is not None else 0); print('extras', {k: q['x'] for k, q in P.items()})
uc = (ca_u - u0) / (u1 - u0); corpo('cabeca', cabeca, uc); corpo('corpo', ~cabeca, BUv[~cabeca]); fotos('cabeca', cabeca, uc, 2048); fotos('corpo', ~cabeca, BUv[~cabeca], 2048)
Tc = cKDTree(C['p']); Tb = cKDTree(SP); dl = c2 - c1
for nome, folga in (('camisa', .006), ('bermuda', .005), ('tenis', 0)):
    q = P[nome]; X, Nn = leva(q['p'], q['W'], q['n']); d, k = Tc.query(q['p'], 24); w = np.exp(-(d / (d[:, :1] + .012)) ** 2); w /= w.sum(1, keepdims=True)
    if nome != 'tenis': X = X + np.einsum('vk,vkc->vc', w, dl[k])
    if folga:
        for _ in range(4): d, i = Tb.query(X); h = ((X - SP[i]) * SN[i]).sum(1); f = np.where((d < .05) & (h < folga), folga - h, 0); X = X + SN[i] * f[:, None]
    _, ju = np.unique(X.round(5), axis=0, return_inverse=True); ju = ju.ravel(); n0 = normais(X, q['T']); s = np.zeros((ju.max() + 1, 3)); np.add.at(s, ju, n0); n0 = un(s[ju]); n0 *= np.sign((n0 * Nn).sum(1).mean()); poe(nome, X, un(n0), q['uv'], q['T'], q['W'], None, q['x'])
poe(*cabelo)

# ---------- arquivo ----------
bl = b''; vs, ac, nos, ms = [], [], [], []
def pedaco(a, tipo, ct, alvo=34962, mm=False):
    global bl; b = a.tobytes(); bl += b'\0' * (-len(bl) % 4); vs.append({'buffer': 0, 'byteOffset': len(bl), 'byteLength': len(b), 'target': alvo}); bl += b; q = {'bufferView': len(vs) - 1, 'componentType': ct, 'count': len(a), 'type': tipo}
    if mm: q['min'] = a.min(0).tolist(); q['max'] = a.max(0).tolist()
    ac.append(q); return len(ac) - 1
for i, n in enumerate(ossos): nos.append({'name': n, 'translation': (J2[i] - (J2[pai[i]] if pai[i] >= 0 else 0)).tolist(), **({'children': [k for k in range(len(ossos)) if pai[k] == i]} if any(pai[k] == i for k in range(len(ossos))) else {})})
raiz = [i for i in range(len(ossos)) if pai[i] < 0]; im = np.tile(np.eye(4), (len(ossos), 1, 1)); im[:, :3, 3] = -J2
for nome, X, Nn, UV, T, W, o, x in SAI:
    k = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, k, 1); w /= w.sum(1, keepdims=True); k = np.where(w > 0, k, 0); at = {'POSITION': pedaco(X.astype('<f4'), 'VEC3', 5126, mm=True), 'NORMAL': pedaco(un(Nn).astype('<f4'), 'VEC3', 5126), 'TEXCOORD_0': pedaco(UV.astype('<f4'), 'VEC2', 5126), 'JOINTS_0': pedaco(k.astype('<u2'), 'VEC4', 5123), 'WEIGHTS_0': pedaco(w.astype('<f4'), 'VEC4', 5126)}
    if o is not None: at['_OCULTA'] = pedaco(o.astype('<f4')[:, None], 'SCALAR', 5126)
    ms.append({'name': nome, 'primitives': [{'attributes': at, 'indices': pedaco(T.astype('<u4').ravel(), 'SCALAR', 5125, 34963), 'material': len(ms)}]}); nos.append({'name': nome, 'mesh': len(ms) - 1, 'skin': 0, **({'extras': x} if x else {'extras': {'nome': nome}})}); print(nome, len(X), 'pontos', len(T), 'triângulos')
ib = pedaco(im.transpose(0, 2, 1).reshape(-1, 16).astype('<f4'), 'MAT4', 5126); del vs[-1]['target']; bl += b'\0' * (-len(bl) % 4)
j = json.dumps({'asset': {'version': '2.0'}, 'scene': 0, 'scenes': [{'nodes': raiz + list(range(len(ossos), len(nos)))}], 'nodes': nos, 'meshes': ms, 'materials': [{'name': m['name']} for m in ms], 'skins': [{'joints': list(range(len(ossos))), 'inverseBindMatrices': ib}], 'accessors': ac, 'bufferViews': vs, 'buffers': [{'byteLength': len(bl)}]}).encode(); j += b' ' * (-len(j) % 4)
open(saida + '/modelo_cru.glb', 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(bl)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(bl), 0x004E4942) + bl)
