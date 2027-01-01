// Corpo que mistura animações prontas: pernas e tronco são misturados em separado, e por cima vêm os ajustes finos
// (pé no chão, mira, mão de apoio na arma, inclinação). Lê os arquivos feitos por converter.py.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
const V = THREE.Vector3, Q = THREE.Quaternion, lim = THREE.MathUtils.clamp, UP = new V(0, 1, 0), X = new V(1, 0, 0), Z = new V(0, 0, 1);
const v1 = new V(), v2 = new V(), v3 = new V(), v4 = new V(), v5 = new V(), q1 = new Q(), q2 = new Q(), q3 = new Q();

export async function carregar(pasta) {
  const L = new GLTFLoader(), [bo, b] = await Promise.all([fetch(pasta + 'boneco.glb').then(r => { if (!r.ok) throw Error('boneco'); return r.arrayBuffer(); }), fetch(pasta + 'movimentos.bin').then(r => { if (!r.ok) throw Error('movimentos'); return r.arrayBuffer(); })]), g = await L.parseAsync(bo.slice(0), pasta);
  const n = new DataView(b).getUint32(0, true), c = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), N = c.quadros, B = c.ossos.length;
  const D = { cena: g.scene, copia: async () => ({ ...D, cena: (await L.parseAsync(bo.slice(0), pasta)).scene }), ...c, giro: new Int16Array(b, 4 + n, N * B * 4), quadril: new Int16Array(b, 4 + n + N * B * 8, N * 3) }; return D; // copia: outra pessoa com os mesmos movimentos
}
class Camada { // uma lista de animações com peso; o peso vai aos poucos para o que foi pedido
  constructor() { this.l = new Map(); }
  pede(alvo, dt, tempo) { // alvo: { animação: [peso, segundo ou null para o tempo do ciclo] }
    const k = tempo <= 0 ? 1 : 1 - Math.exp(-dt * 3.2 / tempo); let s = 0;
    for (const n in alvo) if (!this.l.has(n)) this.l.set(n, { p: 0, t: 0 });
    for (const [n, c] of this.l) { const a = alvo[n]; c.p += ((a ? a[0] : 0) - c.p) * k; if (a) c.t = a[1]; else if (c.solto) c.t += dt; if (!a && c.p < .004) this.l.delete(n); else s += c.p; }
    for (const c of this.l.values()) c.q = c.p / (s || 1);
  }
}
export class Corpo {
  constructor(D) {
    this.D = D; this.g = new THREE.Group(); this.inc = new THREE.Group(); this.g.add(this.inc); this.inc.add(D.cena); this.o = {}; D.cena.traverse(b => { if (b.isBone) this.o[b.name] = b; if (b.isMesh) { b.castShadow = true; b.receiveShadow = true; b.frustumCulled = false; } });
    this.b = D.ossos.map(n => this.o[n]); this.B = this.b.length; this.perna = D.ossos.map(n => /Hips|Leg|Foot|Toe/.test(n)); this.iS = D.ossos.indexOf('Spine'); this.pernas = new Camada(); this.tronco = new Camada(); this.fase = 0;
    this.A = new Float32Array(this.B * 4); this.qt = new Q(); this.hq = new Q(); this.pe = [0, 0]; this.baixa = 0; this.tranco = 0; this.olha = 0; this.sola = [0, 0];
    this.o.LeftFoot.parent.updateWorldMatrix(true, false); this.mira = 0; this.apoio = 0; this.erroMira = 0;
  }
  dur(n) { const c = this.D.clipes[n]; return (c.f - 1) / (c.fps || 30); }
  passo(n) { const c = this.D.clipes[n]; return c.anda && Math.hypot(...c.anda) > .1 ? Math.hypot(c.anda[0], c.anda[2]) : c.pe ? Math.hypot(...c.pe) : 1; }
  // soma um quadro (com meio-termo entre dois) na pose
  soma(n, t, p, pernas, A, h) {
    const D = this.D, c = D.clipes[n], ciclo = c.fase !== undefined; let f = t * (c.fps || 30); const m = c.f - 1; f = ciclo || c.tipo === 'parado' && c.volta !== false ? ((f % m) + m) % m : lim(f, 0, m); const a = Math.floor(f), k = f - a, i = (c.i + a), j = c.i + Math.min(m, a + 1), G = D.giro, B = this.B;
    for (let b = 0; b < B; b++) {
      const eh = this.perna[b]; if (eh !== pernas && b) continue; if (!b && !pernas) { this.junta(this.qt, G, i, j, k, p, 0); continue; }
      const o = b * 4, u = (i * B + b) * 4, w = (j * B + b) * 4; let x = G[u] + (G[w] - G[u]) * k, y = G[u + 1] + (G[w + 1] - G[u + 1]) * k, z = G[u + 2] + (G[w + 2] - G[u + 2]) * k, e = G[u + 3] + (G[w + 3] - G[u + 3]) * k; const s = (x * A[o] + y * A[o + 1] + z * A[o + 2] + e * A[o + 3] < 0 ? -p : p) / 32767; A[o] += x * s; A[o + 1] += y * s; A[o + 2] += z * s; A[o + 3] += e * s;
    }
    if (pernas) { const Hq = D.quadril; for (let q = 0; q < 3; q++) h[q] += (Hq[i * 3 + q] * (1 - k) + Hq[j * 3 + q] * k) / 8000 * p; }
  }
  junta(q, G, i, j, k, p) { const B = this.B, u = i * B * 4, w = j * B * 4, x = G[u] + (G[w] - G[u]) * k, y = G[u + 1] + (G[w + 1] - G[u + 1]) * k, z = G[u + 2] + (G[w + 2] - G[u + 2]) * k, e = G[u + 3] + (G[w + 3] - G[u + 3]) * k, s = (x * q.x + y * q.y + z * q.z + e * q.w < 0 ? -p : p) / 32767; q.x += x * s; q.y += y * s; q.z += z * s; q.w += e * s; }
  // t: { torce: giro extra do quadril (pernas para um lado, tronco para outro) }
  posar(torce = 0) {
    if (this.ombros) { for (const [b, p] of this.ombros) b.position.copy(p); this.ombros = null; } const A = this.A.fill(0), h = [0, 0, 0], tempo = (n, c) => c.t === null ? (this.fase + this.D.clipes[n].fase) * this.dur(n) : c.t; this.qt.set(0, 0, 0, 0);
    for (const [n, c] of this.pernas.l) this.soma(n, tempo(n, c), c.q, true, A, h); for (const [n, c] of this.tronco.l) this.soma(n, tempo(n, c), c.q, false, A);
    for (let i = 0; i < this.B; i++) this.b[i].quaternion.fromArray(A, i * 4).normalize(); const H = this.b[0]; this.qt.normalize();
    const e = this.D.alto || 1; H.position.set(h[0] * e, h[1] * e, h[2] * e); if (torce) H.quaternion.premultiply(q1.setFromAxisAngle(UP, torce));
    // o tronco guarda a direção da animação dele, mesmo quando as pernas estão fazendo outra coisa
    const S = this.b[this.iS]; S.quaternion.premultiply(this.qt).premultiply(q1.copy(H.quaternion).invert()); // divide a torção entre as três vértebras
    q2.copy(H.quaternion).invert().multiply(this.qt); const a = 2 * Math.acos(Math.min(1, Math.abs(q2.w))); if (a > .02) { q3.set(0, 0, 0, 1).slerp(q2, .6).invert(); S.quaternion.premultiply(q3); const r = q2.premultiply(q3); this.b[this.iS + 1].quaternion.premultiply(r); }
  }
  // nenhuma junta gira mais depressa do que uma pessoa consegue: segura os trancos quando o jogador muda de ideia de repente
  segura(dt, solto) {
    const L = this.ult || (this.ult = this.b.map(b => b.quaternion.clone())), h = this.b[0].position, U = this.ultH || (this.ultH = h.clone()), m = 15 * dt; if (solto) { this.b.forEach((b, i) => L[i].copy(b.quaternion)); U.copy(h); return; }
    let mexeu = false; this.b.forEach((b, i) => { const a = L[i].angleTo(b.quaternion); if (a > m) { b.quaternion.copy(q1.copy(L[i]).slerp(b.quaternion, m / a)); mexeu = true; } L[i].copy(b.quaternion); }); const d = U.distanceTo(h), k = 4.5 * dt; if (d > k) { h.lerpVectors(U, h, k / d); mexeu = true; } U.copy(h); if (mexeu) this.mundo();
  }
  mundo() { this.g.updateMatrixWorld(true); }
  giraMundo(o, q) { o.parent.getWorldQuaternion(q3); o.quaternion.premultiply(q3).premultiply(q).premultiply(q3.invert()); o.updateMatrixWorld(true); }
  // leva a ponta de um braço ou perna até um lugar, dobrando a junta do meio para o lado que ela já dobra
  alcanca(a, b, c, alvo, peso, volta) {
    if (peso < .002) return; const A = v1.setFromMatrixPosition(a.matrixWorld), B = v2.setFromMatrixPosition(b.matrixWorld), C = v3.setFromMatrixPosition(c.matrixWorld), T = v4.copy(alvo).sub(C).multiplyScalar(peso).add(C), qc = c.getWorldQuaternion(new Q());
    const l1 = A.distanceTo(B), l2 = B.distanceTo(C), d = lim(A.distanceTo(T), .05, l1 + l2 - .002), ang = (x, y, z) => Math.acos(lim((x * x + y * y - z * z) / (2 * x * y), -1, 1)), n = v5.copy(B).sub(A).cross(new V().copy(C).sub(B)); if (n.lengthSq() < 1e-7) n.copy(volta); n.normalize();
    const antes = ang(l1, l2, A.distanceTo(C)), depois = ang(l1, l2, d); this.giraMundo(b, q1.setFromAxisAngle(n, antes - depois)); C.setFromMatrixPosition(c.matrixWorld); this.giraMundo(a, q1.setFromUnitVectors(C.sub(A).normalize(), T.sub(A).normalize())); // a mão ou o pé continua virado como estava
    c.parent.getWorldQuaternion(q3).invert(); c.quaternion.copy(q3.multiply(qc)); c.updateMatrixWorld(true);
  }
  // pés: sobem ou descem com o chão de verdade (degrau, rampa, meio-fio)
  pisar(chao, y, dt, liga, abaixa = 0) { // abaixa: anda com o quadril mais baixo e os joelhos dobrados, com os pés no mesmo lugar
    const L = [['LeftUpLeg', 'LeftLeg', 'LeftFoot', 'LeftToeBase'], ['RightUpLeg', 'RightLeg', 'RightFoot', 'RightToeBase']].map(l => l.map(n => this.o[n])), P = L.map(l => [new V().setFromMatrixPosition(l[2].matrixWorld), new V().setFromMatrixPosition(l[3].matrixWorld)]); let desce = 0;
    P.forEach((p, i) => { const h = Math.max(chao((p[0].x + p[1].x) / 2, (p[0].z + p[1].z) / 2, y + .45), chao(p[0].x, p[0].z, y + .45)) - y, alvo = liga ? lim(h, -.42, .45) : 0; this.pe[i] += (alvo - this.pe[i]) * (1 - Math.exp(-dt * 16)); desce = Math.min(desce, this.pe[i]); });
    this.baixa += (desce - this.baixa) * (1 - Math.exp(-dt * 12)); if (abaixa + Math.abs(this.baixa) + Math.abs(this.pe[0]) + Math.abs(this.pe[1]) < .003) return; this.b[0].position.y += this.baixa - abaixa; this.mundo();
    P.forEach((p, i) => { p[0].y += this.pe[i]; this.alcanca(L[i][0], L[i][1], L[i][2], p[0], 1, X.clone().applyQuaternion(this.g.quaternion)); });
  }
}
