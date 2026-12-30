// Posturas de combate: agachar (joelho no chão quando para), deitar e rastejar, mergulhar, deslizar e inclinar o corpo
// para espiar pelos cantos. Aqui ficam as regras; posarCorpo() dobra o boneco com pés e joelhos no lugar certo.
import * as THREE from 'three';

const V3 = THREE.Vector3, S = THREE.MathUtils.smoothstep, L = THREE.MathUtils.lerp, lim = THREE.MathUtils.clamp, UP = new V3(0, 1, 0);
const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), m1 = new THREE.Matrix4(), a = new V3(), b = new V3(), c = new V3(), d = new V3(), e = new V3(), X = new V3(), Z = new V3();
const suave = (v, alvo, vel, dt) => v + (alvo - v) * (1 - Math.exp(-vel * dt));
const gira = (o, eixo, ang) => { if (Math.abs(ang) < 1e-4) return; o.parent.getWorldQuaternion(q1); q2.setFromAxisAngle(eixo, ang); o.quaternion.premultiply(q1).premultiply(q2).premultiply(q1.invert()); o.updateMatrixWorld(true); };
const alinha = (o, de, para) => { o.parent.getWorldQuaternion(q1); q2.setFromUnitVectors(de, para); o.quaternion.premultiply(q1).premultiply(q2).premultiply(q1.invert()); o.updateMatrixWorld(true); };

export function criarPostura({ J, ctl, heroi, som, tremer, poeira }) {
  const P = { modo: 'pe', ag: 0, de: 0, inc: 0, mer: 0, des: 0, t: 0, lado: 0, peito: 1.42, cam: 1.55, olho: 1.63, lx: 0, lz: 0, get baixo() { return Math.max(this.ag, this.de, this.des, Math.abs(this.inc)); }, get deita() { return this.de; }, get solto() { return this.modo === 'mergulho' || this.modo === 'desliza'; } };
  P.pe = () => { P.modo = 'pe'; P.lado = 0; };
  // rx, rz = para onde vai; correndo, agachar vira deslize e deitar vira mergulho
  P.pedir = (q, vel, rx, rz) => {
    if (P.solto) return; if (q === 'agacha') { if (P.modo === 'pe' && !J.chao && vel > 2.5) { P.modo = 'mergulho'; P.t = 0; P.caiu = false; J.vx = rx * 7; J.vz = rz * 7; J.a = Math.atan2(rx, rz); som.pano(); return; } if (P.modo === 'agacha') return P.pe(); if (vel > 3.6 && P.modo === 'pe' && J.chao) { P.modo = 'desliza'; P.t = 0; J.vx = rx * 7.2; J.vz = rz * 7.2; J.a = Math.atan2(rx, rz); som.pano(); return; } P.modo = 'agacha'; som.pano(); }
    else { if (P.modo === 'deita') { P.modo = 'agacha'; return som.pano(); } if (vel > 3.2 && P.modo === 'pe' && J.chao) { P.modo = 'mergulho'; P.t = 0; P.caiu = false; J.vx = rx * 7.4; J.vz = rz * 7.4; J.vy = 3.1; J.a = Math.atan2(rx, rz); J.chao = false; J.foraT = 1; som.pano(); return; } P.modo = 'deita'; som.pano(); }
  };
  P.inclinar = l => { P.lado = P.lado === l ? 0 : l; };
  P.atualizar = (dt, espia) => {
    P.t += dt; if (P.modo === 'desliza') { const f = Math.exp(-(P.t < .35 ? .7 : 3.4) * dt); J.vx *= f; J.vz *= f; if (Math.random() < dt * 26) poeira(J.x, J.y + .08, J.z); if (P.t > .85 || Math.hypot(J.vx, J.vz) < 1.6 || !J.chao) P.modo = 'agacha'; }
    if (P.modo === 'mergulho') { if (J.chao) { if (!P.caiu) { P.caiu = true; som.pouso(.8); tremer(.07); for (let i = 0; i < 7; i++) poeira(J.x, J.y + .1, J.z); } const f = Math.exp(-4.6 * dt); J.vx *= f; J.vz *= f; if (Math.hypot(J.vx, J.vz) < .9) P.modo = 'deita'; } else if (P.t > 3) P.modo = 'pe'; }
    const M = P.modo, k = M === 'mergulho' ? 11 : 6.5; P.de = suave(P.de, M === 'deita' || M === 'mergulho' ? 1 : 0, M === 'pe' || M === 'agacha' ? 5.5 : k, dt); P.ag = suave(P.ag, M === 'agacha' || M === 'deita' ? 1 : 0, 9, dt); P.des = suave(P.des, M === 'desliza' ? 1 : 0, 12, dt); P.mer = suave(P.mer, M === 'mergulho' && !P.caiu ? 1 : 0, M === 'mergulho' ? 14 : 7, dt); P.inc = suave(P.inc, M === 'mergulho' || M === 'desliza' ? 0 : espia || P.lado, 10, dt);
    for (const n of ['de', 'ag', 'des', 'mer', 'inc']) if (Math.abs(P[n]) < .003) P[n] = 0;
    const bx = Math.max(P.ag, P.des), i = P.inc * .4 * (1 - P.de * .4), cs = Math.cos(J.a), sn = Math.sin(J.a); P.lx = -cs * i; P.lz = sn * i; // direita do boneco = (-cos, sen)
    P.peito = L(L(1.42, .98, bx), .32, P.de) - Math.abs(P.inc) * .06; P.cam = L(L(1.55, 1.13, bx), .62, P.de); P.olho = L(L(1.63, 1.12, bx), .4, P.de) - Math.abs(P.inc) * .05; P.altura = L(L(1.7, 1.15, bx), .4, P.de);
  };
  // Quanto dá para andar: agachado, devagar; deitado, rasteja
  P.limite = v => P.modo === 'deita' ? Math.min(v, .85) : P.modo === 'agacha' ? Math.min(v * .62, 2.5) : v;
  heroi.postura = P; return P;
}

// Leva o tornozelo a um ponto do mundo; o joelho aponta para polo
function perna(H, s, pe, alvo, polo, peso) {
  const u = H.osso['UpperLeg' + s], l = H.osso['LowerLeg' + s]; u.getWorldPosition(a); l.getWorldPosition(b); c.setFromMatrixPosition(m1.multiplyMatrices(l.matrixWorld, pe)); const la = a.distanceTo(b), lb = b.distanceTo(c), t = d.copy(c).lerp(alvo, peso), dir = new V3().copy(t).sub(a), D = Math.min(dir.length(), (la + lb) * .996); dir.normalize(); const p = polo.clone().addScaledVector(dir, -polo.dot(dir)).normalize(), cs = lim((la * la + D * D - lb * lb) / (2 * la * D), -1, 1), j = a.clone().addScaledVector(dir, la * cs).addScaledVector(p, la * Math.sqrt(1 - cs * cs)), fim = a.clone().addScaledVector(dir, D);
  alinha(u, e.copy(b).sub(a).normalize(), j.clone().sub(a).normalize()); l.getWorldPosition(b); c.setFromMatrixPosition(m1.multiplyMatrices(l.matrixWorld, pe)); alinha(l, e.copy(c).sub(b).normalize(), fim.sub(b).normalize()); c.setFromMatrixPosition(m1.multiplyMatrices(l.matrixWorld, pe)); return c.clone();
}

const PES = {
  joelho: { L: [.13, .09, .24], R: [-.12, .13, -.4], gL: 0, gR: .95, pL: [.25, .4, 1], pR: [-.12, -.35, 1] },
  deitado: { L: [.2, .11, -1.2], R: [-.2, .11, -1.2], gL: 1.75, gR: 1.75, pL: [.5, -1, .2], pR: [-.5, -1, .2] },
  desliza: { L: [.17, .1, .2], R: [-.13, .13, .8], gL: -.1, gR: -.75, pL: [.5, 1, .6], pR: [-.2, 1, .2] },
};
export function posarCorpo(H, dt, vel) {
  const P = H.postura, O = H.osso, g = H.grupo; if (!P || !(P.baixo > .004)) return; const { ag, de, des, mer, inc } = P; g.updateMatrixWorld(true); X.set(1, 0, 0).transformDirection(g.matrixWorld); Z.set(0, 0, 1).transformDirection(g.matrixWorld);
  const pe = {}, solo = {}, qp = {}, dentro = m1.copy(g.matrixWorld).invert().clone(); for (const s of 'LR') { pe[s] = O['LowerLeg' + s].matrixWorld.clone().invert().multiply(O['Foot' + s].matrixWorld); solo[s] = O['Foot' + s].getWorldPosition(new V3()).applyMatrix4(dentro); qp[s] = O['Foot' + s].getWorldQuaternion(new THREE.Quaternion()); }
  const anda = Math.min(1, vel / .8), para = 1 - anda, F = H.fase * Math.PI * 2, meio = Math.sin(Math.min(1, de) * Math.PI) * (1 - mer), A = Math.max(ag * (1 - de), meio * .8) * (1 - des); // A = quanto está agachado agora
  // quadril: desce e tomba
  const by = O.Body, w = by.getWorldPosition(new V3()).applyMatrix4(dentro), rast = de * anda, hy = L(L(L(w.y, L(.5, .73, anda), A), .3, des), L(.15 + Math.abs(Math.sin(F)) * .03 * rast, .5, mer), de), hz = L(L(L(w.z, -.05, A), -.12, des), L(-.42, -.3, mer), de), hx = w.x - inc * .1 * (1 - de) + Math.sin(F) * .035 * rast;
  w.set(hx, hy, hz).applyMatrix4(g.matrixWorld); by.parent.worldToLocal(w); by.position.copy(w); by.updateMatrixWorld(true);
  const tomba = L(L(A * L(.12, .5, anda), -.62, des), L(1.5, 1.32, mer), de); gira(by, X, tomba); gira(by, UP, Math.sin(F) * .16 * rast);
  // tronco e cabeça continuam olhando para a frente
  const abre = L(L(-A * .1 * anda, .3, des), -.34, de); gira(O.Abdomen, X, abre * .5); gira(O.Chest || O.Torso, X, abre * .5 - de * .12); gira(O.Neck, X, -(tomba + abre) * L(.75, .5, de)); gira(O.Head, X, -(tomba + abre) * L(.1, .34, de));
  if (inc) { gira(O.Abdomen, Z, inc * .2); gira(O.Torso, Z, inc * .16); gira(O.Neck, Z, -inc * .22); }
  // pernas
  for (const s of 'LR') {
    const l = s === 'L' ? 1 : -1, alvo = new V3().copy(solo[s]), polo = new V3(l * .22, .1, 1); let ang = 0; const mist = (q, k) => { if (k <= 0) return; alvo.lerp(e.set(...q[s]), k); polo.lerp(e.set(...q['p' + s]), k); ang = L(ang, q['g' + s], k); };
    if (A > 0) { alvo.y = Math.max(.09, alvo.y); alvo.z *= 1 - A * .15; mist(PES.joelho, A * para); if (anda && A) { alvo.x += l * .03 * A; } } mist(PES.desliza, des); if (de) { mist(PES.deitado, de * (1 - A * .0)); const f = Math.max(0, Math.sin(F * 1 + (l > 0 ? 0 : Math.PI))) * rast; alvo.z += f * .3; alvo.x += l * f * .16; polo.x += l * f * 2; if (mer) { alvo.y = L(alvo.y, .52 + (l > 0 ? .12 : 0), mer); alvo.z = L(alvo.z, -1.1, mer); } }
    alvo.applyMatrix4(g.matrixWorld); polo.transformDirection(g.matrixWorld); const k = Math.max(A, de, des, Math.abs(inc) * .999), fim = perna(H, s, pe[s], alvo, polo, k > .004 ? 1 : 0), f = O['Foot' + s];
    q1.setFromAxisAngle(X, ang); q1.multiply(qp[s]); f.parent.getWorldQuaternion(q2).invert(); f.quaternion.copy(q2.multiply(q1)); f.position.copy(f.parent.worldToLocal(fim)); f.updateMatrixWorld(true);
  }
  // mãos: no chão ao deitar e rastejar, esticadas no mergulho, uma atrás no deslize. A arma na mão refaz os braços depois.
  const poe = (s, x, y, z, k) => { if (k > .02) H.braco(s, new V3(x, y, z).applyMatrix4(g.matrixWorld), k); };
  for (const s of 'LR') { const l = s === 'L' ? 1 : -1, f = Math.sin(F + (l > 0 ? Math.PI : 0)) * .16 * rast; poe(s, l * L(.2, .14, mer), L(.05 + Math.max(0, f) * .3, .52, mer), L(.42 + f, .72, mer), de * S(de, .3, .8)); }
  poe('L', .32, .06, -.42, des); poe('R', -.3, .62, .3, des); if (A > .3 && para > .3) { poe('L', .16, .58, .34, (A - .3) * para * .9); }
}
