// Subir e descer da moto. De um lado a pose em pé, do outro a pose sentada; no meio, o que uma pessoa faz: a mão de perto pega o guidão, a perna de fora passa por trás
// por cima do banco, o pé de apoio só sai do chão no fim. Descer é o mesmo caminho de volta.
import * as THREE from 'three'; import { punhoMoto } from './moto.js';
const V = THREE.Vector3, Q = THREE.Quaternion, S = THREE.MathUtils.smoothstep, PI = Math.PI, LADOS = [['Left', 1], ['Right', -1]];
export function criarMontar(corpo, J) {
  const o = corpo.o, q = new Q(), t = new V(), JO = new V(), X = new V(), IDA = 1.15, VOLTA = 1.05; let A = null;
  const foto = () => ({ p: corpo.g.position.clone(), q: corpo.g.quaternion.clone(), b: corpo.b.map(b => b.quaternion.clone()), h: corpo.b[0].position.clone(), pe: LADOS.map(([l]) => o[l + 'Foot'].getWorldPosition(new V())), pq: LADOS.map(([l]) => o[l + 'Foot'].getWorldQuaternion(new Q())) });
  const local = (m, x, y, z) => new V(x, y, z).applyMatrix4(m.g.matrixWorld);
  function mescla(u, D, E, m, lado) { // u: 0 em pé (D), 1 sentado (E)
    m.g.updateMatrixWorld(true); const g = corpo.g, k = S(u, .12, .84), kt = S(u, .05, .9); g.position.lerpVectors(D.p, E.p, k); g.position.y += Math.sin(k * PI) * .075; g.quaternion.copy(D.q).slerp(E.q, S(u, 0, .6)); corpo.b.forEach((b, i) => b.quaternion.copy(D.b[i]).slerp(E.b[i], kt)); corpo.b[0].position.lerpVectors(D.h, E.h, k); corpo.mundo();
    // tronco vai à frente e para o lado do apoio enquanto a perna passa
    const f = Math.sin(S(u, .05, .95) * PI); X.set(1, 0, 0).applyQuaternion(g.quaternion); corpo.giraMundo(o.Spine, q.setFromAxisAngle(X, f * .34)); X.set(0, 0, 1).applyQuaternion(g.quaternion); corpo.giraMundo(o.Spine, q.setFromAxisAngle(X, -lado * f * .16)); if (o.Neck) { X.set(1, 0, 0).applyQuaternion(g.quaternion); corpo.giraMundo(o.Neck, q.setFromAxisAngle(X, -f * .2)); }
    LADOS.forEach(([l, e], i) => {
      const a = D.pe[i], b = E.pe[i], apoio = e === lado;
      if (apoio) { const w = S(u, .74, 1); t.lerpVectors(a, b, w); t.y += Math.sin(w * PI) * .05; } // pé de apoio: firme no chão até o outro chegar
      else { const w = S(u, .1, .78), L = [a, local(m, lado * .42, m.K.quadril[0] - .195, -.78), local(m, lado * .04, m.K.quadril[0] + .315, -.72), local(m, -lado * .33, .78, -.32), b], n = w * 4, j = Math.min(3, n | 0), r = n - j, P = h => L[Math.max(0, Math.min(4, h))], c = (x, y, z, v) => .5 * (2 * y + (z - x) * r + (2 * x - 5 * y + 4 * z - v) * r * r + (3 * y - x - 3 * z + v) * r * r * r), [p0, p1, p2, p3] = [P(j - 1), P(j), P(j + 1), P(j + 2)]; t.set(c(p0.x, p1.x, p2.x, p3.x), c(p0.y, p1.y, p2.y, p3.y), c(p0.z, p1.z, p2.z, p3.z)); }
      JO.set(e * (apoio ? .15 : .55), .1, 1).applyQuaternion(g.quaternion); corpo.alcanca(o[l + 'UpLeg'], o[l + 'Leg'], o[l + 'Foot'], t, 1, JO);
      { const F = o[l + 'Foot'], alvo = new Q().copy(D.pq[i]).slerp(E.pq[i], apoio ? S(u, .74, 1) : S(u, .2, .9)); corpo.giraMundo(F, alvo.multiply(F.getWorldQuaternion(q).invert())); }
      const pega = apoio ? S(u, .03, .2) : S(u, .5, .76); if (pega > .01) { punhoMoto(m.K, e, t); t.applyMatrix4(m.desce.matrixWorld); corpo.alcanca(o[l + 'Arm'], o[l + 'ForeArm'], o[l + 'Hand'], t, pega, JO.set(e * .8, .1, -.5).applyQuaternion(g.quaternion)); }
    });
  }
  return {
    get on() { return !!A; }, get subindo() { return A && A.sobe; }, get u() { return A ? A.t / A.T : 1; }, para() { A = null; },
    // chamado antes de trocar a pose: guarda como ele estava
    sobe(m) { m.g.updateMatrixWorld(true); const x = m.g.worldToLocal(corpo.o.Hips.getWorldPosition(new V())).x; A = { sobe: true, t: 0, T: IDA, m, de: foto(), lado: x >= 0 ? 1 : -1 }; },
    desce(m, p, a, inc) { A = { sobe: false, t: 0, T: VOLTA, m, de: foto(), lado: 1, p: p.clone(), a, inc }; },
    // depois da pose do quadro. Na descida ele já está livre: se sair andando, termina mais rápido
    passo(dt) { if (!A) return; if (J.mole || J.ar || J.morto || A.sobe !== J.noCarro || !A.sobe && J.ac) { A = null; return; } const anda = !A.sobe && Math.hypot(J.v.x, J.v.z) > .5; A.t += dt * (anda ? 2.4 : 1); const u = Math.min(1, A.t / A.T); if (!A.sobe) A.m.poe(A.p, A.a, A.inc, .17 * S(u, .55, 1), 0, .25 * S(u, .5, 1)); if (u >= 1) { A = null; return; } const vivo = foto(); if (A.sobe) mescla(u, A.de, vivo, A.m, A.lado); else mescla(1 - u, vivo, A.de, A.m, A.lado); },
  };
}
