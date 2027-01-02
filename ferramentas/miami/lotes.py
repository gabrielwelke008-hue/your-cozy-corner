# Prédios prontos para os quarteirões de dentro: cada modelo sai com a luz calculada em duas versões, a completa (perto) e a simples (longe).
# A frente olha para +x, em x = 0; y vai de 0 à largura; o fundo fica em x = -38. uso: python -I lotes.py <saida> [amostras]
import sys, os, json, struct, time, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from collections import defaultdict
from formas import Malha, Rumo, frente
from predios2 import NOVOS, lateral, MURAIS
from hoteis import hotel, hx, janela, telhado, sacada, BR, ESC, CIN
t0 = time.time(); saida = sys.argv[1]; SPP = int(sys.argv[2]) if len(sys.argv) > 2 else 32
V = lambda **k: dict(dict(xf=0, xb=-38, y0=0), **k)
# lojas embaixo e apartamentos em cima (avenidas), prédios baixos de morar (ruas de dentro)
L = [V(nome='RIVIERA', y1=14, n=3, est='faixa', cor='f7e6c8', ac='e2876a', neon='ff8a50', sem=31, tipo='loja'), V(nome='CORAL', y1=16, n=4, est='zigurate', cor='f3b8a6', ac='3b9aa3', neon='50e0e8', wc=3, sem=32, tipo='loja', toldo=('3b9aa3', 'fff6e8')),
 V(nome='MIRAMAR', y1=18, n=3, est='torre', cor='cfe6e0', ac='e5967a', neon='ffd28a', wc=3.4, sem=33, tipo='loja', toldo=('d9654f',)), V(nome='EDISON', y1=20, n=5, est='pilao', cor='f6efdf', ac='6a8fc0', neon='6ab0ff', wc=3.4, pil=3.4, sem=34, tipo='loja'),
 V(nome='FLORIDA', y1=12, n=2, est='mediterraneo', cor='f1d9b2', ac='b9683f', ac2='fff6e6', sem=35, tipo='loja', jh=1.9, jw=.5, mur=.5, toldo=('2f6b57', 'f8f0e0')), V(nome='PALMETTO', y1=24, n=4, est='faixa', cor='f8d3cf', ac='c8566e', rS=2.4, rN=2.4, neon='ff5a7a', sem=36, tipo='loja'),
 V(nome='GALERIA', y1=14, n=2, est='zigurate', cor='fbeab4', ac='d98a3c', neon='ffb84a', wc=2.8, sem=37, tipo='loja', toldo=('e0a03c', 'fff8ea')), V(nome='ESTRELA', y1=18, n=5, est='mediterraneo', cor='f4e3cc', ac='a9744a', ac2='fffaf0', sem=38, tipo='loja', jh=1.9, jw=.5, mur=.5, toldo=('7a3f4f',)),
 V(nome='LIDO', y1=14, n=2, est='faixa', cor='dbeed4', ac='4f9f78', neon='60ffa0', rN=2, sem=41, tipo='casa', res=1), V(nome='AMAPOLA', y1=16, n=3, est='zigurate', cor='f9dcc0', ac='d9805a', wc=2.8, neon='ffa060', sem=42, tipo='casa', res=1),
 V(nome='JASMIM', y1=18, n=2, est='mediterraneo', cor='f6ead2', ac='b56a42', ac2='fffaf0', sem=43, tipo='casa', res=1, jh=1.9, jw=.5, mur=.5), V(nome='ORQUIDEA', y1=14, n=3, est='torre', cor='e2d6f0', ac='8a72bc', wc=3, neon='b890ff', sem=44, tipo='casa', res=1),
 V(nome='BOUGAINVILLE', y1=20, n=3, est='faixa', cor='fbf3e4', ac='5fa7b8', neon='60d8ff', sem=45, tipo='casa', res=1), V(nome='HIBISCO', y1=12, n=2, est='zigurate', cor='c8e2ee', ac='3f86ad', wc=2.6, neon='50b8ff', sem=46, tipo='casa', res=1),
 V(nome='ACACIA', y1=24, n=3, est='mediterraneo', cor='efcfae', ac='a85f3c', ac2='fff4e4', sem=47, tipo='casa', res=1, jh=1.9, jw=.5, mur=.5), V(nome='MAGNOLIA', y1=18, n=4, est='pilao', cor='f8f0e6', ac='e28a92', wc=3, pil=2.6, neon='ff7a9a', sem=48, tipo='casa', res=1),
 dict(nome='BAIA 1', y1=28, n=16, tipo='torre', cor='f2f0ea', ac='9fc4cc', sem=51, curva=3), dict(nome='BAIA 2', y1=24, n=22, tipo='torre', cor='f6f4ee', ac='d8c8a8', sem=52, curva=0), dict(nome='BAIA 3', y1=32, n=12, tipo='torre', cor='efe3d2', ac='c98a6a', sem=53, curva=5), dict(nome='BAIA 4', y1=26, n=27, tipo='torre', cor='e6edee', ac='7fa8b4', sem=54, curva=4)]

def torre(G, c):
    """prédio alto de apartamentos: embasamento de vidro, varanda corrida em todo andar e cobertura"""
    M, K, I = G['M'], G['K'], G['I']; r = random.Random(c['sem']); w = c['y1']; n = c['n']; A, B = hx(c['cor']), hx(c['ac']); xb = -30; h = 3.25; z1 = 6.2; cv = c['curva']; R = frente(0, 0, w, cv, cv, 10); a0 = 10 - cv if cv else 10; a1 = R.L - a0; topo = z1 + n * h
    R.face(M, 'vidro', 0, R.L, .15, z1 - .7, -1.6, (.9, .55, 5.4 / 8), 2.5); R.barra(M, 'reboco', 0, R.L, z1 - .7, z1, -2, .5, A, 1.6)
    for s in np.arange(a0 + .6, a1, 5.2): p, _ = R.em(s, -.35); M.torno('reboco', (*p, 0), [(.34, .15), (.34, z1 - .7)], A, 10)
    for y, f in ((.3, 'y'), (w - .3, 'Y')): M.caixa('reboco', xb, -10, min(y, w / 2), max(y, w / 2), 0, topo + 1.1, A, 3, f)
    M.caixa('reboco', xb, -10, 0, w, 0, topo + 1.1, [v * .93 for v in A], 3, 'x')
    rl = random.Random(n * 7 + int(w))
    for p in range(n):
        z = z1 + p * h; C = R.cortes(0, R.L, 2.9)
        for a, b in zip(C, C[1:]): rl.random() < .24 and R.barra(M, 'lampada', (a + b) / 2 - .15, (a + b) / 2 + .15, z + h - .265, z + h - .23, -.85, -.6, rl.choice([(1, .60, .26), (1, .66, .34), (1, .88, .70)]), 0) # varanda acesa
        for a, b in zip(C, C[1:]): # parede de vidro no fundo da varanda, com uma parede cheia de vez em quando
            q, m = R.em(a, -1.5); u, k = R.em(b, -1.5, -1); cheio = r.random() < .16; M.grade('reboco' if cheio else 'vidro', [(*q, z), (*u, z), (*q, z + h - .22), (*u, z + h - .22)], [(*m, 0), (*k, 0)] * 2, [(0, 0), (b - a, 0), (0, h - .22), (b - a, h - .22)], A if cheio else (r.random(), (b - a) / 8, 1.9 / 8), 1, 1)
        R.barra(M, 'reboco', 0, R.L, z + h - .22, z + h, -1.6, .25, A, 2.2); R.face(M, 'vidroc', 0, R.L, z + .02, z + 1.05, .16, [v * .8 for v in B], 0); R.barra(M, 'metal', 0, R.L, z + 1.05, z + 1.1, .13, .2, CIN, 0)
        for s in (a0, (a0 + a1) / 2, a1): R.barra(M, 'reboco', s - .1, s + .1, z, z + h - .22, -1.5, .12, A, 0)
        for y, s in ((.3, -1), (w - .3, 1)):
            for x in range(4): X = -13.5 - x * 4.3; a, b = (X - .8, X + .8) if s < 0 else (X + .8, X - .8); M.quad('vidro', (a, y + .02 * s, z + .9), (b, y + .02 * s, z + .9), (b, y + .02 * s, z + 2.5), (a, y + .02 * s, z + 2.5), (r.random(), .2, .2), 0, (1.6, 1.6))
    R.barra(M, 'reboco', 0, R.L, topo, topo + 1.1, -.2, .25, B, 2.4); M.quad('laje', (xb, 0, topo + .05), (0, 0, topo + .05), (0, w, topo + .05), (xb, w, topo + .05), A, 4); M.caixa('reboco', -24, -12, w * .3, w * .7, topo, topo + 4.2, A, 2); M.caixa('reboco', -25, -11, w * .27, w * .73, topo + 4.2, topo + 4.6, B, 2)
    K.append((xb, 0, 0, w, topo)); G['vista'] = dict(torre=1, topo=topo, A=A, B=B, w=w, n=n, h=h, z1=z1, xb=xb, R=R)

def longe(v, c):
    """a mesma cara com poucas peças"""
    M = Malha(); r = random.Random(c['sem'] + 900); R = v['R']
    if v.get('torre'):
        t = v['topo']; w = v['w']; M.caixa('reboco', v['xb'], -10, .3, w - .3, 0, t + 1.1, v['A'], 0, 'xyY'); M.quad('laje', (v['xb'], 0, t + 1), (0, 0, t + 1), (0, w, t + 1), (v['xb'], w, t + 1), v['A'], 0)
        for p in range(v['n'] + 1):
            z = v['z1'] + p * v['h']
            if p < v['n']: R.face(M, 'vidro', 0, R.L, z, z + v['h'] - .22, -.8, (r.random(), 2.9 / 8, 1.9 / 8), 0)
            R.barra(M, 'reboco', 0, R.L, z - .3, z + .25, -.8, .2, v['A'], 0, False)
        R.face(M, 'vidro', 0, R.L, .15, v['z1'] - .3, -1, (.9, .55, 5.4 / 8), 0); M.caixa('reboco', -24, -12, w * .3, w * .7, t, t + 4.4, v['A'], 0); return M
    A, B, D = v['A'], v['B'], v['D']; y0, y1, xf, xb, tp = v['y0'], v['y1'], v['xf'], v['xb'], v['topo']; R.face(M, 'reboco', 0, R.L, 0, tp, 0, A, 0)
    for y, f in ((y0, 'y'), (y1, 'Y')): M.caixa('reboco', xb, xf - 9, min(y, y1 - .1), max(y, .1), 0, tp, [q * .96 for q in A], 0, f)
    M.caixa('reboco', xb, xf - 9, y0, y1, 0, tp, [q * .9 for q in A], 0, 'x'); M.quad('laje', (xb, y0, tp - .5), (xf - .3, y0, tp - .5), (xf - .3, y1, tp - .5), (xb, y1, tp - .5), hx('d9d2c4'), 0)
    for j in v['jan'] + [f[:4] for f in v['tf'] if f[4] != 'porta']: w, h = j[1] - j[0], j[3] - j[2]; C = R.cortes(j[0], j[1], 0); [M.grade('vidro', [(*R.em(a, .03)[0], j[2]), (*R.em(b, .03, -1)[0], j[2]), (*R.em(a, .03)[0], j[3]), (*R.em(b, .03, -1)[0], j[3])], [(*R.em(a, 0)[1], 0), (*R.em(b, 0, -1)[1], 0)] * 2, [(a - j[0], 0), (b - j[0], 0), (a - j[0], h), (b - j[0], h)], (r.random(), w / 8, h / 8), 1, 1) for a, b in zip(C, C[1:])]
    for p in range(v['n'] - 1): z = v['z1'] + p * v['hA'] + 2.57; R.barra(M, 'reboco', 9, R.L - 9, z, z + .12, 0, .5, B if v['est'] == 'faixa' else D, 0, False) if v['est'] != 'mediterraneo' else None
    R.barra(M, 'reboco', 0, R.L, tp - .05, tp + .12, -.24, .09, D, 0, False); ym = (y0 + y1) / 2; wc = max(2, v['wc'])
    if v['cen']: M.caixa('reboco', xf - 2, xf + .3, ym - wc / 2, ym + wc / 2, v['top'], tp + 1.9, D, 0)
    return M

P = []; CENA = []; MODO = dict(casa=0); L += NOVOS
for q, c in enumerate(L):
    G = dict(M=Malha(), L=[], K=[], I=defaultdict(list), hoteis=[], vagas=[], luzes=[]); G['M'].m  # cada um com a sua função
    if c.get('faz'): c['faz'](G, c); P.append(dict(c=c, G=G, cheio=G['M'].fecha(), longe=G['vista']['malha'].fecha())); continue
    torre(G, c) if c['tipo'] == 'torre' else hotel(G, c)
    if c['tipo'] != 'torre': v = G['vista']; rl = random.Random(c['sem'] + 70); [lateral(G['M'], y, s_, v['xb'], v['xf'] - 9, v['topo'], .17, rl, MURAIS[c['sem'] % 3] if c['sem'] % 4 == 1 and s_ > 0 else None, [k * .96 for k in v['A']]) for y, s_ in ((v['y0'], -1), (v['y1'], 1))]
    P.append(dict(c=c, G=G, cheio=G['M'].fecha(), longe=longe(G['vista'], c).fecha()))
for p in P: print(p['c']['nome'], [sum(len(v['i']) // 3 for v in p[k].values()) for k in ('cheio', 'longe')], sorted(p['longe']), flush=True)
import bpy
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.cycles.samples = SPP; S.cycles.max_bounces = 3; S.cycles.diffuse_bounces = 3; S.cycles.use_denoising = False; S.cycles.use_adaptive_sampling = False
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1); mats = {}
def mat(k):
    if k not in mats:
        m = mats[k] = bpy.data.materials.new(k); m.use_nodes = True; n = m.node_tree.nodes; b = n['Principled BSDF']; a = n.new('ShaderNodeVertexColor'); a.layer_name = 'cor'; b.inputs['Roughness'].default_value = 1; b.inputs['Specular IOR Level'].default_value = 0
        if k == 'vidro': b.inputs['Base Color'].default_value = (.05, .06, .07, 1)
        else: x = n.new('ShaderNodeVectorMath'); x.operation = 'SCALE'; x.inputs['Scale'].default_value = .85; m.node_tree.links.new(a.outputs['Color'], x.inputs[0]); m.node_tree.links.new(x.outputs[0], b.inputs['Base Color'])
    return mats[k]
def obj(nome, d, k, pos):
    me = bpy.data.meshes.new(nome); nv, nt = len(d['p']), len(d['i']) // 3; me.vertices.add(nv); me.vertices.foreach_set('co', d['p'].ravel()); me.loops.add(nt * 3); me.loops.foreach_set('vertex_index', d['i'].astype(np.int32)); me.polygons.add(nt); me.polygons.foreach_set('loop_start', np.arange(0, nt * 3, 3, dtype=np.int32)); me.update()
    for n in ('cor', 'luz'): a = me.color_attributes.new(n, 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.concatenate([d['c'], np.ones((nv, 1), np.float32)], 1).ravel())
    me.normals_split_custom_set_from_vertices(d['n'].tolist()); me.color_attributes.active_color_index = 1; me.materials.append(mat(k)); o = bpy.data.objects.new(nome, me); o.location = pos; S.collection.objects.link(o); return o
me = bpy.data.meshes.new('chao'); me.from_pydata([(-900, -900, 0), (900, -900, 0), (900, 900, 0), (-900, 900, 0)], [], [(0, 1, 2, 3)]); ca = me.color_attributes.new('cor', 'FLOAT_COLOR', 'POINT'); ca.data.foreach_set('color', [.45, .42, .38, 1] * 4); me.materials.append(mat('pedra')); S.collection.objects.link(bpy.data.objects.new('chao', me))
def limpa(d): # pontos de parede escondidos atrás do telhado saem pretos e mancham a parede: pegam a luz de quem está perto, à vista
    l = d['l']; n = d['n']; p = d['p']; s = l.mean(1); par = np.abs(n[:, 2]) < .3; k = np.floor(p / [6, 6, 400]).astype(int); k = np.concatenate([k, np.round(n[:, :2]).astype(int)], 1); _, inv = np.unique(k, axis=0, return_inverse=True); inv = inv.reshape(-1); bom = par & (s > .3); w = np.bincount(inv, bom) + 1e-9; m = np.stack([np.bincount(inv, l[:, q] * bom) for q in range(3)], 1) / w[:, None]; ruim = par & (s < .2) & (w[inv] > 1); l[ruim] = m[inv][ruim] * .92
def liso(d): # tira o chuvisco do cálculo: cada ponto de parede fica com a média dos vizinhos do mesmo plano
    from scipy.spatial import cKDTree
    n = np.round(d['n'] * 2).astype(int); _, inv = np.unique(n, axis=0, return_inverse=True); inv = inv.reshape(-1); l = d['l'].copy()
    for g in np.unique(inv):
        k = np.flatnonzero(inv == g)
        if len(k) < 12: continue
        p = d['p'][k]; e, q = cKDTree(p).query(p, 10, distance_upper_bound=1.5); ok = np.isfinite(e); q[~ok] = 0; w = np.where(ok, np.exp(-np.where(ok, e, 0) ** 2 / .8), 0); v = d['l'][k][q]; c = v.mean(2); md = np.median(np.where(ok, c, c[:, :1]), 1); w = w * (c > md[:, None] * .7) + 1e-9; l[k] = (v * w[..., None]).sum(1) / w.sum(1)[:, None]
    d['l'] = l
for modo, dx in (('cheio', -400), ('longe', 400)): # longe um do outro para não fazer sombra
    OB = [(obj('o', d, k, (dx + (q % 6) * 110 - 60, (q // 6) * 130 - 300, 0)), d) for q, p in enumerate(P) for k, d in p[modo].items()]
    for o in S.objects: o.select_set(False)
    for o, _ in OB: o.select_set(True)
    bpy.context.view_layer.objects.active = OB[0][0]; bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, target='VERTEX_COLORS')
    for o, d in OB: a = np.empty(len(d['p']) * 4, np.float32); o.data.color_attributes['luz'].data.foreach_get('color', a); d['l'] = np.clip(a.reshape(-1, 4)[:, :3], 0, 1.5); limpa(d); liso(d)
    print('luz', modo, round(time.time() - t0), 's', flush=True)
def pontos(d, cel, forca):
    i = d['i'].reshape(-1, 3); a, b, c = (d['p'][i[:, k]] for k in range(3)); ar = np.linalg.norm(np.cross(b - a, c - a), axis=1) / 2; m = (a + b + c) / 3; k = np.floor(m / cel).astype(int); _, inv = np.unique(k, axis=0, return_inverse=True); inv = inv.reshape(-1); w = np.bincount(inv, ar) + 1e-9; f = lambda v: np.stack([np.bincount(inv, ar * v[:, q]) for q in range(3)], 1) / w[:, None]; return np.concatenate([f(m), f(d['c'][i[:, 0]]) * forca], 1)
def noite(P, N, LZ, teto=14.0):
    out = np.zeros((len(P), 3))
    for k in range(0, len(P), 4000):
        d = LZ[None, :, :3] - P[k:k + 4000, None]; r2 = (d * d).sum(-1) + .12; w = np.clip(1 - r2 / teto ** 2, 0, 1) ** 2 / r2 * np.clip(.12 + .88 * (d * N[k:k + 4000][:, None]).sum(-1) / np.sqrt(r2), 0, 1); out[k:k + 4000] = w @ LZ[:, 3:6]
    return out
for p in P: # de noite: lâmpadas, neons e vitrines do próprio prédio, mais o poste da calçada
    c = p['c']; Z = [pontos(p['cheio'][k], e, f) for k, e, f in (('lampada', .8, 2.2), ('neon', 1.3, 2.6)) if k in p['cheio']]; v = p['cheio']['vidro']; fr = (v['n'][:, 0] > .5) & (v['p'][:, 2] < 5)
    if c['tipo'] != 'casa' and fr.any(): vi = v['p'][fr][::4] + np.array([.3, 0, .9]); Z.append(np.concatenate([vi, np.tile([1.7, 1.05, .5], (len(vi), 1))], 1))
    Z.append(np.array([[6, c['y1'] / 2, 8, 5, 3.4, 1.9]])); Z = np.concatenate(Z)
    for m in ('cheio', 'longe'):
        for k, d in p[m].items(): d['g'] = np.zeros_like(d['p']) if k in ('neon', 'lampada') else noite(d['p'], d['n'], Z)
print('noite', round(time.time() - t0), 's', flush=True)
B = []; off = [0]
def poe(a): a = np.ascontiguousarray(a); q = off[0]; b = a.tobytes(); b += b'\0' * (-len(b) % 4); B.append(b); off[0] += len(b); return q
def grava(d):
    p = np.stack([d['p'][:, 0], d['p'][:, 2], -d['p'][:, 1]], 1); n = np.stack([d['n'][:, 0], d['n'][:, 2], -d['n'][:, 1], d['n'][:, 0] * 0], 1); n8 = np.clip(np.round(n * 127), -127, 127).astype(np.int8); m0 = p.min(0); ex = float(max((p - m0).max(), 1e-3)); q = np.concatenate([np.round((p - m0) / ex * 65535), p[:, :1] * 0], 1).astype(np.uint16)
    c = np.clip(np.round(np.sqrt(np.clip(d['c'], 0, 1)) * 255), 0, 255).astype(np.uint8); l = np.clip(np.round(d['l'] / 1.5 * 255), 0, 255).astype(np.uint8); um = np.zeros((len(p), 1), np.uint8); g8 = np.clip(np.round(np.sqrt(np.clip(d['g'], 0, 4) / 4) * 255), 0, 255).astype(np.uint8)
    return dict(n=len(p), i=len(d['i']), m=[round(float(v), 4) for v in m0], e=round(ex, 5), p=poe(q), no=poe(n8), u=poe(d['u'].astype(np.float32)), c=poe(np.concatenate([c, um], 1)), l=poe(np.concatenate([l, um], 1)), g=poe(np.concatenate([g8, um], 1)), ix=poe(d['i'].astype(np.uint16 if len(p) < 65536 else np.uint32)), b=2 if len(p) < 65536 else 4)
j = dict(lotes=[dict(nome=p['c']['nome'], tipo=p['c']['tipo'], w=p['c']['y1'], topo=p['G']['vista']['topo'], cheio=[dict(mat=k, **grava(d)) for k, d in p['cheio'].items()], longe=[dict(mat=k, **grava(d)) for k, d in p['longe'].items()], K=[[round(float(v), 3) for v in k] for k in p['G']['K']], L=p['G']['L']) for p in P])
h = json.dumps(j, separators=(',', ':'), ensure_ascii=False, default=float).encode(); h += b' ' * (-len(h) % 4); open(saida, 'wb').write(struct.pack('<I', len(h)) + h + b''.join(B)); print('pronto', round(time.time() - t0), 's', round(os.path.getsize(saida) / 1e6, 1), 'MB')
