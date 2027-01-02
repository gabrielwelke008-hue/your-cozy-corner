// Arma em primeira pessoa. A arma mora na frente da câmera: uma pose para cada hora (solta, pronta, correndo, mirando, recarregando), molas para o atraso e o coice,
// e só depois os braços: o ombro é o do corpo, o pulso vai onde a arma manda e os dedos fecham no cabo. Por isso a mão nunca solta da arma.
import * as THREE from 'three'; import { AR, curta } from './arsenal.js';
const V = THREE.Vector3, Q = THREE.Quaternion, PI = Math.PI, lim = THREE.MathUtils.clamp, S = THREE.MathUtils.smoothstep, volta = a => Math.atan2(Math.sin(a), Math.cos(a)), mix = THREE.MathUtils.lerp;
const mola = (rig, am) => ({ x: 0, v: 0, passo(alvo, dt) { const n = Math.ceil(dt / .006), h = dt / n; for (let i = 0; i < n; i++) { this.v += ((alvo - this.x) * rig * rig - 2 * am * rig * this.v) * h; this.x += this.v * h; } return this.x; } });
// [x, y, z, sobe o cano, vira para dentro, deita]: metros e radianos vistos da câmera
const POSE = {}, BASE = {
  pistola: { solta: [.165, -.15, -.40, .1, .1, .3], pronta: [.115, -.135, -.42, .015, .035, .12], corre: [.17, -.15, -.35, .95, .3, .22], mira: [0, -.0885, -.36, 0, 0, 0], perto: [.12, -.17, -.27, .95, .2, .2], fora: [.2, -.5, -.3, -.7, .2, .3] },
  rifle: { solta: [.12, -.185, -.27, .03, .1, .16], pronta: [.095, -.17, -.29, .012, .03, .06], corre: [.13, -.2, -.24, .34, .62, .3], mira: [0, -.147, -.215, 0, 0, 0], perto: [.12, -.23, -.2, .85, .25, .2], fora: [.2, -.55, -.2, -.7, .3, .3] },
}, CURTA = BASE.pistola, LONGA = BASE.rifle;
const pose = k => POSE[k] || (POSE[k] = { ...(curta(k) ? CURTA : LONGA), mira: [0, -AR[k].alvo - .0015, curta(k) ? k === 'tripla' ? -.43 : -.37 : AR[k].zoom ? -.2 : -.235, 0, 0, 0] });
export function criarPunho(corpo, J, armas, maos, qual, calmo, pegada) {
  const o = corpo.o, sk = corpo.g.getObjectByProperty('isSkinnedMesh', true).skeleton, base = {}, kk = calmo ? .35 : 1;
  { const mundo = n => { const i = sk.bones.findIndex(b => b.name === n); return i < 0 ? null : sk.boneInverses[i].clone().invert(); }; for (const l of ['Left', 'Right']) for (const p of ['Arm', 'ForeArm', 'Hand']) { const b = o[l + p], P = mundo(b.parent.name), B = mundo(l + p); base[l + p] = P && B ? new Q().setFromRotationMatrix(new THREE.Matrix4().extractRotation(P.invert().multiply(B))) : b.quaternion.clone(); } }
  const A = new V(), B = new V(), C = new V(), T = new V(), d = new V(), q = new Q(), q2 = new Q(), hq = new Q(), n = new V();
  // braço de dois ossos com o cotovelo no lugar certo. Parte da pose de fábrica para nunca torcer
  function braco(l, alvo, Hq, polo, w) {
    const a = o[l + 'Arm'], b = o[l + 'ForeArm'], c = o[l + 'Hand'], g = [a, b, c].map(x => x.quaternion.clone()); a.quaternion.copy(base[l + 'Arm']); b.quaternion.copy(base[l + 'ForeArm']); c.quaternion.copy(base[l + 'Hand']); a.updateWorldMatrix(true, false); a.updateMatrixWorld(true);
    A.setFromMatrixPosition(a.matrixWorld); B.setFromMatrixPosition(b.matrixWorld); C.setFromMatrixPosition(c.matrixWorld); const l1 = A.distanceTo(B), l2 = B.distanceTo(C); T.copy(alvo); let D = A.distanceTo(T); eu.falta = Math.max(eu.falta, D - l1 - l2); D = lim(D, .08, (l1 + l2) * .995); d.copy(T).sub(A).normalize(); T.copy(A).addScaledVector(d, D);
    const x = (l1 * l1 + D * D - l2 * l2) / (2 * D), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)); n.copy(polo).addScaledVector(d, -polo.dot(d)).normalize(); const E = new V().copy(A).addScaledVector(d, x).addScaledVector(n, h);
    corpo.giraMundo(a, q.setFromUnitVectors(B.sub(A).normalize(), n.copy(E).sub(A).normalize())); B.setFromMatrixPosition(b.matrixWorld); C.setFromMatrixPosition(c.matrixWorld); corpo.giraMundo(b, q.setFromUnitVectors(C.sub(B).normalize(), n.copy(T).sub(B).normalize()));
    // metade da torção do pulso vai para o antebraço: a manga não vira papel de bala
    b.getWorldQuaternion(q).invert().multiply(Hq); const tw = 2 * Math.atan2(q.y, q.w); b.quaternion.multiply(q2.setFromAxisAngle(n.set(0, 1, 0), volta(tw) * .55)); b.updateMatrixWorld(true); c.quaternion.copy(b.getWorldQuaternion(q).invert().multiply(Hq));
    if (w < .999) [a, b, c].forEach((x, i) => x.quaternion.slerp(g[i], 1 - w)); a.updateMatrixWorld(true);
  }
  const M = { atx: mola(13, .55), aty: mola(13, .55), rol: mola(10, .5), cz: mola(24, .42), cp: mola(19, .4), cr: mola(17, .38), y: mola(12, .4), cam: mola(20, .5) };
  let g0 = null, p0 = 0, vy0 = 0, arma0 = '', cor = 0, mi = 0, pr = 0, pe = 0, w = 0, saca = 0, trava = 0, puxaT = 9, puxado = 0, giro6 = 0, tambor = 0, tf = 9, ult = null, guia = 0, f0 = 0; const P = new V(), G = new Q(), e = new THREE.Euler(0, 0, 0, 'YXZ'), cur = [0, 0, 0, 0, 0, 0];
  const soma = (P, k) => { for (let i = 0; i < 6; i++) cur[i] += (P[i] - cur[i]) * k; };
  // recarga: u de 0 a 1. Devolve onde está o carregador e onde fica a mão esquerda, no espaço da arma
  const recarga = (k, u) => {
    const sai = S(u, .1, .26), pega = S(u, .2, .36), entra = S(u, .36, .54), puxa = S(u, .62, .7) * (1 - S(u, .8, .84)), solta = S(u, .88, 1), pist = curta(k), cartucho = AR[k].chumbo, r = { pente: new V(), some: false, w: pega * (1 - solta), pose: S(u, 0, .14) * (1 - S(u, .86, 1)), ferro: 0, F: null };
    const fundo = pist ? new V(0, -.045, -.03) : cartucho ? new V(0, .015, .13) : new V(0, -.03, .13), longe = 1 - entra; if (cartucho && !pist) { const c = (u * 5) % 1, z = u > .12 && u < .86 ? Math.abs(Math.sin(c * PI)) : 0; r.mao = new V(.07, -.08 - (1 - z) * .13, -.02 + (1 - z) * -.1); r.F = new V(-.35, .75, .5); r.S = new V(.5, .6, .1); r.w = S(u, .04, .16) * (1 - S(u, .86, 1)); r.fecha = .75; return r; }
    if (u < .3) r.pente.set(0, -sai * sai * .75, -sai * .12); else r.pente.set(longe * .1, -longe * .24, -longe * .16); r.some = u > .26 && u < .3;
    r.mao = fundo.clone().add(r.pente).add(new V(.05, -.075 + (pist ? -.02 : 0), -.075)); r.F = new V(-.2, .5, .8); r.S = new V(.3, .8, -.5); r.fecha = .85;
    const t = S(u, .55, .64) * (1 - solta); if (t > 0) { r.mao.lerp(pist ? new V(.075, .1, -.1 - puxa * .035) : new V(.09, .1, .0 - puxa * .05), t); r.F.lerp(new V(-.7, .1, .7), t); r.S.lerp(new V(.35, .3, -.9), t); } r.fecha = mix(.85, 1.15, t); r.ferro = puxa; return r;
  };
  const eu = {
    falta: 0, roda: 0, POSE, get w() { return w; }, get mira() { return mi; }, cur, solta() { w = 0; g0 = null; },
    tiro(k) { const f = AR[k].mao; giro6++; puxaT = AR[k].puxa ? 0 : 9; const a = 1 - mi * .45; M.cz.v += .052 * 24 * f; M.cp.v += (curta(k) ? .3 : .085) * 19 * Math.min(f, 1.6) * a; M.cr.v += (Math.random() * .16 + .05) * (Math.random() < .3 ? -1 : 1) * 17 * f * a; M.atx.v += (Math.random() - .4) * .14 * f; M.cam.v += (Math.random() < .5 ? -1 : 1) * .0095 * 20 * f * kk; tf = 0; if (curta(k) && AR[k].curso && J.municao.pistola <= 0) trava = 1; },
    // mirando: 0 ou 1; f: fase do passo; pas: quanto está andando; lat: velocidade para o lado
    passo(cam, dt, giro, sobe, mirando, f, pas, lat) {
      const k = J.arma === 'nada' ? '' : qual(), W = k && armas[J.arma], quer = W && !J.ac && !J.ar?.cai && !J.encostado && !J.noCarro && !J.leva ? 1 : 0; w += (quer - w) * (1 - Math.exp(-dt * (quer ? 13 : 20))); if (quer && w > .97) w = 1; if (!quer && w < .01) w = 0; for (const n in armas) if (n !== J.arma) this.volta(armas[n]); if (!W || !w) { g0 = null; if (!k) arma0 = ''; mi = 0; return; }
      const X = pose(k); if (arma0 !== k) { arma0 = k; for (let i = 0; i < 6; i++) cur[i] = X.fora[i]; saca = 0; trava = 0; } saca += dt;
      const v = Math.hypot(J.v.x, J.v.z), rec = J.rec, c1 = J.rapido && v > 4 && !rec && !J.mirando ? 1 : 0; cor += (c1 - cor) * (1 - Math.exp(-dt * 9)); mi += ((mirando ? 1 : 0) - mi) * (1 - Math.exp(-dt * (mirando ? 15 : 18))); if (mirando && mi > .995) mi = 1; pr += ((J.mirando && !rec ? 1 : 0) - pr) * (1 - Math.exp(-dt * (J.mirando ? 26 : 5)));
      // parede na cara: recolhe a arma em vez de atravessar
      if (!(guia-- > 0)) { guia = 2; d.set(0, 0, -1).applyQuaternion(cam.quaternion); const t = J.m.raio(cam.position, d, true, 1.2).t, L = curta(k) ? .62 : 1.02; eu.colado = t < L ? 1 : 0; } pe += ((eu.colado && !mirando && !J.mirando ? 1 : 0) - pe) * (1 - Math.exp(-dt * 10));
      const al = X.solta.map((s, i) => mix(mix(mix(mix(s, X.pronta[i], pr), X.corre[i], cor), X.perto[i], pe), X.mira[i], mi)); let R = null; if (rec) { const u = lim(rec.t / Math.max(.2, (rec.dur || corpo.dur(rec.n)) - .15), 0, 1); R = recarga(k, u); const t = curta(k) ? [.075, -.105, -.36, .5, .32, .62] : [.09, -.17, -.3, .42, .3, .5]; for (let i = 0; i < 6; i++) al[i] = mix(al[i], t[i], R.pose); if (u > .5 && !rec.bate) { rec.bate = 1; M.y.v += .55; M.cp.v += 1.1; eu.som?.('pente'); } if (u > .8 && !rec.fecha) { rec.fecha = 1; M.cz.v -= .5; trava = 0; eu.som?.('ferro'); } if (u > .1 && !rec.saiu) { rec.saiu = 1; eu.som?.('sai'); } }
      soma(al, 1 - Math.exp(-dt * (mi > .3 || pr > .3 ? 22 : saca < .4 ? 11 : 12)));
      // atraso no giro, balanço do passo, respiração, queda e coice
      const dg = g0 === null ? 0 : volta(giro - g0), dp = g0 === null ? 0 : sobe - p0; g0 = giro; p0 = sobe; const id = 1 / Math.max(dt, .004), fr = 1 - mi * .82, ax = M.atx.passo(lim(dg * id * .019, -.09, .09) * kk, dt), ay = M.aty.passo(lim(dp * id * .017, -.07, .07) * kk, dt), ro = M.rol.passo(lim(-dg * id * .055 - lat * .022, -.3, .3) * kk, dt), vy = J.vy || 0; if (vy0 < -2 && vy >= -.01) M.y.v -= Math.min(1.1, -vy0 * .16); vy0 = vy; const cai = M.y.passo(lim(vy * .008, -.05, .04), dt);
      const cz = M.cz.passo(0, dt), cp = M.cp.passo(0, dt), cr = M.cr.passo(0, dt), an = pas * fr * (1 + cor * .9), t = J.tempo, re = (.35 + .65 * fr) * kk; eu.roda = M.cam.passo(0, dt);
      P.set(cur[0] + ax * fr + Math.sin(f) * .017 * an + Math.sin(t * 1.1) * .0016 * re, cur[1] + ay * fr + cai - Math.abs(Math.cos(f)) * .017 * an + .008 * an + Math.sin(t * 1.9) * .0024 * re + cp * .035, cur[2] + cz + Math.abs(ax) * .12 * fr);
      e.set(cur[3] - ay * 1.5 * fr + cp + Math.sin(2 * f) * .02 * an + Math.sin(t * 1.9 + 1) * .004 * re, cur[4] - ax * 1.9 * fr + Math.sin(f) * .035 * an, cur[5] + ro * fr + cr + Math.sin(f) * .05 * an); G.setFromEuler(e); ult = { W, k, R, dt, y: curta(k) ? mi : 1 }; tf += dt; puxaT += dt;
      // ferrolho: recua no tiro, trava atrás quando acaba a bala, a mão puxa na recarga
      const fe = W.userData.ferrolho, pt = W.userData.pente; if (fe) { const a = tf < .035 ? tf / .035 : Math.max(0, 1 - (tf - .035) / .05); const A = AR[k]; puxado = A.puxa ? S(puxaT, .26, .5) * (1 - S(puxaT, .62, .86)) : 0; fe.position.z = -A.curso * Math.max(A.puxa ? puxado : a, trava, R ? R.ferro : 0); } const tb = W.userData.tambor; if (tb) { tambor += (giro6 * Math.PI / 3 - tambor) * (1 - Math.exp(-dt * 30)); tb.rotation.z = tambor; tb.position.x = R ? R.pose * .034 : 0; } if (pt) { pt.position.set(0, 0, 0); pt.visible = true; if (R) { pt.position.copy(R.pente); pt.visible = !R.some; } }
      this.poe(cam);
    },
    volta(W) { const u = W.userData; if (u.ferrolho && u.ferrolho.position.z) u.ferrolho.position.z = 0; if (u.pente && u.pente.position.lengthSq()) { u.pente.position.set(0, 0, 0); u.pente.visible = true; } },
    // põe os braços na arma, com a câmera de agora
    poe(cam) {
      if (!ult || !w) return; const { W, k, R, y } = ult, pg = pegada && pegada.de(k), H = o.RightHand, su = W.userData.suporte; eu.falta = -1; const gq = new Q().copy(cam.quaternion).multiply(G).multiply(new Q().setFromAxisAngle(new V(0, 1, 0), PI)), gp = P.clone().applyQuaternion(cam.quaternion).add(cam.position), es = H.getWorldScale(new V()).x, na = (x, y, z) => new V(x, y, z).applyQuaternion(gq).add(gp), di = v => v.clone().applyQuaternion(gq), ca = (x, y, z) => new V(x, y, z).applyQuaternion(cam.quaternion);
      // arma longa: no corpo os ombros ficam tortos e o braço tampa a mira. Em primeira pessoa eles vão para o lugar de quem encara o cano; posar() devolve
      if (!curta(k)) { corpo.ombros ||= ['Right', 'Left'].map(l => [o[l + 'Arm'], o[l + 'Arm'].position.clone()]); for (const [b, p0] of corpo.ombros) { const l = b === o.RightArm ? 1 : -1; b.position.copy(p0); const al = b.parent.worldToLocal(ca(l > 0 ? .2 : -.15, l > 0 ? -.25 : -.27, l > 0 ? .1 : -.06).add(cam.position)); b.position.lerp(al, w); b.updateMatrixWorld(true); } }
      // a mão que segura: conta de trás para a frente a partir do encaixe da arma
      hq.copy(gq).multiply(q2.copy(su.quaternion).invert()); const hp = su.position.clone().multiplyScalar(es).applyQuaternion(hq).negate().add(gp).add(pg ? new V() : di(new V(0, curta(k) ? -.024 : -.008, curta(k) ? -.006 : 0))), Hq = hq.clone(); if (puxaT < 1) { const m = S(puxaT, .1, .26) * (1 - S(puxaT, .8, 1)); hp.add(di(new V(-.035 * m, .055 * m, -.03 * m - AR[k].curso * puxado))); } braco('Right', hp, Hq, ca(.75 - mi * .4, -1, .25), w); const gat = tf < .09 || J.mirando ? .62 : .32; if (pg) pegada.dedos('Right', pg, w); else maos.dedos('Right', [gat, 1.1, 1.14, 1.18], w, { dedo: [1.02, 1.3, .8], polegar: 1.25, opoe: 1 });
      const e2 = R ? Math.max(R.w, y * (1 - R.w)) * w : y * w; if (e2 < .01) return; const pol = ca(-.65, -1, .1); let p, F, Sd, fe, op;
      if (curta(k)) { p = new V(.052, -.05, -.085); F = new V(-.32, .06, 1); Sd = new V(.25, 1, -.05); fe = [.8, .85, .9, .95]; op = { dedo: [.95, 1.2, .7], polegar: .35, opoe: .5 }; } else { const z = .205, h = -.006; p = new V(.078, h - .008, z); F = new V(-.72, -.12, .55); Sd = new V(.38, .55, .8); fe = [.72, .75, .78, .8]; op = { dedo: [.7, 1.15, .8], polegar: .75, opoe: .5 }; }
      if (R && R.w > 0) { const m = R.w; p.lerp(R.mao, m); F.lerp(R.F, m); Sd.lerp(R.S, m); fe = fe.map(x => mix(x, R.fecha, m)); }
      const wl = (R ? Math.max(R.w, y) : y) * w; maos.vira('Left', di(F), di(Sd), Hq); const lp = na(p.x, p.y, p.z), sg = pg ? 1 - (R ? S(R.w, 0, .5) : 0) : 0; if (pg && sg > 0) { lp.lerp(pg.Left.p.clone().applyQuaternion(gq).add(gp), sg); Hq.slerp(q2.copy(gq).multiply(pg.Left.q), sg); } braco('Left', lp, Hq, pol, wl); maos.dedos('Left', fe, wl, op); if (sg > .01) pegada.dedos('Left', pg, sg * wl); W.updateWorldMatrix(true, true);
    },
  }; return eu;
}
