// Via expressa em anel, à beira-mar: 3 faixas por sentido, mureta, guard-rail, acessos, placas, postes e o mar.
import * as THREE from 'three';
import { CONFIG as C } from './config.js';
import { relevoAgua, placas, PLACAS } from './texturas.js';
import { relogio } from './efeitos.js';

export const VIA = { meia: 370, raio: 200, larg: 14, faixas: [3.6, 7.2, 10.8], acesso: 31, cidade: 288 };
VIA.total = 8 * (VIA.meia - VIA.raio) + 2 * Math.PI * VIA.raio;
// Ponto do eixo a s metros. nx,nz aponta para fora (mar); a é o rumo.
export function eixo(s) {
  const reta = 2 * (VIA.meia - VIA.raio), arco = Math.PI * VIA.raio / 2, lado = reta + arco; s = ((s % VIA.total) + VIA.total) % VIA.total; const k = Math.floor(s / lado), t = s - k * lado, m = VIA.meia, r = VIA.raio; let x, z, a;
  if (t < reta) { x = m; z = -m + r + t; a = 0; } else { const f = (t - reta) / r; x = m - r + Math.cos(f) * r; z = m - r + Math.sin(f) * r; a = -f; }
  const g = k * Math.PI / 2, c = Math.cos(g), n = Math.sin(g); a -= g; return { x: x * c - z * n, z: x * n + z * c, a, nx: Math.cos(a), nz: -Math.sin(a) };
}
// Distância até o eixo: negativa do lado da cidade, positiva do lado do mar.
export function distVia(x, z) { const k = VIA.meia - VIA.raio, qx = Math.abs(x) - k, qz = Math.abs(z) - k; return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - VIA.raio; }
function fora(x, z) { const k = VIA.meia - VIA.raio, qx = Math.abs(x) - k, qz = Math.abs(z) - k; if (qx > 0 && qz > 0) { const l = Math.hypot(qx, qz); return [Math.sign(x) * qx / l, Math.sign(z) * qz / l]; } return qx > qz ? [Math.sign(x), 0] : [0, Math.sign(z)]; }
export const vao = (x, z, w) => Math.abs(Math.min(Math.abs(x), Math.abs(z)) - VIA.acesso) < w;
const MURETAS = [[-VIA.larg, 9, .78], [0, 15, .85], [VIA.larg, -1, .9]]; // [distância do eixo, meia abertura nos acessos, altura]
// Mureta que dá para pular (a da cidade e a do meio) a até `max` metros: { h, e (distância com sinal), nx, nz (para fora) }, ou null
export function muretaPerto(x, z, max) {
  if (Math.abs(x) < 300 && Math.abs(z) < 300 && distVia(x, z) < -25) return null; const d = distVia(x, z);
  for (const [d0, w, h] of MURETAS) { const e = d - d0; if (d0 < VIA.larg && Math.abs(e) < max && !vao(x, z, w)) { const [nx, nz] = fora(x, z); return { h, e, nx, nz }; } } return null;
}
// Empurrão das muretas em um círculo de raio r, ou null
export function mureta(x, z, r, y = 0) {
  if (Math.abs(x) < 300 && Math.abs(z) < 300 && distVia(x, z) < -25) return null; const d = distVia(x, z);
  if (d > VIA.larg) { const [nx, nz] = fora(x, z); return { nx: -nx, nz: -nz, fundo: d - VIA.larg + r + .2 }; }
  for (const [d0, w, h] of MURETAS) { const e = d - d0; if (Math.abs(e) < r + .2 && y < h - .2 && !vao(x, z, w)) { const [nx, nz] = fora(x, z), s = e < 0 ? -1 : 1; return { nx: nx * s, nz: nz * s, fundo: r + .2 - Math.abs(e) }; } } return null;
}
export function pisoVia(x, z) { // fora da cidade: pista e acessos em 0, gramado um pouco abaixo
  if (Math.abs(x) < VIA.cidade && Math.abs(z) < VIA.cidade) return 0; if (Math.abs(distVia(x, z)) < VIA.larg) return 0; return vao(x, z, 8) ? 0 : -.12;
}

export function criarRodovia(cena, k) { // k: ferramentas do mundo
  const { V, face, caixa, solto, setor, solido, palmas, R } = k, P = (s, d, y) => { const e = eixo(s); return V(e.x + e.nx * d, y, e.z + e.nz * d); }, L = VIA.larg, N = 440, ds = VIA.total / N, GR = 22;
  const cl = v => Math.max(-VIA.cidade, Math.min(VIA.cidade, v));
  for (let i = 0; i < N; i++) {
    setor('via' + Math.floor(i / GR)); const s = i * ds, t = s + ds, e = eixo(s + ds / 2), chapa = (n, d0, d1, y, m) => solto(n, P(s, d1, y), P(s, d0, y), P(t, d0, y), P(t, d1, y), m);
    chapa('asfalto', -L, L, 0, 9); chapa('calcada', L, L + 3, .02, 3);
    const a = P(s, -L, -.12), b = P(t, -L, -.12); solto('grama', a, V(cl(a.x), -.12, cl(a.z)), V(cl(b.x), -.12, cl(b.z)), b, 6);
    for (const q of [-1, 1]) { chapa('branco', q * 12.75 - .09, q * 12.75 + .09, .014); chapa('amarelo', q * 1.55 - .08, q * 1.55 + .08, .014); if (i % 2) for (const f of [5.4, 9]) chapa('branco', q * f - .08, q * f + .08, .014); }
    const muro = (d, base, topo, h, cor) => { for (const q of [-1, 1]) face(cor, P(s, d + q * base, 0), P(t, d + q * base, 0), P(t, d + q * topo, h), P(s, d + q * topo, h), 0, 0, 1, 1); face(cor, P(s, d + topo, h), P(s, d - topo, h), P(t, d - topo, h), P(t, d + topo, h), 0, 0, 1, 1); };
    if (!vao(e.x, e.z, 15)) muro(0, .32, .1, .85, 'claro');
    muro(L, .3, .12, .9, 'claro'); face('guia', P(s, L + 3, .02), P(t, L + 3, .02), P(t, L + 3.4, -3), P(s, L + 3.4, -3), 0, 0, 1, 1);
    if (!vao(e.x, e.z, 9)) { face('metalClaro', P(s, -L, .42), P(t, -L, .42), P(t, -L, .78), P(s, -L, .78), 0, 0, 1, 1); if (i % 2) caixa('metal', P(s, -L - .1, 0).x, 0, P(s, -L - .1, 0).z, .12, .75, .12); }
  }
  // acessos: a rua da cidade segue até a pista
  for (const eixoX of [0, 1]) for (const lado of [-1, 1]) for (const q of [-1, 1]) {
    const c = q * VIA.acesso, a = VIA.cidade - .5, b = VIA.meia - L + .5, Q = (l, d) => eixoX ? V(lado * d, 0, c + l) : V(c + l, 0, lado * d); setor(`ac${eixoX}${lado}`); solto('asfalto', Q(-8, a), Q(8, a), Q(8, b), Q(-8, b), 9);
    for (let d = a + 2; d < b - 4; d += 6) solto('amarelo', ...[[-.1, d], [.1, d], [.1, d + 3], [-.1, d + 3]].map(([l, e]) => Q(l, e).setY(.014)));
    for (const l of [-10.5, 10.5]) for (const d of [a + 14, a + 38]) { const p = Q(l, d); palmas.push([p.x, p.z, `ac${eixoX}${lado}`, -.12]); }
  }
  // pórticos com placas verdes
  for (let i = 0; i < 8; i++) {
    const s = (i + .22) * VIA.total / 8, e = eixo(s), g = Math.floor(s / ds / GR); setor('via' + g); for (const q of [-1, 1]) { const p = P(s, q * (L + .9), 0); caixa('metal', p.x, 0, p.z, .35, 7.4, .35); }
    for (const y of [6.5, 7.3]) for (const w of [.12]) { const a = P(s, -L - .9, y), b = P(s, L + .9, y); for (const [o, h] of [[0, .14]]) face('metal', a, b, b.clone().setY(y + h), a.clone().setY(y + h), 0, 0, 1, 1); }
    for (const q of [-1, 1]) { const n = (i + (q > 0 ? 3 : 0)) % PLACAS.length, u = (n % 2) / 2, v = 1 - (Math.floor(n / 2) + 1) / 2, c = q * 7.2, w = 3.6, fr = q < 0 ? -.14 : .14, tx = Math.sin(e.a) * fr, tz = Math.cos(e.a) * fr, m = (d, y) => { const p = P(s, d, y); p.x += tx; p.z += tz; return p; }; const [d0, d1] = q < 0 ? [c + w, c - w] : [c - w, c + w]; face('placas', m(d0, 5.3), m(d1, 5.3), m(d1, 8.3), m(d0, 8.3), u, v, u + .5, v + .5); }
  }
  for (let i = 0; i < 46; i++) { const s = (i + .5) * VIA.total / 46; if (i % 2) { const p = P(s, -L - 9 - R() * 8, 0); if (!vao(p.x, p.z, 14)) palmas.push([p.x, p.z, 'vp' + Math.floor(i / 8), -.12]); } }
  // postes duplos no canteiro
  const pecas = [], cx = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z), NP = 62, lamp = new THREE.InstancedMesh(new THREE.BoxGeometry(1, .1, .3).translate(4.4, 9.15, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 3.6, 2) }), NP * 2), o = new THREE.Object3D(), luzes = [];
  const corpo = k.juntar([cx(.2, 9, .2, 0, 4.5, 0), cx(9.4, .12, .14, 0, 9.2, 0)]), post = new THREE.InstancedMesh(corpo, new THREE.MeshStandardMaterial({ color: 0x4a4543, roughness: .5, metalness: .4 }), NP); let np = 0;
  for (let i = 0; i < NP; i++) { const e = eixo((i + .5) * VIA.total / NP); if (vao(e.x, e.z, 16)) continue; o.position.set(e.x, 0, e.z); o.rotation.y = e.a; o.updateMatrix(); post.setMatrixAt(np, o.matrix); lamp.setMatrixAt(np * 2, o.matrix); o.rotation.y += Math.PI; o.updateMatrix(); lamp.setMatrixAt(np * 2 + 1, o.matrix); for (const q of [4.4, -4.4]) luzes.push({ x: e.x + e.nx * q, y: 9.15, z: e.z + e.nz * q, chao: 0, r: 11 }); np++; } post.count = np; lamp.count = np * 2; for (const m of [post, lamp]) { m.frustumCulled = false; cena.add(m); } post.castShadow = true;
  // mar
  const agua = relevoAgua(); agua.repeat.set(110, 110); const mar = new THREE.Mesh(new THREE.PlaneGeometry(2000, 2000).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x1f6078, roughness: .28, metalness: 0, normalMap: agua, normalScale: new THREE.Vector2(.5, .5), envMapIntensity: .7 })); mar.position.y = -2.4; cena.add(mar);
  return { postes: luzes, lampada: lamp.material, atualizar(x, z) { agua.offset.set(relogio.value * .012, relogio.value * .02); const d = distVia(x, z); mar.visible = d > -230; post.visible = lamp.visible = d > -200; } };
}
