// Os arranha-céus da beira-mar: embasamento com loja e garagem, deque com piscina e a torre fina com varanda de vidro. A planta da torre é um contorno qualquer (reto, curvo, em proa), e cada andar repete o contorno.
import { loja } from './predios.js'; import { sorteio } from './kit.js';
const PI = Math.PI, BRANCO = [0xf1efe9, 0xe9e6de, 0xf4f3f0, 0xe4e2dc], TOM = [0x8a6a4c, 0x4a5560, 0xb59a78, 0x2f3a42, 0x9aa7ad, 0xc7b79c], VID = [0x35525f, 0x2c4552, 0x46626b, 0x3d5a55], PD = 3.05;
// contorno da torre, no sentido em que a frente (z maior) vai da esquerda para a direita. liso: o trecho é parede com janela, sem varanda
function planta(f, w, d) {
  const P = [], a = w / 2, b = d / 2, arco = (cx, cz, r, t0, t1, n) => { for (let i = 0; i <= n; i++) { const t = t0 + (t1 - t0) * i / n; P.push([cx + Math.sin(t) * r, cz + Math.cos(t) * r]); } };
  if (f === 1) { const r = Math.min(a, b) * .62; arco(a - r, b - r, r, 0, PI / 2, 4); arco(a - r, -b + r, r, PI / 2, PI, 4); arco(-a + r, -b + r, r, PI, PI * 1.5, 4); arco(-a + r, b - r, r, PI * 1.5, PI * 2, 4); }
  else if (f === 2) { for (let i = 0; i < 26; i++) { const t = i / 26 * 2 * PI + .12, e = .62, s = Math.sin(t), c = Math.cos(t); P.push([a * Math.sign(s) * Math.abs(s) ** e, b * Math.sign(c) * Math.abs(c) ** e]); } }
  else if (f === 3) P.push([a * .25, b], [a, b * .55], [a, -b * .7], [a * .7, -b], [-a * .7, -b], [-a, -b * .7], [-a, b * .55], [-a * .25, b]);
  else P.push([a, b], [a, -b], [-a, -b], [-a, b]);
  // divide os lados compridos em vãos de uns 4 m
  const Q = []; P.forEach((p, i) => { const q = P[(i + 1) % P.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < .05) return; const n = Math.max(1, Math.round(l / 4.4)); for (let k = 0; k < n; k++) Q.push([p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n]); }); return Q;
}
export function medidas(L) { // as mesmas escolhas valem de perto e de longe
  const r = sorteio(L.i * 311 + 17), { w, d } = L, marco = L.marco, f = marco ? [0, 1, 0, 3, 2, 1, 0, 2][marco % 8] : [0, 0, 1, 2, 3, 1][r() * 6 | 0], base = L.miolo ? 1 : 2 + (r() * 3 | 0), dt = Math.min(d, 25), fino = L.an > 34 ? .8 : .86, tw = Math.max(12.5, w * fino - .8), td = Math.max(12.5, Math.min(dt - 2.4, 20)); return { f, base, h0: 5 + base * 2.9, tw: Math.min(tw, w - .8), td, cz: -1.6 - td / 2, cor: BRANCO[r() * 4 | 0], tom: TOM[r() * 6 | 0], vid: VID[r() * 4 | 0], cega: f === 0 || f === 3 ? r() < .6 : false, fuso: r() < .45, D: dt, an: L.an, marco, sem: r() * 1e6 | 0 };
}
export function arranha(o, L, alto, dentro) {
  const { w, d } = L, m = medidas(L), r = sorteio(m.sem), H0 = m.h0, H = H0 + .3 + m.an * PD, cx = w / 2, P = planta(m.f, m.tw, m.td).map(([x, z]) => [x + cx, z + m.cz]), n = P.length;
  // embasamento: loja na frente, garagem atrás de ripas, tudo com quina viva
  loja(o, w, 5, r, { dentro }); const S = dentro ? 6 : 3.4; o.solido(0, w, -m.D, -S, H0); o.solido(0, .35, -S, 0, H0); o.solido(w - .35, w, -S, 0, H0); o.solido(0, w, -S, 0, H0, 2.75);
  for (const [x, z, g, W] of [[w, 0, PI / 2, m.D], [w, -m.D, PI, w], [0, -m.D, -PI / 2, m.D]]) { o.entra(x, z, g); o.parede('reboco', 0, W, 0, H0, 0, [], { cor: m.cor }); o.escorre(0, W, H0, 3, 0, r, .5); o.sai(); }
  const ripa = r() < .5; for (let a = 0; a < m.base; a++) { const y = 5 + a * 2.9; o.caixa('concreto', 0, w, y, y + .34, -.25, .1, { cor: m.cor, sem: 'k' }); if (ripa) { o.quad('liso', [0, y + .34, -.22], [w, y + .34, -.22], [w, y + 2.9, -.22], [0, y + 2.9, -.22], { cor: 0x3a3d40 }); for (let x = .1; x < w; x += .55) o.caixa('liso', x, x + .13, y + .34, y + 2.9, -.2, .06, { cor: m.tom, sem: 'btk' }); } else { o.quad('vidro', [0, y + .34, -.12], [w, y + .34, -.12], [w, y + 2.9, -.12], [0, y + 2.9, -.12], { cor: m.vid }); for (let x = 0; x < w + .1; x += w / Math.round(w / 2.4)) o.caixa('metal', x - .04, x + .04, y + .34, y + 2.9, -.12, .02, { cor: 0xcfd3d4, sem: 'btk' }); } }
  // deque: piscina, guarda-corpo e verde
  o.quad('calcada', [0, H0, 0], [w, H0, 0], [w, H0, -m.D], [0, H0, -m.D], { cor: 0xe6ded0 }); o.caixa('concreto', 0, w, H0 - .3, H0 + .12, -.1, .14, { cor: m.cor, sem: 'k' }); o.quad('guarda', [.1, H0 + .1, -.02], [w - .1, H0 + .1, -.02], [w - .1, H0 + 1.1, -.02], [.1, H0 + 1.1, -.02], {}); for (let x = .4; x < w - 1; x += 2 + r() * 2.5) o.caixa('cerca', x, x + 1.1, H0, H0 + .7 + r() * .6, -.95, -.25, { du: r() * 3 });
  // a torre
  const vao = 1.5, dentroP = P.map(([x, z]) => { const X = x - cx, Z = z - m.cz, e = m.tw / 2, g = m.td / 2; return [cx + X * (e - vao) / e, m.cz + Z * (g - vao) / g]; }), lado = P.map(([x, z], i) => { const q = P[(i + 1) % n], nx = -(q[1] - z), nz = q[0] - x, l = Math.hypot(nx, nz); return [-nx / l, -nz / l]; }), liso = lado.map(([a, b]) => m.cega && Math.abs(a) > .9), pula = alto ? 1 : 2, FS = m.an, ult = FS - 1;
  const Fq = (mat, A, B, y0, y1, op) => o.quad(mat, [B[0], y0, B[1]], [A[0], y0, A[1]], [A[0], y1, A[1]], [B[0], y1, B[1]], op);
  // P anda no sentido horário visto de cima; a face de fora vai do seguinte para o atual
  for (let a = 0; a < FS; a += 1) { const y = H0 + .3 + a * PD, alta = a > 16 && pula > 1; for (let i = 0; i < n; i++) { const k = (i + 1) % n, A = P[i], B = P[k], a2 = dentroP[i], b2 = dentroP[k];
      if (liso[i]) { Fq('reboco', A, B, y - .3, y + PD - .3, { cor: m.cor }); const M = t => [A[0] + (B[0] - A[0]) * t + lado[i][0] * .02, A[1] + (B[1] - A[1]) * t + lado[i][1] * .02]; if (i % 2 === 0) Fq('vidro', M(.3), M(.7), y + .7, y + 2.1, { cor: m.vid }); continue; }
      Fq('liso', A, B, y - .34, y + .12, { cor: m.cor }); o.quad('reboco', [A[0], y - .3, A[1]], [B[0], y - .3, B[1]], [b2[0], y - .3, b2[1]], [a2[0], y - .3, a2[1]], { cor: 0xdad7cf, ao: [.85, .85, .5, .5], n: [0, -1, 0] }); if (a < 14) o.quad('liso', [B[0], y + .06, B[1]], [A[0], y + .06, A[1]], [a2[0], y + .06, a2[1]], [b2[0], y + .06, b2[1]], { cor: 0xcfc8ba, ao: [.9, .9, .6, .6], n: [0, 1, 0] });
      Fq('vidro', a2, b2, y, y + PD - .3, { cor: m.vid }); if (!alta) { Fq('guarda', A, B, y + .06, y + 1.05, {}); }
      if (a < 9 || a === ult) o.caixa('liso', b2[0] - .07, b2[0] + .07, y, y + PD - .3, b2[1] - .07, b2[1] + .07, { cor: m.cor, sem: 'bt' }); } }
  // fitas verticais que sobem o prédio todo
  if (m.fuso) for (let i = 0; i < n; i += Math.max(2, n / 6 | 0)) { const [x, z] = P[i], q = .22; o.caixa('liso', x - q, x + q, H0, H + .6, z - q, z + q, { cor: m.tom, sem: 'b' }); } if (m.cega) for (const s of [-1, 1]) { const X = cx + s * (m.tw / 2 + .02); o.caixa('reboco', X - .25, X + .25, H0, H + 1.4, m.cz - 1.6, m.cz + 1.6, { cor: m.tom, sem: 'b' }); }
  // tampa e coroa
  const teto = (R, y, cor) => { const c = [cx, y, m.cz]; for (let i = 0; i < n; i++) { const A = R[i], B = R[(i + 1) % n]; o.tri('concreto', [B[0], y, B[1]], [A[0], y, A[1]], c, cor); } }, enc = k => P.map(([x, z]) => [cx + (x - cx) * k, m.cz + (z - m.cz) * k]); for (let i = 0; i < n; i++) Fq('liso', P[i], P[(i + 1) % n], H - .3, H + .9, { cor: m.cor }); teto(P, H + .3, 0xc9c5bc);
  const degrau = m.marco ? 3 : 1 + (r() * 2 | 0); let y = H + .3; for (let k = 0; k < degrau; k++) { const R = enc(.74 - k * .2), h = m.marco ? 5.5 : 3.6; for (let i = 0; i < n; i++) { Fq(k % 2 ? 'liso' : 'vidro', R[i], R[(i + 1) % n], y, y + h - .4, { cor: k % 2 ? m.cor : m.vid }); Fq('liso', R[i], R[(i + 1) % n], y + h - .4, y + h, { cor: m.cor }); } y += h; teto(R, y, 0xc9c5bc); }
  if (m.marco && m.marco < 6) { o.cano('metal', [cx, y, m.cz], [cx, y + 14, m.cz], .35, { cor: 0xe2e4e4, n: 8, r2: .06 }); y += 14; } else o.cano('metal', [cx, y, m.cz], [cx, y + 5, m.cz], .06, { cor: 0xc9cbcc, n: 5 }); o.caixa('neon', cx - .22, cx + .22, y + (m.marco ? 0 : 5), y + (m.marco ? .4 : 5.4), m.cz - .22, m.cz + .22, { cor: 0xff2a1a, sem: '' });
  o.solido(cx - m.tw / 2 + .6, cx + m.tw / 2 - .6, m.cz - m.td / 2 + .6, m.cz + m.td / 2 - .6, H, H0);
}
// de longe: o mesmo contorno, com os andares desenhados
export function longeArranha(o, L, vol) {
  const m = medidas(L), { w } = L, H = m.h0 + .3 + m.an * PD, cx = w / 2, P0 = planta(m.f, m.tw, m.td), P = P0.filter((p, i) => { const a = P0[(i + P0.length - 1) % P0.length], b = P0[(i + 1) % P0.length], c = (p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0]); return Math.abs(c) > .25; }).map(([x, z]) => [x + cx, z + m.cz]), n = P.length, K = 64 * (m.f === 2 || m.f === 1 ? 5 : 4) , cinza = [[.002, .99], [.004, .99], [.004, .995], [.002, .995]];
  vol(o, 0, w, -m.D, 0, m.h0, m.cor, -(L.y - L.mn) - .4); let u = 0; const anel = (R, y0, y1, uvs) => { for (let i = 0; i < n; i++) { const A = R[(i + 1) % n], B = R[i], l = Math.hypot(A[0] - B[0], A[1] - B[1]); o.quad('longe', [A[0], y0, A[1]], [B[0], y0, B[1]], [B[0], y1, B[1]], [A[0], y1, A[1]], { cor: m.cor, uv: uvs ? [[u, K], [u + l / 24, K], [u + l / 24, K + m.an / 8], [u, K + m.an / 8]] : cinza }); u += l / 24; } }, tampa = (R, y) => { for (let i = 0; i < n; i++) o.tri('longe', [R[(i + 1) % n][0], y, R[(i + 1) % n][1]], [R[i][0], y, R[i][1]], [cx, y, m.cz], 0xc4c0b8, [cinza[0], cinza[1], cinza[2]]); };
  anel(P, m.h0, H, true); anel(P, H, H + .9, false); tampa(P, H + .3); let y = H + .3; for (let k = 0; k < (m.marco ? 3 : 1); k++) { const R = P.map(([x, z]) => [cx + (x - cx) * (.74 - k * .2), m.cz + (z - m.cz) * (.74 - k * .2)]), h = m.marco ? 5.5 : 3.6; anel(R, y, y + h, false); y += h; tampa(R, y); } if (m.marco) o.quad('longe', [cx - .3, y, m.cz], [cx + .3, y, m.cz], [cx + .05, y + 14, m.cz], [cx - .05, y + 14, m.cz], { cor: 0xe2e4e4, uv: cinza });
  return H;
}
