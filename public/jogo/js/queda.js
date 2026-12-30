// Queda com física: o corpo vira um conjunto de juntas ligadas por distâncias fixas (Verlet), bate no chão e nas
// paredes, protege a cabeça com os braços e depois se levanta (senta ou apoia as mãos, ajoelha, fica de pé).
import * as THREE from 'three';
import { mureta } from './rodovia.js';
import { alturaDe, chaoEm, moveis, perto } from './mundo.js';

const V = THREE.Vector3, NOMES = ['hL', 'hR', 'sL', 'sR', 'c', 'eL', 'eR', 'wL', 'wR', 'kL', 'kR', 'fL', 'fR'], RAIO = { hL: .11, hR: .11, sL: .09, sR: .09, c: .11, eL: .05, eR: .05, wL: .05, wR: .05, kL: .07, kR: .07, fL: .07, fR: .07 };
const a = new V(), b = new V(), c = new V(), d = new V(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), m = new THREE.Matrix4(), UM = new THREE.Quaternion();
const chao = (x, z, y) => { let h = chaoEm(x, z); for (const l of [perto(x, z), moveis]) for (const k of l) { if (k.y <= h || x < k.x0 || x > k.x1 || z < k.z0 || z > k.z1) continue; const t = alturaDe(k, x, z); if (t > h && t <= y + .3) h = t; } return h; };
const base = (x, y, o = new THREE.Quaternion()) => { a.copy(y).normalize(); b.copy(x).addScaledVector(a, -x.dot(a)).normalize(); c.crossVectors(b, a); return o.setFromRotationMatrix(m.makeBasis(b, a, c)); }; // eixos: x = esquerda, y = para cima no osso, z = frente
// Poses de levantar, na frente do boneco (x esquerda, y altura, z frente). Só as mãos, os pés, o quadril e os ombros importam; joelho e cotovelo indicam o lado da dobra.
const POSE = (q, s, wL, wR, fL, fR, kL, kR, gira = 0) => { const e = (o, w) => [o[0] + (w[0] - o[0]) * .5, (o[1] + w[1]) / 2 - .1, (o[2] + w[2]) / 2 - .25], g = Math.cos(gira), h = Math.sin(gira), S = k => [s[0] + k * .17 * g, s[1], s[2] - k * .17 * h], sL = S(1), sR = S(-1); return { hL: [q[0] + .09, q[1], q[2]], hR: [q[0] - .09, q[1], q[2]], sL, sR, c: [s[0], s[1] + .25, s[2] + .05], eL: e(sL, wL), eR: e(sR, wR), wL, wR, kL, kR, fL, fR }; };
const SENTADO = POSE([0, .13, 0], [-.05, .56, -.24], [.2, .4, .28], [-.34, .05, -.46], [.14, .08, .52], [-.17, .08, .36], [.16, .6, .4], [-.3, .5, .3], .35), QUATRO = POSE([0, .47, -.3], [0, .6, .16], [.2, .05, .26], [-.2, .05, .26], [.11, .08, -.7], [-.11, .08, -.7], [.11, -.2, -.2], [-.11, -.2, -.2]);
const JOELHO = POSE([0, .5, .02], [0, .95, .2], [.15, .56, .36], [-.24, .42, .3], [.12, .08, .32], [-.11, .08, -.38], [.12, .6, .7], [-.11, -.2, .3]), QUASE = POSE([0, .78, .08], [0, 1.2, .3], [.2, .74, .4], [-.27, .7, .26], [.11, .08, .16], [-.11, .08, -.14], [.12, .5, .7], [-.12, .4, .6]), EM_PE = POSE([0, .93, .02], [0, 1.42, .03], [.27, .88, .06], [-.27, .88, .06], [.1, .08, .03], [-.1, .08, -.02], [.1, .5, .6], [-.1, .5, .6]);

export class Queda {
  // osso: ossos por nome; grupo: objeto que anda no mundo; vel: velocidade [x,y,z]; giro: rotação em volta do eixo de lado (rad/s)
  constructor(osso, grupo, vel, giro = 0, rumo = grupo.rotation.y) {
    this.o = osso; this.g = grupo; this.mao = osso.WristL ? 'Wrist' : 'Palm'; this.t = 0; this.quieto = 0; this.fase = 'cai'; this.sobra = 0; this.batida = 0; grupo.updateMatrixWorld(true);
    this.limpa = Object.values(osso).map(x => [x, x.quaternion.clone(), x.position.clone()]); const w = n => osso[n].getWorldPosition(new V()), P = this.p = {}; for (const s of 'LR') { P['h' + s] = w('UpperLeg' + s); P['s' + s] = w('UpperArm' + s); P['e' + s] = w('LowerArm' + s); P['w' + s] = w(this.mao + s); P['k' + s] = w('LowerLeg' + s); P['f' + s] = w('Foot' + s); }
    P.c = w('Head'); const cima = P.c.clone().sub(w('Neck')).normalize(); P.c.addScaledVector(cima, .1); this.v = {}; this.nq = new V(); this.polo = {}; const L = (x, y) => P[x].distanceTo(P[y]);
    this.liga = [['hL', 'hR'], ['sL', 'sR'], ['hL', 'sL'], ['hR', 'sR'], ['hL', 'sR'], ['hR', 'sL'], ['c', 'sL'], ['c', 'sR'], ['sL', 'eL'], ['sR', 'eR'], ['eL', 'wL'], ['eR', 'wR'], ['hL', 'kL'], ['hR', 'kR'], ['kL', 'fL'], ['kR', 'fR']].map(([x, y]) => [P[x], P[y], L(x, y)]);
    this.minimo = [['c', 'hL', .5], ['c', 'hR', .5], ['kL', 'sL', .3], ['kR', 'sR', .3], ['fL', 'hL', .3], ['fR', 'hR', .3], ['wL', 'sL', .2], ['wR', 'sR', .2], ['kL', 'kR', .16], ['fL', 'fR', .13], ['wL', 'hR', .2], ['wR', 'hL', .2], ['eL', 'hR', .25], ['eR', 'hL', .25], ['eL', 'eR', .22], ['c', 'kL', .28], ['c', 'kR', .28]].map(([x, y, l]) => [P[x], P[y], l]);
    this.maximo = [['kL', 'kR', .52], ['fL', 'fR', .85]].map(([x, y, l]) => [P[x], P[y], l]);
    this.comp = { sh: L('sL', 'sR') / 2, hh: L('hL', 'hR') / 2, tr: this.meio('s', new V()).distanceTo(this.meio('h', new V())), br: [L('sL', 'eL'), L('eL', 'wL')], pr: [L('hL', 'kL'), L('kL', 'fL')], cb: this.meio('s', new V()).distanceTo(P.c) };
    this.quadros(); const inv = (n, Q) => Q.clone().invert().multiply(osso[n].getWorldQuaternion(new THREE.Quaternion())); this.rel = { Body: inv('Body', this.qh) }; this.desl = w('Body').sub(this.meio('h', new V())).applyQuaternion(this.qh.clone().invert()); this.torce0 = this.qs.clone().multiply(this.qh.clone().invert()); this.rel.Head = inv('Head', this.qs);
    for (const s of 'LR') { for (const [n, x, y, z, k] of this.membros(s)) this.rel[n + s] = inv(n + s, this.eixos(x, y, z, k)); this.rel['pe' + s] = osso['LowerLeg' + s].matrixWorld.clone().invert().multiply(osso['Foot' + s].matrixWorld); }
    const meio = this.meio('h', new V()).lerp(this.meio('s', new V()), .4), ex = new V(Math.cos(rumo), 0, -Math.sin(rumo)); for (const n of NOMES) { d.crossVectors(ex, a.copy(P[n]).sub(meio)).multiplyScalar(giro); this.v[n] = new V(vel[0] + d.x, vel[1] + d.y, vel[2] + d.z); }
  }
  meio(k, o) { return o.copy(this.p[k + 'L']).add(this.p[k + 'R']).multiplyScalar(.5); }
  quadros() { const y = this.meio('s', new V()).sub(this.meio('h', new V())); this.qh = base(d.copy(this.p.hL).sub(this.p.hR), y); this.qs = base(d.copy(this.p.sL).sub(this.p.sR), y); }
  membros(s) { return [['UpperLeg', 'h' + s, 'k' + s, 'k' + s, 1], ['LowerLeg', 'k' + s, 'f' + s, 'k' + s, 1], ['UpperArm', 's' + s, 'e' + s, 'e' + s, -1], ['LowerArm', 'e' + s, 'w' + s, 'e' + s, -1]]; }
  // Orientação de um pedaço de braço ou perna: a direção dele e o lado para onde o joelho ou cotovelo aponta
  eixos(x, y, junta, sinal) {
    const s = junta[1], P = this.p, ini = P[(sinal > 0 ? 'h' : 's') + s], fim = P[(sinal > 0 ? 'f' : 'w') + s], Q = sinal > 0 ? this.qh : this.qs, polo = new V().copy(P[junta]).sub(ini), eixo = d.copy(fim).sub(ini).normalize(); polo.addScaledVector(eixo, -polo.dot(eixo)); const k = THREE.MathUtils.smoothstep(polo.length(), .015, .09), g = this.polo[junta] || new V(0, sinal > 0 ? 0 : -.3, sinal); polo.normalize().multiplyScalar(k).addScaledVector(new V().copy(g).applyQuaternion(Q), 1 - k + .02).normalize(); this.polo[junta] = polo.clone().applyQuaternion(q2.copy(Q).invert());
    a.copy(P[y]).sub(P[x]).normalize(); b.copy(polo).addScaledVector(a, -polo.dot(a)).normalize(); c.crossVectors(a, b); return new THREE.Quaternion().setFromRotationMatrix(m.makeBasis(c, a, b));
  }
  passo(dt, solto = false) {
    this.t += dt; if (this.fase === 'cai') { this.sobra = Math.min(.05, this.sobra + dt); const h = 1 / 120; while (this.sobra >= h) { this.sobra -= h; this.simula(h, solto); } } else if (this.fase === 'levanta') this.ergue(dt); this.posa(); return this.fase;
  }
  simula(h, solto) {
    const P = this.p, W = this.v, ant = {}; let vm = 0; this.quadros(); const frente = new V(0, 0, 1).applyQuaternion(this.qs), fh = new V(0, 0, 1).applyQuaternion(this.qh), lado = new V(1, 0, 0).applyQuaternion(this.qs), rapido = this.velocidade();
    // reflexo: braços na frente da cabeça e joelhos recolhidos enquanto cai ou rola
    const R = solto ? 0 : THREE.MathUtils.smoothstep(rapido, 1.2, 4) * Math.min(1, this.t / .18); if (R > 0) for (const s of 'LR') { const l = s === 'L' ? 1 : -1; a.copy(P.c).addScaledVector(frente, .17).addScaledVector(lado, l * .06).sub(P['w' + s]); W['w' + s].addScaledVector(a, 60 * h * R).lerp(W.c, 6 * h * R); a.copy(this.meio('h', b)).addScaledVector(fh, .34).addScaledVector(lado, l * .1).sub(P['k' + s]); W['k' + s].addScaledVector(a, 22 * h * R); }
    for (const n of NOMES) { ant[n] = P[n].clone(); W[n].y -= 9.8 * h; W[n].multiplyScalar(1 - .12 * h); P[n].addScaledVector(W[n], h); }
    for (let i = 0; i < 7; i++) {
      for (const [x, y, l] of this.liga) { a.copy(y).sub(x); const D = a.length() || 1e-6; a.multiplyScalar((D - l) / D * .5); x.add(a); y.sub(a); }
      for (const [x, y, l] of this.minimo) { a.copy(y).sub(x); const D = a.length() || 1e-6; if (D >= l) continue; a.multiplyScalar((D - l) / D * .5); x.add(a); y.sub(a); }
      for (const [x, y, l] of this.maximo) { a.copy(y).sub(x); const D = a.length(); if (D <= l) continue; a.multiplyScalar((D - l) / D * .25); x.add(a); y.sub(a); }
      for (const s of 'LR') { // joelho só dobra para a frente, cotovelo só para trás; coxa não passa muito para trás
        for (const [j, x, y, f, k] of [['k', 'h', 'f', fh, 1], ['e', 's', 'w', frente, -1]]) { const J = P[j + s], A = P[x + s], B = P[y + s]; a.copy(A).add(B).multiplyScalar(.5); const e = b.copy(J).sub(a).dot(f) * k; if (e < .012 && (j === 'k' || a.copy(B).sub(A).normalize().dot(f) < .6)) { const p = (.012 - e) * .4 * k; J.addScaledVector(f, p); A.addScaledVector(f, -p * .5); B.addScaledVector(f, -p * .5); } }
        a.copy(P['k' + s]).sub(P['h' + s]); const e = a.dot(fh); if (e < -.14) { P['k' + s].addScaledVector(fh, (-.14 - e) * .5); P['h' + s].addScaledVector(fh, -(-.14 - e) * .25); }
      }
      for (const n of NOMES) { const x = P[n], r = RAIO[n]; for (const l of [perto(x.x, x.z), moveis]) for (const k of l) if (x.x > k.x0 - r && x.x < k.x1 + r && x.z > k.z0 - r && x.z < k.z1 + r && alturaDe(k, x.x, x.z) > x.y + .12 && !(k.porta?.ang > .6)) { if (k.laje && x.y > k.laje.y - .3) continue; const e = [x.x - k.x0 + r, k.x1 + r - x.x, x.z - k.z0 + r, k.z1 + r - x.z], i = e.indexOf(Math.min(...e)); if (i === 0) x.x -= e[0]; else if (i === 1) x.x += e[1]; else if (i === 2) x.z -= e[2]; else x.z += e[3]; } const y = chao(x.x, x.z, x.y) + r; if (x.y < y) x.y = y; }
    }
    for (const n of NOMES) { const x = P[n], q = mureta(x.x, x.z, RAIO[n], x.y); if (q) { x.x += q.nx * q.fundo; x.z += q.nz * q.fundo; } }
    for (const n of NOMES) { const v0 = W[n].y; W[n].copy(P[n]).sub(ant[n]).divideScalar(h); const x = P[n], s = chao(x.x, x.z, x.y) + RAIO[n]; if (x.y <= s + .004) { if (v0 < -2) this.batida = Math.max(this.batida, -v0); const at = n[0] === 'w' || n[0] === 'f' ? 2.2 : 4.2; const vh = Math.hypot(W[n].x, W[n].z), k = Math.max(0, 1 - at * h - .9 * h / Math.max(.05, vh)); W[n].x *= k; W[n].z *= k; if (W[n].y > 0) W[n].y *= .3; } const L = W[n].length(); if (L > 45) W[n].multiplyScalar(45 / L); vm = Math.max(vm, L); }
    this.quieto = this.velocidade() < .35 ? this.quieto + h : 0; if (this.quieto > 1.2 && solto) this.fase = 'parado';
  }
  velocidade() { let s = 0; for (const n of ['hL', 'hR', 'sL', 'sR', 'c']) s += this.v[n].length(); return s / 5; }
  // Começa a se levantar. De costas: olha para os pés; de bruços: olha para a cabeça.
  levanta() {
    if (this.fase === 'levanta') return; this.quadros(); const f = new V(0, 0, 1).applyQuaternion(this.qs), y = new V(0, 1, 0).applyQuaternion(this.qs), costas = f.y > -.1, h = this.meio('h', new V()); if (Math.hypot(y.x, y.z) > .3) this.rumo = costas ? Math.atan2(-y.x, -y.z) : Math.atan2(y.x, y.z); else this.rumo = Math.atan2(f.x, f.z);
    this.fase = 'levanta'; this.te = 0; const c = Math.cos(this.rumo), s = Math.sin(this.rumo); this.pe0 = new V(h.x, chao(h.x, h.z, h.y), h.z); const loc = {}; for (const n of NOMES) { const x = this.p[n].x - h.x, z = this.p[n].z - h.z; loc[n] = [x * c - z * s, this.p[n].y - this.pe0.y, x * s + z * c]; }
    this.poses = [[0, loc], [.55, costas ? SENTADO : QUATRO], [1.08, JOELHO], [1.42, QUASE], [1.72, EM_PE]];
  }
  ergue(dt) {
    this.te += dt; const K = this.poses, P = this.p, c = Math.cos(this.rumo), s = Math.sin(this.rumo), t = this.te; let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++; const k = THREE.MathUtils.smoothstep(t, K[i][0], K[i + 1][0]), A = K[i][1], B = K[i + 1][1]; for (const n of NOMES) { const x = A[n][0] + (B[n][0] - A[n][0]) * k, z = A[n][2] + (B[n][2] - A[n][2]) * k, y = A[n][1] + (B[n][1] - A[n][1]) * k; P[n].set(this.pe0.x + x * c + z * s, this.pe0.y + y, this.pe0.z - x * s + z * c); }
    // refaz os comprimentos certos do corpo
    const C = this.comp, h = this.meio('h', new V()), y = this.meio('s', new V()).sub(h).normalize(), xh = P.hL.clone().sub(P.hR), xs = P.sL.clone().sub(P.sR); for (const v of [xh, xs]) v.addScaledVector(y, -v.dot(y)).normalize(); const o = h.clone().addScaledVector(y, C.tr); P.c.sub(o).normalize().multiplyScalar(C.cb).add(o); for (const [l, g] of [['L', 1], ['R', -1]]) { P['h' + l].copy(h).addScaledVector(xh, g * C.hh); P['s' + l].copy(o).addScaledVector(xs, g * C.sh); this.dobra2(P['h' + l], P['k' + l], P['f' + l], C.pr); this.dobra2(P['s' + l], P['e' + l], P['w' + l], C.br); }
    if (t >= K[K.length - 1][0]) this.fase = 'fim';
  }
  dobra2(x, j, y, [l1, l2]) { a.copy(y).sub(x); const D = Math.min(a.length(), (l1 + l2) * .995); a.normalize(); y.copy(x).addScaledVector(a, D); b.copy(j).sub(x); b.addScaledVector(a, -b.dot(a)); if (b.lengthSq() < 1e-6) b.set(0, 0, 1); b.normalize(); const k = THREE.MathUtils.clamp((l1 * l1 + D * D - l2 * l2) / (2 * l1 * D), -1, 1); j.copy(x).addScaledVector(a, l1 * k).addScaledVector(b, l1 * Math.sqrt(1 - k * k)); }
  // Passa as juntas para os ossos
  posa() {
    const P = this.p, O = this.o, h = this.meio('h', new V()); this.quadros(); if (this.fase === 'cai') { const f = d.set(0, 0, 1).applyQuaternion(this.qh); if (Math.hypot(f.x, f.z) > .5) this.rumo = Math.atan2(f.x, f.z); else this.rumo ??= this.g.rotation.y; }
    this.g.position.set(h.x, this.pe0 ? this.pe0.y : chao(h.x, h.z, h.y), h.z); this.g.rotation.set(0, this.rumo, 0); for (const [x, Q, v] of this.limpa) { x.quaternion.copy(Q); x.position.copy(v); } this.g.updateMatrixWorld(true);
    const poe = (x, Q) => { x.parent.getWorldQuaternion(q2).invert(); x.quaternion.copy(q2).multiply(Q); x.updateMatrixWorld(true); }; const B = O.Body; B.position.copy(B.parent.worldToLocal(a.copy(this.desl).applyQuaternion(this.qh).add(h))); poe(B, this.qh.clone().multiply(this.rel.Body));
    const torce = this.qs.clone().multiply(this.qh.clone().invert()).multiply(q.copy(this.torce0).invert()), col = [O.Abdomen, O.Torso, O.Chest].filter(Boolean), parte = UM.clone().slerp(torce, 1 / col.length); for (const x of col) poe(x, parte.clone().multiply(x.getWorldQuaternion(new THREE.Quaternion())));
    { const y = d.copy(P.c).sub(this.meio('s', new V())), z = new V(1, 0, 0).applyQuaternion(this.qs); poe(O.Head, this.qs.clone().slerp(base(z, y.clone()), .7).multiply(this.rel.Head)); }
    for (const s of 'LR') { for (const [n, x, y, z, k] of this.membros(s)) poe(O[n + s], this.eixos(x, y, z, k).multiply(this.rel[n + s])); const f = O['Foot' + s]; m.copy(f.parent.matrixWorld).invert().multiply(O['LowerLeg' + s].matrixWorld).multiply(this.rel['pe' + s]).decompose(f.position, f.quaternion, f.scale); f.updateMatrixWorld(true); }
  }
  // Devolve os ossos como estavam antes da queda (a animação só regrava o que muda)
  devolve() { for (const [x, Q, v] of this.limpa) { x.quaternion.copy(Q); x.position.copy(v); } }
}
// Transição suave de uma pose congelada para a animação
export const foto = ossos => Object.values(ossos).map(o => [o, o.quaternion.clone(), o.position.clone()]);
export function misturar(f, k) { for (const [o, Q, v] of f) { o.quaternion.slerp(Q, k); o.position.lerp(v, k); } }
