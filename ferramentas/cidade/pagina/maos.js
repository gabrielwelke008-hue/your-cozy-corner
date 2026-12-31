// Mãos que agarram de verdade: o pulso vai ao lugar, a palma vira para o que segura e cada dedo fecha em volta.
import * as THREE from 'three';
const V = THREE.Vector3, Q = THREE.Quaternion, DEDOS = ['Index', 'Middle', 'Ring', 'Pinky'];
export function criarMaos(corpo) {
  const o = corpo.o, L = {}, sk = corpo.g.getObjectByProperty('isSkinnedMesh', true).skeleton, mundo = n => { const i = sk.bones.findIndex(b => b.name === n); return i < 0 ? null : sk.boneInverses[i].clone().invert(); };
  // pose aberta de fábrica de cada dedo, para começar sempre do mesmo ponto
  for (const l of ['Left', 'Right']) { L[l] = {}; for (const d of [...DEDOS, 'Thumb']) L[l][d] = [1, 2, 3].map(i => { const n = `${l}Hand${d}${i}`, b = o[n], P = b && mundo(b.parent.name), B = b && mundo(n); return b && P && B ? { b, q: new Q().setFromRotationMatrix(new THREE.Matrix4().extractRotation(P.invert().multiply(B))) } : null; }).filter(Boolean); }
  const a = new V(), b = new V(), c = new V(), f = new V(), s = new V(), n = new V(), M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), q = new Q(), q2 = new Q(), pos = i => i.getWorldPosition(new V());
  // eixos da mão (nós, polegar, palma) no espaço do próprio osso, medidos na pose de fábrica
  const medida = {}; for (const l of ['Left', 'Right']) { const h = mundo(l + 'Hand').invert(), P = k => new V().setFromMatrixPosition(mundo(l + 'Hand' + k)).applyMatrix4(h), x = P('Middle1').normalize(), y = P('Index1').sub(P('Pinky1')); y.addScaledVector(x, -y.dot(x)).normalize(); medida[l] = new THREE.Matrix4().makeBasis(x, y, new V().crossVectors(x, y)).transpose(); }
  const fechaTudo = (l, fecha, w, op) => {
    // a palma olha para dentro: na mão esquerda é um lado do produto, na direita é o outro
    const lado = l === 'Left' ? -1 : 1, eixo = c.copy(s).multiplyScalar(lado), dobra = (g, x, k, an) => { for (const [i, d] of g.entries()) { d.b.quaternion.slerp(d.q, w); d.b.updateMatrixWorld(true); } for (const [i, d] of g.entries()) corpo.giraMundo(d.b, q.setFromAxisAngle(x, an[i] * k * w)); };
    DEDOS.forEach((d, i) => { const k = Array.isArray(fecha) ? fecha[i] : fecha; dobra(L[l][d], eixo, k, op.dedo || [1.05, 1.25, .75]); });
    const T = L[l].Thumb, k = op.polegar ?? .8; if (T.length) { dobra(T, eixo, 0, [0, 0, 0]); corpo.giraMundo(T[0].b, q.setFromAxisAngle(f, -lado * .55 * k * w * (op.opoe ?? 1))); corpo.giraMundo(T[1].b, q.setFromAxisAngle(f, -lado * .35 * k * w * (op.opoe ?? 1))); if (T[2]) corpo.giraMundo(T[2].b, q.setFromAxisAngle(f, -lado * .4 * k * w)); }
  };
  // l: 'Left' ou 'Right'; pulso: lugar do pulso; F: para onde apontam os nós dos dedos; S: lado do polegar; fecha: quanto os dedos dobram (0 a 1, ou um valor por dedo); w: peso
  const eu = { pega(l, pulso, F, S, fecha = 1, w = 1, op = {}) {
    if (w < .003) return; const H = o[l + 'Hand']; corpo.alcanca(o[l + 'Arm'], o[l + 'ForeArm'], H, pulso, w, op.cotovelo || new V(0, -1, 0)); f.copy(F).normalize(); s.copy(S).addScaledVector(f, -S.dot(f)).normalize(); n.crossVectors(f, s);
    // base de agora, medida nos próprios ossos
    H.getWorldPosition(a); L[l].Middle[0].b.getWorldPosition(b).sub(a).normalize(); L[l].Index[0].b.getWorldPosition(c); c.sub(L[l].Pinky[0].b.getWorldPosition(a)); c.addScaledVector(b, -c.dot(b)).normalize(); a.crossVectors(b, c); M.makeBasis(b.clone(), c.clone(), a.clone()).transpose(); M2.makeBasis(f, s, n).multiply(M); q.setFromRotationMatrix(M2); if (w < 1) q.slerp(q2.identity(), 1 - w); corpo.giraMundo(H, q);
    fechaTudo(l, fecha, w, op);
  },
  // só os dedos: usa a mão como ela está
  dedos(l, fecha = 1, w = 1, op = {}) {
    if (w < .003) return; const H = o[l + 'Hand']; H.getWorldPosition(a); L[l].Middle[0].b.getWorldPosition(f).sub(a).normalize(); L[l].Index[0].b.getWorldPosition(s); s.sub(L[l].Pinky[0].b.getWorldPosition(a)); s.addScaledVector(f, -s.dot(f)).normalize(); fechaTudo(l, fecha, w, op);
  },
  // que rotação a mão precisa para apontar os nós para F com o polegar do lado S
  vira(l, F, S, sai) {
    const H = o[l + 'Hand']; const m = medida[l]; f.copy(F).normalize(); s.copy(S).addScaledVector(f, -S.dot(f)).normalize(); n.crossVectors(f, s); M2.makeBasis(f, s, n).multiply(m); return sai.setFromRotationMatrix(M2);
  } }; return eu;
}
