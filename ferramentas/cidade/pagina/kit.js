// Ferramentas de construção: tudo que é do mesmo material dentro de um pedaço da cidade vira uma malha só.
// Cada lote tem seu próprio eixo: x para a direita de quem olha da rua, z negativo para dentro do lote, y para cima.
import * as THREE from 'three';
const C = new THREE.Color(), PI = Math.PI;
export const sorteio = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// quantos metros cada textura cobre
export const LADO = { reboco: 3, tijolo: 2, baiano: 2, bloco: 2, concreto: 4, telha: 2, aco: 1, calcada: 4, paulista: 2.4, asfalto: 4, grama: 5, cerca: 1.7, terra: 2.5, areia: 3, casca: 1.2, liso: 1, metal: 1, vidro: 1 };
export class Obra {
  constructor(solidos) { this.m = new Map(); this.S = solidos; this.f = { x: 0, y: 0, z: 0, s: 0, c: 1 }; this.pilha = []; }
  // entra num eixo novo, relativo ao atual
  entra(x, z, giro = 0, y = 0) { const f = this.f, a = Math.atan2(f.s, f.c) + giro; this.pilha.push(f); this.f = { x: f.x + x * f.c + z * f.s, y: f.y + y, z: f.z - x * f.s + z * f.c, s: Math.sin(a), c: Math.cos(a) }; return this; }
  sai() { this.f = this.pilha.pop(); return this; }
  mundo(x, y, z) { const f = this.f; return [f.x + x * f.c + z * f.s, f.y + y, f.z - x * f.s + z * f.c]; }
  buf(mat) { let b = this.m.get(mat); if (!b) this.m.set(mat, b = { p: [], n: [], u: [], c: [], i: [] }); return b; }
  // quatro cantos no sentido anti-horário vistos de fora. uv: lista, ou nada para medir em metros. ao: claridade de cada canto
  quad(mat, a, b, c, d, { cor = 0xffffff, uv, ao = [1, 1, 1, 1], du = 0, dv = 0, n } = {}) {
    const B = this.buf(mat), f = this.f, k = B.p.length / 3, ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; if (n) [nx, ny, nz] = n;
    if (mat === 'vidro' && !uv) { const w = Math.hypot(ux, uy, uz), h = Math.hypot(vx, vy, vz), id = (this.jan = (this.jan || 0) + 1) * 37 % 251 * 64, q = Math.min(63, Math.floor(w)) * 64; uv = [[id, q], [id + Math.min(63, w), q], [id + Math.min(63, w), q + Math.min(63, h)], [id, q + Math.min(63, h)]]; }
    C.set(cor); const L = LADO[mat] || 1, P = [a, b, c, d]; for (let i = 0; i < 4; i++) { const q = P[i]; B.p.push(f.x + q[0] * f.c + q[2] * f.s, f.y + q[1], f.z - q[0] * f.s + q[2] * f.c); B.n.push(nx * f.c + nz * f.s, ny, -nx * f.s + nz * f.c); B.c.push(C.r * ao[i], C.g * ao[i], C.b * ao[i]); if (uv) B.u.push(uv[i][0], uv[i][1]); else if (Math.abs(ny) > .8) B.u.push((q[0] + du) / L, (-q[2] + dv) / L); else if (Math.abs(nx) > Math.abs(nz)) B.u.push((-q[2] * Math.sign(nx) + du) / L, (q[1] + dv) / L); else B.u.push((q[0] * Math.sign(nz || 1) + du) / L, (q[1] + dv) / L); }
    B.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  // sem: faces que ninguém vê (b baixo, t topo, f frente, k fundo, e esquerda, d direita). pe: escurece junto do chão
  caixa(mat, x0, x1, y0, y1, z0, z1, { cor, sem = 'b', pe = 0, topo, du = 0, dv = 0 } = {}) {
    const o = { cor, du, dv, ao: pe ? [1 - pe, 1 - pe, 1, 1] : undefined }, T = { cor: topo ?? cor, du, dv };
    if (!sem.includes('f')) this.quad(mat, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], o); if (!sem.includes('k')) this.quad(mat, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], o);
    if (!sem.includes('e')) this.quad(mat, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], o); if (!sem.includes('d')) this.quad(mat, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], o);
    if (!sem.includes('t')) this.quad(mat, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], T); if (!sem.includes('b')) this.quad(mat, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], { cor, ao: [.6, .6, .6, .6] });
  }
  // cano entre dois pontos
  cano(mat, a, b, r, { cor, n = 6, r2 = r, tampa } = {}) {
    const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), u = Math.abs(d.y) > .9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0), x = new THREE.Vector3().crossVectors(d, u).normalize(), y = new THREE.Vector3().crossVectors(d, x), B = this.buf(mat), f = this.f, k = B.p.length / 3, pt = (o, R, s, c) => [o[0] + (x.x * c + y.x * s) * R, o[1] + (x.y * c + y.y * s) * R, o[2] + (x.z * c + y.z * s) * R]; C.set(cor ?? 0xffffff); const L = LADO[mat] || 1, H = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    for (let i = 0; i <= n; i++) { const s = Math.sin(i / n * 2 * PI), c = Math.cos(i / n * 2 * PI), nx = x.x * c + y.x * s, ny = x.y * c + y.y * s, nz = x.z * c + y.z * s; for (const [o, R, v] of [[a, r, 0], [b, r2, H / L]]) { const q = pt(o, R, s, c); B.p.push(f.x + q[0] * f.c + q[2] * f.s, f.y + q[1], f.z - q[0] * f.s + q[2] * f.c); B.n.push(nx * f.c + nz * f.s, ny, -nx * f.s + nz * f.c); B.u.push(i / n * 2, v); B.c.push(C.r, C.g, C.b); } if (i < n) { const q = k + i * 2; B.i.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); } }
    if (tampa) for (let i = 1; i < n - 1; i++) { const q = j => pt(b, r2, Math.sin(j / n * 2 * PI), Math.cos(j / n * 2 * PI)); this.tri(mat, q(0), q(i), q(i + 1), cor); }
  }
  tri(mat, a, b, c, cor = 0xffffff, uv) { const B = this.buf(mat), f = this.f, k = B.p.length / 3, n = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).cross(new THREE.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2])).normalize(), L = LADO[mat] || 1; C.set(cor); [a, b, c].forEach((q, i) => { B.p.push(f.x + q[0] * f.c + q[2] * f.s, f.y + q[1], f.z - q[0] * f.s + q[2] * f.c); B.n.push(n.x * f.c + n.z * f.s, n.y, -n.x * f.s + n.z * f.c); B.c.push(C.r, C.g, C.b); if (uv) B.u.push(...uv[i]); else B.u.push((Math.abs(n.x) > Math.abs(n.z) ? q[2] : q[0]) / L, (Math.abs(n.y) > .8 ? q[2] : q[1]) / L); }); B.i.push(k, k + 1, k + 2); }
  // parede de frente (no plano z) com vãos: [x0, x1, y0, y1]. Os vãos ganham espessura
  parede(mat, x0, x1, y0, y1, z, vaos = [], { cor, fundo = .16, pe = .3, du = 0, borda } = {}) {
    const X = [x0, x1], Y = [y0, y1]; if (y1 - y0 > 1.4 && pe) Y.push(y0 + .7); for (const v of vaos) { X.push(v[0], v[1]); Y.push(v[2], v[3]); } const o = a => [...new Set(a)].sort((p, q) => p - q), xs = o(X), ys = o(Y);
    for (let j = 0; j < ys.length - 1; j++) { const a = ys[j], b = ys[j + 1]; let i = 0; while (i < xs.length - 1) { const m = (xs[i] + xs[i + 1]) / 2, k = (a + b) / 2, furo = u => vaos.some(v => u > v[0] && u < v[1] && k > v[2] && k < v[3]); if (furo(m)) { i++; continue; } let e = i + 1; while (e < xs.length - 1 && !furo((xs[e] + xs[e + 1]) / 2)) e++; const s = y => pe ? 1 - pe * Math.max(0, 1 - (y - y0) / .7) : 1; this.quad(mat, [xs[i], a, z], [xs[e], a, z], [xs[e], b, z], [xs[i], b, z], { cor, du, ao: [s(a), s(a), s(b), s(b)] }); i = e; } }
    const c = borda ?? cor; for (const [a, b, p, q] of vaos) { const F = z - fundo; this.quad(mat, [a, p, z], [a, p, F], [a, q, F], [a, q, z], { cor: c, ao: [1, .6, .6, 1] }); this.quad(mat, [b, p, F], [b, p, z], [b, q, z], [b, q, F], { cor: c, ao: [.6, 1, 1, .6] }); this.quad(mat, [a, q, F], [b, q, F], [b, q, z], [a, q, z], { cor: c, ao: [.5, .5, .8, .8] }); if (p > y0 + .02) this.quad(mat, [a, p, z], [b, p, z], [b, p, F], [a, p, F], { cor: c }); }
  }
  // sujeira escorrendo, colada na parede
  escorre(x0, x1, y1, h, z, r, forca = 1) { const u = r() * 3; this.quad('escorrido', [x0, y1 - h, z + .012], [x1, y1 - h, z + .012], [x1, y1, z + .012], [x0, y1, z + .012], { uv: [[u, 0], [u + (x1 - x0) / 5, 0], [u + (x1 - x0) / 5, 1], [u, 1]], ao: [forca, forca, forca, forca] }); }
  solido(x0, x1, z0, z1, h, y0 = 0, mais) { const f = this.f, [x, , z] = this.mundo((x0 + x1) / 2, 0, (z0 + z1) / 2); this.S.push({ x, z, s: f.s, c: f.c, hx: Math.abs(x1 - x0) / 2, hz: Math.abs(z1 - z0) / 2, h: h + f.y, y0: y0 + f.y, cor: 0xb5ada0, ...mais }); }
  malhas(M, grupo) { for (const [n, b] of this.m) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); { const n = b.n, d = new Int8Array(n.length); for (let i = 0; i < d.length; i++) d[i] = Math.round(n[i] * 127); g.setAttribute('normal', new THREE.BufferAttribute(d, 3, true)); } g.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2)); { const c = b.c, d = new Uint8ClampedArray(c.length); for (let i = 0; i < d.length; i++) d[i] = c[i] * 255; g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(d.buffer), 3, true)); } g.setIndex(b.p.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(b.i, 1) : new THREE.Uint16BufferAttribute(b.i, 1)); const o = new THREE.Mesh(g, M[n]); o.receiveShadow = true; o.userData.projeta = !['escorrido', 'vidro', 'pintura', 'remendo', 'letra', 'trilho'].includes(n); o.renderOrder = n === 'escorrido' || n === 'pintura' ? 3 : n === 'trilho' ? 2 : n === 'remendo' ? 1 : 0; o.matrixAutoUpdate = false; grupo.add(o); } this.m.clear(); return grupo; }
}
