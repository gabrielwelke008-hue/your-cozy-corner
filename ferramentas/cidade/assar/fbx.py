"""Prepara carros em FBX que o usuário trouxe (os arquivos ficam fora do repositório) para trazidos.js.
uso: <python com bpy, numpy e PIL> -I fbx.py <integra|nsx|nsxgt|viatura> <modelo.fbx> <pasta dados de saída>
Sai dados/<nome>.bin e dados/<nome>/atlas.webp, atlas_orm.webp e grade.webp: o carro inteiro usa um atlas só.
Coordenadas do jogo: +x esquerda, +y cima, +z frente. Porta e volante são separados por região; só saem as rodas da esquerda (o jogo espelha). Sem marcas, nomes nem adesivos."""
import bpy, sys, re, os, json, struct
import numpy as np
from PIL import Image
from collections import defaultdict
nome, arq, dados = sys.argv[1:4]; bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.fbx(filepath=arq); os.makedirs(os.path.join(dados, nome), exist_ok=True)
lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4); srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.clip(c, 0, 1) ** (1 / 2.4) - .055)
# regra: (objeto, material) -> None (fora) ou [classe, cor (None = textura), aspereza, metal]
def r_integra(o, m):
    if re.search(r'additive|badging|numberplate|brake_logo|lod0[1-9]', o): return None
    if m == 'paint_shader_opaque': return ['tinta', 1, .3, .5]
    if m.startswith('plastic_dull'): return ['plast', .012, .62, 0]
    if m.startswith('plastic_gloss'): return ['plast', .010, .3, 0]
    if m.startswith('chrome'): return ['plast', .62, .14, 1]
    if m.startswith('glass_headlight'): return ['lente', 0, 0, 0]
    if m.startswith('glass_taillight'): return ['vidroR', 0, 0, 0]
    if m.startswith('glass_window_tint'): return ['vidro', 0, 0, 0]
    if m.startswith('glass_window_black'): return ['plast', .004, .1, 0]
    if m == 'headlight_type_a_opaque': return ['farolT', None, .2, .4]
    if m == 'taillight_type_a_opaque': return ['lantT', None, .22, .2]
    if m.startswith('grill'): return ['grade', None, .45, .2]
    if m == 'wheel_rim_tint': return ['plast', .11, .32, .9]
    if m == 'wheel_rim_notint': return ['plast', .02, .4, .5]
    if m == 'wheel_tire_opaque': return ['plast', .009, .93, 0]
    if 'caliper' in m: return ['plast', (.42, .008, .006), .35, .1]
    if m in ('exhaust_opaque', 'brake_rotor_opaque'): return ['plast', None, .34, .9]
    if m == 'carbon_opaque': return ['plast', .008, .18, 0]
    return ['plast', None, .62 if m == 'interior_opaque' else .7, 0]
def r_nsx(o, m):
    if re.search(r'Badge|ManufacturerPlate|Kit4_Window|WindowInside', o) or re.search(r'badge', m, re.I): return None
    if 'Paint' in m: return ['tinta', 1, .3, .5]
    if m == 'RED_GLASS' or m == 'red_glass': return ['vidroR', 0, 0, 0]
    if m in ('glass_light', 'WHITE_GLASS', 'ORANGE_GLASS'): return ['lente', 0, 0, 0]
    if m == 'BLACK_GLASS': return ['plast', .004, .08, 0]
    if m == 'GLASS' or 'Window' in m: return ['vidro', 0, 0, 0]
    if 'Carbon' in m or 'Textured' in m: return ['plast', .010, .2, 0]
    if 'Base' in m: return ['plast', .006, .7, 0]
    if 'Grille' in m: return ['grade', None, .5, .3]
    if 'Light' in m: return ['farolT', None, .2, .5]
    if 'Coloured' in m: return ['plast', None, .42, .25]
    if 'Engine' in m: return ['plast', None, .5, .4]
    if 'Calliper' in m or m == 'phong4': return ['plast', (.42, .008, .006), .35, .1]
    if m.startswith('Rim'): return ['plast', {'Rim_C2': .02, 'Rim_C_1': .16}.get(m, .05), .26, .95]
    if 'Wheel' in m: return ['plast', None, .3, .85]
    return ['plast', None, .55, 0]
def r_viatura(o, m):
    if re.search(r'^(Collider|POL_LIGHTS_HAND$|boot_SUB[12]|gauges_(?!main_lit)|lights_dtr|dtr_|misc_c_light|reversinglight|tahook|speedo)', o) or re.search(r'internal_glass|glass_int|hellcat|srt_|doortags|redeye|defrost|symbols|key_hole|int_red', m, re.I): return None
    k = lambda x: re.match(x, m, re.I)
    if k('car_paint$'): return ['tinta', None, .3, .4]
    if k('emergrx') and o.startswith('bonnet'): return ['giro', None, .3, 0]
    if k('ext_glass$'): return ['vidro', 0, 0, 0]
    if k('red_80'): return ['vidroR', 0, 0, 0]
    if k('glass|black_30'): return ['lente', 0, 0, 0]
    if k('light$'): return ['farolT', None, .2, .4]
    if k('light1|tailred'): return ['lantT', None, .25, .1]
    if k('headlight_ref|par$'): return ['farolT', None, .22, .4]
    if k('indi$|t$'): return ['plast', None, .3, .2]
    if k('ext_grille'): return ['grade', None, .5, .3]
    if 'gauges' in m: return ['plast', None, .5, 0]
    if k('wheel_chrome|chrome|ext_chrome|material.001'): return ['plast', .62, .14, 1]
    if k('int_chrome|intext_chrome'): return ['plast', .30, .3, 1]
    if k('mirror'): return ['plast', .5, .04, 1]
    if k('wheel_ding'): return ['plast', .018, .34, .6]
    if k('dueler'): return ['plast', .009, .93, 0]
    if k('brake'): return ['plast', .33, .32, .9]
    if k('ext_red'): return ['plast', (.4, .01, .01), .3, 0]
    if k('int_leather_perf|int_moket|int_leather'): return ['plast', .013, .55, 0]
    if k('int_plastic_leather_wht'): return ['plast', .03, .55, 0]
    if k('int_fabric'): return ['plast', .11, .95, 0]
    if k('stitch'): return ['plast', .2, .7, 0]
    if k('car_paint2|ext_black'): return ['plast', .004, .08, 0]
    if k('ext_plastic|ext_rubber|skin'): return ['plast', .009, .42, 0]
    if k('vehiclel'): return ['plast', .2, .25, .6]
    if k('navig|tech|dod_'): return ['plast', .004, .12, 0]
    return ['plast', .010 if k('int') else .005, .65, 0]
# porta: contorno do vão visto de lado, em [z, y]; em cima, o vidro. dizima: quanto sobra dos triângulos de cada peça
RX_RODA = r'wheel|rotor|caliper|구성|Mesh\d?$|polySurface'; NSX = dict(regra=r_nsx, porta=[(.821, .735), (.867, .56), (.856, .32), (.84, .172), (.632, .152), (-.072, .176), (-.312, .235), (-.456, .448), (-.544, .704), (-.504, .83)], alto=[.70, -.43], vol=[(.17, .5, .26), (.56, .84, .47)], placa=[None, (.36, -2.17)], nome='NSX')
C = {'integra': dict(regra=r_integra, porta=[(.784, .955), (.90, .72), (.90, .576), (.856, .268), (-.224, .280), (-.205, .576), (-.224, .80), (-.262, .965)], alto=[.68, -.29], vol=[(.17, .66, .30), (.57, 1.09, .82)], placa=[(.36, 2.30), (.565, -2.345)], escala=1, dizima=[]),
     'nsx': dict(NSX, escala=1, dizima=[('Engine', .35), ('Interior', .62)]), 'nsxgt': dict(NSX, escala=100, dizima=[('Engine', .16), ('Interior', .55), (r'(^|:)Mesh\d?$', .11), ('Kit6_Coloured', .6)]),
     'viatura': dict(regra=r_viatura, porta=[(0, 0)] * 3, alto=[0, 0], vol=[(9, 9, 9), (9, 9, 9)], placa=[None, None], lado=600, fio=.035, escala=1.795, rodas=r'^(WHEEL|RIM|DISK|CALIPER|wheel_lf)', portaN=r'^(door_lf(?!\.003)|window_lf)', volanteN=r'^steeringwheel', dizima=[('^bonnet.00[456]', .3), ('^PART_1[78]', .3), ('^chassis_SUB', .55), ('^WHEEL_PART', .4), ('^RIM', .6), ('^exhaust', .3), ('^wipers', .3), ('^door_[lr]', .8)])}[nome]
imgs = {}
def textura(mat):
    if mat not in imgs:
        b = next((n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None); i = b.inputs['Base Color']; I = None
        if i.is_linked and i.links[0].from_node.type == 'TEX_IMAGE':
            p = bpy.path.abspath(i.links[0].from_node.image.filepath); q = p if os.path.exists(p) else os.path.join(os.path.dirname(arq), os.path.basename(p.replace('\\', '/'))); r = os.path.join(sys.argv[4] if len(sys.argv) > 4 else '', os.path.splitext(os.path.basename(q))[0] + '.png'); q = q if os.path.exists(q) else r; I = np.asarray(Image.open(q).convert('RGBA')) / 255.; I = (q, I)
        imgs[mat] = I
    return imgs[mat]
def dentro(P, z, y): k = np.zeros(len(z), bool); n = len(P); [k.__ixor__(((P[i][1] > y) != (P[i - 1][1] > y)) & (z < (P[i - 1][0] - P[i][0]) * (y - P[i][1]) / (P[i - 1][1] - P[i][1] + 1e-12) + P[i][0])) for i in range(n)]; return k
def ilhas(w, n):
    p = np.arange(n)
    while True:
        a = p[w].min(1); q = p.copy(); [np.minimum.at(q, w[:, j], a) for j in range(3)]; q = q[q]
        if (q == p).all(): return p[w[:, 0]]
        p = q
tris = []                                                     # por peça: P (t,3,3), N, U, material, objeto
for ob in [o for o in bpy.data.objects if o.type == 'MESH' and len(o.data.polygons) and o.name not in ('Collider', 'POL_LIGHTS_HAND')]:
    for rx, f in C['dizima']:
        if re.search(rx, ob.name): d = ob.modifiers.new('d', 'DECIMATE'); d.ratio = f; break
    me = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); me.calc_loop_triangles(); n = len(me.loop_triangles); g = lambda o, k, c, t: (lambda a: (o.foreach_get(k, a), a)[1])(np.empty(len(o) * c, t))
    v = g(me.vertices, 'co', 3, 'f').reshape(-1, 3); M = np.array(ob.matrix_world); v = (v @ M[:3, :3].T + M[:3, 3]) * C['escala']; T = g(me.loop_triangles, 'vertices', 3, 'i').reshape(-1, 3); L = g(me.loop_triangles, 'loops', 3, 'i').reshape(-1, 3); mi = g(me.loop_triangles, 'material_index', 1, 'i'); cn = g(me.corner_normals, 'vector', 3, 'f').reshape(-1, 3) @ np.linalg.inv(M[:3, :3]); cn /= np.linalg.norm(cn, axis=1, keepdims=True) + 1e-12
    e = np.array([1, 1, -1]); v, cn = v[:, [0, 2, 1]] * e, cn[:, [0, 2, 1]] * e; uv = g(me.uv_layers[0].data, 'uv', 2, 'f').reshape(-1, 2) if me.uv_layers else np.zeros((len(me.loops), 2), 'f'); T, L = (a if np.linalg.det(M[:3, :3]) > 0 else a[:, ::-1] for a in (T, L))
    _, w = np.unique(np.round(v, 4), axis=0, return_inverse=True); w = w.ravel()[T]; tris.append((ob.name, [s.material for s in ob.material_slots], v[T], cn[L], uv[L] * [1, -1] + [0, 1], mi, ilhas(w, w.max() + 1)))
base = min(t[2][..., 1].min() for t in tris); [t[2].__setitem__((..., 1), t[2][..., 1] - base) for t in tris]
RODA = re.compile(C.get('rodas', RX_RODA)); usa = {}; saida = defaultdict(list); PAL = {}
def pal(c, r, m): c = np.clip(srgb(np.array(c, float)) * 48, 0, 48).round().astype(int); return PAL.setdefault((*c, int(round(r * 20)), int(round(m * 10))), len(PAL))
for o, ms, P, N, U, mi, isl in tris:
    ce = P.mean(1)
    for s, mt in enumerate(ms):
        q = mi == s; r = mt and q.any() and C['regra'](o, mt.name)
        if not r: continue
        k, cor, asp, met = r; p, nn, u, c, il = P[q], N[q], U[q], ce[q], isl[q]; roda = bool(RODA.search(o)) and 'arch' not in o; grupo = np.zeros(len(p), int)   # 0 corpo 1 porta 2 volante 3 roda 4 rodaT 5 pinca 6 pincaT -1 fora
        if roda: grupo[:] = np.where(c[:, 0] < 0, -1, np.where(c[:, 2] > 0, 3, 4)) + (2 if re.search(r'caliper|CALIPER|#(37|38|39|40)$|polySurface5', o) else 0) * (c[:, 0] >= 0)
        elif 'portaN' in C: grupo[:] = 1 if re.search(C['portaN'], o) else 2 if re.search(C['volanteN'], o) else 0
        else:
            z, y, x = c[:, 2], c[:, 1], c[:, 0]; po = dentro(C['porta'], z, y); a0, a1 = C['alto']; topo = max(b for _, b in C['porta']); ja = (y > .70 + (.2 if nome == 'integra' else 0)) & (z < a0) & (z > a1) & (y < 1.4)
            for i in np.unique(il):
                w = il == i; b0, b1 = p[w].min((0, 1)), p[w].max((0, 1)); lo, hi = C['vol']
                if (b0 > lo).all() and (b1 < hi).all() and k != 'vidro': grupo[w] = 2; continue
                esp = b0[0] > .7 and b0[2] > .35 and b1[2] < .97 and b0[1] > .66 and b1[1] < 1.2                               # retrovisor
                inteiro = b0[0] > .5 and b1[0] > .72 and b0[2] > min(z for z, _ in C['porta']) - .03 and b1[2] < .93 and b0[1] > .14 and not ('Belt' in o or 'Base' in o)
                if esp or inteiro and (b1[1] < topo + .1 or k == 'vidro' or 'Interior' in o or 'interior' in o): grupo[w] = 1
                elif k == 'vidro': grupo[w & ja & (x > .5)] = 1
                elif k == 'tinta' or 'plasticdull_body' in o and b1[1] < .5: grupo[w & po & (x > .62)] = 1
        if k == 'vidro': f = c[:, 2] > 1.45; k2 = np.where(f, 'lente', np.where((c[:, 2] < -1.75) & (nome != 'viatura'), 'vidroR', 'vidro'))
        elif k == 'farolT': k2 = np.where(c[:, 2] > 1.2, 'farolT', np.where(c[:, 2] < -1.4, 'lantT', 'plast'))
        elif k == 'giro': k2 = np.where(c[:, 0] > 0, 'giroE', 'giroD')
        else: k2 = np.full(len(p), k, object)
        t = textura(mt) if cor is None else None
        for g in range(7):
            for kk in np.unique(k2[grupo == g].astype(str)):
                w = (grupo == g) & (k2 == kk); saida[g, kk].append([p[w], nn[w], u[w], t, cor, asp, met])
# atlas: cada textura inteira num canto; as cores lisas viram uma paleta embaixo
T = 2048; usadas = {}
for (g, k), l in saida.items():
    for a in l:
        if a[3] is None or k in ('grade', 'tinta'): continue
        c = a[2] - np.floor(a[2].mean(1, keepdims=True)); fora = (c.min((1, 2)) < -.02) | (c.max((1, 2)) > 1.02); I = a[3][1]; h, w = I.shape[:2]; liso = ((c.max(1) - c.min(1)) * [w, h]).max(1) < 2.5
        a[2] = c; a.append(fora | liso)
        if not a[-1].all(): usadas.setdefault(a[3][0], I)
x = y = alt = 0; lugar = {}; A = np.zeros((T, T, 3)); O = np.zeros((T, T, 3)); O[..., 0] = 1; O[..., 1] = .5
for q, I in sorted(usadas.items(), key=lambda a: -a[1].shape[0]):
    im = Image.fromarray((I[..., :3] * (I[..., 3:] if 'Interior' not in q else 1) * 255 if False else I[..., :3] * 255).astype('u1')); im.thumbnail((C.get('lado', 900),) * 2); w, h = im.size
    if x + w + 8 > T: x, y, alt = 0, y + alt + 8, 0
    assert y + h < T - 40, 'atlas cheio'; A[y:y + h, x:x + w] = np.asarray(im) / 255.; lugar[q] = (x, y, w, h); x += w + 8; alt = max(alt, h)
OUT = defaultdict(list); NG = ['corpo', 'porta', 'volante', 'roda', 'rodaT', 'pinca', 'pincaT']; grade = None
for (g, k), l in saida.items():
    for a in l:
        p, nn, u, t, cor, asp, met = a[:7]
        if k == 'grade': grade = grade or t; UV = u
        elif k == 'tinta' and cor is None: UV = u
        elif k in ('tinta', 'vidro', 'vidroR', 'lente'): UV = u * 0
        else:
            UV = np.zeros_like(u); cel = lambda i: np.array([(i % 256 * 8 + 4) / T, (T - 40 + i // 256 * 8 + 4) / T])
            if t is None: UV[:] = cel(pal(np.ones(3) * cor, asp, met))
            else:
                I = t[1]; h, w = I.shape[:2]; li = a[7]; m = u.mean(1) % 1; s = lin(I[np.minimum((m[:, 1] * h).astype(int), h - 1), np.minimum((m[:, 0] * w).astype(int), w - 1)][:, :3])
                if '구성' in nome or g in (3, 4): r = np.hypot(p[..., 1] - .33, p[..., 2] - np.round(p[..., 2].mean(), 1)); 
                for i in np.where(li)[0]: UV[i] = cel(pal(s[i], asp, met))
                if (~li).any(): X, Y, W_, H_ = lugar[t[0]]; UV[~li] = (np.clip(u[~li], 0, 1) * [W_ - 1, H_ - 1] + [X + .5, Y + .5]) / T; O[Y:Y + H_, X:X + W_, 1:] = asp, met
        OUT[NG[g], k].append([p, nn, UV])
# rodas no próprio centro; o pneu perde o letreiro (vira borracha lisa)
info = {}; borracha = cel(pal(np.ones(3) * .009, .93, 0))
for g in ('roda', 'rodaT'):
    V = np.concatenate([a[0].reshape(-1, 3) for (q, k), l in OUT.items() if q == g for a in l]); lo, hi = V.min(0), V.max(0); c = (lo + hi) / 2; R = (hi[1] - lo[1]) / 2; bit = (lo[0] + hi[0]) / 2; c[0] = bit; info[g] = [round(float(v), 4) for v in (c[2], c[1], R, bit, hi[0] - lo[0])]
    for (q, k), l in OUT.items():
        if q in (g, 'pinca' + g[4:]):
            for a in l:
                a[0] = a[0] - c; r = np.hypot(a[0][..., 1], a[0][..., 2])
                if q == g and k == 'plast' and nome != 'integra': f = (r.mean(1) > R * .84) & (np.ptp(r, 1) < R); s = np.zeros(len(f), bool); s[:] = f; a[2][s] = borracha
V = np.concatenate([a[0].reshape(-1, 3) for (q, k), l in OUT.items() if q == 'volante' for a in l]); lo, hi = V.min(0), V.max(0); c = (lo + hi) / 2; r = np.hypot(V[:, 0] - c[0], V[:, 1] - c[1]); aro = V[r > .8 * r.max()]; w, v = np.linalg.eigh(np.cov((aro - aro.mean(0)).T)); nm = v[:, 0] * np.sign(v[2, 0]); inc = float(np.arctan2(-nm[1], nm[2])); c = (aro.min(0) + aro.max(0)) / 2
R = np.array([[1, 0, 0], [0, np.cos(inc), -np.sin(inc)], [0, np.sin(inc), np.cos(inc)]]); info['volante'] = [round(float(x), 3) for x in (*c, inc, r.max())]
for (q, k), l in OUT.items():
    if q == 'volante':
        for a in l: a[0], a[1] = (a[0] - c) @ R, a[1] @ R
dz = .335 - c[2]; info['dz'] = round(float(dz), 3); info['placa'] = [q and [q[0], q[1] + dz] for q in C['placa']]
for (q, k), l in OUT.items():
    if q in ('corpo', 'porta'):
        for a in l: a[0] = a[0] + [0, 0, dz]
H, L, off, tot = {}, [], 0, 0
def soma(a):
    global off
    x = a.tobytes(); x += b'\0' * (-len(x) % 4); r = [off, a.size]; L.append(x); off += len(x); return r
for (g, k), l in sorted(OUT.items()):
    P, N, U = (np.concatenate([a[i] for a in l]).reshape(-1, 3 if i < 2 else 2) for i in range(3)); _, i, q = np.unique(np.concatenate([np.round(P, 5), np.round(N, 2), np.round(U, 4)], 1), axis=0, return_index=True, return_inverse=True); q = q.ravel(); tot += len(q) // 3
    H.setdefault(g, {})[k] = {'i': soma(q.astype('<u4' if len(i) > 65535 else '<u2')), 'b': len(i) > 65535, 'p': soma(P[i].astype('<f4')), 'n': soma((np.clip(N[i], -1, 1) * 32767).astype('<i2')), 'u': soma(U[i].astype('<f4'))}; print(g, k, len(q) // 3, len(i), P.min(0).round(2), P.max(0).round(2))
h = json.dumps(H).encode(); h += b' ' * (-len(h) % 4); open(os.path.join(dados, nome + '.bin'), 'wb').write(struct.pack('<I', len(h)) + h + b''.join(L)); assert len(PAL) <= 1024, len(PAL)
for (cr, cg, cb, a, m), i in PAL.items(): X, Y = i % 256 * 8, T - 40 + i // 256 * 8; A[Y:Y + 8, X:X + 8] = np.array([cr, cg, cb]) / 48; O[Y:Y + 8, X:X + 8, 1:] = a / 20, m / 10
D = os.path.join(dados, nome); Image.fromarray((A * 255).astype('u1')).save(os.path.join(D, 'atlas.webp'), quality=90); Image.fromarray((O * 255).astype('u1')).save(os.path.join(D, 'atlas_orm.webp'), quality=92)
if grade: G = grade[1].copy(); G[..., 3] = G[..., 3] if G[..., 3].min() < .5 else (G[..., :3].max(-1) > C.get('fio', .08)); G[..., :3] = .16; im = Image.fromarray((G * 255).astype('u1')); im.resize((256, 256 * im.size[1] // im.size[0])).save(os.path.join(D, 'grade.webp'), quality=90)
print('INFO', nome, json.dumps(info), 'triangulos', tot, 'MB', off / 1e6, 'cores', len(PAL), 'texturas', len(lugar))
if nome == 'viatura':                                         # a lataria tem desenho: fica numa imagem só dela, em português e com um brasão inventado
    from PIL import ImageDraw, ImageFont
    I = Image.open(os.path.join(sys.argv[4], 'CAR_PAINT_BaseColor.png')).convert('RGB').resize((2700, 2700), Image.LANCZOS); d = ImageDraw.Draw(I); fonte = sys.argv[5]
    def poe(x0, y0, x1, y1, txt, vira=False, fundo=(255, 255, 255)):  # medidas em 900 avos
        w, h = int((x1 - x0) * 3), int((y1 - y0) * 3); q = Image.new('RGB', (w, h), fundo); f = ImageFont.truetype(fonte, 200); b = f.getbbox(txt); m = Image.new('L', (b[2] - b[0], b[3] - b[1])); ImageDraw.Draw(m).text((-b[0], -b[1]), txt, 255, font=f); m = m.resize((w - 12, h - 8), Image.LANCZOS); q.paste((12, 14, 18), (6, 4), m); I.paste(q.rotate(180) if vira else q, (int(x0 * 3), int(y0 * 3)))
    poe(372, 791, 606, 840, 'POLÍCIA'); poe(370, 239, 602, 287, 'POLÍCIA', True); poe(696, 43, 789, 66, 'POLÍCIA'); poe(757, 764, 811, 787, '190'); poe(762, 291, 815, 313, '190', True)
    for x, y, r, s in ((787, 802, 15, 1), (787, 277, 15, -1), (283, 780, 12, 0), (283, 300, 12, 0)):
        d.rectangle([(x - r - 1) * 3, (y - r - 1) * 3, (x + r + 1) * 3, (y + r + 1) * 3], fill=(255, 255, 255) if s else (0, 0, 0))
        if s: d.ellipse([(x - r) * 3, (y - r) * 3, (x + r) * 3, (y + r) * 3], fill=(18, 40, 92)); d.polygon([(x * 3 + s * np.sin(i * np.pi / 5) * r * 3 * (.8 if i % 2 == 0 else .34), y * 3 - s * np.cos(i * np.pi / 5) * r * 3 * (.8 if i % 2 == 0 else .34)) for i in range(10)], fill=(226, 186, 72))
    B = np.asarray(I).astype(float); I = Image.fromarray(np.clip(10 + B * .9, 0, 255).astype('u1')); I.resize((2048, 2048), Image.LANCZOS).save(os.path.join(D, 'pintura.webp'), quality=90)
