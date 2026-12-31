// Lataria curva: a carroceria é uma superfície só, esticada sobre "costelas" ao longo do carro.
// Cada costela: [z, meia largura, fundo, linha de cintura, teto]. Desenhos próprios, sem marca.
import * as THREE from 'three';
const COUPE = [[2.24, .6, .3, .5, .54], [2.1, .8, .24, .6, .63], [1.75, .91, .2, .73, .74], [1.3, .945, .2, .81, .82], [.88, .92, .2, .85, .89], [.32, .9, .2, .89, 1.19], [-.15, .91, .2, .9, 1.28], [-.6, .93, .2, .91, 1.26], [-1.1, .965, .2, .93, 1.12], [-1.6, .98, .22, .92, .97], [-2, .94, .28, .85, .885], [-2.24, .8, .34, .75, .78]];
const SEDA = [[2.3, .74, .32, .62, .66], [2.18, .86, .27, .72, .75], [1.75, .9, .24, .82, .84], [1.3, .91, .24, .87, .89], [.95, .9, .24, .9, .94], [.4, .89, .24, .92, 1.33], [0, .89, .24, .93, 1.42], [-.6, .89, .24, .94, 1.42], [-1.05, .9, .24, .95, 1.36], [-1.6, .9, .25, .96, 1.0], [-2.1, .88, .29, .95, .98], [-2.32, .78, .34, .87, .9]];
const cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
const suave = (l, t) => { const n = l.length - 1, i = Math.min(n - 1, Math.floor(t)), f = t - i, p = k => l[Math.max(0, Math.min(n, k))]; return l[i].map((_, k) => cr(p(i - 1)[k], p(i)[k], p(i + 1)[k], p(i + 2)[k], f)); };

export function lataria(tipo, fino) {
  const esp = tipo === 'esportivo', C = esp ? COUPE : SEDA, SZ = fino ? 5 : 3, SU = fino ? 4 : 2, NZ = (C.length - 1) * SZ, NU = 16 * SU, P = [], U = [], rodas = esp ? [1.38, -1.35] : [1.4, -1.35], RA = esp ? .41 : .39, ry = esp ? .35 : .33;
  const janela = esp ? [-1.12, .66] : [-1.3, .76], frente = esp ? [.28, .84] : [.36, .9], tras = esp ? [-1.48, -.74] : [-1.55, -1.02];
  for (let i = 0; i <= NZ; i++) {
    const [z, w, yb, cin, topo] = suave(C, i / SZ), a = topo - cin, meia = [[w * .88, yb], [w * .985, yb + .07], [w, (yb + cin) * .5], [w * .985, cin - .06], [w * .915, cin], [w * .86, cin + a * .16], [w * .73, cin + a * .8], [w * .5, topo], [0, topo + .012]], todos = [...meia, ...meia.slice(0, 8).reverse().map(([x, y]) => [-x, y])];
    for (let j = 0; j <= NU; j++) { const [x, y] = suave(todos, j / SU); P.push([x, y, z, cin, topo]); }
  }
  const G = new THREE.BufferGeometry(), idx = [], id = (i, j) => i * (NU + 1) + j; for (let i = 0; i < NZ; i++) for (let j = 0; j < NU; j++) idx.push(id(i, j), id(i, j + 1), id(i + 1, j), id(i, j + 1), id(i + 1, j + 1), id(i + 1, j));
  G.setAttribute('position', new THREE.Float32BufferAttribute(P.flatMap(p => p.slice(0, 3)), 3)); G.setIndex(idx); G.computeVertexNormals(); const N = G.attributes.normal, t = new THREE.Vector3().fromBufferAttribute(N, id(NZ >> 1, NU >> 1)), sinal = t.y < 0 ? -1 : 1;
  const saida = { tinta: { p: [], n: [], k: [] }, vidro: { p: [], n: [], k: [] } };
  const nc = (y, z) => { for (const r of rodas) { const d = Math.hypot(z - r, y - ry); if (d < RA) return [r, d]; } };
  for (let k = 0; k < idx.length; k += 3) {
    const t3 = sinal > 0 ? [idx[k], idx[k + 1], idx[k + 2]] : [idx[k], idx[k + 2], idx[k + 1]], m = [0, 1, 2, 3, 4].map(c => (P[t3[0]][c] + P[t3[1]][c] + P[t3[2]][c]) / 3), [x, y, z, cin, topo] = m; if (!fino && Math.abs(x) > .5 && y < .82 && nc(y, z)) continue; // caixa de roda
    const u = Math.min(...[t3.reduce((s, v) => s + v % (NU + 1), 0) / 3 / SU].flatMap(q => [q, 16 - q])), vid = topo - cin > .05 && y > cin + .025 && ((u < 6.15 && z > janela[0] && z < janela[1] && y < topo - .045 && Math.abs(z + .32) > .045) || (u > 6.6 && (z > frente[0] && z < frente[1] || z > tras[0] && z < tras[1]))), S = vid && !fino ? saida.vidro : saida.tinta;
    for (const v of t3) { let [a, b, c] = P[v]; const q = !fino && Math.abs(a) > .5 && b < .85 && nc(b, c); if (q) { const f = RA / Math.max(q[1], .01); b = ry + (b - ry) * f; c = q[0] + (c - q[0]) * f; } S.p.push(a, b, c); { const w = v % (NU + 1) / SU; S.k.push(Math.min(w, 16 - w), P[v][3], P[v][4]); } S.n.push(N.getX(v) * sinal, N.getY(v) * sinal, N.getZ(v) * sinal); }
  }
  for (const [i, s] of [[0, 1], [NZ, -1]]) for (let j = 0; j < NU; j++) { const a = P[id(i, j)], b = P[id(i, j + 1)], c = [0, (C[i ? 11 : 0][2] + C[i ? 11 : 0][4]) / 2, a[2] + s * .03]; for (const q of s > 0 ? [a, b, c] : [b, a, c]) { saida.tinta.p.push(...q.slice(0, 3)); saida.tinta.k.push(3, 9, 9); saida.tinta.n.push(0, 0, s); } }
  const geo = o => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(o.n, 3)); if (o.k) g.setAttribute('k', new THREE.Float32BufferAttribute(o.k, 3)); return g; };
  // faixa que acompanha a curva da ponta do carro (lanterna, para-choque)
  const largura = z => { let a = 0, b = NZ / SZ; for (let k = 0; k < 24; k++) { const m = (a + b) / 2; if (suave(C, m)[0] > z) a = m; else b = m; } return suave(C, a)[1]; };
  function faixa(lado, y, h, zi, x0 = 0, folga = .012) { const ponta = lado > 0 ? C[0][0] : C[11][0], L = []; for (let k = 0; k <= 5; k++) { const z = zi + (ponta - zi) * k / 5; L.push([largura(z) + folga, z]); } const wp = L[5][0]; for (const f of [.66, .33, 0]) if (wp * f >= x0) L.push([wp * f, ponta + lado * (.02 + .012 * (1 - f))]); if (x0) L.push([x0, ponta + lado * .03]); const p = [], n = []; for (const s of [1, -1]) for (let i = 0; i < L.length - 1; i++) { const [a, b] = [L[i], L[i + 1]], q = [[a[0] * s, y, a[1]], [b[0] * s, y, b[1]], [b[0] * s, y + h, b[1]], [a[0] * s, y + h, a[1]]], o = s * lado > 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3], nx = Math.abs(b[1] - a[1]), nz = Math.abs(a[0] - b[0]), l = Math.hypot(nx, nz) || 1; for (const k of o) { p.push(...q[k]); n.push(s * nx / l, 0, lado * nz / l); } } return geo({ p, n }); }
  return { tinta: geo(saida.tinta), vidro: geo(saida.vidro), faixa, rodas, RA, ry, janela, frente, tras, ponta: [C[0][0], C[11][0]] };
}
