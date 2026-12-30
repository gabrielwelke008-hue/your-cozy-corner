#!/usr/bin/env python3
"""Junta gravações de movimento reais (mocap) num arquivo só para js/movimento.js.

Uso: python3 movimento.py PASTA_DOS_ESQUELETOS SAIDA.glb
Fontes: CMU Graphics Lab Motion Capture Database (mocap.cs.cmu.edu, uso livre) e 100STYLE, de Ian Mason (CC BY 4.0),
nas versões em GLB (só esqueleto) de huggingface.co/datasets/codepawl.
Cada quadro guarda, para 20 juntas, o giro em relação à pose em T, já no referencial do boneco (y para cima, z para a frente);
assim serve em qualquer esqueleto. Medidas em "pernas" (altura do quadril até o tornozelo = 1).
"""
import json, os, struct, sys
import numpy as np
from glb_leitor import G, fk, inv, mul, rot

FPS = 30
JUNTAS = ['quadril', 'esp1', 'esp2', 'peito', 'pescoco', 'cabeca', 'clavL', 'bracoL', 'antL', 'maoL', 'clavR', 'bracoR', 'antR', 'maoR', 'coxaL', 'canelaL', 'peL', 'coxaR', 'canelaR', 'peR']
CMU = ['root', 'lowerback', 'upperback', 'thorax', 'lowerneck', 'head', 'lclavicle', 'lhumerus', 'lradius', 'lwrist', 'rclavicle', 'rhumerus', 'rradius', 'rwrist', 'lfemur', 'ltibia', 'lfoot', 'rfemur', 'rtibia', 'rfoot']
STY = ['Hips', 'Chest', 'Chest2', 'Chest4', 'Neck', 'Head', 'LeftCollar', 'LeftShoulder', 'LeftElbow', 'LeftWrist', 'RightCollar', 'RightShoulder', 'RightElbow', 'RightWrist', 'LeftHip', 'LeftKnee', 'LeftAnkle', 'RightHip', 'RightKnee', 'RightAnkle']
DEDO = {'c': ('ltoes', 'rtoes'), 's': ('LeftToe', 'RightToe')}


def gauss(x, s):
    r = int(s * 3) + 1; k = np.exp(-.5 * (np.arange(-r, r + 1) / s) ** 2); k /= k.sum()
    y = np.pad(x.reshape(len(x), -1), ((r, r), (0, 0)), 'edge'); return np.stack([np.convolve(y[:, i], k, 'valid') for i in range(y.shape[1])], 1).reshape(x.shape)


def entre(a, b):
    a = a / np.linalg.norm(a); b = b / np.linalg.norm(b); q = np.append(np.cross(a, b), 1 + a @ b); return q / np.linalg.norm(q)


def yq(a): return np.stack([0 * a, np.sin(a / 2), 0 * a, np.cos(a / 2)], -1)


def abre(pasta, nome):
    """Lê um clipe: giros D (F,20,4) no mundo, posição do quadril, tornozelos e dedos em 'pernas'."""
    cmu = nome[:1].isdigit(); g = G(f"{pasta}/{'c_' if cmu else ''}{nome}.glb"); q, p = g.anim(0, FPS); ix = [g.nome.index(n) for n in (CMU if cmu else STY)]
    if cmu and nome.startswith('09_10'): q, p = q[1:], p[1:]
    Q, P = fk(g.pai, q, p); D = Q[:, ix].copy(); rest = [np.array(x.get('translation', [0, 0, 0]), float) for x in g.N]
    for l, s in ((14, 1), (17, -1)):  # coxa e canela: a pose de descanso do CMU abre as pernas; aqui elas descem retas
        for k in (0, 1): D[:, l + k] = mul(D[:, l + k], np.broadcast_to(entre(np.array([0, -1., 0]), rest[ix[l + k + 1]]), D[:, l + k].shape))
    perna = np.linalg.norm(rest[ix[15]]) + np.linalg.norm(rest[ix[16]]); hip = (P[:, ix[14]] + P[:, ix[17]]) / 2; tor = P[:, [ix[16], ix[19]]]; ded = P[:, [g.nome.index(n) for n in DEDO['c' if cmu else 's']]]
    chao = np.percentile(ded[..., 1], 3); 
    for a in (hip, tor, ded): a[..., 1] -= chao
    hip /= perna; tor /= perna; ded /= perna
    # contato: dedo baixo e quase parado; o pé apoiado tem de ficar reto no chão
    v = np.linalg.norm(np.gradient(ded, 1 / FPS, axis=0), axis=-1); v = gauss(v, .8); toca = (v < .55) & (ded[..., 1] < .09)
    for i, k in ((0, 16), (1, 19)):
        m = toca[:, i] & (gauss(np.linalg.norm(np.gradient(tor[:, i], 1 / FPS, axis=0), axis=-1), .8) < .3)
        if m.sum() > 4:
            up = rot(inv(D[m, k]), np.broadcast_to([0, 1., 0], (m.sum(), 3))); c = np.median(up, 0); D[:, k] = mul(D[:, k], np.broadcast_to(entre(np.array([0, 1., 0]), c), D[:, k].shape))
    return dict(nome=nome, D=D, hip=hip, tor=tor, toca=toca)


def rumo(c, arma):
    """Para onde o boneco está virado, sem o balanço do passo."""
    f = rot(c['D'][:, 0], np.array([0, 0, 1.])[None]); 
    if arma: f = f * .3 + rot(c['D'][:, 5], np.array([0, 0, 1.])[None])
    return np.unwrap(np.arctan2(f[:, 0], f[:, 2]))


def ciclo(c, a, vezes=4):
    """Acha o passo que melhor se repete e o emenda várias vezes: dá uma corrida longa a partir de um clipe curto."""
    F = len(c['D']); D = c['D']; h = rumo(c, False); lo, hi = a; melhor = None; ps = np.concatenate([D[..., :].reshape(F, -1)], 1); t = c['tor'] - c['hip'][:, None] * [1, 0, 1]
    for n in range(lo, hi):
        for i in range(2, F - n - 2):
            e = sum(np.abs((D[i + k] * D[i + n + k]).sum(-1)).clip(0, 1).__rsub__(1).sum() for k in (-1, 0, 1)) + 2 * np.abs(t[i] - t[i + n]).sum()
            if melhor is None or e < melhor[0]: melhor = (e, i, n)
    e, i, n = melhor; w = (np.arange(n) / n)[:, None, None]; A = D[i:i + n]; dif = D[i + n].copy(); s = np.sign((D[i] * dif).sum(-1, keepdims=True)); off = (D[i] - dif * s)[None]; A2 = A + off * (w - .0) * 1; A2 /= np.linalg.norm(A2, axis=-1, keepdims=True)
    passo = c['hip'][i + n] - c['hip'][i]; passo[1] = 0; r = dict(nome=c['nome'] + '~', D=np.concatenate([A2] * vezes)); hy = c['hip'][i:i + n].copy(); hy[:, 1] += (c['hip'][i, 1] - c['hip'][i + n, 1]) * w[:, 0, 0]
    r['hip'] = np.concatenate([hy + passo * k for k in range(vezes)]); dt = (c['tor'][i] - c['hip'][i]) - (c['tor'][i + n] - c['hip'][i + n]); T = c['tor'][i:i + n] + dt[None] * w; r['tor'] = np.concatenate([T + passo * k for k in range(vezes)]); r['toca'] = np.concatenate([c['toca'][i:i + n]] * vezes); print(f"  ciclo {c['nome']}: erro {e:.2f}, {n} quadros, {np.hypot(passo[0], passo[2]) / n * FPS * .87:.2f} m/s"); return r


# nome, (início, fim) em segundos ou None, grupo
LIVRE = ['16_15-walk', '16_31-walk', '16_32-walk', '16_33-slow-walk-stop', '16_34-slow-walk-stop', '16_47-walk', '16_58-walk', '16_11-walk-veer-left', '16_13-walk-veer-right', '16_17-walk-90-degree-left-turn', '16_19-walk-90-degree-right-turn', '16_21-walk', '16_22-walk', '16_23-walk-veer-left', '16_25-walk-veer-right', '16_27-walk-90-degree-left-turn', '16_28-walk-90-degree-left-turn', '16_29-walk-90-degree-right-turn', '16_30-walk-90-degree-right-turn',
         '16_35-run-jog', '16_37-run-jog-veer-left', '16_38-run-jog-veer-left', '16_39-run-jog-veer-right', '16_40-run-jog-veer-right', '16_41-run-jog-90-degree-left-turn', '16_42-run-jog-90-degree-left-turn', '16_43-run-jog-90-degree-right-turn', '16_44-run-jog-90-degree-right-turn', '16_08-run-jog-sudden-stop', '16_57-run-jog-sudden-stop',
         '16_45-run-jog', '16_46-run-jog', '16_48-run-veer-left', '16_49-run-veer-right', '16_50-run-veer-right', '16_51-run-90-degree-left-turn', '16_52-run-90-degree-left-turn', '16_53-run-90-degree-right-turn', '16_54-run-90-degree-right-turn', '16_55-run', '16_56-run-jog',
         '127_03-run', '127_04-walk-to-run', '127_09-run-right', '127_10-run-right', '127_11-run-left', '127_12-run-left', '127_15-run-turn-left', '127_16-run-turn-right', '127_17-run-stop-run', '127_18-run-stop-run', '127_19-run-quick-stop-run', '127_20-run-quick-stop-run', '104_56-runstop', '104_53-startrun', '104_54-startrun', '143_42-run', '143_02-run-to-stop', '143_03-start-to-run', '09_06-run', '09_01-run', '35_21-run-jog']
CICLOS = [('16_47-walk', (28, 40)), ('16_21-walk', (24, 36)), ('16_35-run-jog', (18, 28)), ('16_46-run-jog', (16, 26)), ('09_06-run', (16, 26)), ('16_45-run-jog', (16, 26))]
ARMA = [('Swat_FW', 4, 20), ('Swat_BW', 4, 20), ('Swat_FR', 4, 19), ('Swat_BR', 4, 19), ('Swat_SW', 3, 27), ('Swat_SR', 2, 24), ('Swat_TR1', 6, 32)]
# de pé: relaxado, trocando o peso e olhando em volta; 'paradog' são os gestos que aparecem de vez em quando
PARADO = [('77_02-standing', .3, 15.4, 'parado'), ('113_21-standing-still', .2, 11.2, 'parado'), ('40_10-wait-for-bus', .2, 5.8, 'parado'), ('111_28-standing-still', 4.8, 15.7, 'paradog'), ('40_10-wait-for-bus', 18.5, 24.4, 'paradog'), ('HandsInPockets_ID', 1, 10, 'paradog')]
PULO = [('127_25-run-jump-over', 0, 9), ('16_05-forward-jump', 0, 9), ('16_01-jump', 0, 9)]


def acelera(c, k):
    """O mesmo passo, k vezes mais rápido (corrida a toda sem gravação longa nessa velocidade)."""
    t = np.arange(0, len(c['D']) - 1.001, k); i = t.astype(int); u = (t - i); r = dict(nome=c['nome'] + '+'); f = lambda v: v[i] * (1 - u.reshape((-1,) + (1,) * (v.ndim - 1))) + v[i + 1] * u.reshape((-1,) + (1,) * (v.ndim - 1))
    D = c['D']; D2 = D.copy(); 
    for a in range(1, len(D2)): D2[a] *= np.where((D2[a] * D2[a - 1]).sum(-1, keepdims=True) < 0, -1, 1)
    r['D'] = f(D2); r['D'] /= np.linalg.norm(r['D'], axis=-1, keepdims=True); r['hip'] = f(c['hip']); r['tor'] = f(c['tor']); r['toca'] = c['toca'][i]; return r


def corta(c, a, b): i, j = int(a * FPS), int(b * FPS); return {k: v[i:j] if k != 'nome' else v for k, v in c.items()}


def fecha(c, grupo):
    """Passa para o referencial do boneco e tira o caminho (que vira velocidade)."""
    # quem grava olha para o chão: nivela a cabeça na média do clipe (o pescoço leva um terço)
    f = rot(c['D'][:, 5], np.array([0, 0, 1.])[None]); a = float(np.median(np.arcsin(f[:, 1].clip(-1, 1)))) - (.02 if 'arma' in grupo else -.03)
    for j, k in ((4, .35), (5, 1)): c['D'][:, j] = mul(c['D'][:, j], np.broadcast_to([np.sin(a * k / 2), 0, 0, np.cos(a * k / 2)], c['D'][:, j].shape))
    h = gauss(rumo(c, 'arma' in grupo), 30 if 'parado' in grupo or grupo == 'soco' else 7); r = gauss(c['hip'][:, [0, 2]], 5); qi = yq(-h); z = np.zeros(len(h)); F = len(h)
    D = mul(qi[:, None], c['D']); D *= np.where(D[..., 3:] < 0, -1, 1); base = np.stack([r[:, 0], z, r[:, 1]], 1)
    hip = rot(qi, c['hip'] - base); tor = rot(qi[:, None], c['tor'] - base[:, None]); v = np.gradient(r, 1 / FPS, axis=0); v = rot(qi, np.stack([v[:, 0], z, v[:, 1]], 1))[:, [0, 2]]
    return dict(nome=c['nome'], grupo=grupo, D=D, hip=hip, tor=tor, toca=c['toca'], v=v, w=np.gradient(h, 1 / FPS))


def batidas(c, mao):
    """Quadros em que o braço está mais esticado para a frente (o soco chegando), para a mão dada."""
    D = c['D']; x = np.array([1. if mao == 9 else -1., 0, 0])[None]; z = (rot(D[:, mao - 2], x) + rot(D[:, mao - 1], x))[:, 2]
    return [i for i in range(8, len(z) - 10) if z[i] == z[i - 8:i + 9].max() and z[i] > 1.4]


def main(pasta, saida):
    cl = []
    for n in LIVRE: cl.append(fecha(abre(pasta, n), 'livre'))
    for n, a in CICLOS: cl.append(fecha(ciclo(abre(pasta, n), a, 5), 'livre'))
    for n, a, k in (('16_46-run-jog', (16, 26), 1.2), ('16_45-run-jog', (16, 26), 1.12)): cl.append(fecha(acelera(ciclo(abre(pasta, n), a, 7), k), 'livre'))
    for n, a, b in ARMA: cl.append(fecha(corta(abre(pasta, n), a, b), 'arma'))
    for n, a, b, g in PARADO: cl.append(fecha(corta(abre(pasta, n), a, b), g))
    cl.append(fecha(corta(abre(pasta, 'Swat_ID'), 1, 11), 'paradoarma'))
    for n, a, b in PULO: cl.append(fecha(corta(abre(pasta, n), a, b), 'pulo'))
    cl.append(fecha(abre(pasta, '143_23-punching'), 'soco'))
    lista = []; i = 0
    for c in cl:
        F = len(c['D']); o = dict(n=c['nome'], g=c['grupo'], i=i, f=F)
        if c['grupo'] == 'pulo': y = c['hip'][:, 1]; no = ~c['toca'].any(1); a = int(y.argmax()); s = a; 
        if c['grupo'] == 'pulo':
            while s > 0 and no[s]: s -= 1
            e = a
            while e < F - 1 and no[e]: e += 1
            o.update(sai=s, alto=a, cai=e)
        if c['grupo'] == 'soco': o.update(bate=[batidas(c, 9), batidas(c, 13)])
        lista.append(o); i += F
    cat = lambda k: np.concatenate([c[k] for c in cl]); I = lambda a, e: np.clip(np.round(a * e), -32767, 32767).astype('<i2'); D = cat('D')
    partes = [('giro', I(D[..., :3], 32767).reshape(-1), 32767), ('quadril', I(cat('hip'), 8000).reshape(-1), 8000), ('pes', I(cat('tor'), 8000).reshape(-1), 8000), ('anda', I(np.concatenate([cat('v'), cat('w')[:, None]], 1), 2000).reshape(-1), 2000), ('toca', cat('toca').astype('u1').reshape(-1), 1)]
    b = b''; vs = {}
    for n, a, e in partes: vs[n] = [len(b), a.size, e]; b += a.tobytes(); b += b'\0' * (-len(b) % 4)
    j = json.dumps(dict(asset=dict(version='2.0', generator='movimento.py', copyright='CMU Graphics Lab Motion Capture Database; The 100STYLE Dataset - Ian Mason (CC BY 4.0)'), buffers=[dict(byteLength=len(b))], extras=dict(fps=FPS, juntas=JUNTAS, quadros=i, partes=vs, clipes=lista)), separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
    open(saida, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(b)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(b), 0x4E4942) + b)
    print(i, 'quadros', f'{i / FPS:.0f}s', os.path.getsize(saida) // 1024, 'KB'); [print(o) for o in lista if o['g'] == 'pulo']
    for c in cl:
        if c['grupo'] in ('arma', 'paradoarma', 'parado', 'paradog'):
            f = lambda k: np.degrees(np.median(np.arctan2(*rot(c['D'][:, k], np.array([0, 0, 1.])[None])[:, [0, 2]].T))); d = np.degrees(np.arctan2(c['v'][:, 0], c['v'][:, 1])); print(c['nome'], 'quadril %.0f peito %.0f cabeca %.0f' % (f(0), f(3), f(5)), 'vel', np.median(np.hypot(*c['v'].T)).round(2), 'dir', np.histogram(d, [-180, -135, -45, 45, 135, 180])[0])


if __name__ == '__main__': main(*sys.argv[1:3])
