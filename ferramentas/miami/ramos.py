# Modela quatro ramos folha por folha e tira deles a cor e o relevo: folhas.webp e folhas_n.webp. uso: python -I ramos.py <pasta> [lado]
import sys, os, math, random, numpy as np, bpy
saida = sys.argv[1]; L = int(sys.argv[2]) if len(sys.argv) > 2 else 1024; pi = math.pi
class R3:
    def __init__(s, sem): s.P, s.C, s.I, s.r = [], [], [], random.Random(sem)
    def folha(s, p, d, up, c, larg, cor, dobra=.25, cai=.25, n=4): # lâmina com nervura: dobra no meio, curva para baixo na ponta
        d = d / (np.linalg.norm(d) + 1e-9); w = np.cross(d, up); w /= np.linalg.norm(w) + 1e-9; u = np.cross(w, d); k = len(s.P); cor = np.array(cor) * s.r.uniform(.82, 1.18)
        for i in range(n + 1):
            t = i / n; q = p + d * c * t - u * c * cai * t * t; g = larg * (math.sin(pi * min(1, t * .93 + .05) ** .8) + .02)
            for x in (-1, 0, 1): s.P.append(q + w * g * x + u * g * dobra * abs(x)); s.C.append(cor * (.86 if x == 0 else 1) * (.85 + .3 * t))
            if i: a = k + (i - 1) * 3; s.I += [(a, a + 1, a + 4, a + 3), (a + 1, a + 2, a + 5, a + 4)]
    def galho(s, pts, r0, r1, cor, l=5):
        k = len(s.P); n = len(pts)
        for i, p in enumerate(pts):
            d = pts[min(i + 1, n - 1)] - pts[max(i - 1, 0)]; d /= np.linalg.norm(d) + 1e-9; a = np.cross(d, [0, 0, 1.]); a /= np.linalg.norm(a) + 1e-9; b = np.cross(d, a); r = r0 + (r1 - r0) * i / (n - 1)
            for j in range(l): g = j / l * 2 * pi; s.P.append(p + (a * math.cos(g) + b * math.sin(g)) * r); s.C.append(np.array(cor))
            if i: q = k + (i - 1) * l; s.I += [(q + j, q + (j + 1) % l, q + l + (j + 1) % l, q + l + j) for j in range(l)]
V = lambda *a: np.array(a, float)
def curva(p, a, c, sobe, n, r, torce=.5): # caminho que abre em leque no plano
    o = [p]; 
    for i in range(n): a += r.gauss(0, torce) / n; o.append(o[-1] + V(math.sin(a), math.cos(a), sobe * (1 - 2.2 * i / n)) * c / n)
    return o, a
VERDE = (.155, .235, .030); CLARO = (.27, .33, .045); MAD = (.10, .075, .05)
def pena(M, p, a, c, cor, z=.1): # folha do flamboyant: eixo com penas, cada pena com dezenas de folhinhas
    r = M.r; eixo, _ = curva(p, a, c, z, 16, r, .5); M.galho(eixo, .0035, .0015, (.20, .22, .05), 4); up = V(r.gauss(0, .25), r.gauss(0, .25), 1)
    for i in range(1, 17):
        t = i / 16; d = eixo[i] - eixo[i - 1]; d /= np.linalg.norm(d); w = V(d[1], -d[0], 0); q = c * .165 * (.10 + .90 * math.sin(pi * (.13 + .84 * t)) ** .9)
        for s in (-1, 1):
            e = w * s * .93 + d * .42 + V(0, 0, r.uniform(-.25, .1)); e /= np.linalg.norm(e); f = np.cross(e, up); f /= np.linalg.norm(f); m = 11; k = np.array(cor) * r.uniform(.85, 1.15)
            for j in range(m):
                b = eixo[i] + e * q * (j + .6) / m - V(0, 0, q * .18 * (j / m) ** 2); h = .0155 * c / .30 * (1 - .35 * (j / m))
                for g in (-1, 1): M.folha(b, f * g + e * .30 + V(0, 0, -.12), up, h, h * .26, k, .12, .1, 2)
def flamboyant(M, flor):
    r = M.r; eixo, _ = curva(V(0, 0, 0), 0, .62, .12, 8, r, .35); M.galho(eixo, .011, .005, MAD)
    for i in range(30): t = (i + .6) / 30; k = min(7, int(t * 8)); a = (1 if i % 2 else -1) * (1.45 - .95 * t) + r.gauss(0, .16); pena(M, eixo[k] + V(0, 0, r.uniform(-.06, .05)), a, r.uniform(.25, .36) * (1.0 - .15 * t), CLARO if r.random() < .5 else VERDE, r.uniform(-.1, .35))
    for a in (-.35, .2, 0): pena(M, eixo[-1], a, .28, CLARO, .2)
    if flor:
        for _ in range(9):
            c = eixo[r.randrange(2, 9)] + V(r.gauss(0, .15), r.gauss(.02, .09), .12)
            for _ in range(11):
                q = c + V(r.gauss(0, .055), r.gauss(0, .055), r.uniform(0, .06)); g0 = r.random() * 6; cor = (.50, .006, .006) if r.random() < .8 else (.58, .030, .006)
                for j in range(5): g = g0 + j * 1.2566; M.folha(q, V(math.cos(g), math.sin(g), .35), V(0, 0, 1), .038, .017, cor if j else (.62, .07, .03), .2, .5, 3)
def larga(M):
    r = M.r; eixo, _ = curva(V(0, 0, 0), 0, .78, .1, 10, r, .5); M.galho(eixo, .012, .004, MAD); G = [(eixo, 0)]
    for i in range(1, 10): a = (1 if i % 2 else -1) * r.uniform(.7, 1.15); g, _ = curva(eixo[i], a, r.uniform(.26, .42) * (1.15 - i * .05), r.uniform(-.1, .3), 6, r, .6); M.galho(g, .006, .0025, MAD, 4); G.append((g, a))
    for g, a in G:
        for i, p in enumerate(g[1:]):
            for s in (-1, 1, 0) if i == len(g) - 2 else (-1, 1): b = a + s * r.uniform(.55, 1.2); M.folha(p, V(math.sin(b), math.cos(b), r.uniform(-.25, .45)), V(r.gauss(0, .45), r.gauss(0, .45), 1), r.uniform(.085, .135), r.uniform(.024, .034), CLARO if r.random() < .42 else VERDE, .28, .35, 5)
def miuda(M):
    r = M.r; eixo, _ = curva(V(0, 0, 0), 0, .78, .1, 12, r, .35); M.galho(eixo, .012, .004, MAD); G = [(eixo, 0)]
    for i in range(1, 12):
        a = (1 if i % 2 else -1) * r.uniform(.5, 1.1); g, b = curva(eixo[i], a, r.uniform(.24, .44), r.uniform(-.2, .3), 7, r, .9); M.galho(g, .005, .002, MAD, 4); G.append((g, a))
        for k in (2, 4, 5): h, _ = curva(g[k], b + r.choice((-1, 1)) * .8, r.uniform(.1, .2), 0, 5, r, .6); M.galho(h, .003, .0015, MAD, 3); G.append((h, b))
    for g, a in G[1:]:
        for p in g[1:]:
            for s in (-1, 1, r.choice((-.4, .4))): b = a + s * r.uniform(.5, 1.3); M.folha(p, V(math.sin(b), math.cos(b), r.uniform(-.3, .5)), V(r.gauss(0, .5), r.gauss(0, .5), 1), r.uniform(.045, .072), r.uniform(.013, .019), (.19, .235, .045) if r.random() < .5 else (.125, .175, .032), .25, .3, 4)
T = []
for i, f in enumerate((lambda M: flamboyant(M, 0), larga, lambda M: flamboyant(M, 1), miuda)): M = R3(5 + i); f(M); T.append(M)
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; S.render.engine = 'CYCLES'; S.cycles.samples = 48; S.cycles.use_denoising = False; S.cycles.max_bounces = 3; S.render.film_transparent = True; S.render.resolution_x = S.render.resolution_y = L; S.view_settings.view_transform = 'Standard'; S.render.image_settings.color_mode = 'RGBA'; S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_depth = '16'
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 1.1
def mat(n, normal):
    m = bpy.data.materials.new(n); m.use_nodes = True; N = m.node_tree.nodes; K = m.node_tree.links; N.clear(); o = N.new('ShaderNodeOutputMaterial')
    if normal: g = N.new('ShaderNodeNewGeometry'); a = N.new('ShaderNodeVectorMath'); a.operation = 'MULTIPLY_ADD'; a.inputs[1].default_value = (.5,) * 3; a.inputs[2].default_value = (.5,) * 3; e = N.new('ShaderNodeEmission'); K.new(g.outputs['Normal'], a.inputs[0]); K.new(a.outputs[0], e.inputs[0]); K.new(e.outputs[0], o.inputs[0])
    else: c = N.new('ShaderNodeVertexColor'); c.layer_name = 'cor'; d = N.new('ShaderNodeBsdfDiffuse'); K.new(c.outputs[0], d.inputs[0]); K.new(d.outputs[0], o.inputs[0])
    return m
MC, MN = mat('cor', 0), mat('nor', 1); cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = 1.04; co = bpy.data.objects.new('c', cam); S.collection.objects.link(co); S.camera = co; co.location = (0, .505, 3)
def le(f): im = bpy.data.images.load(f); im.colorspace_settings.name = 'Non-Color'; a = np.empty(L * L * 4, np.float32); im.pixels.foreach_get(a); bpy.data.images.remove(im); return a.reshape(L, L, 4)[::-1]
C, N = [], []
for i, M in enumerate(T):
    me = bpy.data.meshes.new('m'); me.from_pydata(M.P, [], M.I); c = me.color_attributes.new('cor', 'FLOAT_COLOR', 'POINT'); c.data.foreach_set('color', np.concatenate([np.clip(M.C, 0, 1), np.ones((len(M.P), 1))], 1).astype(np.float32).ravel()); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); o = bpy.data.objects.new('m', me); S.collection.objects.link(o); me.materials.append(MC)
    for k, (m, q, vt) in enumerate(((MC, C, 'Standard'), (MN, N, 'Raw'))): me.materials[0] = m; S.cycles.samples = 48 if k == 0 else 16; S.view_settings.view_transform = vt; S.render.filepath = f'{saida}/r{i}{k}.png'; bpy.ops.render.render(write_still=True); q.append(le(S.render.filepath)); os.remove(S.render.filepath)
    bpy.data.objects.remove(o)
from scipy.ndimage import gaussian_filter as G
def sangra(a): # a cor vaza para fora do recorte: de longe não aparece borda
    al = a[..., 3:]; rgb = a[..., :3]; f = rgb; cob = al > .5; o = np.where(cob, rgb, 0); feito = cob.copy()
    for s in (1.5, 4, 12, 40): w = G(cob[..., 0].astype(np.float32), s)[..., None]; b = np.stack([G((rgb * cob)[..., k], s) for k in range(3)], -1) / np.maximum(w, 1e-6); ok = (w > .02) & ~feito; o = np.where(ok, b, o); feito |= ok
    o = np.where(feito, o, rgb[cob[..., 0]].mean(0)); return np.concatenate([np.where(al > .5, rgb, o), al], -1)
junta = lambda Q: np.vstack([np.hstack([sangra(Q[0]), sangra(Q[1])]), np.hstack([sangra(Q[2]), sangra(Q[3])])])
c, n = junta(C), junta(N); np.savez_compressed(f'{saida}/ramos.npz', c=(np.clip(c, 0, 1) * 255).astype(np.uint8), n=(np.clip(n[..., :3], 0, 1) * 255).astype(np.uint8)); print('coberto', [(round(float((q[..., 3] > .5).mean()), 2)) for q in C])
