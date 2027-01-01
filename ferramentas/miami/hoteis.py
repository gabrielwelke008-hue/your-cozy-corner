# Hotéis art déco: cada um com fachada, cor, varanda, letreiro e telhado próprios. Nomes inventados.
import math, random
import numpy as np
from formas import Malha, Rumo, frente, giro
def hx(h, k=1): h = h.lstrip('#'); return tuple((int(h[i:i + 2], 16) / 255) ** 2.2 * k for i in (0, 2, 4))
BR, ESC, CIN = hx('f4efe6'), hx('2a2622'), hx('b9b4aa')

def janela(M, R, s0, s1, z0, z1, rec, cor, rnd, tipo='grade', o=0):
    """caixilho, vidro e o quarto atrás do vidro (o vidro simula o cômodo)"""
    w, h = s1 - s0, z1 - z0; e = .06; C = R.cortes(s0, s1, .8); sem = rnd.random()
    for x, y in zip(C, C[1:]): # vidro: uv = metros dentro da janela; cor = sorteio, largura, altura
        p, n = R.em(x, o - rec + .02); q, m = R.em(y, o - rec + .02, -1); M.grade('vidro', [(*p, z0), (*q, z0), (*p, z1), (*q, z1)], [(*n, 0), (*m, 0)] * 2, [(x - s0, 0), (y - s0, 0), (x - s0, h), (y - s0, h)], (sem, w / 8, h / 8), 1, 1)
    f = lambda a, b, c, d, ep=.07: R.barra(M, 'tinta', a, b, c, d, o - rec, o - rec + ep, cor, 0)
    f(s0, s0 + e, z0, z1); f(s1 - e, s1, z0, z1); f(s0, s1, z0, z0 + e); f(s0, s1, z1 - e, z1)
    nv = max(1, round(w / .95)) if tipo != 'vitrine' else max(1, round(w / 1.7))
    for k in range(1, nv): x = s0 + w * k / nv; f(x - .022, x + .022, z0, z1, .05)
    if tipo == 'grade':
        nh = max(2, round(h / .42))
        for k in range(1, nh): z = z0 + h * k / nh; f(s0, s1, z - .013, z + .013, .035)
    if tipo == 'vitrine': f(s0, s1, z0 + .45, z0 + .52); f(s0, s1, z1 - .6, z1 - .55)
    if tipo == 'grade' and rnd.random() < .16: # ar-condicionado de janela
        c = (s0 + s1) / 2; R.barra(M, 'metal', c - .33, c + .33, z0 + .02, z0 + .44, o - rec, o + .28, hx('d8d4ca'), 0); R.barra(M, 'tinta', c - .28, c + .28, z0 + .07, z0 + .39, o + .28, o + .285, hx('57534c'), 0)

def porta(M, R, s0, s1, z0, z1, rec, cor):
    w = s1 - s0; n = 2 if w > 1.3 else 1
    for k in range(n):
        a = s0 + w * k / n; b = s0 + w * (k + 1) / n; f = lambda x, y, c, d, ep=.06, m='tinta', co=cor: R.barra(M, m, x, y, c, d, -rec, -rec + ep, co, 0)
        f(a, a + .09, z0, z1); f(b - .09, b, z0, z1); f(a, b, z0, z0 + .22); f(a, b, z1 - .1, z1); p, nn = R.em(a, -rec + .02); q, m = R.em(b, -rec + .02, -1); M.grade('vidro', [(*p, z0), (*q, z0), (*p, z1), (*q, z1)], [(*nn, 0), (*m, 0)] * 2, [(0, 0), (b - a, 0), (0, z1 - z0), (b - a, z1 - z0)], (.97, (b - a) / 8, (z1 - z0) / 8), 1, 1)
        x = b - .16 if k == 0 and n == 2 else a + .16; R.barra(M, 'metal', x - .014, x + .014, z0 + .8, z0 + 1.45, -rec + .1, -rec + .13, hx('d9c48a'), 0)

def toldo(M, R, a, b, z, sai, queda, c1, c2=None, listra=.3, aba=.22):
    """toldo inclinado, com a aba recortada"""
    n = max(1, round((b - a) / listra))
    for k in range(n):
        x = a + (b - a) * k / n; y = a + (b - a) * (k + 1) / n; c = c1 if k % 2 == 0 or not c2 else c2; p0, _ = R.em(x, .02); q0, _ = R.em(y, .02, -1); p1, _ = R.em(x, sai); q1, _ = R.em(y, sai, -1); z1 = z - queda
        M.quad('pano', (*p1, z1), (*q1, z1), (*q0, z), (*p0, z), c, .5); M.quad('pano', (*p0, z - .02), (*q0, z - .02), (*q1, z1 - .02), (*p1, z1 - .02), [v * .6 for v in c], .5)
        m = (p1 + q1) / 2; M.quad('pano', (*p1, z1 - aba), (*q1, z1 - aba), (*q1, z1), (*p1, z1), c, 0); M.quad('pano', (*q1, z1 - aba), (*p1, z1 - aba), (*p1, z1), (*q1, z1), [v * .7 for v in c], 0)
    for x in (a + .05, b - .05): p0, _ = R.em(x, .02); p1, _ = R.em(x, sai - .05); M.tubo('metal', [(*p0, z - queda - .1), (*p1, z - queda - .03)], .015, CIN, 5)

def neon(M, R, a, b, z, cor, o=.06): # tubo de neon na horizontal, com a calha
    R.barra(M, 'neon', a, b, z - .018, z + .018, o, o + .03, cor, 1.2, True); R.barra(M, 'tinta', a, b, z - .05, z + .05, o - .05, o, BR, 1.5, False)
def neonV(M, p, n, z0, z1, cor):
    x, y = p; M.tubo('neon', [(x + n[0] * .05, y + n[1] * .05, z0), (x + n[0] * .05, y + n[1] * .05, z1)], .02, cor, 6)

def telhado(M, x0, x1, y0, y1, z, mur, cor, rnd):
    """laje, platibanda por dentro, casa de máquinas, ar-condicionado, caixa d'água, antenas"""
    M.quad('laje', (x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z), hx('c9c3b6'), 1.6); e = .22
    for a, b, c, d in ((x0 - e, x0, y0 - e, y1 + e), (x1, x1 + e, y0 - e, y1 + e), (x0, x1, y0 - e, y0), (x0, x1, y1, y1 + e)): M.caixa('reboco', a, b, c, d, z - .1, z + mur, cor, 1.5, 'xXyYZ')
    w = y1 - y0
    for k in range(int(3 + w / 5)):
        x = rnd.uniform(x0 + 2, x1 - 7); y = rnd.uniform(y0 + 1.2, y1 - 2); s = rnd.uniform(.7, 1.3); M.caixa('metal', x, x + s * 1.1, y, y + s, z + .15, z + .15 + s * .9, hx('c4c4bf'), 1); M.torno('tinta', (x + s * .55, y + s * .5, z + .15 + s * .9), [(s * .4, 0), (s * .4, .06), (s * .1, .07)], hx('4a4a48'), 12)
    x = x0 + 3; M.caixa('reboco', x, x + 3.4, y0 + w * .55, y0 + w * .55 + 3, z, z + 2.6, [c * .93 for c in cor], 1)
    if w > 11: q = (x + 1.7, y0 + w * .25, z); M.torno('madeira', (q[0], q[1], z + 1.6), [(1.25, 0), (1.25, 2.4), (.1, 3.1)], hx('8a6a4c'), 14); [M.tubo('metal', [(q[0] + math.cos(a) * 1, q[1] + math.sin(a) * 1, z), (q[0] + math.cos(a) * .95, q[1] + math.sin(a) * .95, z + 1.6)], .05, CIN, 5) for a in (.8, 2.4, 3.9, 5.5)]
    M.tubo('metal', [(x1 - 6, y1 - 1, z), (x1 - 6, y1 - 1, z + 2.8)], .03, CIN, 5); [M.tubo('metal', [(x1 - 6, y1 - 1 - .5, z + h), (x1 - 6, y1 - 1 + .5, z + h)], .012, CIN, 4) for h in (2, 2.25, 2.5, 2.7)]

def hotel(G, c):
    """G: dict(M=malha, L=letreiros, K=caixas de colisão, I=objetos repetidos)"""
    M, L, K, I = G['M'], G['L'], G['K'], G['I']; rnd = random.Random(c['sem']); y0, y1, xf, xb = c['y0'], c['y1'], c.get('xf', -16), c.get('xb', -54); n = c['n']; w = y1 - y0
    A, B, D = hx(c['cor']), hx(c['ac']), hx(c.get('ac2', 'f4efe6')); hT = c.get('hT', 4.1); hA = c.get('hA', 3.15); ZT = .55 if c.get('varanda') else .17; z1 = ZT + hT; top = z1 + n * hA - hA; est = c['est']; mur = c.get('mur', 1.0)
    rS, rN = c.get('rS', 0), c.get('rN', 0); R = frente(xf, y0, y1, rS, rN, 9); f0 = 9 - rS + rS * math.pi / 2 if rS else 9; W = R.L - 18 + (0 if not rS else 0); a0, a1 = 9 if not rS else 9 - rS, R.L - (9 if not rN else 9 - rN); wf = a1 - a0; mid = (a0 + a1) / 2; furos = []; jan = []
    # --- andares
    nb = c.get('vaos', max(3, round(wf / 3.3))); cen = est in ('pilao', 'zigurate', 'torre'); wc = c.get('wc', 3.2) if cen else 0
    def vaos():
        if not cen: m = .9 if not (rS or rN) else .35; return [(a0 + m + (wf - 2 * m) * (k + .5) / nb, (wf - 2 * m) / nb) for k in range(nb)]
        lado = (wf - wc) / 2; q = max(1, round(lado / 3.1)); return [(b + lado * (k + .5) / q, lado / q) for b in (a0, mid + wc / 2) for k in range(q)]
    V = vaos(); jw = c.get('jw', .62); jh = c.get('jh', 1.5)
    for p in range(n - 1):
        zb = z1 + p * hA + (.95 if jh < 2 else .5)
        for s, l in V:
            lw = l * jw; lw = min(lw, 2.7) if est != 'faixa' else l * .86
            furos.append((s - lw / 2, s + lw / 2, zb, zb + jh)); jan.append((s - lw / 2, s + lw / 2, zb, zb + jh))
        if cen and est != 'zigurate':
            for q in range(1): furos.append((mid - .45, mid + .45, zb - .1, zb + jh + .1)); jan.append((mid - .45, mid + .45, zb - .1, zb + jh + .1))
        for lat in ((.9, 5.2), (R.L - 5.2, R.L - .9)): # janelas laterais
            s = (lat[0] + lat[1]) / 2; 
            if (lat[0] < 5 and c.get('livreS')) or (lat[0] > 5 and c.get('livreN')): furos.append((s - .7, s + .7, zb, zb + jh)); jan.append((s - .7, s + .7, zb, zb + jh))
    topo = top + mur
    R.parede(M, 'reboco', z1, top, furos, A, .55, fundo=.22, corF=D)
    for j in jan: janela(M, R, *j, .2, D if c.get('caix', 1) else ESC, rnd)
    # empena lateral até o fundo e fundo
    for y, s, f in ((y0, -1, 'y'), (y1, 1, 'Y')): M.caixa('reboco', xb, xf - 9, y0, y1, 0, top + mur, [v * .96 for v in A], 1.2, f)
    M.caixa('reboco', xb, xf - 9, y0, y1, 0, top + mur, [v * .9 for v in A], 2, 'x')
    for yy, s in ((y0, -1), (y1, 1)): # janelas simples nas laterais do fundo
        for p in range(n - 1):
            for q in range(6):
                x = xf - 13 - q * 4.1
                if x < xb + 1: continue
                z = z1 + p * hA + 1; e = .01 * s; a, b = (x - .55, x + .55) if s < 0 else (x + .55, x - .55); M.quad('vidro', (a, yy + e, z), (b, yy + e, z), (b, yy + e, z + 1.35), (a, yy + e, z + 1.35), (rnd.random(), 1.1 / 8, 1.35 / 8), 0, (1.1, 1.35)); M.caixa('reboco', x - .68, x + .68, *sorted((yy, yy + .12 * s)), z - .12, z, D, 0)
    # platibanda da frente, com degraus
    R.parede(M, 'reboco', top, topo, [], A, .6); R.barra(M, 'reboco', 0, R.L, topo, topo + .12, -.24, .07, D, 1.2)
    telhado(M, xb + .2, xf - .24, y0 + .22, y1 - .22, top + .06, mur, [v * .94 for v in A], rnd)
    R.barra(M, 'reboco', .2, R.L - .2, top - .12, top + .05, 0, .1, D, 1.2)
    # --- enfeites por estilo
    pe = c.get('pestana', .55); nec = hx(c.get('neon', 'ff5aa8'))
    if est in ('faixa', 'pilao', 'zigurate') and pe: # a "sobrancelha": marquise fina sobre as janelas
        for p in range(n - 1):
            z = z1 + p * hA + (.95 if jh < 2 else .5) + jh + .12; tre = [(a0 - (rS and .0), a1)] if est == 'faixa' else [(a0 + .25, mid - wc / 2), (mid + wc / 2, a1 - .25)]
            if est == 'faixa' and rS: tre = [(.4, a1)]
            if est == 'faixa' and rN: tre = [(tre[0][0], R.L - .4)]
            for a, b in tre: R.barra(M, 'reboco', a, b, z, z + .11, 0, pe, D, .8); R.barra(M, 'reboco', a, b, z + .02, z + .09, pe, pe + .03, B, 1.2)
    if est == 'faixa': # listras de corrida sob as janelas
        for p in range(n - 1):
            z = z1 + p * hA + .18
            for k in range(3): R.barra(M, 'reboco', .3 if rS else a0 + .1, R.L - .3 if rN else a1 - .1, z + k * .19, z + .07 + k * .19, 0, .05, B, 1.6)
    if est == 'pilao': # torre central que sobe além do telhado, com caneluras e mastro
        h = c.get('pil', 3.6); xs = xf; 
        for (ww, oo, hh) in ((wc, .34, h * .45), (wc * .68, .58, h * .75), (wc * .36, .8, h)):
            a, b = y0 + w / 2 - ww / 2, y0 + w / 2 + ww / 2
            if ww > wc * .9: M.caixa('reboco', xs, xs + oo, a, a + .55, z1, topo + hh, D, .8, 'XyYZ'); M.caixa('reboco', xs, xs + oo, b - .55, b, z1, topo + hh, D, .8, 'XyYZ'); M.caixa('reboco', xs - .5, xs + oo, a, b, topo - .0, topo + hh, D, .8, 'xXyYZ')
            else: M.caixa('reboco', xs - .3, xs + oo, a, b, top + .2, topo + hh, A if ww > wc * .5 else B, .6, 'xXyYZz')
        for k in range(5): y = y0 + w / 2 + (k - 2) * .2; M.caixa('reboco', xs + .8, xs + .86, y - .035, y + .035, top + .3, topo + h - .3, D, 1, 'XyYZ')
        for sg in (-1, 1): neonV(M, (xs + .36, y0 + w / 2 + sg * (wc / 2 - .27)), (1, 0), z1 + .3, topo + h * .4, nec)
        L.append(dict(t=c['nome'], x=xs + 1.15, y=y0 + w / 2 + .0, z=topo + h * .05, h=min(h + 2.0, 6), tipo='lamina', cor=c.get('neon', 'ff5aa8'), fundo=c['ac'])); zl = topo + h * .05; hl = min(h + 2, 6); M.caixa('reboco', xs + .7, xs + 1.95, y0 + w / 2 - .13, y0 + w / 2 + .13, zl - hl / 2, zl + hl / 2, B, .8)
        M.tubo('metal', [(xs, y0 + w / 2, topo + h), (xs, y0 + w / 2, topo + h + 3.4)], [.05, .015], CIN, 6)
    if est == 'zigurate':
        for k in range(4):
            ww = wc + (3 - k) * 1.5; 
            if ww > w - 1: continue
            M.caixa('reboco', xf - .6, xf + .12 + .06 * k, y0 + w / 2 - ww / 2, y0 + w / 2 + ww / 2, top if k else top, topo + .55 * (k + 1), [D, A, D, B][k], .8, 'xXyYZ')
        for sg in (-1, 1):
            for q in range(3): y = y0 + w / 2 + sg * (wc / 2 - .25 - q * .28); M.caixa('reboco', xf, xf + .2, y - .07, y + .07, z1 + .2, topo + 1.9, B if q == 1 else D, 1, 'XyYZ')
        for p in range(n - 1): # escotilhas no meio
            z = z1 + p * hA + 1.7; M.torno('tinta', (xf + .0, y0 + w / 2, z), [(.36, .0), (.5, .0), (.5, .1), (.4, .12), (.38, .03)], D, 20, eixo=(1, 0, 0)); M.disco('vidro', (xf + .03, y0 + w / 2, z), .4, (1, 0, 0), (rnd.random(), .1, .1), 20)
        L.append(dict(t=c['nome'], x=xf + .5, y=y0 + w / 2, z=topo + 1.15, w=min(w * .7, 9), h=.95, tipo='letra', cor=c.get('neon', 'ff5aa8')))
    if est == 'torre': # torreão com lanterna
        r = wc / 2; cx, cy = xf - r - .2, y0 + w / 2
        for (rr, a, b, cc) in ((r, top, topo + 1.5, A), (r * .8, topo + 1.5, topo + 3.3, D), (r * .5, topo + 4.9, topo + 5.4, D)): M.torno('reboco', (cx, cy, 0), [(rr, a), (rr, b - .12), (rr + .15, b - .1), (rr + .15, b), (rr - .2, b + .01), (0.01, b + .03)], cc, 24)
        M.torno('vidro', (cx, cy, 0), [(r * .45, topo + 3.3), (r * .45, topo + 4.9)], (.95, .2, .2), 16); [M.tubo('tinta', [(cx + math.cos(t) * r * .47, cy + math.sin(t) * r * .47, topo + 3.3), (cx + math.cos(t) * r * .47, cy + math.sin(t) * r * .47, topo + 4.9)], .045, BR, 5) for t in np.linspace(0, 2 * math.pi, 9)[:-1]]; M.torno('metal', (cx, cy, topo + 5.4), [(r * .5, 0), (r * .38, .5), (.08, .8), (.03, 2.4), (.01, 2.5)], hx('c8d6d2'), 16)
        M.caixa('reboco', xf, xf + .22, y0 + w / 2 - wc / 2, y0 + w / 2 - wc / 2 + .4, z1, topo, D, .8, 'XyYZ'); M.caixa('reboco', xf, xf + .22, y0 + w / 2 + wc / 2 - .4, y0 + w / 2 + wc / 2, z1, topo, D, .8, 'XyYZ'); L.append(dict(t=c['nome'], x=xf + .28, y=y0 + w / 2 - wc / 2 - min(w * .18, 2.6), z=top + mur * .5, w=min(w * .34, 5), h=.6, tipo='letra', cor=c.get('neon', 'ffd28a')))
    if est == 'mediterraneo': # beiral de telha e arcos
        R.barra(M, 'reboco', 0, R.L, topo - .2, topo, 0, .5, D, 1); C = R.cortes(0, R.L, 1.0)
        for x, y in zip(C, C[1:]): p0, _ = R.em(x, -1.6); q0, _ = R.em(y, -1.6, -1); p1, _ = R.em(x, .7); q1, _ = R.em(y, .7, -1); M.quad('telha', (*p1, topo + .05), (*q1, topo + .05), (*q0, topo + 1.0), (*p0, topo + 1.0), hx('d8794a'), .5, (y - x, 2.5))
        for j in jan: # molduras e sacadas de ferro
            if 9 < j[0] < R.L - 9: a, b = j[0] - .18, j[1] + .18; R.barra(M, 'reboco', a, b, j[3], j[3] + .2, 0, .09, D, 0); sacada(M, R, j[0] - .25, j[1] + .25, j[2] - .25, .55, B)
    if est not in ('zigurate', 'pilao', 'torre'): L.append(dict(t=c['nome'], x=xf + .2, y=y0 + w / 2 + (rS - rN) * .4, z=topo - mur * .42 if mur > .9 else z1 + .35, w=min(w * .55, 8), h=.72, tipo='letra', cor=c.get('neon', 'ff5aa8')))
    if est == 'faixa': neon(M, R, .6 if rS else a0 + .3, R.L - .6 if rN else a1 - .3, topo - .12, nec, .08)
    if est == 'bar': # segundo andar aberto, com guarda-corpo e guarda-sóis
        pass
    # --- térreo
    vz = c.get('varanda', 0); tf = []; F = []; cob = c.get('cobre', 'laje'); pd = .22
    zp = ZT
    def abre(a, b, z, t): tf.append((a, b, zp + (.0 if t == 'porta' else .45 if t == 'vitrine' else .9), zp + z)); F.append((a, b, zp + (.0 if t == 'porta' else .45 if t == 'vitrine' else .9), zp + z, t))
    pw = 2.0; abre(mid - pw / 2, mid + pw / 2, 2.75, 'porta'); lat = (wf - pw - 1.2) / 2; q = max(1, round(lat / 3.2))
    for b in (a0 + .3, mid + pw / 2 + .3):
        for k in range(q): l = lat / q; abre(b + k * l + .2, b + (k + 1) * l - .2, 2.9, 'vitrine') if not c.get('res') else abre(b + (k + .5) * l - .8, b + (k + .5) * l + .8, 2.5, 'janela')
    R.parede(M, 'reboco', zp, z1, tf, [v * .98 for v in (hx(c['ter']) if 'ter' in c else A)], .5, fundo=pd, corF=D)
    for f in F: porta(M, R, *f[:4], pd - .02, hx(c.get('pcor', '6b4a30'))) if f[4] == 'porta' else janela(M, R, *f[:4], pd - .02, D, rnd, 'vitrine' if f[4] == 'vitrine' else 'grade')
    R.barra(M, 'pedra', 0, R.L, .1, zp + .32, 0, .05, B, .8); R.barra(M, 'reboco', 0, R.L, z1 - .28, z1 - .06, 0, .09, D, 1)
    for s in (mid - pw / 2 - .32, mid + pw / 2 + .32): p, nn = R.em(s, .12); M.torno('bronze', (*p, zp + 2.0), [(.02, -.02), (.1, 0), (.12, .04), (.12, .42), (.1, .46), (.02, .48)], hx('8a7448'), 10); M.torno('lampada', (*p, zp + 2.04), [(.125, .05), (.13, .1), (.13, .3), (.125, .36)], hx('ffd9a0'), 10)
    if vz: # varanda de granilite, degraus, colunas e mesas
        x0, x1 = xf, xf + vz; gr = hx(c.get('gran', 'd8cfc0')); M.caixa('granilite', x0, x1, y0 + .15, y1 - .15, .12, zp, gr, .5, 'XyYZ'); M.caixa('reboco', x1, x1 + .04, y0 + .15, y1 - .15, zp - .1, zp, B, 1)
        K.append((x0 - .0, x1, y0 + .15, y1 - .15, zp)); ym = y0 + w / 2
        for k in range(2): M.caixa('granilite', x1 + .04, x1 + .36 * (2 - k), ym - 1.5, ym + 1.5, .14, .14 + (zp - .14) * (k + 1) / 3 + .0, gr, .5, 'XyYZ'); K.append((x1, x1 + .36 * (2 - k), ym - 1.5, ym + 1.5, .14 + (zp - .14) * (k + 1) / 3))
        # mureta baixa com jardineira
        for a, b in ((y0 + .2, ym - 1.55), (ym + 1.55, y1 - .2)):
            M.caixa('reboco', x1 - .32, x1, a, b, zp, zp + .5, A, .5); M.caixa('terra', x1 - .27, x1 - .05, a + .1, b - .1, zp + .5, zp + .505, hx('5a4634'), 0, 'Z'); K.append((x1 - .32, x1, a, b, zp + .55)); y = a + .25
            while y < b - .2: I['jardineira'].append((x1 - .16, y, zp + .48, rnd.random() * 6, rnd.uniform(.8, 1.15))); y += .42
        if cob == 'laje':
            zc = zp + 2.95; M.caixa('reboco', x0, x1 + .35, y0 + .1, y1 - .1, zc, zc + .2, D, .6, 'XyYZz'); M.caixa('reboco', x1 + .35, x1 + .39, y0 + .1, y1 - .1, zc + .03, zc + .15, B, 1, 'XyYZz'); M.caixa('neon', x1 + .39, x1 + .42, y0 + .3, y1 - .3, zc + .075, zc + .105, nec, 1.2, 'XZz'); nc = max(3, round(w / 3.6))
            for k in range(nc + 1):
                y = y0 + .4 + (w - .8) * k / nc
                if abs(y - ym) < 1.3: continue
                M.torno('reboco', (x1 - .16, y, 0), [(.19, zp + .5), (.19, zp + .62), (.145, zp + .66), (.14, zc - .25), (.2, zc - .12), (.22, zc)], D, 14); K.append((x1 - .32, x1, y - .16, y + .16, zc))
            for k in range(nc): y = y0 + .4 + (w - .8) * (k + .5) / nc; M.disco('lampada', (x0 + vz * .55, y, zc - .01), .11, (0, 0, -1), hx('ffe2b0'), 12); ventilador(M, (x0 + vz * .5, y + .0, zc)) if k % 2 else None
        nm = int((w - 4) / 2.1)
        for k in range(nm):
            y = y0 + 1.2 + (w - 2.4) * (k + .5) / nm
            if abs(y - ym) < 1.7: continue
            I['mesa'].append((x0 + vz * .46, y, zp, rnd.random() * 6, 1)); [I['cadeira'].append((x0 + vz * .46 + math.cos(t) * .62, y + math.sin(t) * .62, zp, t + math.pi, 1)) for t in (rnd.uniform(-.4, .4) + math.pi / 2, rnd.uniform(-.4, .4) - math.pi / 2)]
    if c.get('toldo'):
        t = c['toldo']; 
        for f in F:
            if f[4] == 'vitrine': toldo(M, R, f[0] - .15, f[1] + .15, zp + 3.35, 1.3, .55, hx(t[0]), hx(t[1]) if len(t) > 1 else None)
        if not vz: toldo(M, R, mid - 1.3, mid + 1.3, zp + 3.4, 1.9, .5, hx(t[0]), None, .5)
    K.append((xb, xf, y0, y1, topo)); G['vista'] = dict(R=R, jan=jan, tf=F, topo=topo, top=top, z1=z1, zp=zp, vz=vz, A=A, B=B, D=D, cen=cen, mid=mid, wc=wc, xb=xb, xf=xf, y0=y0, y1=y1, n=n, hA=hA, est=est)
    G['hoteis'].append(dict(nome=c['nome'], y0=y0, y1=y1, xf=xf, topo=topo))

def sacada(M, R, a, b, z, s, cor):
    R.barra(M, 'reboco', a, b, z - .1, z, 0, s, cor, .8)
    for h in (.35, .95): R.barra(M, 'ferro', a, b, z + h, z + h + .025, s - .04, s - .015, ESC, 0)
    for k in range(int((b - a) / .13) + 1): x = a + .01 + k * .13; R.barra(M, 'ferro', x, x + .014, z, z + .95, s - .035, s - .02, ESC, 0)
def ventilador(M, c):
    x, y, z = c; M.tubo('metal', [(x, y, z), (x, y, z - .45)], .015, hx('8a7448'), 5); M.torno('bronze', (x, y, z - .55), [(.02, 0), (.1, .02), (.1, .1), (.02, .12)], hx('8a7448'), 10)
    for k in range(4): a = k * math.pi / 2 + .4; u = np.array([math.cos(a), math.sin(a)]); v = np.array([-u[1], u[0]]); p = np.array([x, y]); P = [(*(p + u * .1 - v * .05), z - .5), (*(p + u * .62 - v * .075), z - .5), (*(p + u * .62 + v * .075), z - .48), (*(p + u * .1 + v * .05), z - .48)]; M.quad('madeira', *P, hx('7a5236'), 0); M.quad('madeira', *P[::-1], hx('7a5236'), 0)
