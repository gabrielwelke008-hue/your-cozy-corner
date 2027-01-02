// Corpo mole: numa pancada muito forte a pessoa vira um boneco de juntas soltas, bate, rola e fica largada no chão. Depois se levanta a partir de como parou.
// Cada junta é um ponto com peso; os ossos seguram a distância entre eles, e joelho, cotovelo, coluna e pescoço só dobram até onde dá.
import * as THREE from 'three';
const V = THREE.Vector3, Q = THREE.Quaternion, M4 = THREE.Matrix4, lim = THREE.MathUtils.clamp, G = 13, H = 1 / 120, R = Math.random;
const N = ['Hips', 'Spine1', 'Spine2', 'Neck', 'Head', 'HeadTop_End', 'LeftArm', 'LeftForeArm', 'LeftHand', 'RightArm', 'RightForeArm', 'RightHand', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'LeftToeBase', 'RightUpLeg', 'RightLeg', 'RightFoot', 'RightToeBase'];
const RAIO = [.12, .12, .13, .08, .09, .06, .08, .05, .04, .08, .05, .04, .11, .065, .07, .03, .11, .065, .07, .03], [HI, S1, S2, PE, CA, TO, LA, LC, LM, RA, RC, RM, LQ, LJ, LP, LD, RQ, RJ, RP, RD] = N.map((_, i) => i);
const FIXO = [[HI, LQ], [HI, RQ], [LQ, RQ], [HI, S1], [S1, LQ], [S1, RQ], [S1, S2], [S2, PE], [S2, LA], [S2, RA], [PE, LA], [PE, RA], [LA, RA], [PE, CA], [CA, TO], [LA, LC], [LC, LM], [RA, RC], [RC, RM], [LQ, LJ], [LJ, LP], [LP, LD], [RQ, RJ], [RJ, RP], [RP, RD]];
// até onde dobra: distância entre as pontas, em partes da distância com o corpo esticado
const FAIXA = [[HI, PE, .84, 1.03], [LQ, LA, .74, 1.12], [RQ, RA, .74, 1.12], [LQ, RA, .82, 1.1], [RQ, LA, .82, 1.1], [S2, TO, .84, 1.05], [LA, TO, .72, 1.3], [RA, TO, .72, 1.3]];
const MASSA = N.map(n => ({ Hips: 12, Spine1: 9, Spine2: 12, Neck: 2, Head: 5, HeadTop_End: 1, LeftUpLeg: 6, RightUpLeg: 6, LeftLeg: 4, RightLeg: 4, LeftArm: 2.5, RightArm: 2.5 })[n] || 1.2), a = new V(), b = new V(), c = new V(), d = new V(), e = new V(), m4 = new M4(), q1 = new Q(), q2 = new Q();
// eixos de um osso: y aponta ao longo dele, x é o eixo da dobradiça
const base = (x, y, s = new Q()) => { const Y = c.copy(y).normalize(), X = d.copy(x).addScaledVector(Y, -x.dot(Y)).normalize(); return s.setFromRotationMatrix(m4.makeBasis(X, Y, e.crossVectors(X, Y))); };

class Mole {
  constructor(K, o) {
    const C = K.c, B = this.B = N.map(n => C.o[n]); Object.assign(this, { K, C, t: 0, calmo: 0, resto: 0, acorda: o.acorda !== false, bateu: false, topo: K.y, forte: 0 }); C.mundo();
    this.p = B.map(b => new V().setFromMatrixPosition(b.matrixWorld)); const D = (i, j) => this.p[i].distanceTo(this.p[j]), P = this.p;
    this.l = FIXO.map(([i, j]) => D(i, j)); const tr = this.l[3] + this.l[6] + this.l[7], cab = this.l[13] + this.l[14]; this.alt = { tr, cab }; const lado = Math.hypot(tr, .06), dia = Math.hypot(tr, .3);
    this.f = FAIXA.map(([i, j, m, x], k) => { const r = k === 0 ? tr : k < 3 ? lado : k < 5 ? dia : k === 5 ? cab + this.l[7] : Math.hypot(cab, .17); return [r * m, r * x]; });
    this.coxa = this.l[19]; this.canela = this.l[20]; this.braco = this.l[15]; this.ante = this.l[16];
    // o que se perde da pose de partida é só o giro de cada osso em relação aos seus eixos
    this.eixo = [new V(), new V(), new V(), new V()]; this.quadros(1); this.fundo = [[LQ, RQ, HI, 'fr'], [LA, RA, S2, 'frp']].map(([i, j, k, n]) => [i, j, k, n, a.copy(P[i]).add(P[j]).multiplyScalar(.5).sub(P[k]).dot(this[n])]); const F = this.F, gq = i => B[i].getWorldQuaternion(new Q()); this.rel = {}; for (const [k, i] of [['pel', HI], ['pei', S2], ['cab', CA], ['LA', LA], ['LC', LC], ['RA', RA], ['RC', RC], ['LQ', LQ], ['LJ', LJ], ['LP', LP], ['RQ', RQ], ['RJ', RJ], ['RP', RP]]) this.rel[k] = F[k].clone().invert().multiply(gq(i)); this.rel.pes = F.pei.clone().invert().multiply(gq(PE)); this.rel.s1 = q1.copy(F.pel).slerp(F.pei, .5).clone().invert().multiply(gq(S1)); this.rel.sp = F.pel.clone().invert().multiply(C.o.Spine.getWorldQuaternion(new Q()));
    // velocidade inicial: a da pancada, mais o giro do corpo em volta do quadril e um pouco de bagunça nas pontas
    const w = new V(o.gx || 0, o.gy || 0, o.gz || 0); this.v = P.map((p, i) => { a.copy(p).sub(P[HI]); b.crossVectors(w, a); const k = i === LM || i === RM || i === LP || i === RP || i === CA ? 1.1 : .3; return new V(o.vx + b.x + (R() - .5) * k, (o.vy || 0) + b.y + (R() - .5) * k, o.vz + b.z + (R() - .5) * k); }); this.x = P.map(p => p.clone()); this.solo = P.map(() => 0); this.ux = K.p.x; this.uz = K.p.z;
  }
  quadros(k) {
    const P = this.p, F = this.F || (this.F = {}), s = (i, j, o) => o.copy(P[j]).sub(P[i]); const lado = new V(), sobe = new V(), pl = s(RQ, LQ, new V()), pc = s(RA, LA, new V());
    F.pel = base(pl, s(HI, S1, sobe), F.pel); this.fr = new V(0, 0, 1).applyQuaternion(F.pel); this.la = new V(1, 0, 0).applyQuaternion(F.pel); this.ci = new V(0, 1, 0).applyQuaternion(F.pel); F.pei = base(pc, s(S2, PE, sobe), F.pei); this.frp = new V(0, 0, 1).applyQuaternion(F.pei); this.lap = new V(1, 0, 0).applyQuaternion(F.pei); F.cab = base(pc, s(CA, TO, sobe), F.cab);
    [[LA, LC, LM, 'LA', 'LC'], [RA, RC, RM, 'RA', 'RC'], [LQ, LJ, LP, 'LQ', 'LJ'], [RQ, RJ, RP, 'RQ', 'RJ']].forEach(([i, j, l, n, q], x) => { const u = s(i, j, new V()), v = s(j, l, new V()), E = this.eixo[x], perna = x > 1; if (k === 1) E.copy(perna ? pl : pc).multiplyScalar(perna ? 1 : -1).normalize(); else if (perna) E.lerp(this.la, .12); lado.crossVectors(u, v); const dob = lado.length() / (u.length() * v.length() || 1); if (dob > .12) { lado.normalize(); if (perna && lado.dot(this.la) < 0) lado.negate(); if (lado.dot(E) > -.6) E.lerp(lado, k === 1 ? 1 : lim((dob - .12) * 1.2, 0, .5)); } u.normalize(); E.addScaledVector(u, -E.dot(u)); if (E.lengthSq() < 1e-4) E.copy(this.la).addScaledVector(u, -this.la.dot(u)); E.normalize(); F[n] = base(E, u, F[n]); F[q] = base(E, v, F[q]); if (perna) F[x === 2 ? 'LP' : 'RP'] = base(E, s(l, l + 1, sobe), F[x === 2 ? 'LP' : 'RP']); });
  }
  par(i, j, min, max, w = .5) { const p = this.p[i], q = this.p[j]; a.copy(q).sub(p); const l = a.length() || 1e-4, r = lim(l, min, max); if (r === l) return; a.multiplyScalar((l - r) / l * w); p.add(a); q.sub(a); }
  dobra() { // joelho só dobra para trás, coxa não vai longe para trás nem cruza, cotovelo não vira do avesso
    for (const [i, j, k, n, f] of this.fundo) { const P = this.p, e = (f - a.copy(P[i]).add(P[j]).multiplyScalar(.5).sub(P[k]).dot(this[n])) * .4; P[i].addScaledVector(this[n], e * .5); P[j].addScaledVector(this[n], e * .5); P[k].addScaledVector(this[n], -e * .5); } // quadril e ombro não viram do avesso
    const P = this.p, la = this.la, fr = this.fr, empurra = (i, j, v, k) => { P[i].addScaledVector(v, k * .5); P[j].addScaledVector(v, -k * .5); };
    for (const [q, j, p, s] of [[LQ, LJ, LP, 1], [RQ, RJ, RP, -1]]) { this.par(q, p, (this.coxa + this.canela) * .42, 9); const u = b.copy(P[j]).sub(P[q]), tras = u.dot(fr); if (tras < -this.coxa * .32) empurra(j, q, fr, (-this.coxa * .32 - tras) * .5); const ab = u.dot(la) * s; if (ab < -this.coxa * .12) empurra(j, q, la, s * (-this.coxa * .12 - ab) * .5); if (ab > this.coxa * .72) empurra(j, q, la, -s * (ab - this.coxa * .72) * .5); const so = u.dot(this.ci); if (so > this.coxa * .25) empurra(j, q, this.ci, (this.coxa * .25 - so) * .5);
      // o joelho fica na frente da reta quadril–pé (no rumo de dentro da coxa)
      c.copy(P[p]).sub(P[q]).normalize(); d.copy(P[j]).sub(P[q]); d.addScaledVector(c, -d.dot(c)); const n = e.crossVectors(c, la).normalize().negate(); if (n.dot(fr) < 0 && Math.abs(c.dot(this.ci)) > .5) n.negate(); const k = d.dot(n); if (k < 0) { P[j].addScaledVector(n, -k * .5); P[q].addScaledVector(n, k * .2); P[p].addScaledVector(n, k * .3); } const lt = d.dot(la); P[j].addScaledVector(la, -lt * .25); P[p].addScaledVector(la, lt * .12); }
    for (const [o, x, m, s] of [[LA, LC, LM, 1], [RA, RC, RM, -1]]) { this.par(o, m, (this.braco + this.ante) * .34, 9); this.par(S2, x, .2, 9); this.par(S2, m, .2, 9); this.par(HI, m, .17, 9); const u = b.copy(P[x]).sub(P[o]), t = u.dot(this.frp); if (t < -this.braco * .6) empurra(x, o, this.frp, (-this.braco * .6 - t) * .5); }
    this.par(LJ, RJ, .13, 9); this.par(LP, RP, .1, 9); this.par(LJ, LD, this.canela * .95, this.canela * 1.13); this.par(RJ, RD, this.canela * .95, this.canela * 1.13);
  }
  chaoDe() { // onde é o chão embaixo de cada junta, e a parede que ela encostou
    const m = this.K.m; this.p.forEach((p, i) => { const x = p.x, z = p.z; if (i !== S1 && i !== PE) { a.set(p.x, 0, p.z); const r = RAIO[i], yy = p.y - .4; m.empurra(a, yy, r); const ex = a.x - x, ez = a.z - z, l = Math.hypot(ex, ez); if (l > 1e-4 && l < 1.2) { p.x = a.x; p.z = a.z; const v = this.v[i], n = (v.x * ex + v.z * ez) / l; if (n < 0) { v.x -= n * ex / l * 1.15; v.z -= n * ez / l * 1.15; this.forte = Math.max(this.forte, -n); } } } this.solo[i] = m.chao(p.x, p.z, p.y + .3); });
  }
  // quem está acordado não cai feito pano: no ar estende os braços para o lado que vai bater; raspando no chão cobre a cabeça e recolhe os joelhos; parando, solta
  reage(vc) {
    const P = this.p, W = this.v, sp = Math.hypot(vc.x, vc.z), ar = !this.bateu, F = ar ? lim(1.6 - this.t, 0, 1) : Math.max(lim((sp - 1.2) / 3, 0, 1), this.acorda ? .55 * lim(3 - this.t, 0, 1) : 0); if (F <= 0) return; const dx = sp > .5 ? vc.x / sp : this.fr.x, dz = sp > .5 ? vc.z / sp : this.fr.z;
    const puxa = (i, r, k, x, y, z) => { const m = F * k * H, w = W[i], q = W[r]; const ax = (x - P[i].x) * 95 - (w.x - q.x) * 11, ay = (y - P[i].y) * 95 - (w.y - q.y) * 11, az = (z - P[i].z) * 95 - (w.z - q.z) * 11, l = Math.hypot(ax, ay, az), c = l > 85 ? 85 / l : 1; w.x += ax * c * m; w.y += ay * c * m; w.z += az * c * m; for (const t of [HI, S1, S2]) { const q = W[t]; q.x -= ax * c * m / 3; q.y -= ay * c * m / 3; q.z -= az * c * m / 3; } };
    for (const [o, h, c, s] of [[LA, LM, LC, 1], [RA, RM, RC, -1]]) if (ar) puxa(h, S2, 1, P[o].x + dx * .4 + this.lap.x * s * .06, P[o].y - .22, P[o].z + dz * .4 + this.lap.z * s * .06); else { const k = s * .11; puxa(h, S2, .8, P[CA].x + this.frp.x * .13 + this.lap.x * k, P[CA].y + this.frp.y * .13 + this.lap.y * k, P[CA].z + this.frp.z * .13 + this.lap.z * k); }
    for (const [j, s] of [[LJ, 1], [RJ, -1]]) { const k = s * .13, f = ar ? .22 : .3, b = ar ? -.3 : -.24; puxa(j, HI, ar ? .2 : .3, P[HI].x + this.fr.x * f + this.la.x * k + this.ci.x * b, P[HI].y + this.fr.y * f + this.la.y * k + this.ci.y * b, P[HI].z + this.fr.z * f + this.la.z * k + this.ci.z * b); }
  }
  // peso: o corpo não quica nem gira como ginasta. Encostou, perde o giro e a subida; só o escorregão continua
  assenta(toca) {
    const W = this.v, P = this.p, vc = this.vc || (this.vc = new V()); vc.set(0, 0, 0); let M = 0; for (let i = 0; i < W.length; i++) { const m = MASSA[i]; M += m; vc.addScaledVector(W[i], m); } vc.divideScalar(M);
    { const sp = Math.hypot(vc.x, vc.z), k = 1 - Math.exp(-(!this.bateu && !toca ? this.acorda ? 2.5 : .6 : toca > 1 ? 1.2 + Math.min(4.5, sp * .9) : 2.2) * H), sobe = (this.bateu || toca) && vc.y > .7 ? (vc.y - .7) * .35 : 0; for (const w of W) { w.x += (vc.x - w.x) * k; w.y += (vc.y - w.y) * k - sobe; w.z += (vc.z - w.z) * k; } }
    if (!this.K.ac?.fica && this.acorda || this.t < .6 && !this.bateu) this.reage(vc);
  }
  passo(dt) {
    const K = this.K, P = this.p, X = this.x, W = this.v; this.t += dt; this.forte = 0; this.chaoDe(); this.resto = Math.min(this.resto + dt, .07); let toca = 0;
    while (this.resto >= H) { this.resto -= H;
      for (let i = 0; i < P.length; i++) { W[i].y -= G * H; X[i].copy(P[i]); P[i].addScaledVector(W[i], H); }
      this.quadros(0); for (let k = 0; k < 7; k++) { for (let i = 0; i < FIXO.length; i++) { const [u, v] = FIXO[i]; this.par(u, v, this.l[i], this.l[i]); } for (let i = 0; i < FAIXA.length; i++) { const [u, v] = FAIXA[i]; this.par(u, v, this.f[i][0], this.f[i][1]); } if (k % 2 === 0) this.dobra(); for (let i = 0; i < P.length; i++) { const h = this.solo[i] + RAIO[i]; if (P[i].y < h) P[i].y = h; } }
      toca = 0; for (let i = 0; i < P.length; i++) { const v = W[i], vy = v.y; v.copy(P[i]).sub(X[i]).divideScalar(H); const l = v.length(); if (l > 32) v.multiplyScalar(32 / l); if (P[i].y < this.solo[i] + RAIO[i] + .004) { toca++; if (vy < -2.5) { this.forte = Math.max(this.forte, -vy * (i === HI || i === S2 || i === CA ? 1 : .5)); v.y = -vy * .12; } const h = Math.hypot(v.x, v.z), k = h > 1e-3 ? Math.max(0, h - 9 * H) / h * Math.exp(-.5 * H) : 0; v.x *= k; v.z *= k; } else v.multiplyScalar(1 - .12 * H); }
      this.assenta(toca);
      if (toca > 3) for (const v of W) v.multiplyScalar(1 - 1.7 * H); // o corpo no chão absorve o balanço
    }
    let ene = 0; for (const i of [HI, S2, CA, LJ, RJ]) ene = Math.max(ene, W[i].length()); this.calmo = toca > 3 && ene < .55 ? this.calmo + dt : 0; const p = P[HI]; if (toca && !this.bateu) { this.bateu = true; if (this.topo) K.aoQueda?.(this.topo - p.y); K.aoTombo?.(Math.max(this.forte, 3), this); } else if (this.forte > 3) K.aoTombo?.(this.forte, this); this.som = 0;
    K.p.set(p.x, 0, p.z); K.y = Math.max(this.solo[HI], p.y - .95); K.v.set(W[HI].x, 0, W[HI].z); K.vy = W[HI].y; this.ux = p.x; this.uz = p.z; this.mostra(); return this.calmo > .55 && this.t > 1.4 || this.t > 9;
  }
  mostra() { // dos pontos para os ossos
    const C = this.C, K = this.K, F = this.F, r = this.rel, B = this.B, o = C.o; C.g.position.set(K.p.x, K.y, K.p.z); C.g.rotation.set(0, K.a, 0); C.inc.rotation.set(0, 0, 0); this.quadros(0);
    const poe = (b, q) => { b.parent.getWorldQuaternion(q2); b.quaternion.copy(q2.invert().multiply(q)); b.updateMatrix(); b.updateWorldMatrix(false, false); }, gi = (k, f = F[k]) => q1.copy(f).multiply(r[k]);
    C.g.updateMatrixWorld(true); B[HI].position.copy(B[HI].parent.worldToLocal(a.copy(this.p[HI]))); poe(B[HI], gi('pel')); poe(o.Spine, gi('sp', F.pel)); q1.copy(F.pel).slerp(F.pei, .5).multiply(r.s1); poe(B[S1], q1); poe(B[S2], gi('pei')); poe(B[PE], gi('pes', q1.copy(F.pei).slerp(F.cab, .4))); poe(B[CA], gi('cab')); B[S2].updateMatrixWorld(true); for (const [i, k] of [[LA, 'LA'], [LC, 'LC'], [RA, 'RA'], [RC, 'RC'], [LQ, 'LQ'], [LJ, 'LJ'], [LP, 'LP'], [RQ, 'RQ'], [RJ, 'RJ'], [RP, 'RP']]) { if (i === LQ) B[HI].updateMatrixWorld(true); poe(B[i], gi(k)); }
    C.g.updateMatrixWorld(true); C.ult = C.ultH = undefined;
  }
}

// deixa qualquer pessoa do jogo cair mole: K.derruba({ vx, vy, vz, gx, gy, gz })
export function instalaMole(Controle) {
  const P = Controle.prototype, passo = P.passo;
  P.derruba = function (o) {
    if (this.mole) { for (const v of this.mole.v) { v.x += o.vx; v.y += o.vy || 0; v.z += o.vz; } this.mole.calmo = 0; return; } if (this.encostado) this.desencostar(); const A = this.ac; if (A && A.larga) { A.larga = 0; this.aoLargar?.(this.arma); this.arma = 'nada'; } if (!(A && A.fica)) this.ac = null; this.peek = this.leva = this.rec = null; this.agachado = this.mira = false; this.levanta = 0; this.volta = null; if (this.dancando) this.pararDanca?.();
    this.mole = new Mole(this, o); this.ar = { n: 'caindo', voa: true, t: 1, topo: this.y, correndo: false }; this.chao = false; for (const n of ['pistola', 'rifle']) if (this.armas[n]) this.armas[n].userData.suporte.visible = this.arma === n; };
  P.passo = function (dt, mx, mz, cam) {
    const m = this.mole; if (m) {
      const A = this.ac; if (Math.hypot(this.p.x - m.ux, this.p.z - m.uz) > 2.5 || A && !A.fica || m.fica && !A) { this.mole = null; this.ar = null; this.chao = true; this.vy = 0; } // foi para outro lugar (hospital, carro)
      else { this.tempo += dt; this.fila = 0; this.nome = 'Caiu'; if (A) m.fica = true; if (m.parado) return; const fim = m.passo(dt); if (!fim) return; if (m.fica) { m.parado = true; return; } return ergue(this, m); }
    }
    passo.call(this, dt, mx, mz, cam);
    // caiu de muito alto: perde o equilíbrio no ar
    if (!this.chao && this.ar && this.ar.voa && this.vy < -3.5 && !this.ac && this.ar.topo - this.m.liso(this.p.x, this.p.z, this.y + .12) > 5.5) { const topo = this.ar.topo; this.derruba({ vx: this.v.x, vy: this.vy, vz: this.v.z, gx: Math.cos(this.a) * 2.2, gz: -Math.sin(this.a) * 2.2, gy: (R() - .5) * 2 }); this.mole.topo = topo; return; }
    const w = this.volta; if (w) { w.t += dt; const C = this.c, k = lim(w.t / w.d, 0, 1), s = k * k * (3 - 2 * k), H = C.b[0]; if (k >= 1 || !this.ac || this.ac.n !== 'levanta') { this.volta = null; return; } H.parent.updateWorldMatrix(true, false); a.setFromMatrixPosition(H.matrixWorld).lerp(w.h, 1 - s); H.position.copy(H.parent.worldToLocal(a)); H.parent.getWorldQuaternion(q1); q2.copy(q1).multiply(H.quaternion).slerp(w.hq, 1 - s); H.quaternion.copy(q1.invert().multiply(q2)); for (let i = 1; i < C.b.length; i++) C.b[i].quaternion.slerp(w.q[i], 1 - s); C.mundo(); C.ult = C.ultH = undefined; }
  };
  // levanta de onde parou: a animação começa deitada no mesmo lugar e rumo, e o corpo passa de uma pose à outra
  function ergue(K, m) {
    const C = K.c, H = C.b[0], w = { t: 0, d: .75, q: C.b.map(b => b.quaternion.clone()), h: new V().setFromMatrixPosition(H.matrixWorld), hq: H.getWorldQuaternion(new Q()) }, cab = new V().setFromMatrixPosition(C.o.Head.matrixWorld).sub(w.h); K.mole = null; K.ar = null; K.chao = true; K.vy = 0; K.v.set(0, 0, 0); K.y = K.m.liso(K.p.x, K.p.z, w.h.y + .3);
    const deita = () => { K.agir('levanta', { ate: 62, livre: 49, ritmo: 1.25, entra: 0 }); C.solto = true; passo.call(K, 0, 0, 0, null); }; deita(); a.setFromMatrixPosition(H.matrixWorld); b.setFromMatrixPosition(C.o.Head.matrixWorld).sub(a); K.a += Math.atan2(cab.x, cab.z) - Math.atan2(b.x, b.z); K.a = Math.atan2(Math.sin(K.a), Math.cos(K.a)); deita(); a.setFromMatrixPosition(H.matrixWorld); K.p.x += w.h.x - a.x; K.p.z += w.h.z - a.z; deita(); K.ac.entra = .1; K.guardaAte = K.tempo; K.volta = w; P.passo.call(K, 0, 0, 0, null);
  }
}
