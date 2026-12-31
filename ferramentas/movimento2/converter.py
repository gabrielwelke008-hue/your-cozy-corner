# Junta o boneco de teste e as animações do Mixamo em dois arquivos leves para a página de teste do movimento novo.
#   python converter.py pasta-dos-fbx saida      (precisa do pacote bpy, o Blender em Python)
# saida/boneco.glb   malha reduzida e esqueleto       saida/movimentos.bin   todas as animações
# Os arquivos do Mixamo podem ir dentro de um jogo, mas não podem ser redistribuídos soltos: não entram neste repositório.
import bpy, sys, os, json, glob, math, struct
import numpy as np
from mathutils import Matrix, Quaternion
arg = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
PASTA, SAIDA = arg[0], arg[1]; os.makedirs(SAIDA, exist_ok=True)
# nome no jogo: (arquivo, tipo). ciclo = repete e fica no lugar; arco = repete fazendo curva; parado = repete sem andar;
# vai = acontece uma vez e carrega o corpo junto; ar = acontece uma vez, saindo do chão
CLIPES = {
    'parado': ('Breathing_Idle', 'parado'), 'anda': ('Walking', 'ciclo'), 'anda2': ('Walking_2', 'ciclo'), 'corre': ('Running', 'ciclo'), 'dispara': ('Sprint', 'ciclo'),
    'pulo': ('Jump_1', 'ar'), 'caindo': ('Falling_Idle', 'caindo'), 'pousa': ('Falling_To_Landing', 'ar'), 'rola': ('Falling_To_Roll', 'vai'),
    'agacha_pose': ('Crouch_Idle', 'parado'), 'agacha_anda': ('Crouched_Walking', 'ciclo'), 'desliza': ('Running_Slide', 'vai'),
    'escala': ('Sprint_To_Wall_Climb', 'sobe'), 'escada': ('Ascending_Stairs', 'escada'), 'passa': ('Jumping', 'vai'),
    'soco_esq': ('Punching', 'vai'), 'soco_dir': ('Cross_Punch', 'vai'), 'chute': ('Strike_Foward_Jog', 'vai'), 'voadora': ('Drop_Kick', 'vai'), 'chute_alto': ('Mma_Kick', 'vai'), 'chute_giro': ('Roundhouse_Kick', 'vai'), 'chute_frente': ('Standing_Melee_Kick', 'vai'), 'guarda': ('Fighting_Idle', 'parado'), 'apanha': ('Standing_React_Large_From_Right', 'vai'), 'apanha_baixo': ('Kick_To_The_Groin', 'vai'), 'cai': ('Shoulder_Hit_And_Fall', 'vai'), 'derrubado': ('Knocked_Down', 'vai'), 'levanta': ('Getting_Up', 'vai'), 'senta': ('Sitting_Idle', 'parado'), 'bebado': ('Drunk_Walk', 'vai'), 'bebado_torto': ('Walking_1', 'vai'), 'bebado_curva': ('Drunk_Walking_Turn', 'curva'), 'inquieto': ('Offensive_Idle', 'parado'), 'triste': ('Sad_Idle_1', 'parado'), 'chuta_chao': ('Sad_Idle', 'parado'),
    'danca_salsa': ('Salsa_Dancing', 'vai'), 'danca_hiphop': ('Hip_Hop_Dancing', 'vai'), 'danca_balanco': ('Hip_Hop_Dancing_1', 'vai'), 'danca_ventre': ('Belly_Dance', 'vai'), 'danca_break': ('Breakdance_Freeze_Var_2', 'vai'),
    'gancho': ('Boxing', 'vai'), 'celular': ('Talking_Phone_Pacing', 'gira'), 'conversa': ('Talking_1', 'parado'), 'conversa_sentado': ('Talking', 'parado'), 'bebe': ('Sitting_Drinking', 'gira'), 'volta': ('Walk_In_Circle', 'gira'),
    'entra_carro': ('Entering_Car', 'gira'), 'sai_carro': ('Exiting_Car', 'gira'), 'dirige': ('Driving', 'parado'), 'buzina': ('Honking_Horn', 'parado'),
    'medo': ('Terrified', 'parado'), 'encosta': ('Taking_Cover', 'gira'), 'encosta_anda': ('Standing_Cover_To_Cover', 'gira'), 'mensagem': ('Texting_While_Standing', 'parado'), 'fuma': ('Smoking', 'parado'),
    'morre_andando': ('Walking_To_Dying', 'vai'), 'morre_ajoelha': ('Death_From_Right', 'vai'), 'morre_esq': ('Standing_Death_Left_02', 'vai'), 'morre_dir': ('Standing_Death_Right_01', 'vai'),
    'rifle_parado': ('Rifle_Idle', 'parado'), 'rifle_mira': ('Rifle_Aiming_Idle', 'parado'), 'rifle_corre': ('Rifle_Run', 'ciclo'), 'rifle_corre_mira': ('Rifle_Run_1', 'ciclo'),
    'rifle_freia': ('Rifle_Run_To_Stop', 'vai'), 'recarrega': ('Reloading', 'parado'), 'recarrega_corre': ('Reload', 'parado'), 'recarrega_agacha': ('Reload_1', 'parado'),
    'pega': ('Grabbing_Pistol', 'gira'), 'pistola_pulo': ('pistol_jump', 'ar'), 'pistola_ajoelha': ('pistol_stand_to_kneel', 'parado'), 'pistola_levanta': ('pistol_kneel_to_stand', 'parado'), 'pistola_joelho': ('pistol_kneeling_idle', 'parado'),
    'pistola_parado': ('pistol_idle', 'parado'), 'pistola_anda': ('pistol_walk', 'ciclo'), 'pistola_anda_tras': ('pistol_walk_backward', 'ciclo'),
    'pistola_corre': ('pistol_run', 'ciclo'), 'pistola_corre_a': ('pistol_run_arc', 'arco'), 'pistola_corre_b': ('pistol_run_arc_2', 'arco'), 'pistola_corre_tras': ('pistol_run_backward', 'ciclo'), 'pistola_corre_tras_a': ('pistol_run_backward_arc', 'arco'), 'pistola_corre_tras_b': ('pistol_run_backward_arc_2', 'arco'),
    'pistola_esq': ('pistol_strafe', 'ciclo'), 'pistola_dir': ('pistol_strafe_2', 'ciclo'), 'pistola_anda_a': ('pistol_walk_arc', 'arco'), 'pistola_anda_b': ('pistol_walk_arc_2', 'arco'), 'pistola_anda_tras_a': ('pistol_walk_backward_arc', 'arco'), 'pistola_anda_tras_b': ('pistol_walk_backward_arc_2', 'arco'),
}
CORTA = {'celular': 431}  # só o começo: tira do bolso, atende e anda falando
LEVES = ('danca', 'celular', 'conversa', 'bebe', 'volta', 'medo', 'mensagem', 'fuma')  # longas e calmas: guarda um quadro sim, outro não
YUP = Matrix(((1, 0, 0, 0), (0, 0, 1, 0), (0, -1, 0, 0), (0, 0, 0, 1)))
curto = lambda n: n.split(':')[-1]
def abre(f):
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.fbx(filepath=f); return next(o for o in bpy.data.objects if o.type == 'ARMATURE')
def acha(n): return next(f for f in glob.glob(PASTA + '/*.fbx') if os.path.basename(f)[9:-4] == n)

# --- boneco
a = abre(acha('X_Bot')); a.animation_data_clear()
for b in a.pose.bones: b.matrix_basis = Matrix()
ms = [o for o in bpy.data.objects if o.type == 'MESH']
for o in ms:
    bpy.context.view_layer.objects.active = o; o.data.shade_smooth(); d = o.modifiers.new('d', 'DECIMATE'); d.ratio = .34 if 'Joints' in o.name else .48
    while o.modifiers[0].name != 'd': bpy.ops.object.modifier_move_up(modifier='d')
    bpy.ops.object.modifier_apply(modifier='d'); bpy.ops.object.vertex_group_limit_total(limit=4); bpy.ops.object.vertex_group_normalize_all()
bpy.ops.object.select_all(action='SELECT'); bpy.context.view_layer.objects.active = a; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
for b in a.data.bones: b.name = curto(b.name)
OSSOS = [b.name for b in a.data.bones]; PAI = [OSSOS.index(b.parent.name) if b.parent else -1 for b in a.data.bones]
rest = [((YUP @ b.matrix_local) if not b.parent else b.parent.matrix_local.inverted() @ b.matrix_local) for b in a.data.bones]
DESL = np.array([m.translation[:] for m in rest])
for k, o in enumerate(ms): o.name = o.data.name = 'juntas' if 'Joints' in o.name else 'corpo'; o.data.materials.clear(); o.data.materials.append(bpy.data.materials.new(o.name))
bpy.ops.export_scene.gltf(filepath=SAIDA + '/boneco.glb', export_animations=False, export_skins=True, export_texcoords=False, export_influence_nb=4)
print('boneco tri', {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in ms}, 'ossos', len(OSSOS))

# --- animações
def rotm(q):  # (...,4) xyzw para matriz
    x, y, z, w = np.moveaxis(q, -1, 0); return np.stack([1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)], -1).reshape(q.shape[:-1] + (3, 3))
def mult(p, q):
    a1, b1, c1, d1 = np.moveaxis(p, -1, 0); a2, b2, c2, d2 = np.moveaxis(q, -1, 0); return np.stack([d1 * a2 + a1 * d2 + b1 * c2 - c1 * b2, d1 * b2 - a1 * c2 + b1 * d2 + c1 * a2, d1 * c2 + a1 * b2 - b1 * a2 + c1 * d2, d1 * d2 - a1 * a2 - b1 * b2 - c1 * c2], -1)
def lugares(Q, H):  # posição de cada osso no mundo
    F = len(H); P = np.zeros((F, len(OSSOS), 3)); R = np.zeros((F, len(OSSOS), 3, 3)); M = rotm(Q)
    for j, p in enumerate(PAI):
        if p < 0: P[:, j] = H; R[:, j] = M[:, j]
        else: P[:, j] = P[:, p] + np.einsum('fab,b->fa', R[:, p], DESL[j]); R[:, j] = R[:, p] @ M[:, j]
    return P
def suave(x, s):
    n = int(s * 3) + 1; k = np.exp(-.5 * (np.arange(-n, n + 1) / s) ** 2); k /= k.sum(); g = np.concatenate([2 * x[0] - x[n:0:-1], x, 2 * x[-1] - x[-2:-n - 2:-1]]) if len(x) > n + 1 else np.pad(x, n, 'edge'); return np.convolve(g, k, 'valid')
def giraY(v, g): c, s = np.cos(g), np.sin(g); return np.stack([v[..., 0] * c + v[..., 2] * s, v[..., 1], -v[..., 0] * s + v[..., 2] * c], -1)
J = {n: i for i, n in enumerate(OSSOS)}; PES = [J['LeftFoot'], J['LeftToeBase'], J['RightFoot'], J['RightToeBase']]
dados, info, ini = [], {}, 0
for nome, (arq, tipo) in CLIPES.items():
    a = abre(acha(arq)); S = bpy.context.scene; i, e = map(int, a.animation_data.action.frame_range); F = min(e - i + 1, CORTA.get(nome, 1e9))
    Q = np.zeros((F, len(OSSOS), 4)); H = np.zeros((F, 3)); pn = {curto(b.name): b for b in a.pose.bones}; pb = [pn[n] for n in OSSOS]; W = YUP @ a.matrix_world
    for f in range(F):
        S.frame_set(i + f)
        for j, b in enumerate(pb):
            m = b.parent.matrix.inverted() @ b.matrix if b.parent else W @ b.matrix; q = m.to_quaternion(); Q[f, j] = (q.x, q.y, q.z, q.w)
            if not b.parent: H[f] = m.translation
    P = lugares(Q, H); h = J['Hips']; t = np.arange(F); u = t / max(1, F - 1); raiz = np.zeros((F, 4)); c = {'tipo': tipo, 'arq': arq}  # raiz: x, y, z, giro
    lado = P[:, J['LeftUpLeg']] - P[:, J['RightUpLeg']]; frente = np.unwrap(np.arctan2(-lado[:, 2], lado[:, 0]))
    if tipo in ('ciclo', 'arco', 'escada', 'parado'): raiz[:, :3] = u[:, None] * (H[-1] - H[0]) * ([1, 1, 1] if tipo == 'escada' else [1, 0, 1])
    if tipo == 'arco':  # curva: o caminho gira por igual do começo ao fim
        g = frente[-1] - frente[0]; g = (g + math.pi) % (2 * math.pi) - math.pi; raiz[:, 3] = u * g; V = H[-1] - H[0]; alvo = np.zeros(2); passo = np.zeros((F, 3)); z = np.stack([np.sin(raiz[:, 3]), np.cos(raiz[:, 3])], -1); x = np.stack([z[:, 1], -z[:, 0]], -1)
        A = np.concatenate([x[:-1].sum(0)[:, None], z[:-1].sum(0)[:, None]], 1) / (F - 1); vx, vz = np.linalg.solve(A, V[[0, 2]]); c['vai'] = [vx, vz]; k = (x * vx + z * vz) / (F - 1); raiz[1:, 0] = np.cumsum(k[:-1, 0]); raiz[1:, 2] = np.cumsum(k[:-1, 1])
    if tipo in ('vai', 'sobe', 'gira', 'curva'):
        for q in (0, 2): s = suave(H[:, q], 3); raiz[:, q] = s - s[0]
        if tipo == 'curva': raiz[:, 3] = u * (frente[-1] - frente[0])  # vira por igual do começo ao fim
        if tipo == 'gira': s = suave(frente, 4); raiz[:, 3] = s - s[0]
    if tipo == 'sobe': k = P[-1, PES, 1].min() - P[0, PES, 1].min(); raiz[:, 1] = k * (lambda v: v * v * (3 - 2 * v))(np.clip((u - .2) / .8, 0, 1)); c['altura'] = k
    chao0 = min(P[0, PES, 1].min(), P[-1, PES, 1].min())
    if tipo == 'ar':
        s = P[:, PES, 1].min(1) - chao0; fora = np.where(s > .055)[0]; a0, a1 = (max(0, int(fora[0]) - 1), min(F - 1, int(fora[-1]) + 1)) if nome != 'pousa' else (0, int(fora[fora < 15][-1]) + 1)
        k = np.clip((t - a0) / (a1 - a0), 0, 1); ar = np.where((t > a0) & (t < a1), np.maximum(0, H[:, 1] - (H[a0, 1] * (1 - k) + H[a1, 1] * k)), 0); c['ar'] = [a0, a1]; raiz[:, 1] = ar if nome != 'pousa' else np.where(t < a1, H[:, 1] - H[a1, 1], 0); c['salto'] = float(raiz[:, 1].max())
    if tipo == 'caindo': raiz[:, 1] = H[:, 1] - .92 - chao0
    # tira a raiz do corpo
    H2 = H - raiz[:, :3]
    if tipo in ('arco', 'gira'):  # o corpo gira em volta de onde ele está
        H2 = np.stack([H[:, 0] - raiz[:, 0], H[:, 1] - raiz[:, 1], H[:, 2] - raiz[:, 2]], -1); gr = -raiz[:, 3] - (math.atan2(*c['vai']) if tipo == 'arco' and 'tras' not in nome else math.atan2(-c['vai'][0], -c['vai'][1]) if tipo == 'arco' else 0); H2 = giraY(H2, gr); gq = np.stack([0 * u, np.sin(gr / 2), 0 * u, np.cos(gr / 2)], -1); Q[:, h] = mult(gq, Q[:, h])  # o passo sai reto para a frente (ou para trás)
    if tipo == 'curva': gr = -raiz[:, 3]; H2 = giraY(H2 * [1, 0, 1], gr) + H2 * [0, 1, 0]; Q[:, h] = mult(np.stack([0 * u, np.sin(gr / 2), 0 * u, np.cos(gr / 2)], -1), Q[:, h])
    if tipo in ('ciclo', 'arco', 'escada'): H2[:, [0, 2]] -= H2[:-1, [0, 2]].mean(0)
    else: H2[:, [0, 2]] -= H2[:, [0, 2]].mean(0) if tipo == 'parado' and nome not in ('inquieto', 'triste', 'chuta_chao') else H2[0, [0, 2]]
    P2 = lugares(Q, H2)
    if tipo in ('ciclo', 'arco', 'escada'):  # emenda perfeita e medidas do passo
        n = F - 1; w = np.clip(1 - (n - t) / 5, 0, 1); dH = H2[0] - H2[-1]; H2 = H2 + w[:, None] * dH
        for j in range(len(OSSOS)): q0 = Q[0, j] * np.sign(np.dot(Q[0, j], Q[-1, j]) or 1); Q[:, j] += w[:, None] * (q0 - Q[-1, j]) * (1 if np.dot(q0, Q[-1, j]) > 0 else 0)
        Q /= np.linalg.norm(Q, axis=-1, keepdims=True); P2 = lugares(Q, H2)
        rumo = np.array([1., 0, 0] if nome == 'pistola_esq' else [-1., 0, 0] if nome == 'pistola_dir' else [0, 0, -1.] if 'tras' in nome else [0, 0, 1.]); c['fase'] = float(np.argmax(P2[:-1, J['LeftFoot']] @ rumo) / n); vs = []  # fase: quando o pé esquerdo chega à frente
        for b in (J['LeftToeBase'], J['RightToeBase']):
            y = P2[:-1, b, 1]; v = (np.roll(P2[:-1, b], -1, 0) - np.roll(P2[:-1, b], 1, 0)) * 15; ok = (y < y.min() + .015) & (np.abs(v[:, 1]) < .5); vs += list(-v[ok][:, [0, 2]])
        c['pe'] = [float(x) for x in np.median(np.array(vs), 0)] if vs else None; d = raiz[-1, :3] * 30 / n; c['anda'] = [float(d[0]), float(d[1]), float(d[2])]
    piso = float(P2[:, PES, 1].min()) if tipo not in ('ar', 'sobe', 'caindo') else float(min(P2[0, PES, 1].min(), P2[-1, PES, 1].min())) if tipo != 'caindo' else 0; H2[:, 1] -= piso - PISO if 'PISO' in globals() else 0
    if nome == 'parado': PISO = piso
    for f in range(1, F): Q[f] *= np.where((Q[f] * Q[f - 1]).sum(-1, keepdims=True) < 0, -1, 1)
    if nome.startswith(LEVES) and nome != 'bebado': k = slice(0, F - (F + 1) % 2, 2); Q, H2, raiz = Q[k], H2[k], raiz[k]; F = len(H2); c['fps'] = 15
    c.update(i=ini, f=F, raiz=[[round(float(x), 4) for x in r] for r in raiz] if tipo in ('vai', 'sobe', 'gira', 'curva', 'ar', 'escada') else None); info[nome] = c; ini += F; dados.append((Q, H2))
    print(f"{nome:20} {F:4} q  pé {np.round(c['pe'], 2) if c.get('pe') else '-':} anda {np.round(c['anda'], 2) if c.get('anda') else '-'} vai {np.round(c.get('vai', []), 2)} fase {c.get('fase', 0):.2f} raiz {np.round(raiz[-1], 2)} ar {c.get('ar')} {c.get('salto', c.get('altura', ''))} piso {piso:.3f}")
# estas só vieram para um lado: o outro é a mesma vista no espelho
ES = [J[n.replace('Left', '#').replace('Right', 'Left').replace('#', 'Right')] for n in OSSOS]
for de, para in (('encosta_anda', 'encosta_anda_d'), ('encosta', 'encosta_e')):
    Q, H2 = dados[list(info).index(de)]; c = dict(info[de]); c.update(i=ini, raiz=[[-x, y, z, -g] for x, y, z, g in c['raiz']]); info[para] = c; ini += c['f']; dados.append((Q[:, ES] * [1, -1, -1, 1], H2 * [-1, 1, 1]))
Q = np.concatenate([d[0] for d in dados]); H = np.concatenate([d[1] for d in dados])
cab = json.dumps({'fps': 30, 'quadros': ini, 'ossos': OSSOS, 'piso': PISO, 'clipes': info}).encode(); cab += b' ' * (-len(cab) % 4)
open(SAIDA + '/movimentos.bin', 'wb').write(struct.pack('<I', len(cab)) + cab + np.round(Q * 32767).astype('<i2').tobytes() + np.round(H * 8000).astype('<i2').tobytes())
json.dump([[round(x, 4) for x in (*m.translation, *(lambda q: (q.x, q.y, q.z, q.w))(m.to_quaternion()))] for m in rest], open(SAIDA + '/rest.json', 'w'))
print('quadros', ini, 'KB', os.path.getsize(SAIDA + '/movimentos.bin') // 1024, 'boneco KB', os.path.getsize(SAIDA + '/boneco.glb') // 1024)
