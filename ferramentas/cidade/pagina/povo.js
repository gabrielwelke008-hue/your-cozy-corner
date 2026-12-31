// O povo da rua: gente andando na calçada, que foge, se encolhe, apanha, cai e larga dinheiro. Usa o mesmo corpo e o mesmo controle do jogador.
import * as THREE from 'three';
import { Corpo } from './corpo.js'; import { Controle } from './controle.js'; import { raioPessoa } from './inimigos.js'; import { criarArmas } from './armas.js'; import { criarPessoas } from './gente.js'; import { M as MAPA } from './mapa.js'; import { guia } from './pista.js'; import { rotina, parado, maos, calmo } from './rotina.js';
const V = THREE.Vector3, volta = a => Math.atan2(Math.sin(a), Math.cos(a)), sorte = (a, b) => a + Math.random() * (b - a);
// calçadas: cada contorno de quadra, puxado para dentro da calçada
function calcadas() {
  const L = [], C = new Map(), k = (x, z) => Math.floor(x / 40) * 4096 + Math.floor(z / 40);
  for (const g of MAPA.guias) { const n = g.length / 2, P = []; let ux = 1e9, uz = 1e9; for (let i = 0; i < n; i++) { const a = Math.max(0, i - 1) * 2, c = Math.min(n - 1, i + 1) * 2, dx = g[c] - g[a], dz = g[c + 1] - g[a + 1], l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l, x = g[i * 2], z = g[i * 2 + 1], s = guia(x + nx * 1.2, z + nz * 1.2) < guia(x - nx * 1.2, z - nz * 1.2) ? 1 : -1, X = x + nx * s * 1.75, Z = z + nz * s * 1.75; if (guia(X, Z) > -.8 || Math.hypot(X - ux, Z - uz) < 2.4 || Math.max(Math.abs(X), Math.abs(Z)) > MAPA.lim - 12) continue; ux = X; uz = Z; P.push([X, Z]); }
    if (P.length < 8) continue; const id = L.push({ P, fecha: Math.hypot(P[0][0] - P[P.length - 1][0], P[0][1] - P[P.length - 1][1]) < 14 }) - 1; P.forEach(([x, z], i) => { const q = k(x, z); if (!C.has(q)) C.set(q, []); C.get(q).push([id, i]); }); }
  return { L, perto(x, z, de, ate, livre) { const l = [], r = Math.ceil(ate / 40); for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) for (const q of C.get(k(x + a * 40, z + b * 40)) || []) { const p = L[q[0]].P[q[1]], d = Math.hypot(p[0] - x, p[1] - z); if (d > de && d < ate) l.push(q); } for (let n = 0; n < 30 && l.length; n++) { const q = l[Math.random() * l.length | 0], p = L[q[0]].P[q[1]]; if (!livre || livre(...p)) return q; } return null; } };
}
const OCO = () => ({ pistola: { userData: { suporte: {} } }, rifle: { userData: { suporte: {} } } });
export class Pessoa {
  constructor(povo, DD, tipo, armado) {
    Object.assign(this, { povo, DD, tipo, vida: 100, est: 'fora', t: 0, sobra: 0 }); this.corpo = new Corpo(DD); this.armas = armado ? criarArmas(this.corpo) : OCO(); this.J = new Controle(this.corpo, povo.mundo, this.armas); this.J.semCapa = true; if (DD.clipes.anda2 && Math.random() < .5) this.J.passada = 'anda2'; this.J.corta = true; this.J.aoLargar = a => povo.aoLargar && povo.aoLargar(a, this); povo.cena.add(this.corpo.g); this.corpo.g.visible = false; this.sombra = { dono: this.J, x: 1e4, z: 1e4, caido: true, leva: (dx, dz, f) => this.golpe(dx, dz, f) }; povo.mundo.gente.push(this.sombra); this.vez = Math.random() * 6 | 0;
  }
  nasce(x, z, a = Math.random() * 6) { const K = this.J; K.p.set(x, 0, z); K.y = this.povo.mundo.solo(x, z); K.v.set(0, 0, 0); K.a = a; K.ac = K.ar = K.rec = K.peek = null; K.chao = true; K.levanta = K.vy = 0; K.agachado = K.mira = K.rapido = false; K.arma = 'nada'; this.vida = 100; this.sombra.caido = false; this.preso = 0; this.sobra = 0; this.roubado = false; this.ligando = 0; this.via = null; this.corpo.g.visible = true; this.est = 'anda'; this.novo = true; }
  some() { if (this.morador) { this.povo.vida.solta(this); this.morador.fora = true; } this.est = 'fora'; this.corpo.g.visible = false; this.sombra.caido = true; this.sombra.x = 1e4; }
  get fora() { return this.est === 'fora'; } get vivo() { return this.est !== 'fora' && this.est !== 'morto'; }
  naCalcada(q) { this.via = this.povo.calca.L[q[0]]; this.i = q[1]; this.dir = Math.random() < .5 ? 1 : -1; }
  morre(d) { const K = this.J; K.morrer(d.x * Math.cos(K.a) - d.z * Math.sin(K.a) || .1); this.est = 'morto'; this.t = 25; this.sombra.caido = true; this.povo.aoCair(this); }
  // tiro
  leva(parte, d, forte) { if (!this.vivo) return; this.vida -= (parte === 'cabeca' ? 100 : parte === 'tronco' ? forte ? 48 : 38 : 22) * (d.peso ?? 1); this.corpo.tranco = 1.6; if (this.vida <= 0) { this.povo.crime(this.lei ? 'mataPolicial' : 'mata', this); this.morre(d); } else { this.povo.crime(this.lei ? 'ferePolicial' : 'fere', this); this.J.apanhar('apanha'); this.assusta(true); } }
  golpe(dx, dz, f) { if (!this.vivo) return; this.vida -= 9 + f * 7; if (this.vida <= 0) { this.povo.crime(this.lei ? 'mataPolicial' : 'mata', this); this.morre({ x: dx, z: dz }); } else { this.povo.crime(this.lei ? 'ferePolicial' : 'agride', this); this.J.apanhar(f > 2.4 ? 'derrubado' : 'apanha'); this.assusta(true); } }
  assusta(certo) { if (!this.vivo || this.lei || this.povo.reage?.enfrenta(this, certo)) return; this.vai = false; this.J.leva = null; this.par = null; if (this.est === 'foge') { this.t = Math.max(this.t, 8); return; } if (this.J.dancando) { if (!certo) return; this.J.pararDanca(); } if (!certo && !this.J.ac && Math.random() < .3) { this.J.medo(); this.est = 'encolhe'; this.t = sorte(5, 9); this.povo.fala(this, ['Não me machuca!', 'Pode levar tudo!', 'Calma, calma!']); return; } this.est = 'foge'; this.t = sorte(9, 14); this.povo.fala(this, this.povo.J.arma !== 'nada' ? ['Tá armado! Corre!', 'Não atira!', 'Socorro!', 'Tiro! Corre!'] : ['Socorro!', 'Corre!', 'Meu Deus!', 'Sai de perto de mim!']); const p = this.povo.J.p, P = this.via && this.via.P; if (P) { const n = P.length, a = P[(this.i + 2) % n], b = P[(this.i - 2 + n) % n]; this.dir = Math.hypot(a[0] - p.x, a[1] - p.z) > Math.hypot(b[0] - p.x, b[1] - p.z) ? 1 : -1; } }
  // para onde quer andar
  vontade(dt) {
    const re = this.povo.reage?.vontade(this, dt); if (re) return re; const vi = this.povo.vida?.vontade(this, dt); if (vi) return vi;
    if (this.est === 'para') { parado(this, dt); return [0, 0]; }
    const K = this.J, A = this.via, J = this.povo.J; if (this.est === 'encolhe') { if ((this.t -= dt) < 0 && !K.ac?.fica) { if (K.dancando) K.pararDanca(); this.est = 'foge'; this.t = 6; } return [0, 0]; } if (this.est === 'foge') { K.rapido = true; if ((this.t -= dt) < 0) { this.est = 'anda'; K.rapido = false; } }
    if (!A) { const q = this.povo.calca.perto(K.p.x, K.p.z, 0, 45); if (q) this.naCalcada(q); return [0, 0]; } let p = A.P[this.i]; if (Math.hypot(p[0] - K.p.x, p[1] - K.p.z) < 1.3) { const n = A.P.length; let i = this.i + this.dir; if (i < 0 || i >= n) { if (A.fecha) i = (i + n) % n; else { this.dir *= -1; i = this.i; } } this.i = i; p = A.P[i]; }
    const v = Math.hypot(K.v.x, K.v.z); this.preso = v < .25 && !K.ac ? this.preso + dt : Math.max(0, this.preso - dt); if (this.preso > 1.4) { this.preso = 0; this.dir *= -1; const n = A.P.length; this.i = (this.i + this.dir * 2 + n) % n; }
    let mx = p[0] - K.p.x, mz = p[1] - K.p.z, l = Math.hypot(mx, mz) || 1; mx /= l; mz /= l; const dx = K.p.x - J.p.x, dz = K.p.z - J.p.z, d = Math.hypot(dx, dz); if (d < 1.5 && !J.noCarro) { mx += dx / d * .9; mz += dz / d * .9; l = Math.hypot(mx, mz) || 1; mx /= l; mz /= l; } // desvia do jogador
    const f = this.est === 'foge' ? 1 : this.corre > 0 ? .8 : this.povo.pressa || .46; return [mx * f, mz * f];
  }
  olha() { return null; }
  passo(dt) {
    const K = this.J, M = this.povo.mundo; if (this.est === 'morto') { if ((this.t -= dt) < 0 && !this.povo.naTela(K.p.x, K.p.z)) return this.some(); if (this.t > 21) K.passo(dt, 0, 0, null); return; }
    this.povo.reage?.percebe(this, dt); const [mx, mz] = this.vontade(dt); if (this.fora) return; if (this.J.leva || this.tem) maos(this); K.passo(dt, mx, mz, this.olha(dt)); if (!K.noCarro) { const h = M.solo(K.p.x, K.p.z); if (K.y < h - 1.2 || !isFinite(K.y)) { K.y = h; K.v.set(0, 0, 0); } }
    const J = this.povo.J; if (!J.noCarro && Math.abs(J.y - K.y) < 1) { const x = K.p.x - J.p.x, z = K.p.z - J.p.z, l = Math.hypot(x, z); if (l < .54 && l > 1e-3) { if (calmo(this)) this.povo.fala(this, ['Olha por onde anda!', 'Eu, hein!', 'Dá licença?'], .5); K.p.x += x / l * (.54 - l); K.p.z += z / l * (.54 - l); } }
    const C = M.carro; if (C && Math.abs(C.v) > 2.2) { const [l, f] = C.local(K.p.x, K.p.z); if (Math.abs(l) < (C.fino ? .6 : 1.25) && Math.abs(f) < (C.fino ? 1.3 : 2.7) && Math.abs(K.y - C.p.y) < 1.2) { const vb = Math.abs(C.v), s = Math.sin(C.a) * Math.sign(C.v), k = Math.cos(C.a) * Math.sign(C.v), forte = vb > 6; if (!K.mole) { K.p.x += s * vb * dt; K.p.z += k * vb * dt; } if (!this.bat || K.tempo > this.bat) { this.bat = K.tempo + 1.2; this.vida -= vb * (forte ? 9 : 3); this.povo.pancada(this, C); if (this.vida <= 0) { this.povo.crime(this.lei ? 'mataPolicial' : 'mata', this); this.morre({ x: Math.sin(C.a), z: Math.cos(C.a) }); } else { this.povo.crime(this.lei ? 'ferePolicial' : 'fere', this); if (!forte) K.apanhar('apanha'); this.assusta(true); } if (forte) { const v = Math.min(19, vb * .95), q = (l > 0 ? 1 : -1) * Math.min(1, Math.abs(l)) * .22; K.derruba({ vx: (s + k * q) * v, vy: Math.min(4.2, vb * .22), vz: (k - s * q) * v, gx: -k * Math.min(7, vb * .4), gz: s * Math.min(7, vb * .4), gy: q * 9 }); } } } }
    this.sombra.x = K.p.x; this.sombra.z = K.p.z; this.corpo.mundo();
  }
}
export async function criarPovo({ cena, D, mundo, J, cam, alto, pasta }) {
  const F = await criarPessoas(D, pasta), eu = { cena, D, mundo, J, cam, F, calca: calcadas(), gente: [], fala() {}, crime() {}, aoCair() {}, pancada() {}, naTela, passo, raio, ouve, nasceLonge, ve }, N = alto ? 14 : 7, fr = new THREE.Frustum(), pm = new THREE.Matrix4(), esf = new THREE.Sphere(new V(), 1.4); let nq = 0, vindo = false, cd = 0;
  function naTela(x, z) { esf.center.set(x, mundo.solo(x, z) + 1, z); return Math.hypot(x - cam.position.x, z - cam.position.z) < 130 && fr.intersectsSphere(esf); }
  // enxerga de um ponto ao outro
  const d1 = new V(); function ve(o, p, max = 60) { d1.copy(p).sub(o); const l = d1.length(); return l < max && mundo.raio(o, d1.divideScalar(l || 1), false, l).t > l - .5; }
  function nasceLonge(p, de = 38, ate = 88) { const q = eu.calca.perto(J.p.x, J.p.z, de, ate, (x, z) => !naTela(x, z) && !eu.gente.some(g => g.vivo && Math.hypot(g.J.p.x - x, g.J.p.z - z) < 5)) || eu.calca.perto(J.p.x, J.p.z, 68, 100); if (!q) return false; const [x, z] = eu.calca.L[q[0]].P[q[1]]; if (eu.vida && !p.lei && !p.guarda) eu.vida.escolhe(p); else if (p.DD.veste && !p.lei) p.DD.veste(sorteia()); p.nasce(x, z); p.naCalcada(q); eu.reage?.nasce(p); if (p.morador) eu.vida.nasce(p); if (eu.gente.includes(p)) { rotina(p, eu); if (p.est === 'para') p.naCalcada(q); } return true; }
  // baralho: os tipos vão se revezando, cada um com cor de roupa sorteada
  const soltos = () => { let k = 0; for (const g of eu.gente) if (!g.guarda) k++; return k; };
  let baralho = []; function sorteia() { if (!baralho.length) baralho = F.tipos.slice().sort(() => Math.random() - .5); const t = baralho.pop(); return t; }
  async function mais() { vindo = true; const t = sorteia(), p = new Pessoa(eu, await F.nova(t), t); eu.gente.push(p); nasceLonge(p, eu.gente.length < 6 ? 14 : 38); vindo = false; }
  function passo(dt) {
    nq++; fr.setFromProjectionMatrix(pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); if ((cd -= dt) < 0) { cd = .25; const quer = Math.max(3, Math.round(N * (eu.quanto ?? 1))); let vv = 0; for (const g of eu.gente) if (!g.guarda && !g.fora) vv++; if (vv > quer) { const g = eu.gente.find(g => !g.guarda && (g.est === 'anda' || g.est === 'para') && Math.hypot(g.J.p.x - J.p.x, g.J.p.z - J.p.z) > 30 && !naTela(g.J.p.x, g.J.p.z)); if (g) { g.some(); vv--; } } if (soltos() < N && !vindo) mais(); const g = eu.gente.find(g => !g.guarda && (g.fora && vv < quer || g.vivo && Math.hypot(g.J.p.x - J.p.x, g.J.p.z - J.p.z) > 105)); if (g) nasceLonge(g); }
    const mi = J.mirando && !J.noCarro, sx = Math.sin(J.a), sz = Math.cos(J.a);
    for (const g of eu.gente) { if (g.fora) continue; const dx = g.J.p.x - J.p.x, dz = g.J.p.z - J.p.z, d = Math.hypot(dx, dz), v = naTela(g.J.p.x, g.J.p.z), cada = v ? d < 28 ? 1 : d < 55 ? 2 : 3 : d < 14 ? 2 : 5; g.sobra += dt; if ((nq + g.vez) % cada && !g.novo) continue; const q = Math.min(.1, g.sobra); g.sobra = 0; g.novo = false; g.corpo.g.visible = v || d < 25; g.passo(q);
      if (mi && g.vivo && d < 9 && (dx * sx + dz * sz) / d > .93 && calmo(g)) { g.assusta(); if (!g.roubado && d < 5 && g.est === 'encolhe') { g.roubado = true; eu.crime('assalta', g); eu.aoCair(g); } } }
  }
  function raio(o, d, ate, lista = eu.gente) { let me = null; for (const g of lista) { if (!g.vivo || !g.corpo.g.visible) continue; const h = raioPessoa(g.corpo, o, d, me ? me.t : ate); if (h) { me = h; h.quem = g; } } return me; }
  function ouve(r = 45) { for (const g of eu.gente) if (calmo(g) && Math.hypot(g.J.p.x - J.p.x, g.J.p.z - J.p.z) < r) g.assusta(); }
  eu.aquece = async () => { while (soltos() < Math.min(N, F.tipos.length)) { if (vindo) await new Promise(q => setTimeout(q, 20)); else await mais(); } };
  return eu;
}
