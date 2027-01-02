"""Lê um GLB inteiro com numpy: pedaços já no lugar certo do mundo, com normal, uv, material e nome. Usado por carro_glb.py e moto_glb.py."""
import json, struct, io
import numpy as np
from PIL import Image
TIPO = {5120: 'i1', 5121: 'u1', 5122: '<i2', 5123: '<u2', 5125: '<u4', 5126: '<f4'}; NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
class Glb:
    def __init__(s, arq):
        b = open(arq, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; s.J = json.loads(b[20:20 + n]); s.B = b[20 + n + 8:]; s.img = {}; s.mundo = {}
        def anda(i, M):
            q = s.J['nodes'][i]
            if 'matrix' in q: L = np.array(q['matrix'], float).reshape(4, 4).T
            else:
                x, y, z, w = q.get('rotation', [0, 0, 0, 1]); R = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]]); L = np.eye(4); L[:3, :3] = R * np.array(q.get('scale', [1, 1, 1])); L[:3, 3] = q.get('translation', [0, 0, 0])
            s.mundo[i] = M @ L
            for c in q.get('children', []): s.pai[c] = i; anda(c, s.mundo[i])
        s.pai = {}; [anda(i, np.eye(4)) for i in s.J['scenes'][s.J.get('scene', 0)]['nodes']]
    def ac(s, i):
        a = s.J['accessors'][i]; t = np.dtype(TIPO[a['componentType']]); k = NC[a['type']]; n = a['count']
        if 'bufferView' not in a: return np.zeros((n, k))
        v = s.J['bufferViews'][a['bufferView']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); st = v.get('byteStride', 0) or t.itemsize * k
        r = np.ndarray((n, k), t, s.B, o, (st, t.itemsize)).copy()
        if a.get('normalized'): r = r.astype(float) / np.iinfo(t).max
        return r
    def nomes(s, i):
        l = []
        while i is not None: l.append(s.J['nodes'][i].get('name', '')); i = s.pai.get(i)
        return '/'.join(reversed(l))
    def imagem(s, t):                                         # (índice da imagem, RGBA 0..1)
        k = s.J['textures'][t]; k = k.get('source', k.get('extensions', {}).get('EXT_texture_webp', {}).get('source'))
        if k not in s.img: v = s.J['bufferViews'][s.J['images'][k]['bufferView']]; o = v.get('byteOffset', 0); im = Image.open(io.BytesIO(s.B[o:o + v['byteLength']])).convert('RGBA'); im.thumbnail((2048, 2048)); s.img[k] = np.asarray(im)
        return k, s.img[k]
    def mat(s, i):
        m = s.J['materials'][i] if i is not None else {}; p = m.get('pbrMetallicRoughness', {}); e = m.get('extensions', {}); t = p.get('baseColorTexture'); x = (t or {}).get('extensions', {}).get('KHR_texture_transform')
        return dict(nome=m.get('name', ''), cor=p.get('baseColorFactor', [1, 1, 1, 1]), tex=t and t['index'], tx=x, asp=p.get('roughnessFactor', 1), met=p.get('metallicFactor', 1), orm=(p.get('metallicRoughnessTexture') or {}).get('index'), alfa=m.get('alphaMode', 'OPAQUE'), trans=e.get('KHR_materials_transmission', {}).get('transmissionFactor', 0), emi=m.get('emissiveFactor', [0, 0, 0]), emit=(m.get('emissiveTexture') or {}).get('index'), spec=p.get('x'))
    def pecas(s):                                             # (nome do caminho, material, P (t,3,3), N, U)
        for i, q in enumerate(s.J['nodes']):
            if 'mesh' not in q or i not in s.mundo: continue
            M = s.mundo[i]
            for pr in s.J['meshes'][q['mesh']]['primitives']:
                if pr.get('mode', 4) != 4: continue
                a = pr['attributes']; P = s.ac(a['POSITION']).astype(float); N = s.ac(a['NORMAL']).astype(float) if 'NORMAL' in a else np.zeros_like(P); m = s.mat(pr.get('material')); u = 'TEXCOORD_%d' % 0; U = s.ac(a[u]).astype(float) if u in a else np.zeros((len(P), 2))
                I = s.ac(pr['indices']).ravel().astype(int) if 'indices' in pr else np.arange(len(P)); I = I[:len(I) // 3 * 3].reshape(-1, 3)
                if 'skin' in q and 'JOINTS_0' in a:
                    sk = s.J['skins'][q['skin']]; IB = s.ac(sk['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1); JM = np.array([s.mundo[j] @ b for j, b in zip(sk['joints'], IB)]); j, w = s.ac(a['JOINTS_0']).astype(int), s.ac(a['WEIGHTS_0']).astype(float); K = (JM[j] * w[:, :, None, None]).sum(1); P = (K[:, :3, :3] @ P[:, :, None])[..., 0] + K[:, :3, 3]; N = (K[:, :3, :3] @ N[:, :, None])[..., 0]
                else:
                    P = P @ M[:3, :3].T + M[:3, 3]; N = N @ np.linalg.inv(M[:3, :3])
                    if np.linalg.det(M[:3, :3]) < 0: I = I[:, ::-1]
                if m['tx']: o, sc, ro = m['tx'].get('offset', [0, 0]), m['tx'].get('scale', [1, 1]), m['tx'].get('rotation', 0); c, si = np.cos(ro), np.sin(ro); U = U * sc; U = np.stack([U[:, 0] * c + U[:, 1] * si, -U[:, 0] * si + U[:, 1] * c], 1) + o
                N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-12; yield s.nomes(i), m, P[I], N[I], U[I]
if __name__ == '__main__':
    import sys
    from collections import defaultdict
    for arq in sys.argv[1:]:
        g = Glb(arq); D = defaultdict(list); print('=====', arq.split('/')[-1])
        for o, m, P, N, U in g.pecas(): D[m['nome']].append((o, m, P))
        for k, l in D.items():
            m = l[0][1]; V = np.concatenate([p.reshape(-1, 3) for _, _, p in l]); c = ''
            if m['tex'] is not None: I = g.imagem(m['tex'])[1]; c = 'T%d %dx%d %s' % (m['tex'], I.shape[1], I.shape[0], (I.reshape(-1, 4).mean(0) / 255).round(2).tolist())
            print(k[-44:], '|', len(V) // 3, '| cor', [round(float(x), 3) for x in m['cor']], c, '| r %.2f m %.2f' % (m['asp'], m['met']), 'ORM' if m['orm'] is not None else '', m['alfa'] if m['alfa'] != 'OPAQUE' else '', 'tr%.1f' % m['trans'] if m['trans'] else '', 'E' if max(m['emi']) > 0 else '', '|', V.min(0).round(2).tolist(), V.max(0).round(2).tolist(), '|', len(l), l[0][0].split('/')[-2][-30:] if '/' in l[0][0] else '')
