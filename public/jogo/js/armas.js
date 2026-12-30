// Armas. Regra da casa: nada aparece do nada. Arma longa está na mão ou na bandoleira; pistola na mão ou no coldre; o resto, no porta-malas.
import { altura } from './relevo.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CONFIG as C } from './config.js';
import { perto } from './mundo.js';
import { bola } from './texturas.js';
import { luzInterna } from './efeitos.js';

export const ARMAS = C.armas;
const V = (x, y, z) => new THREE.Vector3(x, y, z), S = THREE.MathUtils.smoothstep, X = THREE.MathUtils.clamp;
const ACO = 0x26272b, PRETO = 0x141416, PAU = 0x7a4526, CINZA = 0x55565a;
function peca(g, c) { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); const k = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }
const bx = (w, h, d, x, y, z, c, rx = 0) => peca(new THREE.BoxGeometry(w, h, d).rotateX(rx).translate(x, y, z), c), cano = (r, l, y, z, c) => peca(new THREE.CylinderGeometry(r, r, l, 10).rotateX(Math.PI / 2).translate(0, y, z), c);
// Cano aponta para +Z; a mão direita segura na origem.
export const GEO = {
  pistola: mergeGeometries([bx(.028, .036, .19, 0, .062, .06, ACO), bx(.026, .022, .165, 0, .034, .058, PRETO), bx(.028, .11, .046, 0, -.022, -.008, 0x2b211c, .22), bx(.008, .024, .05, 0, .012, .05, PRETO), cano(.008, .02, .062, .16, PRETO), bx(.006, .01, .008, 0, .084, .145, CINZA), bx(.018, .01, .01, 0, .084, -.028, PRETO)]),
  doze: mergeGeometries([bx(.044, .07, .24, 0, .045, .1, ACO), cano(.014, .56, .068, .48, ACO), cano(.013, .44, .034, .42, PRETO), bx(.048, .046, .17, 0, .034, .4, PAU), bx(.034, .1, .045, 0, -.022, -.012, PAU, .5), bx(.036, .07, .16, 0, .02, -.1, PAU, .14), bx(.04, .1, .16, 0, -.004, -.25, PAU, .08), bx(.042, .106, .02, 0, -.01, -.335, PRETO), bx(.007, .014, .008, 0, .088, .74, 0xc9a24a), bx(.008, .022, .06, 0, .004, .045, PRETO)]),
  fuzil: mergeGeometries([bx(.042, .07, .3, 0, .05, .1, ACO), bx(.036, .024, .27, 0, .094, .09, PRETO), cano(.011, .42, .058, .52, ACO), cano(.011, .2, .092, .36, CINZA), bx(.046, .05, .18, 0, .052, .33, PAU), bx(.034, .026, .15, 0, .092, .33, PAU), bx(.03, .1, .044, 0, -.022, -.014, PAU, .3), bx(.028, .1, .06, 0, -.022, .135, PRETO, -.12), bx(.028, .09, .058, 0, -.1, .158, PRETO, -.34), bx(.036, .056, .13, 0, .03, -.1, PAU, .1), bx(.036, .1, .15, 0, .005, -.23, PAU, .12), bx(.038, .108, .015, 0, -.004, -.31, ACO), bx(.01, .05, .012, 0, .088, .69, PRETO), cano(.016, .05, .058, .74, PRETO), bx(.02, .016, .03, 0, .112, .2, PRETO)]),
};
const PONTA = { pistola: V(0, .062, .18), doze: V(0, .068, .78), fuzil: V(0, .058, .78) }, APOIO = { pistola: V(.045, -.045, -.055), doze: V(.055, -.04, .31), fuzil: V(.055, -.02, .25) }, PUNHO = V(-.016, -.022, -.082);

function pose(p, f, up = V(0, 1, 0)) { const z = f.clone().normalize(), x = up.clone().cross(z).normalize(), y = z.clone().cross(x); return { p, q: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)) }; }
const COSTAS = pose(V(-.13, 1.08, -.2), V(.5, .87, 0), V(-.87, .5, 0)), CINTURA = pose(V(-.168, 1.0, -.025), V(-.04, -1, .1), V(0, .1, 1)); // no coldre do quadril direito, cabo para trás

export function criarArmas({ cena, heroi, frota, gente, som, cam, ctl, aoAtirar, aoAcertar, aoRaio, luzI, aoClarao, quebra, alvos, postura }) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .42, metalness: .35, envMapIntensity: 1.3 }); luzInterna(mat, luzI); const malha = {}, fogo = new THREE.Mesh(mergeGeometries([new THREE.PlaneGeometry(.34, .34), new THREE.PlaneGeometry(.55, .2).rotateY(Math.PI / 2).translate(0, 0, .16), new THREE.PlaneGeometry(.55, .2).rotateY(Math.PI / 2).rotateZ(Math.PI / 2).translate(0, 0, .16)]), new THREE.MeshBasicMaterial({ map: bola('255,190,90'), color: new THREE.Color(6, 4.4, 2.4), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); fogo.visible = false;
  for (const id in GEO) { const m = malha[id] = new THREE.Mesh(GEO[id], mat); m.castShadow = true; m.visible = false; heroi.grupo.add(m); }
  // coldre de couro no quadril, com a presilha do cinto; aparece só com pistola
  const coldre = new THREE.Mesh(mergeGeometries([bx(.046, .085, .13, 0, .052, .085, 0x2a1a10), bx(.04, .062, .05, 0, .056, .17, 0x23150d), bx(.05, .02, .012, 0, .09, .03, 0x4a3018), bx(.014, .075, .15, .03, .05, .02, 0x2a1a10), bx(.016, .11, .03, .034, .045, -.05, 0x171010)]), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8 })); luzInterna(coldre.material, luzI); coldre.castShadow = true; coldre.visible = false; heroi.grupo.add(coldre);
  // bandoleira: fita em volta do tronco, do ombro à cintura
  const alca = (() => { const P = [], I = [], n = 28, u = V(.15, .235, 0), w = u.clone().cross(V(0, 0, 1)).normalize().multiplyScalar(.018); for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, p = V(.0, 1.27, -.015).addScaledVector(u, Math.cos(a)).add(V(0, 0, Math.sin(a) * .165)); P.push(p.x + w.x, p.y + w.y, p.z, p.x - w.x, p.y - w.y, p.z); if (i < n) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x3a2f22, roughness: .9, side: THREE.DoubleSide })); m.matrixAutoUpdate = false; m.visible = false; heroi.grupo.add(m); return m; })();

  // curta e longa: { id, pente }. w: 0 guardada, 1 na mão
  const A = { curta: null, longa: null, w: { curta: 0, longa: 0 }, quer: null, balas: { pistola: 0, doze: 0, fuzil: 0 }, mira: 0, recarga: 0 }; let espera = 0, coice = 0, m = 0, pronto = 0, seco = false, desliza = 0, fogoT = 0;
  const naMao = () => A.quer && A.w[A.quer] > .97 ? A[A.quer] : null;
  function trocar() { if (A.recarga > 0) return; const l = [null, ...(A.curta ? ['curta'] : []), ...(A.longa ? ['longa'] : [])]; A.quer = l[(l.indexOf(A.quer) + 1) % l.length]; som.pano(); }
  const guardarTudo = () => { A.quer = null; A.recarga = 0; A.mira = 0; };
  function por(arma) { const l = ARMAS[arma.id].longa ? 'longa' : 'curta'; if (A[l]) return false; A[l] = arma; A.w[l] = 0; if (!A.quer) A.quer = l; else A.quer = l; return true; }
  function tirar(l) { const a = A[l]; A[l] = null; A.w[l] = 0; if (A.quer === l) A.quer = null; A.recarga = 0; if (a) malha[a.id].visible = false; return a; }
  function recarregar() { const a = naMao(); if (!a || A.recarga > 0) return; const T = ARMAS[a.id]; if (a.pente >= T.pente || A.balas[a.id] <= 0) return; A.recarga = T.recarga; som.recarga(T.recarga); }

  // ---- Posição da arma e das mãos
  const T1 = new THREE.Matrix4(), D1 = new THREE.Matrix4(), T0 = new THREE.Matrix4(), D = new THREE.Matrix4(), G1 = new THREE.Matrix4(), O = new THREE.Object3D(), pG = V(0, 0, 0), alvo = V(0, 0, 0), q = new THREE.Quaternion(); let medido = false;
  function posar(dt, vel, pitch, fase) {
    const g = heroi.grupo; g.updateMatrixWorld(true); G1.copy(g.matrixWorld).invert(); D.multiplyMatrices(G1, heroi.osso.Torso.matrixWorld); D1.multiplyMatrices(G1, heroi.osso.Hips.matrixWorld); if (!medido) { T0.copy(D).invert(); T1.copy(D1).invert(); medido = true; } D.multiply(T0); D1.multiply(T1);
    for (const l of ['curta', 'longa']) { const a = A[l], outro = l === 'curta' ? 'longa' : 'curta'; if (!a) { A.w[l] = 0; continue; } const vai = A.quer === l && A.w[outro] <= .01 ? 1 : 0; A.w[l] = X(A.w[l] + Math.sign(vai - A.w[l]) * dt / (ARMAS[a.id].saque), 0, 1); }
    m += ((A.mira > 0 ? 1 : 0) - m) * (1 - Math.exp(-14 * dt)); pronto += ((A.pronta ? 1 : 0) - pronto) * (1 - Math.exp(-10 * dt)); coice *= Math.exp(-13 * dt); alca.visible = false; coldre.visible = !!A.curta; if (fogoT > 0 && (fogoT -= dt) <= 0) fogo.visible = false;
    for (const l of ['curta', 'longa']) {
      const a = A[l]; if (!a) continue; const w = A.w[l], longa = l === 'longa', M = malha[a.id], mao = S(w, 0, .35), vai = S(w, .35, 1), R = A.recarga > 0 && A.quer === l ? Math.sin(Math.PI * Math.min(1, A.recarga / ARMAS[a.id].recarga)) : 0;
      M.visible = true; if (longa && w < .5) { alca.visible = true; alca.matrix.copy(D); alca.matrixWorldNeedsUpdate = true; }
      // guardada: acompanha o tronco
      const H = longa ? COSTAS : CINTURA; O.position.copy(H.p); O.quaternion.copy(H.q); O.scale.set(1, 1, 1); O.updateMatrix(); O.matrix.premultiply(longa ? D : D1).decompose(O.position, O.quaternion, O.scale); if (!longa) { coldre.position.copy(O.position); coldre.quaternion.copy(O.quaternion); }
      if (vai > 0) {
        const bal = Math.sin(fase * Math.PI * 4) * Math.min(1, vel / 4) * .03, B = postura?.baixo || 0, N = pronto * (1 - B), baixa = longa ? pose(V(-.17 + .03 * N, 1.07 + bal * (1 - N * .6) + .24 * N, .2 + .04 * N), V(.55 - .47 * N, -.42 + R * .5 + .2 * N, .68 + .3 * N)) : pose(V(-.23 + .14 * N, 1 + bal * (1 - N * .6) + .22 * N, .22 + .27 * N), V(.12 - .1 * N, -.55 + R * .9 + .33 * N, .8 + .2 * N)), c = Math.cos(pitch), s = -Math.sin(pitch);
        const f = V(0, s, c), base = longa ? V(-.13, 1.42 - .04 * (1 - B), .02) : V(-.03, 1.45, .06), kD = B > .01 && (base.lerp(base.clone().applyMatrix4(D), B), baixa.p.lerp(baixa.p.clone().applyMatrix4(D), B), postura.deita > .01 && (base.y = Math.max(base.y, .2 * postura.deita), baixa.p.lerp(V(-.1, .2, .62), postura.deita), baixa.q.slerp(pose(V(0, 0, 0), V(.12, .02, 1)).q, postura.deita)), 0), k = (longa ? .26 : .45) - coice * .06, alto = pose(base.addScaledVector(f, k), f.add(V(0, coice * .12 - R * .35, 0))); baixa.p.lerp(alto.p, m); baixa.q.slerp(alto.q, m); O.position.lerp(baixa.p, vai); O.quaternion.slerp(baixa.q, vai);
        // a coronha encosta na frente do ombro, nunca atravessa o corpo
        const enc = longa ? Math.max(m, pronto) * vai : 0; if (enc > .01) { const fr = V(0, 0, 1).applyQuaternion(O.quaternion), om = g.worldToLocal(heroi.osso.UpperArmR.getWorldPosition(V(0, 0, 0))); O.position.addScaledVector(fr, X(om.sub(O.position).dot(fr) + (a.id === 'doze' ? .345 : .318) + .03, 0, .26) * enc); }
      }
      M.position.copy(O.position); M.quaternion.copy(O.quaternion); M.updateMatrixWorld(true);
      if (mao > 0) { M.localToWorld(alvo.copy(PUNHO)); heroi.braco('R', alvo, mao); const Q = M.getWorldQuaternion(q), ey = V(0, 1, 0).applyQuaternion(Q); heroi.mao('R', V(.12, -.12, 1).normalize().applyQuaternion(Q), ey.clone().negate(), ey, 1.05, mao); }
      const e = longa ? vai : vai * Math.max(m, R, pronto); if (e > .01) { alvo.copy(APOIO[a.id]); if (R > 0) alvo.add(V(.05, -.17 * R, -.12 * R)); if (a.id === 'doze') alvo.z -= .09 * desliza; M.localToWorld(alvo); heroi.braco('L', alvo, e); const Q = M.getWorldQuaternion(q); if (longa) { const ez = V(0, 0, 1).applyQuaternion(Q); heroi.mao('L', V(-.8, .1, .5).normalize().applyQuaternion(Q), ez.clone().negate(), ez, -.95, e * (1 - R)); } else { const ey = V(0, 1, 0).applyQuaternion(Q); heroi.mao('L', V(-.5, -.05, .85).normalize().applyQuaternion(Q), ey.clone().negate(), ey, -1, e * (1 - R)); } }
    }
  }

  // ---- Tiro
  const TR = 14, tr = new THREE.InstancedMesh(new THREE.BoxGeometry(.018, .018, 1).translate(0, 0, .5), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 3.6, 1.8), transparent: true, opacity: .7, blending: THREE.AdditiveBlending, depthWrite: false }), TR), tv = new Float32Array(TR); let tk = 0; tr.frustumCulled = false; cena.add(tr);
  const NB = 70, furo = new THREE.InstancedMesh(new THREE.PlaneGeometry(.2, .2), new THREE.MeshStandardMaterial({ map: furoTela(), roughness: 1, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }), NB); const furoDe = new Array(NB).fill(null); let bk = 0; furo.frustumCulled = false; furo.count = 0; cena.add(furo);
  const NP = 160, pp = new Float32Array(NP * 3).fill(-99), pc = new Float32Array(NP * 3), pv = [...Array(NP)].map(() => ({ t: 9, x: 0, y: 0, z: 0 })), pg = new THREE.BufferGeometry(); let pk = 0; pg.setAttribute('position', new THREE.BufferAttribute(pp, 3)); pg.setAttribute('color', new THREE.BufferAttribute(pc, 3)); const pts = new THREE.Points(pg, new THREE.PointsMaterial({ size: .055, vertexColors: true })); pts.frustumCulled = false; cena.add(pts);
  for (let i = 0; i < TR; i++) tr.setMatrixAt(i, new THREE.Matrix4().makeScale(0, 0, 0));
  function lasca(p, n, cor, qt) { for (let i = 0; i < qt; i++) { const v = pv[pk]; pp.set([p.x, p.y, p.z], pk * 3); pc.set(cor, pk * 3); v.t = 0; v.x = n.x * 2 + (Math.random() - .5) * 3; v.y = n.y * 2 + Math.random() * 2.6; v.z = n.z * 2 + (Math.random() - .5) * 3; pk = (pk + 1) % NP; } }

  // Marca o que a bala acertou, seja de quem for o tiro
  function impacto(r, P, d, dano, forte = true) {
    const mad = r.quem?.caixote; if (r.tipo === 'parede' || r.tipo === 'chao') {
      const cel = r.quem?.cel; if (!mad) { O.position.copy(P).addScaledVector(r.n, .008 + Math.random() * .004); O.scale.setScalar(.7 + Math.random() * .7); O.lookAt(O.position.clone().add(r.n)); O.rotateZ(Math.random() * 6); O.updateMatrix(); furo.setMatrixAt(bk, O.matrix); furoDe[bk] = cel || null; bk = (bk + 1) % NB; furo.count = Math.max(furo.count, bk); if (bk === 0) furo.count = NB; furo.instanceMatrix.needsUpdate = true; }
      lasca(P, r.n, mad ? [.6, .42, .22] : [.5, .42, .36], 5); if (!mad && (!cel || r.quem.metal)) lasca(P, r.n, [5, 3, 1.1], forte ? 5 : 2); frota.solta(P.x + r.n.x * .1, P.y + r.n.y * .1, P.z + r.n.z * .1, r.n.x * .9, r.n.y * .9 + .4, r.n.z * .9, .3, .8, [.62, .56, .5, .3], 22, 190); if (cel) quebra.atingir(r.quem, d, dano / 70); else if (mad) quebra.baterCaixa(mad, d, dano / 36);
    } else if (r.tipo === 'carro') { lasca(P, r.n, r.onde.vidro ? [2, 2.3, 2.4] : r.onde.pneu ? [.1, .1, .1] : [6, 3.6, 1.2], r.onde.vidro ? 5 : 9); if (!r.onde.vidro && !r.onde.pneu) frota.solta(P.x + r.n.x * .05, P.y, P.z + r.n.z * .05, r.n.x * .5, .5, r.n.z * .5, -.1, .7, [.6, .6, .6, .22], 16, 130); frota.atingir(r.quem, r.onde, dano / 40); }
  }
  // Bala de outra pessoa: para no que estiver no caminho (muro, carro) e estraga. Devolve true se chegou ao fim.
  function bala(ax, ay, az, bx, by, bz, dano = 34) {
    const o = V(ax, ay, az), d = V(bx - ax, by - ay, bz - az), L = d.length(); d.divideScalar(L); const g = gente.lista; semGente = true; const r = raio(o, d, L + 6); semGente = false; P1.copy(o).addScaledVector(d, r.t); tracar(ax, ay, az, P1.x, P1.y, P1.z, true); if (r.tipo) impacto(r, P1, d, dano, false); return r.t >= L - .45;
  }
  let semGente = false; if (quebra) quebra.aoSoltar = c => { let m = false; for (let i = 0; i < NB; i++) if (furoDe[i] === c) { furo.setMatrixAt(i, D0); furoDe[i] = null; m = true; } if (m) furo.instanceMatrix.needsUpdate = true; };

  // Primeiro obstáculo na linha do tiro
  function raio(o, d, max) {
    let t = max, n = null, tipo = null, quem = null, onde = null; const chao = .16; if (d.y < -1e-5) { const k = (chao - o.y) / d.y; if (k > 0 && k < t) { t = k; n = V(0, 1, 0); tipo = 'chao'; } }
    const laje = (O3, D3, b) => { let t0 = 0, t1 = t, e = -1; for (let i = 0; i < 3; i++) { const p = O3[i], v = D3[i]; if (Math.abs(v) < 1e-7) { if (p < b[i] || p > b[i + 3]) return null; continue; } let a = (b[i] - p) / v, z = (b[i + 3] - p) / v; if (a > z) [a, z] = [z, a]; if (a > t0) { t0 = a; e = i; } t1 = Math.min(t1, z); if (t0 > t1) return null; } return e < 0 ? null : [t0, e]; };
    const od = [o.x, o.y, o.z], dd = [d.x, d.y, d.z]; let ult = null; for (let s = 0; s <= t; s += 7) { const l = perto(o.x + d.x * s, o.z + d.z * s); if (l === ult) continue; ult = l; for (const b of l) { if (b.porta?.ang > .6 || b.tela || b.parte) continue; if (b.quebra) { const k = quebra.raio(b.quebra, o, d, t); if (k) { t = k.t; n = k.n; tipo = 'parede'; quem = k; } continue; } const r = laje(od, dd, [b.x0, -1, b.z0, b.x1, b.y, b.z1]); if (r) { t = r[0]; n = V(0, 0, 0).setComponent(r[1], -Math.sign(dd[r[1]])); tipo = 'parede'; quem = b.caixote || b.metal ? b : null; } } }
    const al = alvos?.raio(o, d, t); if (al) { t = al.t; n = al.n; tipo = 'alvo'; quem = al; }
    if (o.x < 1000) {
      for (const v of frota.lista) { const dx = v.x - o.x, dz = v.z - o.z, m = dx * d.x + dz * d.z + (v.y + .7 - o.y) * d.y; if (m < -3 || m - 3 > t || dx * dx + dz * dz + (v.y + .7 - o.y) ** 2 - m * m > 7.3) continue; const h = frota.mira(v, o, d, t); if (h) { t = h.t; n = h.n; tipo = 'carro'; quem = v; onde = h; } }
      if (!semGente) for (const p of gente.lista) { if (p.chao > 0 || p.x === undefined || p.x > 1000) continue; const dx = o.x - p.x, dz = o.z - p.z, a = d.x * d.x + d.z * d.z, b = dx * d.x + dz * d.z, c = dx * dx + dz * dz - .1, h = b * b - a * c; if (h < 0 || a < 1e-6) continue; const k = (-b - Math.sqrt(h)) / a, y = o.y + d.y * k; if (k > 0 && k < t && y > .1 && y < 1.95) { t = k; tipo = 'gente'; quem = p; n = d.clone().negate(); } }
    }
    return { t, n, tipo, quem, onde };
  }
  // Na ladeira a mira da tela é uma reta no mundo inclinado; aqui ela vira o ponto certo no plano da conta
  function mirado(o, d, max) { const h0 = altura(o.x, o.z), passo = 9, em = t => { const p = o.clone().addScaledVector(d, t); p.y -= altura(p.x, p.z) - h0; return p; }; let a = o.clone(), r = null; const reta = [.2, .4, .6, .8, 1].every(k => Math.abs(altura(o.x + d.x * max * k, o.z + d.z * max * k) - h0) < .02);
    for (let t = 0; t < max; t += passo) { const fim = reta ? max : Math.min(max, t + passo), b = em(fim), e = b.clone().sub(a), l = e.length(); e.divideScalar(l); r = raio(a, e, l); r.p = a.clone().addScaledVector(e, r.t); if (r.tipo || fim === max) break; a = b; } r.t = r.p.distanceTo(o); return r; }
  const toque = typeof matchMedia !== 'undefined' && matchMedia('(pointer:coarse)').matches, dirC = V(0, 0, 0), P0 = V(0, 0, 0), P1 = V(0, 0, 0);
  function disparar(a, J, spread) {
    const T = ARMAS[a.id], M = malha[a.id]; a.pente--; espera = T.cadencia; coice = 1; ctl.pitch -= T.coice; ctl.yaw += (Math.random() - .5) * T.coice * .7; const vis = A.visor?.ativa ? A.visor : null; if (!vis) { M.localToWorld(P0.set(-.03, .06, .08)); lasca(P0, V(-Math.cos(J.a), .6, Math.sin(J.a)), [1.4, .9, .3], 1); } // cápsula
    M.add(fogo); fogo.position.copy(PONTA[a.id]); fogo.rotation.z = Math.random() * 6; fogo.scale.setScalar(a.id === 'pistola' ? .7 : 1.1 + Math.random() * .3); fogo.visible = true; fogoT = .045; som.tiro(a.id); if (vis) { vis.disparo(a.id); vis.ponta(P0); } else { M.localToWorld(P0.copy(PONTA[a.id])); aoClarao?.(P0.x, P0.y, P0.z); }
    cam.getWorldDirection(dirC); // no toque a mira gruda um pouco em quem está quase no centro
    if (J.x < 1000) { let melhor = toque ? .075 : .02, u = null; for (const p of gente.lista) { if (p.chao > 0 || p.x === undefined) continue; const v = V(p.x - cam.position.x, 1.25 - cam.position.y + altura(p.x, p.z) - altura(cam.position.x, cam.position.z), p.z - cam.position.z), l = v.length(); if (l > T.alcance) continue; const ang = v.divideScalar(l).angleTo(dirC); if (ang < melhor) { melhor = ang; u = v; } } if (u) dirC.copy(u); }
    const mortos = new Map(), onde = new Map(), ini = Math.hypot(cam.position.x - J.x, cam.position.z - J.z) + .25, peito = V(J.x, J.y + 1.42, J.z); if (postura) peito.set(J.x + postura.lx, J.y + postura.peito, J.z + postura.lz); let bateuCarro = null;
    for (let i = 0; i < T.chumbos; i++) {
      const d = dirC.clone().add(V((Math.random() - .5), (Math.random() - .5), (Math.random() - .5)).multiplyScalar(2 * T.abre * spread * (A.foco ? .4 : 1))).normalize(), o = cam.position.clone().addScaledVector(d, ini), r1 = mirado(o, d, T.alcance); P1.copy(r1.p); const d2 = P1.clone().sub(peito), L = d2.length(); d2.divideScalar(L); const r = raio(peito, d2, r1.tipo ? L + .4 : L); P1.copy(peito).addScaledVector(d2, r.t); if (i < 3) aoRaio?.(peito, d2, r.t);
      if (i % 2 === 0) { O.position.copy(P0); O.scale.set(1, 1, P0.distanceTo(P1)); O.lookAt(P1); O.updateMatrix(); tr.setMatrixAt(tk, O.matrix); tv[tk] = .06; tk = (tk + 1) % TR; tr.instanceMatrix.needsUpdate = true; }
      impacto(r, P1, d2, T.dano, T.chumbos === 1 || i < 3); if (r.tipo === 'carro') bateuCarro = r.quem; else if (r.tipo === 'alvo') alvos.bater(r.quem); else if (r.tipo === 'gente') { if (!onde.has(r.quem)) onde.set(r.quem, [P1.clone(), d2.clone()]); mortos.set(r.quem, (mortos.get(r.quem) || 0) + T.dano * (T.chumbos > 1 ? X(1.2 - r.t / 30, .25, 1) : 1)); }
    }
    for (const [p, dano] of mortos) { const [P, d] = onde.get(p), L = Math.hypot(d.x, d.z) || 1, f = { pistola: 2.4, fuzil: 3, doze: 1.6 + Math.min(1, dano / 90) * 3.6 }[a.id]; p.empurrao = [d.x / L * f, .5 + f * .22, d.z / L * f]; gente.ferir(p, dano, J); aoAcertar?.(p.morto, p, P, d.x / L, d.z / L, a.id, dano); } if (bateuCarro) { som.lata(); if (!bateuCarro.rota && !bateuCarro.ligado && !(bateuCarro.alarme > 0)) { bateuCarro.alarme = 5; som.alarme(); } } aoAtirar?.(a.id);
  }
  // risco de tiro de outra pessoa
  function tracar(ax, ay, az, bx, by, bz, limpo) { O.position.set(ax, ay, az); P1.set(bx, by, bz); O.scale.set(1, 1, O.position.distanceTo(P1)); O.lookAt(P1); O.updateMatrix(); tr.setMatrixAt(tk, O.matrix); tv[tk] = .06; tk = (tk + 1) % TR; tr.instanceMatrix.needsUpdate = true; if (!limpo) lasca(P1, V(0, .5, 0), [.6, .5, .4], 2); }
  let abre = 0, anda = 0; const aberta = () => 1 + abre + anda; // quanto a mira está aberta
  // Um passo da lógica: segura = botão apertado, tocou = acabou de apertar
  function atualizar(dt, J, segura, mirar, livre) {
    espera = Math.max(0, espera - dt); abre = Math.max(0, abre - dt * 2.4); A.mira = Math.max(0, A.mira - dt); const a = naMao(); { const v = Math.hypot(J.vx, J.vz), q = (mirar ? 0 : .7) + Math.min(1.4, v * (mirar ? .18 : .26)) + (J.chao ? 0 : 1.2) - (postura?.baixo || 0) * .35; anda += (Math.max(mirar ? -.55 : 0, q) - anda) * (1 - Math.exp(-11 * dt)); }
    desliza = a?.id === 'doze' ? Math.sin(Math.PI * X((ARMAS.doze.cadencia - espera - .25) / .45, 0, 1)) * (espera > 0 ? 1 : 0) : 0; if (a?.id === 'doze' && espera > 0 && espera + dt >= .55 && espera < .55) som.pano();
    if (A.recarga > 0) { if (!a) A.recarga = 0; else if ((A.recarga -= dt) <= 0) { const n = Math.min(ARMAS[a.id].pente - a.pente, A.balas[a.id]); a.pente += n; A.balas[a.id] -= n; } }
    if (a && a.pente <= 0 && A.recarga <= 0 && espera <= 0 && A.balas[a.id] > 0) recarregar();
    if (!segura) seco = false; if (!a || !livre) return; if (segura) A.mira = mirar ? .3 : 1.6; else if (mirar) A.mira = Math.max(A.mira, .2);
    if (segura && espera <= 0 && A.recarga <= 0 && m > .72) { if (a.pente > 0) { disparar(a, J, aberta()); abre = Math.min(2.2, abre + .22); } else if (A.balas[a.id] > 0) recarregar(); else if (!seco) { seco = true; som.clique(); espera = .3; return 'vazia'; } }
  }
  // O que está na mira: 'gente', 'preso' (tem algo na frente do cano) ou nada
  function naMira(J) {
    const a = naMao(); if (!a) return null; cam.getWorldDirection(dirC); const al = Math.min(ARMAS[a.id].alcance, 70), ini = Math.hypot(cam.position.x - J.x, cam.position.z - J.z) + .25, o = cam.position.clone().addScaledVector(dirC, ini), r1 = mirado(o, dirC, al), q = V(J.x + (postura?.lx || 0), J.y + (postura?.peito || 1.42), J.z + (postura?.lz || 0)), d = r1.p.clone().sub(q), L = d.length(); d.divideScalar(L);
    const r = raio(q, d, L); return r.t < L - .7 && r.t < 6 && r.tipo && r.tipo !== 'gente' ? 'preso' : r1.tipo === 'gente' || r1.tipo === 'alvo' ? 'gente' : null;
  }
  function efeitos(dt) {
    let mudou = false; for (let i = 0; i < TR; i++) if (tv[i] > 0 && (tv[i] -= dt) <= 0) { tr.setMatrixAt(i, D0); mudou = true; } if (mudou) tr.instanceMatrix.needsUpdate = true;
    let vivo = false; for (let i = 0; i < NP; i++) { const v = pv[i]; if (v.t > .6) { if (v.t < 9) { pp[i * 3 + 1] = -99; v.t = 9; vivo = true; } continue; } v.t += dt; v.y -= 9 * dt; pp[i * 3] += v.x * dt; pp[i * 3 + 1] += v.y * dt; pp[i * 3 + 2] += v.z * dt; vivo = true; } if (vivo) pg.attributes.position.needsUpdate = pg.attributes.color.needsUpdate = true;
  }
  const D0 = new THREE.Matrix4().makeScale(0, 0, 0);
  return { aberta, naMira, tracar, bala, A, naMao, trocar, guardarTudo, por, tirar, recarregar, posar, atualizar, efeitos, raio, malha, alca, mat };
}

// Foto de cada arma, para os cartões da loja
export function fotos(r, mat) {
  const w = 360, h = 150, rt = new THREE.WebGLRenderTarget(w, h, { samples: 4 }), s = new THREE.Scene(), c = new THREE.PerspectiveCamera(20, w / h, .1, 10), out = {}, px = new Uint8Array(w * h * 4); s.add(new THREE.HemisphereLight(0xfff2dc, 0x6a5a50, 5)); const l = new THREE.DirectionalLight(0xffe0b0, 6); l.position.set(-2, 3, 1); s.add(l);
  const cor = new THREE.Color(), al = new THREE.Color(); r.getClearColor(cor); const a0 = r.getClearAlpha(); al.set(0); const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .1 });
  for (const id in GEO) { const g = GEO[id]; g.computeBoundingBox(); const b = g.boundingBox.getCenter(V(0, 0, 0)), L = g.boundingBox.max.z - g.boundingBox.min.z, M = new THREE.Mesh(g, m); s.add(M); c.position.set(b.x - Math.max(L * 1.25, .62) * 1.12, b.y + .1, b.z + .1); c.lookAt(b); r.setRenderTarget(rt); r.setClearColor(al, 0); r.clear(); r.render(s, c); r.readRenderTargetPixels(rt, 0, 0, w, h, px); s.remove(M);
    const k = document.createElement('canvas'); k.width = w; k.height = h; const x = k.getContext('2d'), im = x.createImageData(w, h); for (let y = 0; y < h; y++) for (let i = 0; i < w; i++) { const o = (y * w + i) * 4, d = ((h - 1 - y) * w + i) * 4; for (let j = 0; j < 3; j++) im.data[d + j] = 255 * Math.pow(px[o + j] / 255, 1 / 2.2); im.data[d + 3] = px[o + 3]; } x.putImageData(im, 0, 0); out[id] = k.toDataURL(); }
  r.setRenderTarget(null); r.setClearColor(cor, a0); rt.dispose(); m.dispose(); return out;
}

// Marca de tiro na parede: furo, reboco lascado e rachaduras finas
function furoTela() { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.translate(32, 32); g.strokeStyle = 'rgba(20,16,13,.6)'; g.lineWidth = 1; for (let i = 0; i < 7; i++) { const a = i * .9 + Math.sin(i * 7) * .3; let r = 6; g.beginPath(); g.moveTo(Math.cos(a) * r, Math.sin(a) * r); while (r < 18 + (i % 3) * 5) { r += 5; g.lineTo(Math.cos(a + Math.sin(r + i) * .22) * r, Math.sin(a + Math.sin(r + i) * .22) * r); } g.stroke(); } const F = (r, cor, n) => { g.fillStyle = cor; g.beginPath(); for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283, q = r * (1 + Math.sin(i * n) * .22); g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.fill(); }; F(14, 'rgba(205,198,186,.85)', 5.3); F(10, 'rgba(120,112,102,.9)', 3.1); F(6.5, '#120f0d', 2.3); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
