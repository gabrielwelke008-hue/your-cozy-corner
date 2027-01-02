# Assa e grava os objetos da rua (pecas2.py) num arquivo só deles. uso: python -I rua.py <saida> [amostras] [peças,...]
import sys, os, json, struct, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from pecas2 import novas; from arvores2 import plantar
t0 = time.time(); saida = sys.argv[1]; SPP = int(sys.argv[2]) if len(sys.argv) > 2 else 48; Q = novas({}); plantar(Q); P = {k: m.fecha() for k, m in Q.items()}
import bpy
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.cycles.samples = SPP; S.cycles.max_bounces = 2; S.cycles.diffuse_bounces = 2; S.cycles.use_denoising = False; S.cycles.use_adaptive_sampling = False
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1)
mt = bpy.data.materials.new('m'); mt.use_nodes = True; n = mt.node_tree.nodes; b = n['Principled BSDF']; a = n.new('ShaderNodeVertexColor'); a.layer_name = 'cor'; b.inputs['Roughness'].default_value = 1; b.inputs['Specular IOR Level'].default_value = 0; mt.node_tree.links.new(a.outputs['Color'], b.inputs['Base Color'])
def obj(nome, d):
    me = bpy.data.meshes.new(nome); nv, nt = len(d['p']), len(d['i']) // 3; me.vertices.add(nv); me.vertices.foreach_set('co', d['p'].astype(np.float32).ravel()); me.loops.add(nt * 3); me.loops.foreach_set('vertex_index', d['i'].astype(np.int32)); me.polygons.add(nt); me.polygons.foreach_set('loop_start', np.arange(0, nt * 3, 3, dtype=np.int32)); me.update()
    for k in ('cor', 'luz'): c = me.color_attributes.new(k, 'FLOAT_COLOR', 'POINT'); c.data.foreach_set('color', np.concatenate([d['c'], np.ones((nv, 1))], 1).astype(np.float32).ravel())
    me.normals_split_custom_set_from_vertices(d['n'].tolist()); me.color_attributes.active_color_index = 1; me.materials.append(mt); o = bpy.data.objects.new(nome, me); S.collection.objects.link(o); return o
me = bpy.data.meshes.new('chao'); me.from_pydata([(-400, -400, -.001), (400, -400, -.001), (400, 400, -.001), (-400, 400, -.001)], [], [(0, 1, 2, 3)]); c = me.color_attributes.new('cor', 'FLOAT_COLOR', 'POINT'); c.data.foreach_set('color', [.3, .28, .25, 1] * 4); me.materials.append(mt); S.collection.objects.link(bpy.data.objects.new('chao', me)); T = []
for q, (k, p) in enumerate(P.items()):
    for m, d in p.items():
        if m in ('copa', 'copaL') and hasattr(Q[k], 'luz'): d['l'] = np.repeat(Q[k].luz[m][:, None], 3, 1); continue
        if m == 'copa': h = d['p'][:, 2] / d['p'][:, 2].max(); d['l'] = np.repeat((.50 + .42 * h)[:, None], 3, 1); continue # folhas recortadas: luz pela altura
        o = obj(k + m, d); o.location = ((q % 6) * 40 - 100, (q // 6) * 40 - 100, 0); T.append((o, d))
for o in S.objects: o.select_set(o.name != 'chao')
bpy.context.view_layer.objects.active = T[0][0]; bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, target='VERTEX_COLORS')
for o, d in T:
    a = np.empty(len(d['p']) * 4, np.float32); o.data.color_attributes['luz'].data.foreach_get('color', a); d['l'] = np.clip(a.reshape(-1, 4)[:, :3], 0, 1.5)
    if 'palma' in o.name: z = d['p'][:, 2] / d['p'][:, 2].max(); d['l'] = (.14 + d['l'] * .86) * (.45 + .55 * np.clip(d['n'][:, 2:3] * .5 + .62, 0, 1)) # a copa faz sombra nela mesma
    elif 'folhagem' in o.name: d['l'] = .42 + d['l'] * .58
    if o.name.startswith('arvore') and 'galho' in o.name: f = Q[o.name.split('galho')[0]].ve; z = d['p'] + d['n'] * .1; c, iv = np.unique(np.round(z / .5).astype(int), axis=0, return_inverse=True); s = np.array([.16 + .84 * f(q * .5) for q in c]); d['l'] = d['l'] * s[iv.reshape(-1)][:, None]
B = []; off = [0]
def poe(a): a = np.ascontiguousarray(a); q = off[0]; b = a.tobytes(); b += b'\0' * (-len(b) % 4); B.append(b); off[0] += len(b); return q
def grava(d): # o mesmo formato do monta.py
    p = np.stack([d['p'][:, 0], d['p'][:, 2], -d['p'][:, 1]], 1); n = np.stack([d['n'][:, 0], d['n'][:, 2], -d['n'][:, 1], d['n'][:, 0] * 0], 1); n8 = np.clip(np.round(n * 127), -127, 127).astype(np.int8); m0 = p.min(0); ex = float(max((p - m0).max(), 1e-3)); q = np.concatenate([np.round((p - m0) / ex * 65535), p[:, :1] * 0], 1).astype(np.uint16); um = np.zeros((len(p), 1), np.uint8)
    c = np.clip(np.round(np.sqrt(np.clip(d['c'], 0, 1)) * 255), 0, 255).astype(np.uint8); l = np.clip(np.round(d['l'] / 1.5 * 255), 0, 255).astype(np.uint8); z = np.zeros((len(p), 4), np.uint8)
    return dict(n=len(p), i=len(d['i']), m=[round(float(v), 4) for v in m0], e=round(ex, 5), p=poe(q), no=poe(n8), u=poe(d['u'].astype(np.float32)), c=poe(np.concatenate([c, um], 1)), l=poe(np.concatenate([l, um], 1)), g=poe(z), ix=poe(d['i'].astype(np.uint16 if len(p) < 65536 else np.uint32)), b=2 if len(p) < 65536 else 4)
j = dict(pecas={n: [dict(mat=k, **grava(d)) for k, d in p.items()] for n, p in P.items()}); h = json.dumps(j, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4); open(saida, 'wb').write(struct.pack('<I', len(h)) + h + b''.join(B)); print('pronto', round(time.time() - t0), 's', round(os.path.getsize(saida) / 1e6, 1), 'MB')
