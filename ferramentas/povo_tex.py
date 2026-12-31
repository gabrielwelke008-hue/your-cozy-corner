"""Refaz só as imagens das pessoas da rua em 2048 (o dobro), com pele de verdade: poros, manchas leves, bochecha e lábio vivos.
A malha não muda (o recorte do atlas é o mesmo). uso: python3 povo_tex.py <assets> <esqueleto.json> <pasta de saída> gente.json [nomes]"""
import sys, json, os, numpy as np
sys.argv = sys.argv[:1] + sys.argv[1:]
import boneco as B
from PIL import Image, ImageFilter
gf = lambda a, s: np.asarray(Image.fromarray(np.uint8(np.clip(a, 0, 255))).filter(ImageFilter.GaussianBlur(s))).astype(float)
def pele(a, R):
    h, w = a.shape[:2]; r = lambda s: (lambda n: (n - n.mean()) / n.std())(gf(R.random((h, w)) * 255, s)); m = gf(a.mean(2), 9)[..., None]
    x = a[..., :3]; x = x + (x - np.dstack([gf(x[..., k], 2.2) for k in range(3)])) * .45  # nitidez
    poro = np.minimum(r(1.1), 0)[..., None]; mancha = r(26)[..., None]; fina = r(7)[..., None]
    return np.clip(x * (1 + poro * .03 + fina * .006) * (1 + mancha * np.array([.005, .011, .014])), 0, 255)
if __name__ == '__main__':
    E = B.Esqueleto(sys.argv[2]); so = sys.argv[5:]; os.makedirs(sys.argv[3], exist_ok=True)
    L = json.load(open(sys.argv[4]))['bonecos']; m1 = next(r for r in L if r['nome'] == 'm1')
    L.append({**m1, 'nome': 'm4', 'pele': {'young_african_female': .8, 'young_caucasian_female': .2}, 'corCabelo': [.16, .12, .1]})  # outra pessoa na mesma malha
    for r in L:
        if so and r['nome'] not in so: continue
        r['atlas'] = 2048; at = np.asarray(B.montar(E, r)['atlas']).astype(float).copy(); R = np.random.default_rng(len(r['nome']) + ord(r['nome'][-1]))
        for x0, y0, x1, y1 in ((0, 0, 748, 1450), (748, 0, 1448, 700)): at[y0:y1, x0:x1, :3] = pele(at[y0:y1, x0:x1], R)
        x0, y0, x1, y1 = 748, 700, 2048, 2000; c = at[y0:y1, x0:x1, :3]; Y, X = np.mgrid[0:y1 - y0, 0:x1 - x0]; trama = np.sin((X + Y) * 2.1) * .5 + R.normal(0, 1, X.shape) * .6; at[y0:y1, x0:x1, :3] = np.clip(c * (1 + trama[..., None] * .03), 0, 255)  # trama do tecido
        Image.fromarray(np.uint8(at), 'RGBA').save(f'{sys.argv[3]}/{r["nome"]}.webp', quality=86, alpha_quality=95, exact=True); print(r['nome'], os.path.getsize(f'{sys.argv[3]}/{r["nome"]}.webp') // 1024, 'KB')
