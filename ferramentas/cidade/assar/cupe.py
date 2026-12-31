"""Prepara o hatch cupê turbo (modelo que o usuário trouxe; fica fora do repositório) para cupe.js.
uso: python -I cupe.py <modelo.glb> <saida.bin> <pasta tex de saída>     (só numpy e PIL)
Coordenadas do jogo: +x esquerda, +y cima, +z frente. Porta, volante e rodas saem pelos ossos e nomes do próprio modelo.
Cor, aspereza e metal de cada peça vão para uma paleta: o carro inteiro usa poucos materiais. Sem emblemas, nomes nem motor."""
import sys, json, struct, os, re, io
import numpy as np
from PIL import Image
from collections import defaultdict
glb, sai, ptex = sys.argv[1:4]; os.makedirs(ptex, exist_ok=True)
b = open(glb, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20 + n]); B = b[28 + n:]
D, OUT, PAL = np.array([0, .205, -.045]), defaultdict(list), {}
def acc(i):
    a = J['accessors'][i]; v = J['bufferViews'][a['bufferView']]; t = {5126: '<f4', 5125: '<u4', 5123: '<u2', 5121: 'u1'}[a['componentType']]; c = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]
    r = np.frombuffer(B, t, a['count'] * c, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, c); return r / float(np.iinfo(r.dtype).max) if a.get('normalized') else r
imgs = {}
def textura(t):
    i = J['textures'][t['index']]['source']
    if i not in imgs: v = J['bufferViews'][J['images'][i]['bufferView']]; o = v.get('byteOffset', 0); imgs[i] = np.asarray(Image.open(io.BytesIO(B[o:o + v['byteLength']])).convert('RGBA')) / 255.
    return imgs[i]
def amostra(t, A, T):                                        # média da textura no meio e nos cantos do triângulo
    I = textura(t); U = acc(A['TEXCOORD_%d' % t.get('extensions', {}).get('KHR_texture_transform', {}).get('texCoord', t.get('texCoord', 0))]).astype(float); x = t.get('extensions', {}).get('KHR_texture_transform', {})
    if x: U = U * x.get('scale', [1, 1]) + x.get('offset', [0, 0])
    h, w = I.shape[:2]
    if h * w <= 64: p = np.clip(U[T].mean(1) * [w, h] - .5, 0, [w - 1, h - 1]); a = np.minimum(p.astype(int), [w - 1, h - 1]); c = np.minimum(a + 1, [w - 1, h - 1]); f = p - a; f = f[:, :, None]; return (I[a[:, 1], a[:, 0]] * (1 - f[:, 0]) + I[a[:, 1], c[:, 0]] * f[:, 0]) * (1 - f[:, 1]) + (I[c[:, 1], a[:, 0]] * (1 - f[:, 0]) + I[c[:, 1], c[:, 0]] * f[:, 0]) * f[:, 1]          # rampa de poucos pontos: interpola
    p = U[T]; p = np.concatenate([p, p.mean(1, keepdims=True)], 1); return I[np.floor((p[..., 1] % 1) * h).astype(int) % h, np.floor((p[..., 0] % 1) * w).astype(int) % w].mean(1)
lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4); srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.clip(c, 0, 1) ** (1 / 2.4) - .055)
pai = {c: i for i, o in enumerate(J['nodes']) for c in o.get('children', [])}
def acima(i):
    while i is not None: yield J['nodes'][i].get('name', ''); i = pai.get(i)
jt = [' '.join(acima(j)) for j in J['skins'][0]['joints']]; jPorta = np.array(['boneDoorLF' in s or 'boneMirrorL' in s for s in jt]); jVol = np.array(['root_boneSteeringWheel' in s for s in jt])
def mundo(i):
    M = np.eye(4)
    while i is not None:
        o = J['nodes'][i]; m = np.eye(4)
        if 'matrix' in o: m = np.array(o['matrix'], float).reshape(4, 4).T
        else:
            x, y, z, w = o.get('rotation', [0, 0, 0, 1]); m[:3, :3] = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]]) * o.get('scale', [1, 1, 1]); m[:3, 3] = o.get('translation', [0, 0, 0])
        M = m @ M; i = pai.get(i)
    return M
FORA_O = re.compile(r'^(engine|engineBay|hoodLiner|trunkbay|trunkliner|controlArm|glass.*[iI]nt$|Icosphere|.*bulbs$)', re.I)
FORA_M = re.compile(r'badge|turbo|symbols|embossed_alpha|doortags|screw|stitch|gaugeneedle|defrost|alphacutout|glm_ch2|plastic_ch1_custom')
VIS = {}
def classe(ob, m, tr):
    if m in ('carpaint', 'paint_staticcolor') and not ob.startswith('doorcard'): return 'tinta'
    if m == 'carpaint_secondary': return 'tinta'
    if ob.startswith('headlight') and m.startswith('emitter'): return 'farolT'
    if ob.startswith('taillight') and m.startswith('emitter'): return 'lantT'
    if m in ('glass_windshield', 'glass_window', 'gls_limotint', 'gls_rearglass_updated'): return 'vidro'
    if re.match(r'glass(lhl|rhl)', ob) or ob.startswith('headlight') and tr: return 'lente'
    if ob in ('glassctl', 'glassltl', 'glassrtl', 'glassCHMSL') or ob.startswith('taillight') and tr: return 'vidroR'
    if ob == 'gaugeCluster' and m == 'glass': return None
    if ob in ('bumperF', 'bumperR') and m == 'glass': return 'lente' if ob == 'bumperF' else 'vidroR'
    if m == 'nav_screen' or m == 'digitalscreen': print(m, P0.min(0).round(3), P0.max(0).round(3)); return 'verniz'
    if ob.startswith('tyre'): return 'pneu'
    return 'plast'
def cor(c, r, m): k = tuple(int(round(x * 63)) * 4 for x in c) + (int(round(max(r, .05) * 31)) * 8, int(m > .5) * 255); return PAL.setdefault(k, len(PAL))
def bota(g, k, P, N, T, q):
    if len(T): i = T.ravel(); OUT[g, k].append((P[i], N[i], np.repeat(np.stack([q % 64 + .5, q // 64 + .5], 1) / [64, 32], 3, 0)))
for no, o in enumerate(J['nodes']):
    if 'mesh' not in o: continue
    m = re.search(r'\[(.*)\]', o['name']); m = m.group(1) if m else ''; ob = re.split(r'_a_|_0\d\d_|_\d+_\[', o['name'])[0]
    if FORA_O.match(ob) or FORA_M.search(m): continue
    if re.match(r'(rim|tyre)_[LR]R|HYU_(rotor|caliper)[LR]R', ob): continue                     # rodas de trás são as mesmas
    for p in J['meshes'][o['mesh']]['primitives']:
        A = p['attributes']; T = acc(p['indices']).ravel().reshape(-1, 3).astype(int); P = acc(A['POSITION']).astype(float); N = acc(A['NORMAL']).astype(float); G = J['materials'][p['material']]; q = G.get('pbrMetallicRoughness', {}); e = G.get('extensions', {})
        if 'skin' not in o: M = mundo(no); P = P @ M[:3, :3].T + M[:3, 3]; N = N @ M[:3, :3].T; N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-9
        P = P + D; P0 = P; T = T[~((abs(P[T][..., 0].mean(1)) < .22) & (ob == 'bumperF') & (m == 'chrome'))] if ob == 'bumperF' else T; k = classe(ob, m, 'KHR_materials_transmission' in e)
        if not k or not len(T) or ob == 'trunk' and m == 'chrome' or ob == 'steeringWheel' and m == 'chrome_polishedsatin': continue          # escudo e nome da marca
        C = (acc(A['COLOR_0'])[:, :3][T].mean(1) if 'COLOR_0' in A else np.ones((len(T), 3))) * q.get('baseColorFactor', [1, 1, 1, 1])[:3]
        if 'baseColorTexture' in q: t = amostra(q['baseColorTexture'], A, T); C = C * lin(t[:, :3])
        if m == 'gaugeface_ch1': C = C * 0 + .004
        R = np.full(len(T), float(q.get('roughnessFactor', 1))); X = np.full(len(T), float(q.get('metallicFactor', 1)))
        if 'metallicRoughnessTexture' in q: t = amostra(q['metallicRoughnessTexture'], A, T); R *= t[:, 1]; X *= t[:, 2]
        VIS.setdefault((k, m), []).append((ob, srgb(C).mean(0).round(2).tolist(), round(R.mean(), 2), round(X.mean(), 2), len(T)))
        S = srgb(C); Q = np.zeros(len(T), int)
        if k in ('plast', 'farolT', 'lantT', 'pneu'): kk = np.concatenate([np.round(S * 63), np.round(R * 31)[:, None], (X > .5)[:, None]], 1); u, iv = np.unique(kk, axis=0, return_inverse=True); Q = np.array([cor(a[:3] / 63, a[3] / 31, a[4]) for a in u])[iv.ravel()]
        if re.match(r'(rim|tyre)_|HYU_', ob):
            s = 1 if P[:, 0].mean() > 0 else -1; g = 'pinca' if 'caliper' in ob else 'roda'; bota(g + ('D' if s < 0 else ''), k, P, N, T, Q); continue
        g = np.zeros(len(T), int)
        if 'skin' in o: w = acc(A['WEIGHTS_0']); j = acc(A['JOINTS_0'])[np.arange(len(w)), w.argmax(1)].astype(int)[T[:, 0]]; g[jPorta[j]] = 1; g[jVol[j]] = 2
        for i, nome in enumerate(('corpo', 'porta', 'volante')): bota(nome, k, P, N, T[g == i], Q[g == i])
if len(sys.argv) > 4: [print(k, v) for k, v in sorted(VIS.items())]
# rodas no próprio centro; volante sem a inclinação, para girar no eixo do jogo
for s in ('', 'D'):
    pn = np.concatenate([a[0] for a in OUT['roda' + s, 'pneu']]); c = (pn.min(0) + pn.max(0)) / 2; print('roda', c.round(3), (pn.max(0) - pn.min(0)).round(3)); c[0] = np.sign(c[0]) * .785
    for g, k in list(OUT):
        if g in ('roda' + s, 'pinca' + s): OUT[g, k] = [(P - c, N, U) for P, N, U in OUT[g, k]]
V = np.concatenate([a[0] for (g, k), l in OUT.items() if g == 'volante' for a in l]); lo, hi = V.min(0), V.max(0); c = (lo + hi) / 2; r = np.hypot(V[:, 0] - c[0], V[:, 1] - c[1]); aro = V[r > .15]; w, v = np.linalg.eigh(np.cov((aro - aro.mean(0)).T)); nm = v[:, 0] * np.sign(v[2, 0]); inc = np.arctan2(-nm[1], nm[2]); c = np.array([c[0], (aro[:, 1].min() + aro[:, 1].max()) / 2, aro[:, 2].mean()]); print('volante centro', c.round(3), 'inclinação', round(inc, 3), 'raio', r.max().round(3))
R = np.array([[1, 0, 0], [0, np.cos(inc), -np.sin(inc)], [0, np.sin(inc), np.cos(inc)]])
for g, k in list(OUT):
    if g == 'volante': OUT[g, k] = [((P - c) @ R, N @ R, U) for P, N, U in OUT[g, k]]
H, L, off, tot = {}, [], 0, 0
def soma(a):
    global off
    x = a.tobytes(); x += b'\0' * (-len(x) % 4); r = [off, a.size]; L.append(x); off += len(x); return r
for (g, k), l in OUT.items():
    P, N, U = (np.concatenate([a[i] for a in l]) for i in range(3)); _, i, q = np.unique(np.concatenate([np.round(P, 5), np.round(N, 2), np.round(U, 4)], 1), axis=0, return_index=True, return_inverse=True); q = q.ravel(); tot += len(q) // 3
    H.setdefault(g, {})[k] = {'i': soma(q.astype('<u4' if len(i) > 65535 else '<u2')), 'b': len(i) > 65535, 'p': soma(P[i].astype('<f4')), 'n': soma((np.clip(N[i], -1, 1) * 32767).astype('<i2')), 'u': soma(U[i].astype('<f4'))}; print(g, k, len(q) // 3, len(i), P.min(0).round(2), P.max(0).round(2))
h = json.dumps(H).encode(); h += b' ' * (-len(h) % 4); open(sai, 'wb').write(struct.pack('<I', len(h)) + h + b''.join(L)); print('triangulos', tot, 'bytes', os.path.getsize(sai), 'cores', len(PAL)); assert len(PAL) <= 2048
c, o = np.zeros((32, 64, 3), 'u1'), np.zeros((32, 64, 3), 'u1')
for k, i in PAL.items(): c[i // 64, i % 64] = k[:3]; o[i // 64, i % 64] = (255, k[3], k[4])
Image.fromarray(c).save(os.path.join(ptex, 'paleta.png')); Image.fromarray(o).save(os.path.join(ptex, 'paleta_orm.png'))
