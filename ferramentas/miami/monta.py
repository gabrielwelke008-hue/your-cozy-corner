# Monta a cena, calcula a luz que chega a cada ponto (céu inteiro branco + luz que rebate) no Blender e grava o arquivo do jogo.
# uso: python -I monta.py <saida> [amostras]
import sys, os, json, struct, time, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from collections import defaultdict
from formas import Malha, giro
from hoteis import hotel
from quadra import H
from terreno import terreno, alt, MAR, Y0, Y1
from pecas import pecas
t0 = time.time(); saida = sys.argv[1]; SPP = int(sys.argv[2]) if len(sys.argv) > 2 else 64
G = dict(M=Malha(), L=[], K=[], I=defaultdict(list), hoteis=[], vagas=[], luzes=[])
for c in H: hotel(G, c)
terreno(G); cena = G['M'].fecha(); P = {k: m.fecha() for k, m in pecas().items()}
print('montado', round(time.time() - t0), 's', sum(len(v['i']) // 3 for v in cena.values()), 'triângulos;', sum(len(v) for v in G['I'].values()), 'objetos', flush=True)
if SPP:
    import bpy
    bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.cycles.samples = SPP; S.cycles.max_bounces = 3; S.cycles.diffuse_bounces = 3; S.cycles.use_denoising = False; S.cycles.use_adaptive_sampling = False
    w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1); mats = {}
    TOM = dict(asfalto=.1, grama=.14, areia=.62, pavers=.45, placas=.75)
    def mat(k):
        if k not in mats:
            m = mats[k] = bpy.data.materials.new(k); m.use_nodes = True; n = m.node_tree.nodes; b = n['Principled BSDF']; a = n.new('ShaderNodeVertexColor'); a.layer_name = 'cor'; b.inputs['Roughness'].default_value = 1; b.inputs['Specular IOR Level'].default_value = 0
            if k == 'vidro': b.inputs['Base Color'].default_value = (.05, .06, .07, 1)
            else:
                x = n.new('ShaderNodeVectorMath'); x.operation = 'SCALE'; x.inputs['Scale'].default_value = TOM.get(k, .85); m.node_tree.links.new(a.outputs['Color'], x.inputs[0]); m.node_tree.links.new(x.outputs[0], b.inputs['Base Color'])
        return mats[k]
    def obj(nome, d, k, liga=True):
        me = bpy.data.meshes.new(nome); nv, nt = len(d['p']), len(d['i']) // 3; me.vertices.add(nv); me.vertices.foreach_set('co', d['p'].ravel()); me.loops.add(nt * 3); me.loops.foreach_set('vertex_index', d['i'].astype(np.int32)); me.polygons.add(nt); me.polygons.foreach_set('loop_start', np.arange(0, nt * 3, 3, dtype=np.int32)); me.update()
        for n in ('cor', 'luz'): a = me.color_attributes.new(n, 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.concatenate([d['c'], np.ones((nv, 1), np.float32)], 1).ravel())
        me.normals_split_custom_set_from_vertices(d['n'].tolist()); me.color_attributes.active_color_index = 1; me.materials.append(mat(k)); o = bpy.data.objects.new(nome, me); liga and S.collection.objects.link(o); return o
    def limpa(d): # pontos de parede escondidos atrás do telhado saem pretos e mancham a parede: pegam a luz de quem está perto, à vista
        l = d['l']; n = d['n']; p = d['p']; s = l.mean(1); par = np.abs(n[:, 2]) < .3; k = np.floor(p / [6, 6, 400]).astype(int); k = np.concatenate([k, np.round(n[:, :2]).astype(int)], 1); _, inv = np.unique(k, axis=0, return_inverse=True); inv = inv.reshape(-1); bom = par & (s > .3); w = np.bincount(inv, bom) + 1e-9; m = np.stack([np.bincount(inv, l[:, q] * bom) for q in range(3)], 1) / w[:, None]; ruim = par & (s < .2) & (w[inv] > 1); l[ruim] = m[inv][ruim] * .92
    def assa(L):
        for o in S.objects: o.select_set(False)
        for o in L: o.select_set(True)
        bpy.context.view_layer.objects.active = L[0]; bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, target='VERTEX_COLORS')
    def le(o, d):
        a = np.empty(len(d['p']) * 4, np.float32); o.data.color_attributes['luz'].data.foreach_get('color', a); d['l'] = np.clip(a.reshape(-1, 4)[:, :3], 0, 1.5)
    OB = {k: obj('c_' + k, d, k) for k, d in cena.items()}; PO = {n: {k: obj(n + k, d, k, False) for k, d in p.items()} for n, p in P.items()}
    for n, l in G['I'].items(): # objetos fazem sombra na cena (o capim miúdo fica de fora)
        if n.startswith('tufo'): continue
        for (x, y, z, a, e) in l:
            for o in PO[n].values(): q = bpy.data.objects.new('i', o.data); q.location = (x, y, z); q.rotation_euler = (0, 0, a); q.scale = (e,) * 3; S.collection.objects.link(q)
    print('cena no blender', round(time.time() - t0), flush=True); assa(list(OB.values())); [le(o, cena[k]) for k, o in OB.items()]; limpa(cena['reboco']); print('luz da cena', round(time.time() - t0), flush=True)
    for o in list(S.collection.objects): S.collection.objects.unlink(o)
    me = bpy.data.meshes.new('chao'); me.from_pydata([(-400, -400, -.001), (400, -400, -.001), (400, 400, -.001), (-400, 400, -.001)], [], [(0, 1, 2, 3)]); ca = me.color_attributes.new('cor', 'FLOAT_COLOR', 'POINT'); ca.data.foreach_set('color', [.3, .28, .25, 1] * 4); me.materials.append(mat('pedra'))
    S.cycles.samples = SPP; g = bpy.data.objects.new('chao', me); S.collection.objects.link(g); todos = []; 
    for q, (n, p) in enumerate(PO.items()): # cada objeto longe dos outros
        for k, o in p.items(): S.collection.objects.link(o); o.location = ((q % 6) * 40 - 120, (q // 6) * 40 - 120, 0); todos.append((o, P[n][k]))
    assa([o for o, _ in todos]); [le(o, d) for o, d in todos]; print('luz dos objetos', round(time.time() - t0), flush=True)
else:
    for d in list(cena.values()) + [d for p in P.values() for d in p.values()]: d['l'] = np.ones_like(d['p'])
# --- luz da noite: lâmpadas, neons e vitrines pintam o que está perto (sem sombra, com a cor de cada um)
def pontos(d, cel, forca):
    i = d['i'].reshape(-1, 3); a, b, c = (d['p'][i[:, k]] for k in range(3)); ar = np.linalg.norm(np.cross(b - a, c - a), axis=1) / 2; m = (a + b + c) / 3; n = d['n'][i[:, 0]]; k = np.floor(m / cel).astype(int); _, inv = np.unique(k, axis=0, return_inverse=True); inv = inv.reshape(-1); w = np.bincount(inv, ar) + 1e-9; f = lambda v: np.stack([np.bincount(inv, ar * v[:, q]) for q in range(3)], 1) / w[:, None]
    return np.concatenate([f(m), f(d['c'][i[:, 0]]) * forca, f(n)], 1)
Lz = [pontos(cena['lampada'], .8, 2.2), pontos(cena['neon'], 1.3, 2.6)]
v = cena['vidro']; q = v['p'][:, 2] < 4.2; fr = (v['n'][:, 0] > .5) & q & (v['p'][:, 0] < 0) # térreo aceso
vi = v['p'][fr][::4] + np.array([.3, 0, .9]); Lz.append(np.concatenate([vi, np.tile([1.0 * 1.7, .62 * 1.7, .3 * 1.7], (len(vi), 1)), np.zeros((len(vi), 3))], 1))
Lz.append(np.array([[x, y, z, *((9, 6.2, 3.4) if t else (4.2, 2.7, 1.35)), 0, 0, 0] for x, y, z, t in G['luzes']], float)); LZ = np.concatenate(Lz); print('luzes', len(LZ), flush=True)
def noite(P, N=None, teto=14.0):
    out = np.zeros((len(P), 3)); cel = np.floor(P[:, :2] / 8).astype(int); _, inv = np.unique(cel, axis=0, return_inverse=True); inv = inv.reshape(-1); o = np.argsort(inv); cor = np.split(o, np.flatnonzero(np.diff(inv[o])) + 1)
    for idx in cor:
        p = P[idx]; c = p.mean(0); L = LZ[np.hypot(LZ[:, 0] - c[0], LZ[:, 1] - c[1]) < teto + 6]
        for a in range(0, len(L), 64):
            l = L[a:a + 64]; d = l[None, :, :3] - p[:, None]; r2 = (d * d).sum(-1) + .12; w = np.clip(1 - r2 / teto ** 2, 0, 1) ** 2 / r2
            if N is not None: w = w * np.clip(.12 + .88 * (d * N[idx][:, None]).sum(-1) / np.sqrt(r2), 0, 1)
            out[idx] += w @ l[:, 3:6]
    return out
for k, d in cena.items(): d['g'] = noite(d['p'], d['n']) if k not in ('neon', 'lampada', 'farolv', 'farola', 'farolg') else np.zeros_like(d['p'])
for p in P.values():
    for d in p.values(): d['g'] = np.zeros_like(d['p'])
# cada objeto sabe quanto céu e quanta lâmpada existe onde ele está
ch = np.concatenate([np.concatenate([cena[k]['p'], cena[k]['l']], 1) for k in ('asfalto', 'placas', 'grama', 'pavers', 'areia', 'granilite', 'concreto')]); gr = defaultdict(list)
for k, c in enumerate(map(tuple, np.floor(ch[:, :2] / 2).astype(int))): gr[c].append(k)
for n, l in G['I'].items():
    A = np.array(l, float); g = noite(A[:, :3] + [0, 0, .5], None); novo = []
    for a, gg in zip(A, g):
        c = np.floor(a[:2] / 2).astype(int); v = [k for dx in (-1, 0, 1) for dy in (-1, 0, 1) for k in gr.get((c[0] + dx, c[1] + dy), ())]; q = ch[v] if v else np.ones((1, 6)); w = 1 / (.05 + ((q[:, :3] - a[:3]) ** 2).sum(1)); ceu = (q[:, 3:].mean(1) * w).sum() / w.sum(); novo.append([*a, min(1, .25 + ceu * .85), *np.minimum(gg, 4)])
    G['I'][n] = novo
print('luz da noite', round(time.time() - t0), flush=True)
# --- arquivo: cabeçalho em JSON e os números em seguida. Eixos do jogo: x = x, y = altura, z = -y
B = []; off = [0]
def poe(a): a = np.ascontiguousarray(a); q = off[0]; b = a.tobytes(); b += b'\0' * (-len(b) % 4); B.append(b); off[0] += len(b); return q
def grava(d):
    p = np.stack([d['p'][:, 0], d['p'][:, 2], -d['p'][:, 1]], 1); n = np.stack([d['n'][:, 0], d['n'][:, 2], -d['n'][:, 1], d['n'][:, 0] * 0], 1); n8 = np.clip(np.round(n * 127), -127, 127).astype(np.int8); m0 = p.min(0); ex = float(max((p - m0).max(), 1e-3)); q = np.concatenate([np.round((p - m0) / ex * 65535), p[:, :1] * 0], 1).astype(np.uint16)
    c = np.clip(np.round(np.sqrt(np.clip(d['c'], 0, 1)) * 255), 0, 255).astype(np.uint8); l = np.clip(np.round(d['l'] / 1.5 * 255), 0, 255).astype(np.uint8); um = np.zeros((len(p), 1), np.uint8); g8 = np.clip(np.round(np.sqrt(np.clip(d['g'], 0, 4) / 4) * 255), 0, 255).astype(np.uint8)
    return dict(n=len(p), i=len(d['i']), m=[round(float(v), 4) for v in m0], e=round(ex, 5), p=poe(q), no=poe(n8), u=poe(d['u'].astype(np.float32)), c=poe(np.concatenate([c, um], 1)), l=poe(np.concatenate([l, um], 1)), g=poe(np.concatenate([g8, um], 1)), ix=poe(d['i'].astype(np.uint16 if len(p) < 65536 else np.uint32)), b=2 if len(p) < 65536 else 4)
def parte(d, tam=52): # pedaços ao longo da rua, para a câmera descartar o que não aparece
    i = d['i'].reshape(-1, 3); k = np.floor(d['p'][i].mean(1)[:, 1] / tam).astype(int)
    for v in np.unique(k): t = i[k == v]; u, inv = np.unique(t, return_inverse=True); yield {**{a: d[a][u] for a in 'pnuclg'}, 'i': inv.reshape(-1).astype(np.uint32)}
j = dict(cena=[dict(mat=k, **grava(q)) for k, d in cena.items() for q in parte(d)], pecas={n: [dict(mat=k, **grava(d)) for k, d in p.items()] for n, p in P.items()}, inst={k: [[round(v, 3) for v in a] for a in l] for k, l in G['I'].items()}, letras=G['L'], caixas=[[round(float(v), 3) for v in k] for k in G['K']], vagas=G['vagas'], luzes=G['luzes'], hoteis=G['hoteis'], mar=MAR, y0=Y0, y1=Y1)
xs = np.arange(-66, 262.1, 1.0); ys = np.arange(Y0, Y1 + .1, 1.0); X, Y = np.meshgrid(xs, ys); j['alt'] = dict(x0=-66, y0=Y0, nx=len(xs), ny=len(ys), p=poe(np.round(alt(X, Y) * 1000).astype(np.int16)))
h = json.dumps(j, separators=(',', ':'), ensure_ascii=False, default=float).encode(); h += b' ' * (-len(h) % 4); open(saida, 'wb').write(struct.pack('<I', len(h)) + h + b''.join(B)); print('pronto', round(time.time() - t0), 's', round(os.path.getsize(saida) / 1e6, 1), 'MB')
