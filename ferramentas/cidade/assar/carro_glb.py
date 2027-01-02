"""Prepara carros em GLB que o usuário trouxe (ficam fora do repositório) para trazidos.js. Mesma saída do fbx.py, sem Blender.
uso: python -I carro_glb.py <corolla|civic|m4|m3|g82|gt3> <modelo.glb> <pasta dados de saída>     depois: node reduz.mjs e node rua.mjs
Tudo é medido a partir dos quatro pneus: centro, escala (pela distância real entre eixos) e inclinação. Sem marcas, nomes, placas nem adesivos.
Créditos: corolla, Blender Boy (CC BY-SA); civic, Ddiaz Design (CC BY-NC-SA); m4, Ricy (CC BY-NC); m3, Alex.Ka. (CC BY-NC); g82, RT3X (CC BY); gt3, kjxws (CC BY)."""
import sys, os, re, json, struct
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from PIL import Image
from collections import defaultdict
from glb import Glb
nome, arq, dados = sys.argv[1:4]; os.makedirs(os.path.join(dados, nome), exist_ok=True); G = Glb(arq)
lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4); srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.clip(c, 0, 1) ** (1 / 2.4) - .055)
VERM = (.42, .008, .006); k = lambda rx, t: re.search(rx, t, re.I)
# regra: (caminho do objeto, material, m, caixa) -> None (fora) ou [classe, cor (None = textura dele, 'm' = média), aspereza, metal]
def solto(m): r = min(.9, max(.12, m['asp'])); return ['plast', 'm', r, 0 if m['met'] < .5 else .9 if max(m['cor'][:3]) > .12 else .35]
def r_corolla(o, n, m, z):
    if n in ('e180_glass', 'sunburst_gauges', 'e180_gauge', 'e180_multi', 'sunburst_engine') or k(r'underbody|transmission|_engine_|arm_|tierod|swaybar|subframe|shaft|fueltank|diff_|intercooler|brace|bumperbar|engbaycrap', o) and 'body' != n[-4:]: return None
    if n == 'e180body': return ['tinta', 1, .3, .5]
    if n == 'e180_glass_out': return ['lente' if z > 1.3 else 'vidro', 0, 0, 0]
    if n == 'e180_glassred': return ['vidroR' if z < 0 else 'lente', 0, 0, 0]
    if n in ('e180_povl', 'e180_povr', 'e180_short', 'e180_long'): return ['farolT', .75, .2, .4] if z > 1 else ['lantT', (.5, .01, .01), .25, .1] if z < -1 else ['plast', .2, .4, 0]
    if n in ('e180_lights', 'e180_tails', 'e180_tail'): return ['lantT', VERM, .25, .1]
    if n == 'e180_red' and 'wheel' in o: return ['pinca', VERM, .3, .1]
    if n == 'e180_red': return ['lantT', VERM, .25, .1] if z < -1 else ['plast', .03, .4, .3]
    if n == 'e180_RL': return ['plast', .6, .2, 1]
    if n == 'e180_fog': return ['farolT', .6, .2, .5]
    if n == 'e180_chrome': return ['plast', .5, .2, 1]
    if n == 'e180_gray': return ['plast', .05 if 'wheel' in o else .018, .45, .5]
    if n == 'displaye180': return ['plast', .3, .35, .9]
    if n == 'mirror': return ['plast', .55, .04, 1]
    if n == 'e180_black': return ['plast', .009 if 'wheel' in o else .006, .93 if 'wheel' in o else .55, 0]
    if n == 'e180_interior': return ['plast', .014, .6, 0]
    if n == 'e180_int': return ['plast', (.19, .12, .075), .7, 0]
    if n == 'e180_intlight': return ['plast', .03, .5, 0]
    return solto(m)
def r_civic(o, n, m, z):
    n = n.replace('Honda_CivicTypeRElite_2017', '')
    if k('Badge|ManufacturerPlate|Engine', n) or 'WindowInside' in o: return None
    if n == 'Paint_Material': return ['tinta', 1, .3, .5]
    if n == 'Window_Material': return ['lente' if z > 1.3 else 'vidro', 0, 0, 0]
    if n == 'RED_GLASS': return ['vidroR', 0, 0, 0]
    if 'Light' in n: return ['farolT', None, .22, .4]
    if 'Grille' in n: return ['grade', None, .5, .3]
    if 'Carbon' in n: return ['plast', .01, .22, 0]
    if 'Base' in n: return ['plast', .006, .7, 0]
    if 'Coloured' in n: return ['plast', None, .4, .2]
    if 'MIRROR' in n: return ['plast', .55, .04, 1]
    if 'Interior' in n: return ['plast', None, .6, 0]
    if 'RED_PAINT' in n: return ['plast', VERM, .2, 0]
    if 'Calliper' in n: return ['pinca', VERM, .3, .1]
    if 'Wheel' in n: return ['plast', None, .34, .7]
    return solto(m)
def r_m4(o, n, m, z):
    n = n[9:]
    if n in ('696', '362', '538', '574', '774', '775', '786', '787', '790', '801', '802', '803', '804', '805', '826', '1860', '1063', '716', '1082') or k('platebolts|logo', o):
        return ['lente' if z > 1 else 'vidroR', 0, 0, 0] if n == '775' and abs(z) > 1.2 else None
    T = {'692': ['tinta', 1, .3, .5], '694': ['plast', .006, .3, 0], '697': ['plast', .004, .9, 0], '698': ['plast', .012, .3, .1], '695': ['plast', .3, .2, 1], '701': ['plast', .6, .1, 1], '699': ['vidro', 0, 0, 0], '700': ['plast', .35, .25, .8], '161': ['farolT', .9, .3, 0], '718': ['lente', 0, 0, 0], '717': ['plast', .35, .25, .8], '279': ['lantT', VERM, .25, .1], '739': ['lantT', (.6, .01, .01), .25, .1], '740': ['lantT', (.6, .01, .01), .25, .1], '738': ['lantT' if z < -1.9 else 'plast', VERM, .25, .1],
         '751': ['plast', .009, .93, 0], '752': ['plast', .009, .93, 0], '753': ['plast', .03, .3, .7], '408': ['plast', .35, .3, .9], '773': ['pinca', VERM, .3, .1], '776': ['plast', .6, .2, 1], '847': ['plast', .012, .8, 0], '848': ['plast', .08, .8, 0], '849': ['plast', .32, .6, 0], '850': ['plast', .01, .85, 0], '932': ['plast', .55, .04, 1], '999': ['plast', .55, .04, 1], '1001': ['plast', None, .3, 0], '1522': ['plast', None, .2, 0], '1548': ['plast', None, .2, 0]}
    return T.get(n) or solto(m)
def r_m3(o, n, m, z):
    if k('BADGING|STITCH|^plate|^bottom|^Bkgr|^Flogo|^floor|^carshadow', n): return None
    if n == 'bmwSKIN': return ['tinta', None, .3, .5]
    if n.startswith('window'): return ['vidro', 0, 0, 0]
    if n == 'glass': return ['lente', 0, 0, 0]
    if 'HEADLIGHT' in n: return ['farolT', None, .22, .4]
    if 'BRAKELIGHT' in n: return ['lantT', None, .25, .1]
    if 'TIRE' in n: return ['plast', .009, .93, 0]
    if n in ('bmw_RIM_chrome',): return ['plast', .45, .22, .95]
    if n.startswith('bmw_RIM'): return ['plast', .03, .5, .3]
    if 'chrome' in n: return ['plast', .5, .2, 1]
    if n == 'sidemirrors': return ['plast', .4, .05, 1]
    if n == 'brakedisc': return ['plast', .25, .35, .8]
    if n == 'bmw_INTERIOR_mate': return ['plast', None, .8, 0]
    return ['plast', .008, .55, 0]
def r_g82(o, n, m, z):
    if k('Badge|enginesymbols|^Material.0(01|03|05|10|22|33|37|38|39)$|GLASS_EXTRA|EXT_PL_AO|EXT_CHROME_AO.002|^EngineA|ALIUM|colors__|cooler|weld|Material.03[01]', n) or '/Text_' in o: return None
    if 'Paint_Material' in n: return ['tinta', 1, .3, .5]
    if 'RED_GLASS' in n or 'CSLRewardRecycled_2022Window' in n: return ['vidroR', 0, 0, 0]
    if 'Window' in n: return ['vidro', 0, 0, 0]
    if n in ('EXT_HL_GLASS', 'EXT_HL_DRL_GLASS'): return ['lente', 0, 0, 0]
    if n in ('EXT_HL_BULB_GLASS', 'EXT_HL_DRL_FRONT_NM'): return ['farolT', .9, .15, .2]
    if n == 'Lightfr': return ['plast', .18, .2, .8]
    if k('HL_|Material.0(23|09)$', n): return ['plast', .02, .3, .2]
    if 'LightA' in n: return ['lantT', None, .25, .2]
    if n == 'Material.011': return ['lantT', (.6, .01, .01), .25, .1]
    if 'Grille' in n: return ['grade', None, .5, .3]
    if 'Coloured' in n: return ['plast', None, .35, .3]
    if 'InteriorA' in n: return ['plast', None, .6, 0]
    if n == 'Material.012' or 'Carbon' in n: return ['plast', .01, .2, .1]
    if 'Base' in n: return ['plast', .006, .7, 0]
    if 'Tyre' in n: return ['plast', .009, .93, 0]
    if 'Brake' in n: return ['plast', .3, .35, .8]
    if k('ext_pl|ext_red', n): return ['plast', .008, .12, .2]
    return solto(m)
def r_gt3(o, n, m, z):
    if k('Logo|Decal|EXT_CHROME|^INT_|Red_(1|19|54|55|56|61.001|62.001|46)$', n) or n.endswith('Red_32') or 'Object_578' in o: return None
    t = n.replace('Wheel_Paint_', '')
    T = {'Red': ['vidroR', 0, 0, 0], 'Red_2': ['lente' if z > 0 else 'vidroR', 0, 0, 0], 'Red_3': ['lantT', None, .25, .2], 'Red_4': ['lente' if z > 1.45 else 'vidro', 0, 0, 0], 'Red_35': ['tinta', 1, .3, .5], 'Red_9': ['plast', .012, .25, .1], 'Red_48': ['plast', .3, .2, .9], 'Red_50': ['farolT', .9, .15, .2], 'Red_0': ['farolT', .5, .2, .8], 'Red_59': ['lantT', (.6, .01, .01), .25, .1], 'Red_23': ['plast', .55, .04, 1], 'Red_11': ['plast', .4, .06, 1], 'EXT_Tyre.001': ['plast', .009, .93, 0], 'SSR_Rim': ['plast', .035, .3, .8], 'Red_7': ['plast', .018, .8, 0], 'Red_5': ['plast', .02, .5, .1], 'Red_10': ['plast', .014, .6, 0], 'Red_20': ['plast', VERM, .7, 0]}
    return T.get(t) or solto(m)
# pneu: quem é pneu. real: entre-eixos em metros. porta: contorno do vão visto de lado, em [z, y] a partir do centro das rodas. vol: caixa do volante
C = {'corolla': dict(r=r_corolla, pneu=lambda o, n: k(r'wheel\.?0*(1|3|6|9|)_(51|84|87|90)', o), real=2.70, portaN=r'door_FL|doorglass_FL|mirror_L', volN='e180_steer'),
     'civic': dict(r=r_civic, pneu=lambda o, n: 'Wheel1A' in n, real=2.70, porta=[(.86, .57), (.905, .46), (.905, .2), (.87, 0), (.82, -.095), (-.27, -.045), (-.235, .2), (-.24, .45), (-.28, .655)], alto=[.72, -.33], vol=[(.15, .35, .30), (.58, .73, .56)]),
     'm4': dict(r=r_m4, pneu=lambda o, n: n in ('Material_751', 'Material_752'), real=2.857, portaN='Driver_Door', volN='Steering', igual=True),
     'm3': dict(r=r_m3, pneu=lambda o, n: 'TIRE' in n, real=2.73, porta=[(.66, .485), (.72, .36), (.735, .1), (.72, -.19), (-.45, -.19), (-.56, 0), (-.60, .25), (-.575, .505)], alto=[.66, -.57], vol=[(.2, .25, .18), (.62, .64, .44)]),
     'g82': dict(r=r_g82, pneu=lambda o, n: 'Tyre1' in n, real=2.857, porta=[(.69, .505), (.76, .40), (.775, .2), (.76, 0), (.745, -.15), (-.42, -.11), (-.50, -.06), (-.57, .08), (-.62, .22), (-.645, .36), (-.62, .5), (-.59, .585)], alto=[.68, -.62], vol=[(.16, .25, .12), (.61, .69, .37)]),
     'gt3': dict(r=r_gt3, pneu=lambda o, n: 'Tyre' in n, real=2.457, porta=[(.56, .455), (.65, .42), (.695, .33), (.705, .1), (.68, -.155), (-.22, -.13), (-.35, -.06), (-.47, .05), (-.56, .2), (-.585, .33), (-.56, .43), (-.53, .49)], alto=[.58, -.6], vol=[(.14, .15, .08), (.56, .58, .385)])}[nome]
PE = list(G.pecas()); V = np.concatenate([P.reshape(-1, 3) for o, m, P, N, U in PE if C['pneu'](o, m['nome'])]); md = (V[:, 0].min() + V[:, 0].max()) / 2; mz = (V[:, 2].min() + V[:, 2].max()) / 2; Q = []
for a in (1, -1):
    for b in (1, -1): q = V[((V[:, 0] - md) * a > 0) & ((V[:, 2] - mz) * b > 0)]; Q.append([(q.min(0) + q.max(0)) / 2, q.max(0) - q.min(0)])
W = np.array([a for a, _ in Q]); ez = W[0] + W[2] - W[1] - W[3]; wb = np.linalg.norm(ez) / 2; ez /= 2 * wb; ex = W[0] + W[1] - W[2] - W[3]; ex -= ez * (ex @ ez); ex /= np.linalg.norm(ex); R3 = np.stack([ex, np.cross(ez, ex), ez]); S = C['real'] / wb; c0 = W.mean(0)
RF, RT = (max(Q[i][1][1], Q[i][1][2]) * S / 2 for i in (0, 1)); W = (W - c0) @ R3.T * S; LP = [Q[i][1][0] * S for i in (0, 1)]; RF = RT if C.get('igual') else RF; chao = min(W[0][1] - RF, W[1][1] - RT); print(nome, 'escala', round(S, 4), 'raios', round(RF, 3), round(RT, 3), 'eixos', W.round(3).tolist())
def dentro(P, z, y): d = np.zeros(len(z), bool); n = len(P); [d.__ixor__(((P[i][1] > y) != (P[i - 1][1] > y)) & (z < (P[i - 1][0] - P[i][0]) * (y - P[i][1]) / (P[i - 1][1] - P[i][1] + 1e-12) + P[i][0])) for i in range(n)]; return d
def ilhas(P):
    _, w = np.unique(np.round(P.reshape(-1, 3), 4), axis=0, return_inverse=True); w = w.ravel().reshape(-1, 3); p = np.arange(w.max() + 1)
    while True:
        a = p[w].min(1); q = p.copy(); [np.minimum.at(q, w[:, j], a) for j in range(3)]; q = q[q]
        if (q == p).all(): return np.unique(p[w[:, 0]], return_inverse=True)[1]
        p = q
def parte(P, N, U, I, po):                                     # corta os triângulos que atravessam a borda da porta até ficarem miúdos
    for _ in range(7):
        d = np.stack([dentro(po, P[:, j, 2], P[:, j, 1]) for j in range(3)] + [dentro(po, P.mean(1)[:, 2], P.mean(1)[:, 1])], 1); L = np.linalg.norm(P - np.roll(P, 1, 1), axis=2).max(1); w = (d.any(1) & ~d.all(1)) & (P[..., 0].min(1) > .5) & (L > .022)
        if not w.any(): break
        def q(A): a, b, c = A[w, 0], A[w, 1], A[w, 2]; ab, bc, ca = (a + b) / 2, (b + c) / 2, (c + a) / 2; return np.concatenate([A[~w]] + [np.stack(t, 1) for t in ((a, ab, ca), (ab, b, bc), (ca, bc, c), (ab, bc, ca))])
        P, N, U = q(P), q(N), q(U); I = np.concatenate([I[~w]] + [I[w]] * 4)
    return P, N, U, I
PAL = {}; saida = defaultdict(list); rel = defaultdict(int)
def pal(c, r, m): c = np.clip(srgb(np.array(c, float)) * 48, 0, 48).round().astype(int); return PAL.setdefault((*c, int(round(r * 20)), int(round(m * 10))), len(PAL))
med = {}
def media(t):
    if t not in med: q, I = G.imagem(t); a = I[..., 3:] / 255.; med[t] = (lin(I[..., :3] / 255.) * a).sum((0, 1)) / max(1e-6, a.sum())
    return med[t]
for o, m, P, N, U in PE:
    P = (P - c0) @ R3.T * S; N = N @ R3.T; ce = P.mean(1); n = m['nome']; il = ilhas(P); n_ = il.max() + 1; lo, hi = np.full((n_, 3), 9e9), np.full((n_, 3), -9e9); np.minimum.at(lo, il, P.min(1)); np.maximum.at(hi, il, P.max(1)); meio = (lo + hi) / 2
    # onde a peça está decide se é farol ou lanterna
    for zona, w in ((2., meio[il, 2] > 1.3), (0., np.abs(meio[il, 2]) <= 1.3), (-2., meio[il, 2] < -1.3)):
        if not w.any(): continue
        r = C['r'](o, n, m, zona)
        if not r: continue
        kl, cor, asp, met = r; p, nn, u, i = P[w], N[w], U[w], il[w]
        if nome in ('corolla',): i = i[:] ; 
        gr = np.zeros(n_, int)
        for a, (ix, R) in enumerate(((0, RF), (1, RT))):
            for lado, b in ((1, 3 + a), (-1, -1)):
                c = W[ix + (0 if lado > 0 else 2)]; d = np.zeros(n_); np.maximum.at(d, il, np.hypot(P[..., 1] - c[1], P[..., 2] - c[2]).max(1)); x0, x1 = c[0] - LP[a] / 2, c[0] + LP[a] / 2; f = (d < R * (1.1 if C.get('igual') else 1.03)) & (lo[:, 0] > x0 - (.07 if lado > 0 else .03)) & (hi[:, 0] < x1 + (.03 if lado > 0 else .07)); gr[f] = b if b < 0 or kl != 'pinca' else b + 2
        if 'portaN' in C: gr[(gr == 0) & bool(re.search(C['portaN'], o))] = 1; gr[(gr == 0) & bool(re.search(C['volN'], o))] = 2
        else:
            a, b = C['vol']; gr[(gr == 0) & (lo > a).all(1) & (hi < b).all(1) & (kl != 'vidro')] = 2; po = C['porta']; zs = [z for z, _ in po]; ys = [y for _, y in po]; tx = .5
            esp = (lo[:, 0] > .7) & (lo[:, 2] > .2) & (hi[:, 2] < .85) & (lo[:, 1] > min(ys[0], ys[-1]) - .09) & (hi[:, 1] < max(ys) + .3)
            ja = (lo[:, 0] > .45) & (lo[:, 2] > min(zs) - .05) & (hi[:, 2] < max(zs) + .05) & (lo[:, 1] > min(ys) - .05) & ((hi[:, 1] < max(ys) + .1) | (kl == 'vidro')); gr[(gr == 0) & (esp | ja)] = 1
            if kl == 'tinta': p, nn, u, i = parte(p, nn, u, i, po)
        if nome == 'corolla' and n == 'e180_chrome': d = hi - lo; gr[(d.max(1) < .17) & (np.abs(meio[:, 0]) < .06) & (np.abs(meio[:, 2]) > 2) & (d[:, 1] > .06) & (d[:, 0] > .1)] = -1; v_ = (lo[gr == 2].min(0) + hi[gr == 2].max(0)) / 2 if (gr == 2).any() else 0; gr[(gr == 2) & (np.abs(meio - v_)[:, 0] < .03) & (np.abs(meio - v_)[:, 1] < .12) & (d.max(1) < .085)] = -1; gr[(gr == 0) & (meio[:, 2] < -2) & (d.max(1) < .06) & (meio[:, 1] > .4)] = -1   # emblemas
        if nome == 'gt3' and n.endswith('Red_20'): gr[gr == 1] = 0                                                                                                     # cinto
        g = gr[i]; c = p.mean(1)
        if 'porta' in C:
            if kl == 'tinta': g[(g == 0) & dentro(C['porta'], c[:, 2], c[:, 1]) & (c[:, 0] > .55)] = 1
            if kl == 'vidro': g[(g == 0) & (c[:, 0] > .5) & (c[:, 1] > .45) & (c[:, 2] < C['alto'][0]) & (c[:, 2] > C['alto'][1])] = 1
        if kl == 'plast' and met == 1 and asp <= .06: [print('  espelho', (lo[j] - [0, chao, 0]).round(3).tolist(), (hi[j] - [0, chao, 0]).round(3).tolist(), 'grupo', gr[j]) for j in np.unique(i) if hi[j][2] > -.5 and lo[j][1] > .2 and hi[j][1] - lo[j][1] > .03]
        if kl == 'pinca': kl = 'plast'
        if kl == 'farolT' and zona < 0: kl = 'lantT'
        if kl == 'farolT' and zona == 0: kl = 'plast'
        if cor == 'm': cor = np.array(m['cor'][:3]) * (media(m['tex']) if m['tex'] is not None else 1); cor = np.minimum(cor, .7)
        t = (m['tex'], tuple(np.round(m['cor'][:3], 3))) if cor is None else None
        for a in range(7):
            f = g == a
            if f.any(): saida[a, kl].append([p[f] - [0, chao, 0], nn[f], u[f], t, cor, asp, met]); rel[a, kl, n[-26:]] += int(f.sum())
for a in sorted(rel, key=lambda a: (a[0], -rel[a])): a[0] in (1, 2, 5, 6) and print('  ', a, rel[a])
# atlas: cada textura inteira num canto; as cores lisas viram uma paleta embaixo
T = 1024; usadas = {}; MM = 400; LC = T // 8
for (g, kl), l in saida.items():
    for a in l:
        if a[3] is None or kl in ('grade', 'tinta'): continue
        I = G.imagem(a[3][0])[1]; h, w = I.shape[:2]; c = a[2] - np.floor(a[2].mean(1, keepdims=True)); fora = (c.min((1, 2)) < -.02) | (c.max((1, 2)) > 1.02); liso = ((c.max(1) - c.min(1)) * [w, h]).max(1) < 2.5; a[2] = c; a.append(fora | liso)
        if not a[-1].all(): usadas.setdefault(a[3], I)
x = y = alt = 0; lugar = {}; A = np.zeros((T, T, 3)); O = np.zeros((T, T, 3)); O[..., 0] = 1; O[..., 1] = .5
for q, I in sorted(usadas.items(), key=lambda a: -a[1].shape[0]):
    im = Image.fromarray(I[..., :3]); im.thumbnail((MM,) * 2); w, h = im.size
    if x + w + 8 > T: x, y, alt = 0, y + alt + 8, 0
    assert y + h < T - 40, 'atlas cheio'; A[y:y + h, x:x + w] = srgb(lin(np.asarray(im) / 255.) * q[1]); lugar[q] = (x, y, w, h); x += w + 8; alt = max(alt, h)
OUT = defaultdict(list); NG = ['corpo', 'porta', 'volante', 'roda', 'rodaT', 'pinca', 'pincaT']; grade = None; cel = lambda i: np.array([(i % LC * 8 + 4) / T, (T - 40 + i // LC * 8 + 4) / T])
for (g, kl), l in saida.items():
    for a in l:
        p, nn, u, t, cor, asp, met = a[:7]
        if kl == 'grade': grade = grade or t; UV = u
        elif kl == 'tinta' and cor is None: UV = u
        elif kl in ('tinta', 'vidro', 'vidroR', 'lente'): UV = u * 0
        else:
            UV = np.zeros_like(u)
            if t is None: UV[:] = cel(pal(np.ones(3) * cor, asp, met))
            else:
                I = G.imagem(t[0])[1]; h, w = I.shape[:2]; li = a[7]; q = u.mean(1) % 1; s = lin(I[np.minimum((q[:, 1] * h).astype(int), h - 1), np.minimum((q[:, 0] * w).astype(int), w - 1)][:, :3] / 255.) * t[1]
                for i in np.where(li)[0]: UV[i] = cel(pal((s[i] * 24).round() / 24 if s[i].max() > .1 else s[i], asp, met))
                if (~li).any(): X, Y, W_, H_ = lugar[t]; UV[~li] = (np.clip(u[~li], 0, 1) * [W_ - 1, H_ - 1] + [X + .5, Y + .5]) / T; O[Y:Y + H_, X:X + W_, 1:] = asp, met
        OUT[NG[g], kl].append([p, nn, UV])
if C.get('igual'):                                             # veio com as rodas da frente viradas: usa as de trás nos dois eixos
    for q in [q for q in OUT if q[0] in ('roda', 'pinca')]: del OUT[q]
    for (q, kl), l in list(OUT.items()):
        if q in ('rodaT', 'pincaT'): OUT[q[:-1], kl] = [[a[0].copy(), a[1], a[2].copy()] for a in l]
info = {}; borracha = cel(pal(np.ones(3) * .009, .93, 0))
for g, ix, R in (('roda', 0, RF), ('rodaT', 1, RT)):
    v = np.concatenate([a[0].reshape(-1, 3) for (q, _), l in OUT.items() if q == g for a in l]); lo, hi = v.min(0), v.max(0); c = (lo + hi) / 2; r_ = (hi[1] - lo[1]) / 2; zc = W[ix][2]; info[g] = [round(float(x), 4) for x in (zc, r_, r_, c[0], hi[0] - lo[0])]
    for (q, kl), l in OUT.items():
        if q in (g, 'pinca' + g[4:]):
            for a in l:
                a[0] = a[0] - c; r = np.hypot(a[0][..., 1], a[0][..., 2])
                if q == g and kl == 'plast' and nome in ('civic', 'm3'): a[2][(r.mean(1) > r_ * .80) & (np.ptp(r, 1) < r_)] = borracha
v = np.concatenate([a[0].reshape(-1, 3) for (q, _), l in OUT.items() if q == 'volante' for a in l]); lo, hi = v.min(0), v.max(0); c = (lo + hi) / 2; r = np.hypot(v[:, 0] - c[0], v[:, 1] - c[1]); aro = v[r > .8 * r.max()]; w, e = np.linalg.eigh(np.cov((aro - aro.mean(0)).T)); nm = e[:, 0] * np.sign(e[2, 0]); inc = float(np.arctan2(-nm[1], nm[2])); c = (aro.min(0) + aro.max(0)) / 2
M = np.array([[1, 0, 0], [0, np.cos(inc), -np.sin(inc)], [0, np.sin(inc), np.cos(inc)]]); info['volante'] = [round(float(x), 3) for x in (*c, inc, r.max())]
for (q, kl), l in OUT.items():
    if q == 'volante':
        for a in l: a[0], a[1] = (a[0] - c) @ M, a[1] @ M
dz = .335 - c[2]; info['dz'] = round(float(dz), 3); info['eixos'] = [round(float(W[0][2] + dz), 3), round(float(W[1][2] + dz), 3)]
for (q, kl), l in OUT.items():
    if q in ('corpo', 'porta'):
        for a in l: a[0] = a[0] + [0, 0, dz]
v = np.concatenate([a[0].reshape(-1, 3) for (q, _), l in OUT.items() if q in ('corpo', 'porta') for a in l]); info['caixa'] = [v.min(0).round(3).tolist(), v.max(0).round(3).tolist()]; v = np.concatenate([a[0].reshape(-1, 3) for (q, kl), l in OUT.items() if q == 'porta' and kl == 'tinta' for a in l]); info['portaCx'] = [v.min(0).round(3).tolist(), v.max(0).round(3).tolist()]
v = np.concatenate([a[0].mean(1) for (q, _), l in OUT.items() if q == 'corpo' for a in l]); v = v[np.abs(v[:, 0]) < .18]; info['perfil'] = [[round(float(y), 2), *(round(float(f(v[np.abs(v[:, 1] - y) < .03][:, 2], initial=0)), 3) for f in (np.max, np.min))] for y in np.arange(.3, 1.1, .08)]
H, L, off, tot = {}, [], 0, 0
def soma(a):
    global off
    x = a.tobytes(); x += b'\0' * (-len(x) % 4); r = [off, a.size]; L.append(x); off += len(x); return r
for (g, kl), l in sorted(OUT.items()):
    P, N, U = (np.concatenate([a[i] for a in l]).reshape(-1, 3 if i < 2 else 2) for i in range(3)); _, i, q = np.unique(np.concatenate([np.round(P, 5), np.round(N, 2), np.round(U, 4)], 1), axis=0, return_index=True, return_inverse=True); q = q.ravel(); tot += len(q) // 3
    H.setdefault(g, {})[kl] = {'i': soma(q.astype('<u4')), 'b': True, 'p': soma(P[i].astype('<f4')), 'n': soma((np.clip(N[i], -1, 1) * 32767).astype('<i2')), 'u': soma(U[i].astype('<f4'))}; print(g, kl, len(q) // 3, P.min(0).round(2), P.max(0).round(2))
h = json.dumps(H).encode(); h += b' ' * (-len(h) % 4); open(os.path.join(dados, nome + '.bin'), 'wb').write(struct.pack('<I', len(h)) + h + b''.join(L)); assert len(PAL) <= LC * 5, len(PAL)
for (cr, cg, cb, a, m), i in PAL.items(): X, Y = i % LC * 8, T - 40 + i // LC * 8; A[Y:Y + 8, X:X + 8] = np.array([cr, cg, cb]) / 48; O[Y:Y + 8, X:X + 8, 1:] = a / 20, m / 10
D = os.path.join(dados, nome); Image.fromarray((A * 255).clip(0, 255).astype('u1')).save(os.path.join(D, 'atlas.webp'), quality=90); Image.fromarray((O * 255).astype('u1')).save(os.path.join(D, 'atlas_orm.webp'), quality=92)
if grade: g_ = G.imagem(grade[0])[1] / 255.; g_ = g_.copy(); g_[..., 3] = g_[..., 3] if g_[..., 3].min() < .5 else g_[..., :3].max(-1) > .08; g_[..., :3] = .16; Image.fromarray((g_ * 255).astype('u1')).resize((256, 256)).save(os.path.join(D, 'grade.webp'), quality=90)
if nome == 'm3':                                               # pintura de corrida: prata com faixas azuis, redesenhada sem o brilho pintado que vinha na imagem
    from PIL import ImageDraw, ImageFilter
    t = next(a[3] for (g, kl), l in saida.items() if kl == 'tinta' for a in l); I = G.imagem(t[0])[1][..., :3] / 255.; az = ((I[..., 2] - I[..., 0]) > .22); az[440:872] = az[1606:2040] = False; im = Image.fromarray((az * 255).astype('u1')); d = ImageDraw.Draw(im)
    for F in ([(20, 230), (60, 70), (150, 40), (250, 50), (320, 112), (410, 105), (425, 210), (470, 268), (560, 292), (640, 262), (668, 210), (668, 100), (712, 100), (714, 170), (700, 240), (660, 305), (600, 350), (520, 380), (410, 408), (250, 412), (200, 440), (120, 430), (50, 360)], [(1075, 92), (1272, 88), (1275, 130), (1245, 172), (1000, 265), (800, 340), (565, 411), (545, 411), (700, 340), (880, 270), (1000, 205), (1050, 150)],
              [(1405, 84), (1457, 84), (1462, 170), (1475, 215), (1520, 260), (1600, 292), (1650, 280), (1700, 225), (1725, 150), (1725, 90), (1742, 90), (1752, 135), (1750, 240), (1720, 290), (1660, 325), (1590, 343), (1000, 378), (800, 386), (1250, 265), (1340, 235), (1390, 195), (1405, 160)]):
        d.polygon([(x, y + 420) for x, y in F], fill=255); d.polygon([(x, 2478 - y - 420) for x, y in F], fill=255)
    a = np.asarray(im.filter(ImageFilter.GaussianBlur(3)))[..., None] / 255.; f = np.clip((a - .5) * 6 + .5, 0, 1); bo = np.exp(-((a - .3) / .2) ** 2); c = np.array([.60, .62, .65]) * (1 - f) + np.array([.02, .09, .52]) * f; c = c * (1 - bo) + np.array([.93, .94, .96]) * bo; Image.fromarray((c * 255).astype('u1')).save(os.path.join(D, 'pintura.webp'), quality=92)
print('INFO', nome, json.dumps(info), 'triangulos', tot, 'cores', len(PAL), 'texturas', len(lugar), 'grade', bool(grade))
