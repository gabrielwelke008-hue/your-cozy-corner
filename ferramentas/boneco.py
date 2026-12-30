#!/usr/bin/env python3
"""Monta os bonecos do jogo a partir dos dados livres do MakeHuman (CC0).

uso: boneco.py <pasta dos dados (assets)> <esqueleto.json> <saida> <receita>...
Os dados vêm do pacote npm ara3d-data (CC0). O esqueleto.json traz os ossos e as animações do modelo antigo
(Quaternius, CC0): o corpo novo é preso nos mesmos ossos, então todas as animações continuam valendo.
Gera <saida>.gltf cru (glb), que depois é comprimido com ferramentas/apertar.mjs.
"""
import gzip, io, json, struct, sys
import numpy as np
from PIL import Image, ImageFilter, ImageDraw

DADOS = sys.argv[1].rstrip('/') + '/'
TIPO = {'Uint32Array': '<u4', 'Uint16Array': '<u2', 'Uint8Array': 'u1', 'Float32Array': '<f4', 'Int16Array': '<i2'}

def pacote(f):
    b = gzip.decompress(open(DADOS + f, 'rb').read()); n = struct.unpack('<I', b[4:8])[0]; o = json.loads(b[8:8 + n]); ini = 8 + n
    ini += -ini % 4
    return o['meta'], {a['name']: np.frombuffer(b, TIPO[a['type']], a['length'], ini + a['offset']) for a in o['arrays']}

BM, BA = pacote('base.pack'); TM, TA = pacote('targets.pack'); CAT = json.load(open(DADOS + 'catalog.json'))
BASE = BA['positions'].reshape(-1, 3).astype(float)

def alvo(nome):
    i, n, s = TM['targets'][nome]; q = []
    for e in 'xyz':
        v = (TA[e + 'lo'][i:i + n].astype(np.uint16) | (TA[e + 'hi'][i:i + n].astype(np.uint16) << 8)); q.append(np.cumsum(v.astype(np.uint16), dtype=np.uint16).astype(np.int16) * s)
    ix = TA['idx'][i:i + n]
    return np.cumsum(ix, dtype=np.uint16), np.stack(q, 1)

def corpo(r):
    v = BASE.copy(); sx = r['sexo']; W = {}
    for e, p in r['etnia'].items(): W[f'macrodetails/{e}-{sx}-young'] = p
    mu, pe = r.get('musculo', .5), r.get('peso', .5)
    ms = {'averagemuscle': 1 - abs(mu - .5) * 2, 'maxmuscle': max(0, mu * 2 - 1), 'minmuscle': max(0, 1 - mu * 2)}
    ps = {'averageweight': 1 - abs(pe - .5) * 2, 'maxweight': max(0, pe * 2 - 1), 'minweight': max(0, 1 - pe * 2)}
    for a, x in ms.items():
        for b, y in ps.items():
            if x * y > 0: W[f'macrodetails/universal-{sx}-young-{a}-{b}'] = x * y; W[f'macrodetails/proportions/{sx}-young-{a}-{b}-idealproportions'] = x * y * r.get('ideal', .7)
    W.update(r.get('formas', {}))
    for n, p in W.items():
        if n not in TM['targets']: print('  sem alvo', n); continue
        i, d = alvo(n); np.add.at(v, i, d * p)
    return v

def vestir(meta, A, v):
    w = A['weights'].reshape(-1, 3); r = A['refs'].reshape(-1, 3); o = A['offsets'].reshape(-1, 3).copy()
    for e, s in enumerate(meta['scale']):
        if s: o[:, e] *= abs(v[int(s[0])][e] - v[int(s[1])][e]) / s[2]
    return (v[r] * w[..., None]).sum(1) + o, r, w

def poligonos(tam, fv, fu):
    T, U, i = [], [], 0
    for n in map(int, tam):
        a, b = fv[i:i + n], fu[i:i + n]; i += n
        for k in range(1, n - 1): T.append((a[0], a[k], a[k + 1])); U.append((b[0], b[k], b[k + 1]))
    return np.array(T), np.array(U)

def normais(p, T):
    n = np.zeros_like(p); a, b, c = p[T[:, 0]], p[T[:, 1]], p[T[:, 2]]; f = np.cross(b - a, c - a)
    for k in range(3): np.add.at(n, T[:, k], f)
    return n / np.maximum(1e-9, np.linalg.norm(n, axis=1))[:, None]

# ---------- ossos ----------
DEDO = {'Index': 2, 'Middle': 3, 'Ring': 4, 'Pinky': 5}
def grupo(b, sem):  # osso do MakeHuman -> osso do jogo
    n, l = (b[:-2], b[-1]) if b[-2:] in ('.L', '.R') else (b, '')
    s = '.' + l
    if n.startswith('toe') or n == 'foot': return 'Foot' + s
    if n.startswith('lowerleg'): return 'LowerLeg' + s
    if n.startswith('upperleg'): return 'UpperLeg' + s
    if n.startswith('finger'):
        d, f = int(n[6]), int(n[8])
        if sem: return ('Thumb%d' % min(2, f) if d == 1 else 'Fingers') + s
        return ('Thumb%d' % f if d == 1 else {v: k for k, v in DEDO.items()}[d] + str(f + 1)) + s
    if n.startswith('metacarpal'): return ('MiddleHand' if sem else {v: k for k, v in DEDO.items()}[int(n[-1]) + 1] + '1') + s
    if n == 'wrist': return ('Palm' if sem else 'Wrist') + s
    if n == 'lowerarm02': return 'meio' + s
    if n.startswith('lowerarm'): return 'LowerArm' + s
    if n.startswith('upperarm'): return 'UpperArm' + s
    if n in ('clavicle', 'shoulder01'): return 'Shoulder' + s
    if n in ('root', 'pelvis', 'spine05'): return 'Hips'
    if n == 'spine04': return 'Abdomen'
    if n == 'spine03': return 'Torso'
    if n in ('spine02', 'spine01', 'breast'): return 'Torso' if sem else 'Chest'
    if n in ('neck01', 'neck02'): return 'Neck'
    return 'Head'
CABECA = {'Hips': 'root', 'Abdomen': 'spine04', 'Torso': 'spine03', 'Chest': 'spine02', 'Neck': 'neck01', 'Head': 'head', 'Shoulder': 'clavicle', 'UpperArm': 'upperarm01', 'LowerArm': 'lowerarm01', 'meio': 'lowerarm02', 'Wrist': 'wrist', 'Palm': 'wrist', 'MiddleHand': 'metacarpal2', 'Fingers': 'finger3-1', 'UpperLeg': 'upperleg01', 'LowerLeg': 'lowerleg01', 'Foot': 'foot', **{f'Thumb{k}': f'finger1-{k}' for k in (1, 2, 3)}, **{d + '1': f'metacarpal{i - 1}' for d, i in DEDO.items()}, **{f'{d}{k + 1}': f'finger{i}-{k}' for d, i in DEDO.items() for k in (1, 2, 3)}}

def q2m(q):
    x, y, z, w = q; return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
def m2q(m):
    w = np.sqrt(max(0, 1 + m[0, 0] + m[1, 1] + m[2, 2])) / 2; x = np.copysign(np.sqrt(max(0, 1 + m[0, 0] - m[1, 1] - m[2, 2])) / 2, m[2, 1] - m[1, 2]); y = np.copysign(np.sqrt(max(0, 1 - m[0, 0] + m[1, 1] - m[2, 2])) / 2, m[0, 2] - m[2, 0]); z = np.copysign(np.sqrt(max(0, 1 - m[0, 0] - m[1, 1] + m[2, 2])) / 2, m[1, 0] - m[0, 1]); q = np.array([x, y, z, w]); return q / np.linalg.norm(q)
def entre(a, b):  # menor giro que leva a em b
    a, b = a / np.linalg.norm(a), b / np.linalg.norm(b); c, d = np.cross(a, b), a @ b; K = np.array([[0, -c[2], c[1]], [c[2], 0, -c[0]], [-c[1], c[0], 0]]); return np.eye(3) + K + K @ K / (1 + d)
def base3(f, l): f = f / np.linalg.norm(f); l = l - f * (l @ f); l /= np.linalg.norm(l); return np.stack([f, l, np.cross(f, l)], 1)

class Esqueleto:
    def __init__(s, arq):
        o = json.load(open(arq)); s.N = o['nodes']; s.anims = o['anims']; k = o['skins'][0]; ib = np.array(k['ibm']).reshape(-1, 4, 4).transpose(0, 2, 1); C = np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0]])
        s.j = k['j']; s.nome = [s.N[i]['n'] for i in s.j]; s.R, s.P = {}, {}
        for n, m in zip(s.nome, ib): B = np.linalg.inv(m); s.R[n] = C @ (B[:3, :3] / np.linalg.norm(B[:3, 0])); s.P[n] = C @ B[:3, 3]
        s.pai = {n: (s.N[s.N[i]['p']]['n'] if s.N[s.N[i]['p']]['n'] in s.nome else None) for n, i in zip(s.nome, s.j)}; s.sem = 'Fingers.L' in s.nome

def posar(E, v):
    """Leva o corpo da pose do MakeHuman para a pose em T dos ossos do jogo. Devolve transformação por grupo e juntas novas."""
    J = {b['name']: v[BM['joints'][b['head']]].mean(0) for b in BM['bones']}; G = {}
    onde = lambda g: J[CABECA[g.split('.')[0]] + ('.' + g.split('.')[1] if '.' in g else '')]
    G['Hips'] = (np.eye(3), onde('Hips'), onde('Hips'))
    for g in ('Abdomen', 'Torso', 'Chest', 'Neck', 'Head'):
        if g in E.nome: G[g] = (np.eye(3), onde(g), onde(g))
    def filho(g, p, R): a = onde(g); Rp, o, n = G[p]; G[g] = (R, a, n + Rp @ (a - o))
    for l in '.L', '.R':
        tor = 'Torso' if E.sem else 'Chest'; mao = ('Palm' if E.sem else 'Wrist') + l; d1 = ('MiddleHand' if E.sem else 'Middle2') + l; ind = 'Thumb1' + l
        dq = lambda a, b: E.P[b] - E.P[a]; dm = lambda a, b: onde(b) - onde(a)
        filho('Shoulder' + l, tor, np.eye(3)); filho('UpperArm' + l, 'Shoulder' + l, entre(dm('UpperArm' + l, 'LowerArm' + l), dq('UpperArm' + l, 'LowerArm' + l)))
        Ra = entre(dm('LowerArm' + l, mao), dq('LowerArm' + l, mao)); lado = (J['finger2-1' + l] - J['finger5-1' + l]); frente = J['finger3-1' + l] - J['wrist' + l]
        qf = E.P[('Fingers' if E.sem else 'Middle2') + l] - E.P[mao]; ql = np.array([0, 0, 1.]) if E.sem else E.P['Index2' + l] - E.P['Pinky2' + l]
        Rm = base3(qf, ql) @ base3(frente, lado).T; eixo = dq('LowerArm' + l, mao); eixo /= np.linalg.norm(eixo); D = Rm @ Ra.T; q = m2q(D); ang = 2 * np.arctan2(q[:3] @ eixo, q[3]) / 2; ang = np.arctan2(np.sin(ang), np.cos(ang)); K = np.array([[0, -eixo[2], eixo[1]], [eixo[2], 0, -eixo[0]], [-eixo[1], eixo[0], 0]]); Rt = np.eye(3) + np.sin(ang) * K + (1 - np.cos(ang)) * K @ K
        filho('LowerArm' + l, 'UpperArm' + l, Ra); filho('meio' + l, 'LowerArm' + l, Rt @ Ra); filho(mao, 'LowerArm' + l, Rm)
        if E.sem:
            filho('MiddleHand' + l, mao, Rm); filho('Fingers' + l, mao, Rm); filho('Thumb1' + l, mao, Rm); filho('Thumb2' + l, 'Thumb1' + l, Rm)
        else:
            for d in DEDO:
                filho(d + '1' + l, mao, Rm); ant = d + '1' + l
                for k in (2, 3): a, b = f'{d}{k}{l}', f'{d}{k + 1}{l}'; filho(a, ant, entre(Rm @ dm(a, b), dq(a, b)) @ Rm); ant = a
                filho(f'{d}4{l}', ant, G[ant][0])
            filho('Thumb1' + l, mao, entre(Rm @ dm('Thumb1' + l, 'Thumb2' + l), dq('Thumb1' + l, 'Thumb2' + l)) @ Rm); filho('Thumb2' + l, 'Thumb1' + l, entre(Rm @ dm('Thumb2' + l, 'Thumb3' + l), dq('Thumb2' + l, 'Thumb3' + l)) @ Rm); filho('Thumb3' + l, 'Thumb2' + l, G['Thumb2' + l][0])
        baixo = np.array([0, -1., 0]); filho('UpperLeg' + l, 'Hips', entre(dm('UpperLeg' + l, 'LowerLeg' + l), dq('UpperLeg' + l, 'LowerLeg' + l))); filho('LowerLeg' + l, 'UpperLeg' + l, entre(dm('LowerLeg' + l, 'Foot' + l), dq('LowerLeg' + l, 'Foot' + l) if 0 else baixo))
        t = J['toe2-1' + l] - J['foot' + l]; y = np.arctan2(t[0], t[2]) * .8; Ry = np.array([[np.cos(-y), 0, np.sin(-y)], [0, 1, 0], [-np.sin(-y), 0, np.cos(-y)]]); lado = v[:13380, 0] * (1 if l == '.L' else -1) > 0; pe = v[:13380][lado & (v[:13380, 1] < J['foot' + l][1])]; z0, z1 = pe[:, 2].min(), pe[:, 2].max(); a = pe[pe[:, 2] < z0 + (z1 - z0) * .2]; b = pe[(pe[:, 2] > z0 + (z1 - z0) * .62) & (pe[:, 2] < z0 + (z1 - z0) * .8)]; a, b = a[a[:, 1].argmin()], b[b[:, 1].argmin()]; k = np.arctan2(b[1] - a[1], b[2] - a[2]); filho('Foot' + l, 'LowerLeg' + l, np.array([[1, 0, 0], [0, np.cos(k), -np.sin(k)], [0, np.sin(k), np.cos(k)]]) @ Ry)
    return G

def deformar(G, gnomes, p, W):
    q = np.zeros_like(p)
    for i, g in enumerate(gnomes):
        w = W[:, i]
        if w.any(): R, o, n = G[g]; q += w[:, None] * ((p - o) @ R.T + n)
    return q

# ---------- receitas ----------
def tinta(im, cor):  # cinza claro x cor
    a = np.asarray(im.convert('RGB')).astype(float) / 255; return Image.fromarray(np.uint8(np.clip(a * np.array(cor), 0, 1) * 255))
def textura(n): return Image.open(DADOS + 'textures/' + n)
def item(lista, i): return next(x for x in CAT[lista] if x['id'] == i)

def montar(E, r, G0=None):
    v = corpo(r); G = posar(E, v); gn = sorted(G); gi = {g: i for i, g in enumerate(gn)}
    WB = np.zeros((len(v), len(gn))); of, bo, va = BA['wOff'], BA['wBone'], BA['wVal']; gb = [gi[grupo(b['name'], E.sem)] for b in BM['bones']]
    for i in range(len(v)):
        for k in range(of[i], of[i + 1]): WB[i, gb[bo[k]]] += va[k]
    WB /= np.maximum(1e-9, WB.sum(1))[:, None]
    chao = 1e9; partes = []; T0, U0 = poligonos(np.full(BM['faceCount'], 4), BA['faceVerts'], BA['faceUVs']); some = np.zeros(len(v), bool)
    for k in ('roupa', 'sapato'):
        if r.get(k):
            it = item({'roupa': 'outfits', 'sapato': 'shoes'}[k], r[k]); m, A = pacote(it['file']); some[A['deleteVerts']] = True
    # corpo: a malha inteira no herói; versão leve nos pedestres
    uvb = BA['uvs'].reshape(-1, 2)
    if r.get('leve'):
        m, A = pacote(item('bodies', r['leve'])['file']); p, ref, w = vestir(m, A, v); T, U = poligonos(A['faceSizes'], A['faceVerts'], A['faceUVs']); W = (WB[ref] * w[..., None]).sum(1); so = some[ref].sum(1) >= 2; uv = A['uvs'].reshape(-1, 2)
    else: p, T, U, W, so, uv = v, T0, U0, WB, some, uvb; so = so | (np.arange(len(v)) >= 13380)
    n = normais(p, T[(T < 13380).all(1)] if not r.get('leve') else T); perto = so.astype(float)
    for _ in range(3 if not r.get('leve') else 1):
        q = perto.copy()
        for a in range(3): np.maximum.at(q, T[:, a], perto[T].max(1) - .25)
        perto = np.maximum(q, 0)
    p = p - n * (perto * (p[:, 1] < v[BM['joints']['neck02____head']].mean(0)[1] - .3) * .16)[:, None]; ok = ~(so[T].all(1) if r.get('leve') else so[T].any(1)); partes.append(['pele', p, n, T[ok], uv, U[ok], W])
    def peca(nome, it):
        m, A = pacote(it['file']); p, ref, w = vestir(m, A, v); T, U = poligonos(A['faceSizes'], A['faceVerts'], A['faceUVs']); W = (WB[ref] * w[..., None]).sum(1); W = np.maximum(W, 0); uq = A['uvs'].reshape(-1, 2)
        if nome == 'sapato': k = ~((uq[U][:, :, 0].min(1) > .76) & (uq[U][:, :, 1].max(1) < .27)); T, U = T[k], U[k]
        if nome == 'sapato': W = W * 0; W[:, [gi['Foot.L'], gi['Foot.R']]] = np.stack([p[:, 0] > 0, p[:, 0] <= 0], 1)
        partes.append([nome, p, normais(p, T), T, A['uvs'].reshape(-1, 2), U, W])
    peca('roupa', item('outfits', r['roupa'])); peca('sapato', item('shoes', r['sapato']))
    if r.get('cabelo'): peca('cabelo', item('hair', r['cabelo']))
    if r.get('bone'):
        c = v[BM['joints']['head____head']].mean(0); hd = v[:13380][(v[:13380, 1] > c[1] + 1) ]; topo = hd[:, 1].max(); cz = (hd[:, 2].max() + hd[:, 2].min()) / 2; al = hd[hd[:, 1] > topo - .8]; cz = (al[:, 2].max() + al[:, 2].min()) / 2; rx, rz = np.abs(al[:, 0]).max() * 1.13, np.ptp(al[:, 2]) / 2 * 1.17; b = topo - .74; V, F = [], []; ns, nr = 18, 5
        for j in range(nr + 1):
            t = j / nr * np.pi / 2
            for i in range(ns): a = i / ns * 2 * np.pi; k = np.cos(t) ** .3; V.append((np.sin(a) * rx * k, b + np.sin(t) * .9, cz + np.cos(a) * rz * k))
        for j in range(nr):
            for i in range(ns): a, d = j * ns + i, j * ns + (i + 1) % ns; F += [(a, d, d + ns), (a, d + ns, a + ns)]
        m0 = len(V); arc = np.linspace(-1.05, 1.05, 9)
        for q, dy in ((1.0, .02), (1.62, -.16)): V += [(np.sin(a) * rx * (1 if q == 1 else 1.02), b + dy - .1 * abs(a) * (q > 1), cz + np.cos(a) * rz * (1 if q == 1 else 1) + (q - 1) * rz * max(0, np.cos(a * 1.25)) * 1.0) for a in arc]
        F += [t for i in range(8) for t in ((m0 + i, m0 + 9 + i, m0 + 10 + i), (m0 + i, m0 + 10 + i, m0 + 1 + i))]; V, F = np.array(V), np.array(F); W = np.zeros((len(V), len(gn))); W[:, gi['Head']] = 1; partes.append(['bone', V, normais(V, F), F, np.full((len(V), 2), .5), F, W])
    if not r.get('leve'): peca('cilio', item('eyelashes', 'eyelashes01'))
    peca('sobrancelha', item('eyebrows', r.get('sobrancelha', 'eyebrow006')))
    if not r.get('leve') or r.get('olho3d', True): peca('olho', {'file': CAT['eyeMesh']})
    # recortes do atlas
    L = r['atlas']; at = Image.new('RGBA', (L, L), (128, 100, 80, 0)); esc = L / 2048
    pele = None
    for nome, k in r['pele'].items(): im = np.asarray(textura('skin_' + nome + '.jpg').convert('RGB').resize((2048, 2048))).astype(float); pele = im * k if pele is None else pele + im * k
    pele = np.clip(pele * np.array(r.get('tomPele', (1, 1, 1))), 0, 255)
    if r.get('barba'): pele = barba(pele, v, T0, U0, uvb, r)
    # fora das ilhas da pele: espalha a cor da borda, senão aparece um risco nas emendas
    q = next(x for x in partes if x[0] == 'pele'); mi = Image.new('L', (2048, 2048)); d = ImageDraw.Draw(mi)
    for u in q[5]: d.polygon([(q[4][k][0] * 2048, (1 - q[4][k][1]) * 2048) for k in u], fill=255)
    dentro = np.asarray(mi.filter(ImageFilter.MinFilter(5))) > 0; pele = espalha(pele, dentro)
    ro = item('outfits', r['roupa'])['material']; rim = textura(ro['diffuse']).convert('RGB').resize((2048, 2048)); lisa = textura(ro.get('solid', ro['diffuse'])).convert('RGB').resize((2048, 2048)); sa = textura(item('shoes', r['sapato'])['material']['diffuse']).convert('RGB')
    H = {'cabeca': (1300, 340, 2048, 1790)}; dst = {'cabeca': (0, 0, 748, 1450), 'resto': (748, 0, 1448, 700), 'roupa': (748, 700, 2048, 2000), 'sapato': (1448, 0, 2048, 600), 'cabelo': (0, 1450, 598, 2048), 'olho': (600, 1450, 748, 1598), 'cilio': (600, 1600, 748, 1748), 'sobrancelha': (600, 1750, 748, 1898), 'bone': (600, 1900, 748, 2048)}
    fonte = {'cabeca': (Image.fromarray(np.uint8(pele)).crop(H['cabeca']), H['cabeca']), 'resto': (Image.fromarray(np.uint8(pele)), None), 'sapato': (tinta(sa, r['corSapato']) if r.get('corSapato') else sa, None), 'olho': (textura('eyes_' + r.get('olhos', 'darkbrown') + '.png'), None), 'cilio': (textura('eyelashes_eyelashes01.png'), None), 'sobrancelha': (textura(item('eyebrows', r.get('sobrancelha', 'eyebrow006'))['material']['diffuse']), None)}
    if r.get('bone'): fonte['bone'] = (Image.new('RGB', (64, 64), tuple(r['bone'])), None)
    if r.get('cabelo'): c = item('hair', r['cabelo'])['material']; h = textura(c.get('dye') or c['diffuse']).convert('RGBA'); a = h.getchannel('A'); h = tinta(h, r.get('corCabelo', (.13, .1, .09))).convert('RGBA'); h.putalpha(a); fonte['cabelo'] = (h, None)
    # roupa: calça usa a estampa original; camisa usa o tecido liso, tingido depois pela cor do vértice
    partes_r = next(x for x in partes if x[0] == 'roupa'); fonte['roupa'] = (roupa(r, rim, lisa, partes_r, v), None)
    def dilata(im, k=10):  # espalha a cor nas bordas para não aparecer risco
        if im.mode != 'RGBA': return im.convert('RGBA')
        a = np.asarray(im).astype(float); al = (a[..., 3:] > 100).astype(float); c = Image.fromarray(np.uint8(a[..., :3] * al)); s = Image.fromarray(np.uint8(al[..., 0] * 255)); 
        cb, sb = np.asarray(c.filter(ImageFilter.BoxBlur(k))).astype(float), np.asarray(s.filter(ImageFilter.BoxBlur(k))).astype(float)[..., None] / 255; f = np.where(al > 0, a[..., :3], cb / np.maximum(sb, .02)); m = (a[..., :3] * al).sum((0, 1)) / max(1, al.sum()); f = np.where((al == 0) & (sb < .03), m, f); return Image.fromarray(np.uint8(np.clip(np.concatenate([f, a[..., 3:]], 2), 0, 255)), 'RGBA')
    for k, (im, _) in fonte.items(): x0, y0, x1, y1 = [round(q * esc) for q in dst[k]]; at.paste(dilata(im).resize((x1 - x0, y1 - y0), Image.LANCZOS), (x0, y0))
    # junta tudo em uma malha só
    P, N, UV, C, JW, X, faixas, PT = [], [], [], [], [], [], [], []; base = 0
    ordem = [g for g in E.nome]; oi = {g: i for i, g in enumerate(ordem)}; para = np.array([oi[g if not g.startswith('meio') else 'LowerArm' + g[4:]] for g in gn])
    for nome, p, n, T, uv, U, W in partes:
        q = deformar(G, gn, p, W); nn = deformar({g: (R, 0 * o, 0 * o) for g, (R, o, _) in G.items()}, gn, n, W); nn /= np.maximum(1e-9, np.linalg.norm(nn, axis=1))[:, None]
        par = np.stack([T.ravel(), U.ravel()], 1); un, inv = np.unique(par, axis=0, return_inverse=True); inv = inv.ravel(); vi, ui = un[:, 0], un[:, 1]; t = uv[ui].copy(); t[:, 1] = 1 - t[:, 1]
        if nome == 'pele':
            pai = np.arange(len(uv))
            for _ in range(200):
                m = pai[U].min(1); novo = pai.copy()
                for e in range(3): np.minimum.at(novo, U[:, e], m)
                if (novo == pai).all(): break
                pai = novo[novo]
            tt = np.stack([uv[:, 0], 1 - uv[:, 1]], 1); den = (tt[:, 0] > 1300 / 2048) & (tt[:, 1] > 340 / 2048) & (tt[:, 1] < 1790 / 2048); usa = np.zeros(len(uv), bool); usa[U.ravel()] = True; ruim = np.zeros(len(uv), bool); np.logical_or.at(ruim, pai[usa], ~den[usa]); cab = ~ruim[pai][ui]; print('  cabeça:', int(cab.sum()), 'de', len(cab)); o = np.zeros_like(t)
            x0, y0, x1, y1 = H['cabeca']; d = dst['cabeca']; o[cab] = np.stack([(t[cab, 0] * 2048 - x0) + d[0], (t[cab, 1] * 2048 - y0) + d[1]], 1); d = dst['resto']; o[~cab] = np.stack([t[~cab, 0] * (d[2] - d[0]) + d[0], t[~cab, 1] * (d[3] - d[1]) + d[1]], 1)
        else: d = dst[nome]; o = np.stack([t[:, 0] * (d[2] - d[0]) + d[0], t[:, 1] * (d[3] - d[1]) + d[1]], 1)
        cor = np.ones((len(vi), 3)); 
        if nome == 'roupa': cam = CAMISA['m'][vi]; cor[cam] = r['camisa']; cor[~cam] = r.get('calca', (1, 1, 1))
        Wq = np.zeros((len(vi), len(ordem))); np.add.at(Wq.T, para, W[vi].T); jw = np.argsort(-Wq, 1)[:, :4]; ww = np.take_along_axis(Wq, jw, 1); ww /= np.maximum(1e-9, ww.sum(1))[:, None]; jw[ww == 0] = 0
        if nome == 'roupa':
            tri = inv.reshape(-1, 3); f = CAMISA['m'][vi][tri[:, 0]]; seg = [('camisa', tri[f]), ('calca', tri[~f])]
        else: seg = [(nome, inv.reshape(-1, 3))]
        PT.append(np.where(CAMISA['m'][vi], 1, 2) if nome == 'roupa' else np.full(len(vi), {'pele': 0, 'sapato': 3, 'cabelo': 4, 'bone': 5}.get(nome, 6)))
        P.append(q[vi]); N.append(nn[vi]); UV.append(o / 2048); C.append(cor); JW.append((jw, ww))
        for a, tri in seg: faixas.append([a, sum(map(len, X)), len(tri)]); X.append(tri + base)
        base += len(vi)
    P = np.concatenate(P); J = {g: G[g][2] for g in G if not g.startswith('meio')}; chao = P[:, 1].min(); esc = r['altura'] / (P[partes_len(partes, 0)][:, 1].max() - chao) if 0 else r['altura'] / (deformar(G, gn, v, WB)[:13380, 1].max() - chao); P = (P - [0, chao, 0]) * esc; J = {g: (x - [0, chao, 0]) * esc for g, x in J.items()}
    J['Root'] = J['Bone'] = np.zeros(3); J['Body'] = (J['UpperLeg.L'] + J['UpperLeg.R']) / 2; J['Body'][2] = J['Hips'][2]
    for l in '.L', '.R': J['PT' + l] = J['PoleTarget' + l] = J['LowerLeg' + l] + [0, 0, .5]
    print(r['nome'], 'tri', sum(map(len, X)), 'vert', len(P), {a: n for a, _, n in faixas})
    return dict(nome=r['nome'], P=P, N=np.concatenate(N), UV=np.concatenate(UV), C=np.concatenate(C), J=np.concatenate([a for a, _ in JW]), W=np.concatenate([b for _, b in JW]), X=np.concatenate(X), PT=np.concatenate(PT), faixas=faixas, atlas=at, juntas=J, ordem=ordem)
def espalha(im, dentro):
    im = im.copy(); cheio = dentro.astype(float); cor = im * cheio[..., None]; falta = ~dentro
    for k in (3, 8, 20, 60):
        bx = lambda c: np.asarray(Image.fromarray(np.uint8(np.clip(c, 0, 255))).filter(ImageFilter.BoxBlur(k))).astype(float)
        w = bx(cheio * 255); c = np.stack([bx(cor[..., e]) for e in range(3)], 2); ok = falta & (w > 12); im[ok] = np.clip(c[ok] / w[ok][:, None] * 255, 0, 255); falta &= ~ok
    im[falta] = im[dentro].mean(0); return im
def partes_len(p, i): return slice(0, len(p[i][1]))
CAMISA = {}
def roupa(r, rim, lisa, parte, v):
    """Separa camisa e calça pelas peças soltas da malha (a de baixo é a calça)."""
    nome, p, n, T, uv, U, W = parte; pai = np.arange(len(p))
    def raiz(a):
        while pai[a] != a: pai[a] = pai[pai[a]]; a = pai[a]
        return a
    for t in T:
        a = raiz(t[0])
        for b in t[1:]: pai[raiz(b)] = a
    rs = np.array([raiz(i) for i in range(len(p))]); alt = {k: p[rs == k][:, 1] for k in set(rs)}; ym = v[:13380, 1].min(); h = np.ptp(v[:13380, 1]); joelho = ym + h * .4; m = np.array([alt[k].min() > joelho and alt[k].max() > ym + h * .68 for k in rs]); CAMISA['m'] = m
    a, b = np.asarray(rim).copy(), np.asarray(lisa); masc = Image.new('L', (2048, 2048)); d = ImageDraw.Draw(masc)
    for t, u in zip(T, U):
        if not m[t[0]]: d.polygon([(uv[k][0] * 2048, (1 - uv[k][1]) * 2048) for k in u], fill=255)
    q = np.asarray(masc.filter(ImageFilter.MaxFilter(9))) == 0
    if r.get('estampa'): return rim
    a[q] = b[q] if not r.get('chapada') else np.uint8(np.clip(226 + np.random.default_rng(1).normal(0, 5, (int(q.sum()), 1)), 0, 255))
    if r.get('calcaLisa'): a[~q] = b[~q]
    if r.get('jeans'): c = a[~q].astype(float).mean(1); a[~q] = np.uint8(np.clip(150 + (c - np.median(c)) * .95, 25, 255))[:, None]  # cinza: a cor vem do vértice
    return Image.fromarray(a)

def barba(pele, v, T, U, uv, r):
    """Pinta a barba na textura, seguindo a forma do rosto em 3D."""
    J = {k: v[BM['joints'][k]].mean(0) for k in ('head____head', 'jaw____tail', 'oris05____tail', 'oris01____tail', 'eye.L____head')}; boca = (J['oris05____tail'] + J['oris01____tail']) / 2; olho = J['eye.L____head']; k = (olho[1] - boca[1])
    x, y, z = np.abs(v[:, 0]) / k, (v[:, 1] - boca[1]) / k, (v[:, 2] - boca[2]) / k; s = lambda a, b, t: np.clip((t - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((t - a) / (b - a), 0, 1))
    topo = .02 + s(.45, 1.15, x) * .5; m = s(topo + .2, topo - .16, y) * s(-.98, -.72, y) * np.where(y < -.3, s(-1.75, -1.3, z), s(-2.3, -1.9, z)); bigode = s(.42, .34, y) * s(.02, .12, y) * s(.62, .4, x) * s(-.8, -.5, z); labio = s(.26, .2, np.abs(x) * .55) * s(.19, .13, np.abs(y + .02)); m = np.maximum(m, bigode) * (1 - labio); m[13380:] = 0
    g = np.zeros((2048, 2048)); 
    for t, u in zip(T, U):
        if m[t].max() <= .01 or t.max() >= 13380: continue
        P = uv[u] * [2048, -2048] + [0, 2048]; a, b = np.floor(P.min(0)).astype(int), np.ceil(P.max(0)).astype(int) + 1; X, Y = np.meshgrid(np.arange(a[0], b[0]), np.arange(a[1], b[1])); d = (P[1, 1] - P[2, 1]) * (P[0, 0] - P[2, 0]) + (P[2, 0] - P[1, 0]) * (P[0, 1] - P[2, 1])
        if abs(d) < 1e-6: continue
        l0 = ((P[1, 1] - P[2, 1]) * (X - P[2, 0]) + (P[2, 0] - P[1, 0]) * (Y - P[2, 1])) / d; l1 = ((P[2, 1] - P[0, 1]) * (X - P[2, 0]) + (P[0, 0] - P[2, 0]) * (Y - P[2, 1])) / d; l2 = 1 - l0 - l1; k2 = (l0 > -.05) & (l1 > -.05) & (l2 > -.05) & (X < 2048) & (Y < 2048) & (X >= 0) & (Y >= 0); g[Y[k2], X[k2]] = np.maximum(g[Y[k2], X[k2]], (l0 * m[t[0]] + l1 * m[t[1]] + l2 * m[t[2]])[k2])
    R = np.random.default_rng(3); f = Image.fromarray(np.uint8(R.random((2048, 2048)) * 255)); fio = np.asarray(f.filter(ImageFilter.GaussianBlur(.7))).astype(float); fio = (fio - fio.mean()) / fio.std(); g = np.clip(g * r['barba'] * (1 + fio * .22) + (g > .1) * fio * .06, 0, .97)[..., None]; return pele * (1 - g) + np.array(r.get('corBarba', (26, 19, 16))) * g

# ---------- glb ----------
class Glb:
    def __init__(s): s.b = bytearray(); s.j = dict(asset={'version': '2.0', 'generator': 'boneco.py'}, scene=0, scenes=[{'nodes': [0]}], nodes=[], meshes=[], skins=[], animations=[], accessors=[], bufferViews=[], materials=[], textures=[], images=[], samplers=[{'magFilter': 9729, 'minFilter': 9987}])
    def vista(s, d, alvo=None):
        while len(s.b) % 4: s.b.append(0)
        s.j['bufferViews'].append({'buffer': 0, 'byteOffset': len(s.b), 'byteLength': len(d), **({'target': alvo} if alvo else {})}); s.b += d; return len(s.j['bufferViews']) - 1
    def ac(s, a, tipo, alvo=None, lim=False):
        ct = {'f4': 5126, 'u2': 5123, 'u4': 5125, 'u1': 5121}[a.dtype.str[1:]]; o = {'bufferView': s.vista(a.tobytes(), alvo), 'componentType': ct, 'count': len(a), 'type': tipo}
        if lim: o['min'] = np.atleast_1d(a.min(0)).tolist(); o['max'] = np.atleast_1d(a.max(0)).tolist()
        s.j['accessors'].append(o); return len(s.j['accessors']) - 1
    def grava(s, arq):
        s.j['buffers'] = [{'byteLength': len(s.b)}]; t = json.dumps({k: v for k, v in s.j.items() if v != []}).encode(); t += b' ' * (-len(t) % 4); b = bytes(s.b) + b'\0' * (-len(s.b) % 4); open(arq, 'wb').write(struct.pack('<4sIIII', b'glTF', 2, 28 + len(t) + len(b), len(t), 0x4E4F534A) + t + struct.pack('<II', len(b), 0x004E4942) + b)

def exportar(E, ms, arq, clipes):
    g = Glb(); J = ms[0]['juntas']; ordem = ms[0]['ordem']; ix = {n: i + 1 for i, n in enumerate(ordem)}; g.j['nodes'].append({'name': 'Boneco', 'children': []})
    for n in ordem:
        p = E.pai[n]; Rp, Pp = (E.R[p], J[p]) if p else (np.eye(3), np.zeros(3)); no = {'name': n, 'translation': (Rp.T @ (J[n] - Pp)).tolist(), 'rotation': m2q(Rp.T @ E.R[n]).tolist(), 'children': []}; g.j['nodes'].append(no); g.j['nodes'][ix[p] if p else 0]['children'].append(ix[n])
    ibm = []
    for n in ordem: M = np.eye(4); M[:3, :3] = E.R[n]; M[:3, 3] = J[n]; ibm.append(np.linalg.inv(M).T)
    g.j['skins'].append({'joints': [ix[n] for n in ordem], 'inverseBindMatrices': g.ac(np.array(ibm, '<f4').reshape(-1, 16), 'MAT4')})
    for k, m in enumerate(ms):
        P = m['P'].copy(); 
        if k:  # mesmos ossos para todos: leva o corpo para as juntas do primeiro
            Q = np.zeros_like(P)
            for c in range(4): n = [ordem[i] for i in m['J'][:, c]]; Q += m['W'][:, c:c + 1] * (P + np.array([J[x] - m['juntas'][x] for x in n]))
            P = Q
        b = io.BytesIO(); m['atlas'].save(b, 'PNG'); g.j['images'].append({'name': m['nome'], 'mimeType': 'image/png', 'bufferView': g.vista(b.getvalue())}); g.j['textures'].append({'sampler': 0, 'source': k}); g.j['materials'].append({'name': m['nome'], 'pbrMetallicRoughness': {'baseColorTexture': {'index': k}, 'metallicFactor': 0, 'roughnessFactor': .75}, 'alphaMode': 'MASK', 'alphaCutoff': .4, 'doubleSided': True})
        a = {'POSITION': g.ac(P.astype('<f4'), 'VEC3', 34962, True), 'NORMAL': g.ac(m['N'].astype('<f4'), 'VEC3', 34962), 'TEXCOORD_0': g.ac(m['UV'].astype('<f4'), 'VEC2', 34962), 'COLOR_0': g.ac(m['C'].astype('<f4'), 'VEC3', 34962), '_PARTE': g.ac(m['PT'].astype('<f4'), 'SCALAR', 34962), 'JOINTS_0': g.ac(m['J'].astype('u1'), 'VEC4', 34962), 'WEIGHTS_0': g.ac(m['W'].astype('<f4'), 'VEC4', 34962)}
        g.j['meshes'].append({'name': m['nome'], 'primitives': [{'attributes': a, 'indices': g.ac(m['X'].astype('<u4').ravel(), 'SCALAR', 34963), 'material': k}]}); g.j['nodes'].append({'name': m['nome'], 'mesh': k, 'skin': 0}); g.j['nodes'][0]['children'].append(len(g.j['nodes']) - 1)
    animar(g, E, J, ix, ordem, clipes)
    for n in g.j['nodes']:
        if not n.get('children'): n.pop('children', None)
    g.grava(arq); print(arq, len(g.b) // 1024, 'KB cru; escala da perna', round(float(rz), 3))

def animar(g, E, J, ix, ordem, clipes):
    # animações: os giros valem como estão; a altura do quadril acompanha o tamanho da perna; o pé segue a canela
    perna = lambda P: np.linalg.norm(P['UpperLeg.L'] - P['LowerLeg.L']) + np.linalg.norm(P['LowerLeg.L'] - P['Foot.L']); raizR = 'Bone' if E.sem else 'Root'; mundo = {}
    def W0(i): n = E.N[i]; M = np.eye(4); M[:3, :3] = q2m(n['r']) * np.array(n['s']); M[:3, 3] = n['t']; return W0(n['p']) @ M if n['p'] >= 0 else M
    WR = W0([n['n'] for n in E.N].index(raizR)); sR = np.linalg.norm(WR[:3, 0]); Rr = WR[:3, :3] / sR
    # tamanho antigo medido na própria hierarquia (os ossos em pose de animação)
    cad = {n['n']: i for i, n in enumerate(E.N)}; old = lambda n: W0(cad[n])[:3, 3]; lo = {n: np.linalg.norm(old(n + '.L') - old(q + '.L')) for n, q in (('LowerLeg', 'UpperLeg'),)}; cl = np.linalg.norm(E.P['LowerLeg.L'] - E.P['Foot.L']) / np.linalg.norm(E.P['LowerLeg.L'] - E.P['UpperLeg.L']); velha = lo['LowerLeg'] * (1 + cl); rz = perna(J) / velha
    corrige = (E.R[raizR].T @ Rr)  # a raiz do modelo novo já fica de pé
    ajuste = 0
    for an in sorted(E.anims, key=lambda a: 'Idle' not in a['n']):
        n0 = an['n'].split('|')[-1]
        if n0 not in clipes: continue
        a = {'name': 'Boneco|' + clipes[n0], 'channels': [], 'samplers': []}; loc = {}
        def poe(n, tr, t, val): a['samplers'].append({'input': g.ac(np.array(t, '<f4'), 'SCALAR', None, True), 'output': g.ac(val.astype('<f4'), 'VEC3' if tr == 'translation' else 'VEC4'), 'interpolation': 'LINEAR'}); a['channels'].append({'sampler': len(a['samplers']) - 1, 'target': {'node': ix[n], 'path': tr}})
        for c in an['c']:
            n = E.N[c['node']]['n']
            if n not in ordem: continue
            t = np.array(c['t']); w = np.array(c['v']).reshape(len(t), -1); loc[n, c['p']] = (t, w)
        fim = max(t[-1] for t, _ in loc.values()); qs = {}
        def amostra(n, tr, t):
            if (n, tr) in loc:
                T, w = loc[n, tr]; k = np.clip(np.searchsorted(T, t, 'right') - 1, 0, max(0, len(T) - 2)); f = np.clip((t - T[k]) / max(1e-6, T[min(k + 1, len(T) - 1)] - T[k]), 0, 1); A, B = w[k], w[min(k + 1, len(T) - 1)]
                if tr == 'rotation' and A @ B < 0: B = -B
                x = A * (1 - f) + B * f; return x / np.linalg.norm(x) if tr == 'rotation' else x
            no = E.N[cad[n]]; return np.array(no['r'] if tr == 'rotation' else no['t'])
        for (n, tr), (t, w) in loc.items():
            if tr == 'rotation' and not n.startswith(('Foot', 'PT', 'PoleTarget')) and n != raizR:
                if E.pai[n] == raizR: w = np.array([m2q(corrige @ q2m(q)) for q in w])
                for i in range(1, len(w)):
                    if w[i] @ w[i - 1] < 0: w[i] = -w[i]
                poe(n, tr, t, w)
        if ('Body', 'rotation') not in loc: poe('Body', 'rotation', [0, fim], np.array([m2q(corrige @ q2m(amostra('Body', 'rotation', 0)))] * 2))
        for n in ordem:  # ossos parados na pose do clipe (não na pose em T)
            if (n, 'rotation') not in loc and n != 'Body' and n != raizR and not n.startswith(('Foot', 'PT', 'PoleTarget')): poe(n, 'rotation', [0, fim], np.array([amostra(n, 'rotation', 0)] * 2))
        ts = np.linspace(0, fim, max(2, int(round(fim * 24)) + 1)); bp = []; fp = {'.L': [], '.R': []}; fr = {'.L': [], '.R': []}
        for t in ts:
            b = E.R[raizR].T @ (Rr @ amostra('Body', 'translation', t)) * sR * rz; bp.append(b); RB = E.R[raizR] @ corrige @ q2m(amostra('Body', 'rotation', t)); PB = E.R[raizR] @ b
            for l in '.L', '.R':
                pu = PB + RB @ (E.R['Body'].T @ (J['UpperLeg' + l] - J['Body'])); RU = RB @ q2m(amostra('UpperLeg' + l, 'rotation', t)); pl = pu + RU @ (E.R['UpperLeg' + l].T @ (J['LowerLeg' + l] - J['UpperLeg' + l])); RL = RU @ q2m(amostra('LowerLeg' + l, 'rotation', t)); pf = pl + RL @ (E.R['LowerLeg' + l].T @ (J['Foot' + l] - J['LowerLeg' + l])); fp[l].append(E.R[raizR].T @ pf); q = m2q(corrige @ q2m(amostra('Foot' + l, 'rotation', t))); fr[l].append(-q if fr[l] and fr[l][-1] @ q < 0 else q)
        # encosta o pé mais baixo no chão; nos clipes de queda vale o ajuste do parado
        pes = np.array([E.R[raizR] @ x for l in fp for x in fp[l]])[:, 1]; de_pe = 'Idle' in n0 or 'Walk' in n0 or 'Run' in n0 or 'Punch' in n0; falta = J['Foot.L'][1] - pes.min() if de_pe else ajuste; ajuste = falta if 'Idle' in n0 else ajuste
        sobe = E.R[raizR].T @ np.array([0, falta, 0]); bp = [x + sobe for x in bp]; fp = {l: [x + sobe for x in fp[l]] for l in fp}; print('  ', n0, 'ajuste do pé', round(float(falta), 3))
        poe('Body', 'translation', ts, np.array(bp))
        for l in '.L', '.R': poe('Foot' + l, 'translation', ts, np.array(fp[l])); poe('Foot' + l, 'rotation', ts, np.array(fr[l]))
        g.j['animations'].append(a)

if __name__ == '__main__':
    E = Esqueleto(sys.argv[2]); R = json.load(open(sys.argv[4])); exportar(E, [montar(E, r) for r in R['bonecos']], sys.argv[3], R['clipes'])
