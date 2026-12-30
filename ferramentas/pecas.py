#!/usr/bin/env python3
"""Corpo inteiro, roupas e cabelos em peças separadas, todos presos nos mesmos ossos (dados do MakeHuman, CC0).

uso: pecas.py <pasta dos dados> <esqueleto.json> <base.glb> <resto.glb> <receita.json>
As peças com "base" vão no primeiro arquivo, junto com o corpo e as animações; as outras vão no segundo, que o jogo baixa depois.
Cada peça sai como uma malha própria com cor e relevo. O corpo leva em _OCULTA quais peças escondem cada ponto da pele.
"""
import sys, json, io
import numpy as np
from PIL import Image, ImageFilter, ImageDraw, ImageFont
import boneco as B
from boneco import BM, BA, CAT, pacote, vestir, poligonos, normais, item, textura, deformar, posar, corpo, grupo, Esqueleto, Glb, m2q, barba, espalha

FONTE = '/usr/share/fonts/opentype/inter/Inter-Bold.otf'

def pele_img(r, v, T0, U0, uv):
    a = None
    for n, k in r['pele'].items(): im = np.asarray(textura('skin_' + n + '.jpg').convert('RGB').resize((2048, 2048), Image.LANCZOS)).astype(float); a = im * k if a is None else a + im * k
    a = np.clip(a * np.array(r.get('tomPele', (1, 1, 1))), 0, 255)
    if r.get('barba'): a = barba(a, v, T0, U0, uv, r)
    return a

def soltas(T, n):
    pai = np.arange(n)
    while True:
        m = pai[T].min(1); q = pai.copy()
        for e in range(3): np.minimum.at(q, T[:, e], m)
        q = q[q]
        if (q == pai).all(): return pai
        pai = q

def cabelo_raspado(v, T, U, uv, it):
    """Onde nasce cabelo: perto da malha de um cabelo curto. Vai no canal alfa da pele e o jogo pinta com a cor do cabelo."""
    from scipy.spatial import cKDTree
    m, A = pacote(it['file']); p, _, _ = vestir(m, A, v); t, u = poligonos(A['faceSizes'], A['faceVerts'], A['faceUVs']); q = A['uvs'].reshape(-1, 2); im = np.asarray(textura(it['material']['diffuse']).convert('RGBA'))[..., 3]; h, w = im.shape
    b = np.array([(a, c, 1 - a - c) for a in np.linspace(.05, .9, 6) for c in np.linspace(.05, .9, 6) if a + c < .96]); P = np.einsum('kb,tbx->tkx', b, p[t]).reshape(-1, 3); Q = np.einsum('kb,tbx->tkx', b, q[u]).reshape(-1, 2); al = im[np.clip(((1 - Q[:, 1]) * h).astype(int), 0, h - 1), np.clip((Q[:, 0] * w).astype(int), 0, w - 1)] > 150
    c = v[BM['joints']['head____head']].mean(0); d, _ = cKDTree(P[al]).query(v); alt = np.clip((v[:, 1] - c[1]) / (v[:13380, 1].max() - c[1]), 0, 1); f = np.clip((.21 - d) / .13, 0, 1); f = f * (.35 + .65 * np.clip((alt - .1) / .45, 0, 1)); sv = lambda a, b, x: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1)); fr = sv(.35, .75, (v[:, 2] - c[2]) / (v[:13380, 2][v[:13380, 1] > c[1] + .8].max() - c[2])); f = np.maximum(f, sv(.6, .7, alt)) * (1 - fr * (1 - sv(.6, .69, alt))); f[v[:, 1] < c[1] - .45] = 0; f[13380:] = 0
    orelha = np.abs(v[:, 0]) > np.abs(v[:13380, 0][v[:13380, 1] > c[1] + .9]).max() * 1.13; f[orelha] = 0; g = np.zeros((2048, 2048), np.float32); tem = np.zeros((2048, 2048), np.float32)
    for a, e in zip(T, U):
        if a.max() >= 13380 or v[a][:, 1].max() < c[1] - .9: continue
        X = uv[e] * [2048, -2048] + [0, 2048]; lo, hi = np.floor(X.min(0)).astype(int), np.ceil(X.max(0)).astype(int) + 1; x, y = np.meshgrid(np.arange(lo[0], hi[0]), np.arange(lo[1], hi[1])); D = (X[1, 1] - X[2, 1]) * (X[0, 0] - X[2, 0]) + (X[2, 0] - X[1, 0]) * (X[0, 1] - X[2, 1])
        if abs(D) < 1e-6: continue
        l0 = ((X[1, 1] - X[2, 1]) * (x - X[2, 0]) + (X[2, 0] - X[1, 0]) * (y - X[2, 1])) / D; l1 = ((X[2, 1] - X[0, 1]) * (x - X[2, 0]) + (X[0, 0] - X[2, 0]) * (y - X[2, 1])) / D; l2 = 1 - l0 - l1; k = (l0 > -.05) & (l1 > -.05) & (l2 > -.05) & (x < 2048) & (y < 2048) & (x >= 0) & (y >= 0); tem[y[k], x[k]] = 1; g[y[k], x[k]] = np.maximum(g[y[k], x[k]], (l0 * f[a[0]] + l1 * f[a[1]] + l2 * f[a[2]])[k])
    bl = lambda q: np.asarray(Image.fromarray(np.uint8(np.clip(q, 0, 1) * 255)).filter(ImageFilter.GaussianBlur(5))).astype(float); g = np.where(bl(tem) > 8, bl(g) / np.maximum(bl(tem), 8), 0); R = np.random.default_rng(4); n = np.asarray(Image.fromarray(np.uint8(R.random((2048, 2048)) * 255)).filter(ImageFilter.GaussianBlur(.6))).astype(float); n = (n - n.mean()) / n.std(); return np.clip(g * (1 + n * .13), 0, 1)

def alisar(WB, v, gi):
    """Passa os pesos aos poucos de um osso para o outro no quadril e no ombro. Os dados originais têm mais ossos nessas partes;
    juntando num osso só a troca fica seca, e a dobra serrilha (glúteo) ou vira teia (axila). Vale para o corpo e, por ele, para toda roupa."""
    from scipy.sparse import coo_matrix, diags; from scipy.spatial import cKDTree
    Q = np.asarray(BA['faceVerts']).reshape(-1, 4); a = np.concatenate([Q[:, [0, 1, 2, 3]].ravel(), Q[:, [1, 2, 3, 0]].ravel()]); b = np.concatenate([Q[:, [1, 2, 3, 0]].ravel(), Q[:, [0, 1, 2, 3]].ravel()]); n = len(v)
    A = coo_matrix((np.ones(len(a)), (a, b)), shape=(n, n)).tocsr(); A.data[:] = 1; viz = np.asarray(A.sum(1)).ravel(); A = diags(1 / np.maximum(1, viz)) @ A; pele = viz > 0; perto = cKDTree(v[pele]); J = lambda k: v[BM['joints'][k + '____head']].mean(0); W = WB.copy(); S = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1))
    for l in '.L', '.R':
        for c, raio, voltas, grupos in ((J('upperleg01' + l), 2.6, 60, ['Hips', 'Abdomen', 'UpperLeg.L', 'UpperLeg.R']), (J('upperarm01' + l), 2.3, 36, ['Chest', 'Torso', 'Neck', 'Shoulder' + l, 'UpperArm' + l])):
            ix = [gi[g] for g in grupos]; m = S((raio - np.linalg.norm(v - c, axis=1)) / (raio * .55))[:, None]; tot = W[:, ix].sum(1, keepdims=True); X = W[:, ix].copy()
            for _ in range(voltas): X = X + m * (.6 * (A @ X) - .6 * X)
            W[pele[:, None] & np.isin(np.arange(W.shape[1]), ix)] = (X * tot / np.maximum(1e-9, X.sum(1, keepdims=True)))[:, np.argsort(ix)][pele].ravel()
    # pontos que só a roupa usa (não fazem parte da pele): acompanham a pele mais próxima
    s = np.where(~pele)[0]; d, k = perto.query(v[s], 6); p = 1 / np.maximum(1e-4, d); p /= p.sum(1, keepdims=True); de = np.where(pele)[0][k]; W[s] = np.maximum(0, WB[s] + ((W[de] - WB[de]) * p[..., None]).sum(1))
    return W / np.maximum(1e-9, W.sum(1))[:, None]

def fio(im): a = np.asarray(im.convert('RGBA')).copy(); a[..., :3] = 150; return Image.fromarray(a)  # sobrancelha: o jogo pinta

def trata(q, im):
    """Muda a estampa original: cinza para o jogo pintar, ou cores novas para as partes da camisa de time."""
    a = np.asarray(im.convert('RGB')).astype(float)
    if q.get('cinza'): c = a.mean(2); c = np.clip(q.get('meio', 195) + (c - np.median(c[c > 40])) * q['cinza'], 12, 255); return Image.fromarray(np.uint8(np.repeat(c[..., None], 3, 2)))
    if q.get('time'):
        h, w, _ = a.shape; fr, bo = np.array(q['time'][0], float), np.array(q['time'][1], float); laranja = (a[..., 0] > a[..., 2] + 25); esc = a.mean(2) < 72; m = np.maximum(laranja, esc & (np.arange(h)[:, None] < h * .42)); lum = np.clip(a.mean(2) / 95, .82, 1.12)[..., None]; y, x = np.mgrid[:h, :w]; logo = np.hypot(x / w - 502 / 900, y / h - 150 / 900) < 60 / 900; m &= ~logo; lum[logo] = np.median(lum[:int(h * .37)]); o = Image.fromarray(np.uint8(np.clip(np.where(m[..., None], bo, fr * lum), 0, 255))); d = ImageDraw.Draw(o)
        for cx, cy, t in ((502, 158, 92), (160, 185, 190)): d.text((cx / 900 * w, cy / 900 * h), '10', fill=tuple(q['time'][1]), font=ImageFont.truetype(FONTE, int(t / 900 * h)), anchor='mm')
        return o
    return im

def main(dados, esq, saida, resto, rec):
    E = Esqueleto(esq); R = json.load(open(rec)); r = R['corpo']; v = corpo(r); G = posar(E, v); gn = sorted(G); gi = {g: i for i, g in enumerate(gn)}
    WB = np.zeros((len(v), len(gn))); of, bo, va = BA['wOff'], BA['wBone'], BA['wVal']; gb = np.array([gi[grupo(b['name'], E.sem)] for b in BM['bones']])
    np.add.at(WB, (np.repeat(np.arange(len(v)), np.diff(of[:len(v) + 1])), gb[bo[:of[len(v)]]]), va[:of[len(v)]]); WB /= np.maximum(1e-9, WB.sum(1))[:, None]
    WS = alisar(WB, v, gi); ordem = list(E.nome); oi = {g: i for i, g in enumerate(ordem)}; para = np.array([oi[g if not g.startswith('meio') else 'LowerArm' + g[4:]] for g in gn])
    T0, U0 = poligonos(np.full(BM['faceCount'], 4), BA['faceVerts'], BA['faceUVs']); uvb = BA['uvs'].reshape(-1, 2); inteiro = (T0 < 13380).all(1); T0, U0 = T0[inteiro], U0[inteiro]
    chao = None
    pes = deformar(G, gn, v, WB)[:13380]; ytopo = pes[:, 1].max(); sola = {}
    saidas = []; oculta = np.zeros((len(v), len(R['pecas'])), bool); ini = []
    for k, q in enumerate(R['pecas']):
        L = {'camisa': 'outfits', 'calca': 'outfits', 'sapato': 'shoes', 'cabelo': 'hair', 'chapeu': 'hats'}[q['tipo']]; it = item(L, q['de']); m, A = pacote(it['file']); p, ref, w = vestir(m, A, v); T, U = poligonos(A['faceSizes'], A['faceVerts'], A['faceUVs']); W = np.maximum((WB[ref] * w[..., None]).sum(1), 0); Wl = np.maximum((WS[ref] * w[..., None]).sum(1), 0); uv = A['uvs'].reshape(-1, 2); dv = A['deleteVerts'] if 'deleteVerts' in A else np.zeros(0, int); dv = dv.astype(int)
        if q['tipo'] in ('camisa', 'calca') and not q.get('inteiro'):
            rz = soltas(T, len(p)); ys, h = v[:13380, 1].min(), np.ptp(v[:13380, 1]); alto = np.zeros(len(p), bool)
            for c in np.unique(rz): s = rz == c; alto[s] = p[s][:, 1].min() > ys + h * .4 and p[s][:, 1].max() > ys + h * .68
            quer = alto if q['tipo'] == 'camisa' else ~alto; print('  ', q['nome'], 'partes', len(np.unique(rz)), 'cima', int(alto.sum()), 'baixo', int((~alto).sum()))
            from scipy.spatial import cKDTree
            d1, _ = cKDTree(p[alto]).query(v[dv]) if alto.any() else (np.full(len(dv), 9e9), 0); d2, _ = cKDTree(p[~alto]).query(v[dv]) if (~alto).any() else (np.full(len(dv), 9e9), 0)
            dv = dv[(d1 <= d2 + .12) if q['tipo'] == 'camisa' else (d2 <= d1 + .12)]; f = quer[T[:, 0]]; T, U = T[f], U[f]
        if q.get('corta'): # bermuda: tira o que passa do joelho
            J0 = v[BM['joints']['lowerleg01.L____head']].mean(0)[1]; y0 = J0 + q['corta']; f = p[T][:, :, 1].max(1) > y0 + .02; T, U = T[f], U[f]; p[:, 1] = np.maximum(p[:, 1], y0); abre = np.clip(1 - (p[:, 1] - y0) / 1.6, 0, 1)
            for l, sg in (('.L', 1), ('.R', -1)): cx = v[BM['joints']['lowerleg01' + l + '____head']].mean(0); lado_ = p[:, 0] * sg > 0; p[lado_] += (p[lado_] - [cx[0], 0, cx[2]]) * [1, 0, 1] * abre[lado_][:, None] * .09
            dv = dv[v[dv][:, 1] > y0 + .5]
        if q.get('regata'): # corta a manga num plano reto no ombro
            for l in ('.L', '.R'):
                a_, b_ = (v[BM['joints'][n + l + '____head']].mean(0) for n in ('upperarm01', 'lowerarm01')); e_ = (b_ - a_) / np.linalg.norm(b_ - a_); sg = 1 if l == '.L' else -1; o_ = a_ + e_ * q['regata']; dd = ((p - o_) @ e_) * (p[:, 0] * sg > 0) - 9 * (p[:, 0] * sg <= 0); dd[W[:, [gi['UpperArm' + l], gi['LowerArm' + l]]].sum(1) < .3] = -9; f = dd[T].min(1) < -.02; T, U = T[f], U[f]; p = p - e_ * np.maximum(dd, 0)[:, None]; dv = dv[((v[dv] - o_) @ e_ < -.2) | (v[dv][:, 0] * sg <= 0) | (WB[dv][:, [gi['UpperArm' + l], gi['LowerArm' + l]]].sum(1) < .18)]
        if q['tipo'] == 'sapato' and q['de'] in ('shoes02', 'shoes03', 'shoes05', 'shoes06'): k_ = ~((uv[U][:, :, 0].min(1) > .76) & (uv[U][:, :, 1].max(1) < .27)); T, U = T[k_], U[k_]
        if q['tipo'] == 'sapato' and q['de'] in ('shoes01', 'shoes04'): f = p[T][:, :, 1].max(1) < v[BM['joints']['foot.L____head']].mean(0)[1] + .22; T, U = T[f], U[f]  # sem a meia
        if q['tipo'] == 'sapato': dv = dv[v[dv][:, 1] < min(v[BM['joints']['foot.L____head']].mean(0)[1] + .05, p[T][:, :, 1].max() - .12)]
        if q['tipo'] == 'sapato': W = W * 0; W[:, [gi['Foot.L'], gi['Foot.R']]] = np.stack([p[:, 0] > 0, p[:, 0] <= 0], 1); Wl = W
        oculta[dv, k] = True; q['bit'] = k; n = normais(p, T); p = p + n * q.get('folga', 0); mt = it['material']; dif = trata(q, textura((mt.get('solid') if q.get('lisa') else None) or mt['diffuse'])) if q['tipo'] != 'cabelo' else textura(mt.get('dye') or mt['diffuse']); saidas.append((q, p, n, T, U, uv, W, dif, textura(mt['normal']) if mt.get('normal') else None, mt, Wl))
    # corpo inteiro com rosto
    n0 = normais(v, T0); pele = pele_img(r, v, T0, U0, uvb); mi = Image.new('L', (2048, 2048)); d = ImageDraw.Draw(mi)
    for u in U0: d.polygon([(uvb[k][0] * 2048, (1 - uvb[k][1]) * 2048) for k in u], fill=255)
    pele = espalha(pele, np.asarray(mi.filter(ImageFilter.MinFilter(5))) > 0)
    capa = Image.fromarray(np.uint8(pele)); capa.putalpha(Image.fromarray(np.uint8(255 - 135 * cabelo_raspado(v, T0, U0, uvb, item('hair', r['nasce'])))))
    saidas.insert(0, ({'nome': 'corpo', 'tipo': 'corpo', 'tam': r.get('tam', 2048), 'tri': r.get('tri', 9000), 'base': 1}, v, n0, T0, U0, uvb, WB, capa, None, {}, WS))
    for nome, it, im in (('olho', {'file': CAT['eyeMesh']}, textura('eyes_' + r.get('olhos', 'darkbrown') + '.png')), ('cilio', item('eyelashes', r.get('cilio', 'eyelashes01')), None), ('sobrancelha', item('eyebrows', r['sobrancelha']), None)):
        m, A = pacote(it['file']); p, ref, w = vestir(m, A, v); T, U = poligonos(A['faceSizes'], A['faceVerts'], A['faceUVs']); saidas.insert(1, ({'nome': nome, 'tipo': 'rosto', 'tam': 256, 'base': 1}, p, normais(p, T), T, U, A['uvs'].reshape(-1, 2), np.maximum((WB[ref] * w[..., None]).sum(1), 0), im or fio(textura(it['material']['diffuse'])), None, it.get('material', {}), np.maximum((WS[ref] * w[..., None]).sum(1), 0)))
    # medida: a sola do primeiro sapato encosta no chão, o topo da cabeça na altura pedida
    prontas = []; giro = {q: (A, 0 * o, 0 * o) for q, (A, o, _) in G.items()}
    for s in saidas: prontas.append((deformar(G, gn, s[1], s[6]), deformar(giro, gn, s[2], s[6])))
    sap = next(i for i, s in enumerate(saidas) if s[0]['tipo'] == 'sapato'); chao = prontas[sap][0][np.unique(saidas[sap][3])][:, 1].min(); esc = r['altura'] / (ytopo - chao); leva = lambda x: (x - [0, chao, 0]) * esc
    J = {q: leva(G[q][2]) for q in G if not q.startswith('meio')}; J['Root'] = J['Bone'] = np.zeros(3); J['Body'] = (J['UpperLeg.L'] + J['UpperLeg.R']) / 2; J['Body'][2] = J['Hips'][2]
    for l in '.L', '.R': J['PT' + l] = J['PoleTarget' + l] = J['LowerLeg' + l] + [0, 0, .5]
    bits = (oculta * (1 << np.arange(oculta.shape[1]))).sum(1)
    for arq, base in ((saida, 1), (resto, 0)): gravar(arq, E, J, ordem, [(s, p) for s, p in zip(saidas, prontas) if bool(s[0].get('base')) == bool(base)], bits, para, leva, R['clipes'] if base else None)

def gravar(saida, E, J, ordem, lista, bits, para, leva, clipes):
    g = Glb(); g.j['samplers'][0].update(wrapS=33071, wrapT=33071); g.j['nodes'].append({'name': 'Boneco', 'children': []}); ix = {n: i + 1 for i, n in enumerate(ordem)}
    for n in ordem:
        p = E.pai[n]; Rp, Pp = (E.R[p], J[p]) if p else (np.eye(3), np.zeros(3)); g.j['nodes'].append({'name': n, 'translation': (Rp.T @ (J[n] - Pp)).tolist(), 'rotation': m2q(Rp.T @ E.R[n]).tolist(), 'children': []}); g.j['nodes'][ix[p] if p else 0]['children'].append(ix[n])
    ibm = []
    for n in ordem: M = np.eye(4); M[:3, :3] = E.R[n]; M[:3, 3] = J[n]; ibm.append(np.linalg.inv(M).T)
    g.j['skins'].append({'joints': [ix[n] for n in ordem], 'inverseBindMatrices': g.ac(np.array(ibm, '<f4').reshape(-1, 16), 'MAT4')})
    def img(im, nome, fmt): b = io.BytesIO(); im.save(b, fmt); g.j['images'].append({'name': nome, 'mimeType': 'image/png', 'bufferView': g.vista(b.getvalue())}); g.j['textures'].append({'sampler': 0, 'source': len(g.j['images']) - 1}); return len(g.j['textures']) - 1
    for s, (P, N) in lista:
        q, p, n, T, U, uv, _, dif, nor, mt, W = s; par = np.stack([T.ravel(), U.ravel()], 1); un, inv = np.unique(par, axis=0, return_inverse=True); inv = inv.ravel(); vi, ui = un[:, 0], un[:, 1]; t = uv[ui].copy(); t[:, 1] = 1 - t[:, 1]; Wq = np.zeros((len(vi), len(ordem))); np.add.at(Wq.T, para, W[vi].T); jw = np.argsort(-Wq, 1)[:, :4]; ww = np.take_along_axis(Wq, jw, 1); assert ww.sum(1).min() > .3, ('ponto sem osso', s[0], ww.sum(1).min()); ww /= np.maximum(1e-9, ww.sum(1))[:, None]; jw[ww == 0] = 0; N = N / np.maximum(1e-9, np.linalg.norm(N, axis=1))[:, None]
        tam = q.get('tam', 1024); dif = dif.convert('RGBA' if dif.mode in ('RGBA', 'LA', 'P') else 'RGB'); mask = dif.mode == 'RGBA' and np.asarray(dif)[..., 3].min() < 200; dif = dif if mask else dif.convert('RGB')
        if q['tipo'] == 'corpo': mask = False; dif = s[7]
        if mask: # espalha a cor por baixo do recorte
            a = np.asarray(dif).astype(float); al = a[..., 3] > 60; k = Image.fromarray(np.uint8(espalha(a[..., :3], al))); k.putalpha(dif.getchannel('A')); dif = k
        lo, hi = np.clip(t.min(0) - .006, 0, 1), np.clip(t.max(0) + .006, 0, 1); lado = hi - lo
        if q['tipo'] in ('camisa', 'calca', 'sapato') and t.min() > -.001 and t.max() < 1.001 and lado.prod() < .85:
            cx = lambda im: im.crop([int(round(x)) for x in (lo[0] * im.width, lo[1] * im.height, hi[0] * im.width, hi[1] * im.height)]); dif = cx(dif); nor = nor and cx(nor); t = (t - lo) / lado
        else: lado = np.ones(2)
        pot = lambda x: int(max(64, round(x / 64) * 64)); f = 1 / max(lado); tm = (pot(tam * lado[0] * f), pot(tam * lado[1] * f))
        m = {'name': q['nome'], 'pbrMetallicRoughness': {'baseColorTexture': {'index': img(dif.resize(tm, Image.LANCZOS), q['nome'], 'PNG')}, 'metallicFactor': 0, 'roughnessFactor': .8}, 'doubleSided': q['tipo'] in ('cabelo', 'camisa', 'calca')}
        if mask: m['alphaMode'] = 'BLEND' if q['nome'] in ('sobrancelha', 'cilio') else 'MASK'
        if mask and m['alphaMode'] == 'MASK': m['alphaCutoff'] = .4
        if nor: m['normalTexture'] = {'index': img(nor.convert('RGB').resize(tm, Image.LANCZOS), q['nome'] + '_relevo', 'PNG')}
        g.j['materials'].append(m); a = {'POSITION': g.ac(leva(P[vi]).astype('<f4'), 'VEC3', 34962, True), 'NORMAL': g.ac(N[vi].astype('<f4'), 'VEC3', 34962), 'TEXCOORD_0': g.ac(t.astype('<f4'), 'VEC2', 34962), 'JOINTS_0': g.ac(jw.astype('u1'), 'VEC4', 34962), 'WEIGHTS_0': g.ac(ww.astype('<f4'), 'VEC4', 34962)}
        if q['tipo'] == 'corpo': a['_OCULTA'] = g.ac(bits[vi].astype('<f4'), 'SCALAR', 34962)
        g.j['meshes'].append({'name': q['nome'], 'extras': {k: x for k, x in q.items() if k in ('tipo', 'nome', 'bit', 'tri', 'inteiro')}, 'primitives': [{'attributes': a, 'indices': g.ac(inv.astype('<u4'), 'SCALAR', 34963), 'material': len(g.j['materials']) - 1}]}); g.j['nodes'].append({'name': q['nome'], 'mesh': len(g.j['meshes']) - 1, 'skin': 0}); g.j['nodes'][0]['children'].append(len(g.j['nodes']) - 1); print(q['nome'], len(T), 'tri', dif.size, 'relevo' if nor else '')
    if clipes: B.animar(g, E, J, ix, ordem, clipes)
    for n in g.j['nodes']:
        if not n.get('children'): n.pop('children', None)
    g.grava(saida); print(saida, len(g.b) // 1024, 'KB cru')

if __name__ == '__main__': main(*sys.argv[1:6])
