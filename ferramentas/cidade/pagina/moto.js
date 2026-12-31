// Moto: desenho, garfo que vira, inclinação na curva e o piloto montado (quadril no banco, mãos na manopla, pés na pedaleira).
import { VERNIZ } from './pintura.js'; import * as THREE from 'three';
import { lePacote, leitor } from './golf.js';
import { novoG, novoEstrago } from './batida.js';
const V = THREE.Vector3, PI = Math.PI;
const RE = .323, RF = .3, ZF = .807, ZT = -.808, EY = .977, EZ = .417, IN = .5; let G0 = null, MR = null; const ap = new V(), av = new V();
export const EIXOS = { RE, RF, ZF, ZT };
// a moto do usuário: dados/moto.bin e dados/moto/, feitos por assar/moto.py (fora do repositório). Um atlas só para tudo
export async function carregaMoto(pasta) {
  const R = await lePacote(pasta + 'moto.bin', {}); if (!R) return false; const tex = leitor(pasta + 'moto/'), [cor, orm] = await Promise.all([tex('atlas'), tex('atlas_orm', false)]); cor.anisotropy = 8; G0 = {};
  for (const k of ['pint', 'tampa', 'resto', 'garfo', 'roda', 'rodaT', 'frente', 'tras'].flatMap(k => [k, k + 'L'])) { const g = G0[k] = R[k].m; g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); }
  MR = { cor, orm }; return true;
}
export const pecas = () => G0, mRestoMoto = o => new THREE.MeshStandardMaterial({ map: MR.cor, roughnessMap: MR.orm, metalnessMap: MR.orm, roughness: 1, metalness: 1, vertexColors: true, envMapIntensity: 1.25, side: THREE.DoubleSide, ...o }), mTintaMoto = o => new THREE.MeshPhysicalMaterial({ ...VERNIZ, map: MR.cor, vertexColors: true, side: THREE.DoubleSide, ...o });
export function cascaMoto(c) {
  const P = pecas(), g = new THREE.Group(), tinta = mTintaMoto({ color: c }), mr = mRestoMoto(), ml = mRestoMoto({ emissive: 0xffffff, emissiveMap: MR.cor, emissiveIntensity: .55 }), so = (geo, m, pai = g) => { const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; pai.add(o); return o; };
  g.rotation.order = 'YXZ'; so(P.pint, tinta); so(P.resto, mr); so(P.tras, ml); const eixo = new THREE.Group(), gar = new THREE.Group(); eixo.position.set(0, EY, EZ); eixo.rotation.x = -IN; g.add(eixo); eixo.add(gar); const dentro = new THREE.Group(); dentro.rotation.x = IN; gar.add(dentro); const des = new THREE.Group(); des.position.set(0, -EY, -EZ); dentro.add(des); so(P.garfo, mr, des); so(P.tampa, tinta, des); so(P.frente, ml, des); const rf = so(P.roda, mr, des), rt = so(P.rodaT, mr); rf.position.set(0, RF, ZF); rt.position.set(0, RE, ZT);
  const eu = { g, G: novoG(), t: 'moto', cor: c, E: novoEstrago(), moto: true, garfo: gar, desce: des, patina(x) { rt.rotation.x += x; }, abre() {}, luz() {}, poe(p, a, inc, rol, anda, est = 0, emp = 0) { g.position.copy(p); g.rotation.set(inc, a, rol); if (emp) { ap.set(0, emp > 0 ? RE : RF, emp > 0 ? ZT : ZF); av.copy(ap).applyQuaternion(g.quaternion); g.rotation.x = inc - emp; g.position.add(av).sub(ap.applyQuaternion(g.quaternion)); } gar.rotation.y = est * .8; rf.rotation.x += anda / RF; rt.rotation.x += anda / RE; } }; return eu;
}
// inclina para dentro da curva
export const inclina = (carro, m, dt) => { const da = Math.atan2(Math.sin(carro.a - (m.ua ?? carro.a)), Math.cos(carro.a - (m.ua ?? carro.a))); m.ua = carro.a; const v = carro.v, w = Math.abs(da) > .5 ? 0 : da / Math.max(dt, .004), q = Math.max(-.78, Math.min(.78, -Math.atan(v * w / 9.8) * 1.05)); m.rol = (m.rol || 0) + (q - (m.rol || 0)) * (1 - Math.exp(-dt * 7)); return m.rol; };
// monta o boneco: tudo é achado a partir da moto já inclinada. O corpo nunca fica parado: cada parte vai atrás do que a moto faz, com mola
const X = new V(), q1 = new THREE.Quaternion(), t = new V(), h = new V(), Z = new V(), Y = new V(), JO = new V(), FR = new V(), DI = new V(), MB = new THREE.Matrix4(), QT = new THREE.Quaternion(), q2 = new THREE.Quaternion(), CO = new V(), mist = (a, b, k) => a + (b - a) * k, lim = (v, a, b) => Math.max(a, Math.min(b, v));
const mola = (o, n, alvo, w, z, dt) => { const m = o[n] || (o[n] = { x: alvo, v: 0 }), k = Math.ceil(dt / .012) || 1, d = dt / k; for (let i = 0; i < k; i++) { m.v += ((alvo - m.x) * w * w - 2 * z * w * m.v) * d; m.x += m.v * d; } return m.x; };
// s: { p1: em pé na rabeta, p2: jogado para trás com as mãos no chão, p3: uma mão solta, a: empinada, lado: jogo de corpo, ac: arrancada ou freada, vira: curva, v, t, dt }
export function monta(corpo, m, freio, s = {}) {
  const o = corpo.o, g = corpo.g, { p1 = 0, p2 = 0, p3 = 0, a = 0, dt = 0, t: T = 0 } = s, S = m.S || (m.S = {}), v = Math.abs(s.v || 0), em = lim(a, 0, 1.2), rl = lim(-a, 0, 1.2), anda = Math.min(1, v / 12);
  const L = mola(S, 'l', lim(s.lado || 0, -1, 1), 7, .55, dt), ac = mola(S, 'ac', lim((s.ac || 0) / 10, -1, 1), 9, .6, dt), vi = mola(S, 'vi', lim(s.vira || 0, -1, 1), 6, .8, dt), sol = mola(S, 'sol', a, 11, .5, dt) - a, q = 1 - Math.max(p1, p2), treme = anda * Math.sin(T * 27) * Math.sin(T * 5.3) * .006;
  m.g.updateMatrixWorld(true); g.quaternion.copy(m.g.quaternion); g.updateMatrixWorld(true); o.Hips.getWorldPosition(h);
  // quadril: escorrega no banco na arrancada, vai para trás no grau, sai para o lado no jogo de corpo
  t.set(L * .13 * q - p2 * .2, .815 + treme + sol * .12 + rl * .1 * q + p1 * .64 + p2 * .04, -.35 - ac * .05 * q - em * .02 * q + rl * .02 - p1 * .24 - p2 * .1).applyMatrix4(m.g.matrixWorld); g.position.add(t.sub(h)); g.updateMatrixWorld(true);
  X.set(1, 0, 0).applyQuaternion(g.quaternion); Z.set(0, 0, 1).applyQuaternion(g.quaternion); Y.set(0, 1, 0).applyQuaternion(g.quaternion);
  const dobra = (b, f, l = 0, y = 0) => { corpo.giraMundo(b, q1.setFromAxisAngle(X, f)); if (l) corpo.giraMundo(b, q1.setFromAxisAngle(Z, l)); if (y) corpo.giraMundo(b, q1.setFromAxisAngle(Y, y)); };
  // coluna: deita com a velocidade, abre no grau (braço esticado), encolhe na freada
  const f0 = (.26 + anda * .2 - ac * .16 + em * .2 + rl * .34 + sol * .5) * q + p1 * 2.1, l0 = -L * .3 * q - vi * .1 * q; dobra(o.Spine, f0 * .6, l0 * .5, -vi * .08); dobra(o.Spine1, f0 * .4, l0 * .35, -vi * .1);
  // jogado para o lado: o tronco sai da moto para a direita, quase deitado, de peito para o chão
  if (p2 > .01) { FR.set(0, 0, 1).applyQuaternion(m.g.quaternion).setY(0).normalize(); DI.set(-FR.z, 0, FR.x); const U = JO.copy(DI).multiplyScalar(.9).addScaledVector(FR, -.34).addScaledVector(CO.set(0, 1, 0), -.34).normalize(), F = t.copy(FR).multiplyScalar(.75).addScaledVector(CO, -.66); F.addScaledVector(U, -F.dot(U)).normalize(); MB.makeBasis(h.crossVectors(U, F), U, F); QT.setFromRotationMatrix(MB).multiply(q2.copy(g.quaternion).invert()); const k = p2 * p2 * (3 - 2 * p2); for (const [b, w] of [['Hips', .42], ['Spine', .22], ['Spine1', .2], ['Spine2', .16], ['Neck', -.3], ['Head', -.25]]) if (o[b]) { q2.identity().slerp(QT, Math.abs(w) * k); if (w < 0) q2.invert(); corpo.giraMundo(o[b], q2); } }
  // a cabeça fica de pé e olha para onde vai
  dobra(o.Neck, -f0 * .72 - em * .1 * q + rl * .3 - p1 * .25 , -l0 * .55, -vi * .4); if (o.Head) dobra(o.Head, em * .22 * q + p1 * .1, 0, -vi * .3);
  const sub = e => { const k = lim(p1 * 1.7 - (e > 0 ? 0 : .7), 0, 1); return k * k * (3 - 2 * k); }, solo = m.g.position.y + (m.solo || 0);
  for (const [l, e] of [['Left', 1], ['Right', -1]]) {
    // mãos: na manopla; no chão as duas; ou uma aberta para o lado
    t.set(e * .37, 1.085, .275).applyMatrix4(m.desce.matrixWorld); if (p2 > .01) { o[l + 'Arm'].getWorldPosition(h).addScaledVector(FR, e > 0 ? .02 : -.2).addScaledVector(DI, .06); h.y = Math.max(solo + .1 + .02 * Math.sin(T * 9 + e), h.y - .66); t.lerp(h, p2); }
    if (p3 > .01 && e > 0) { h.set(.86, 1.08 + .05 * Math.sin(T * 3.1), -.18).applyMatrix4(m.g.matrixWorld); t.lerp(h, p3 * q); }
    corpo.alcanca(o[l + 'Arm'], o[l + 'ForeArm'], o[l + 'Hand'], t, 1, Y.set(0, 1, 0).applyQuaternion(m.g.quaternion));
    // pés: na pedaleira; na rabeta quando está em pé; em cima do tanque quando se joga para trás; no chão quando para
    const k1 = sub(e), chao = e === 1 && freio && !a; let x = e * .235, y = .46, z = .09; if (chao) { x = .33; y = .1; z = -.05; } x = mist(x + e * Math.max(0, L * e) * .1 * em * q, e * .075, k1); y = mist(y, e > 0 ? .93 : .95, k1) + Math.sin(k1 * PI) * .16; z = mist(z, e > 0 ? -.5 : -.62, k1); x = mist(x, e * .13, p2); y = mist(y, 1.04, p2); z = mist(z, .3, p2);
    t.set(x, y, z).applyMatrix4(m.g.matrixWorld); JO.set(e * .35, 0, 0).applyQuaternion(m.g.quaternion).add(X); corpo.alcanca(o[l + 'UpLeg'], o[l + 'Leg'], o[l + 'Foot'], t, 1, JO);
  }
}
