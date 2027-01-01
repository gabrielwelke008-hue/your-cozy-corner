// Portas de verdade: nada de marca no chão. A pessoa anda, a mão vai à frente, encosta na folha e a folha cede com o andar.
// Não há animação pronta: o ângulo da folha sai de onde a mão e o corpo estão; depois que passa, a mola fecha.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'; import { PORTAS } from './predios.js';
const V = THREE.Vector3, Q = THREE.Quaternion, lim = THREE.MathUtils.clamp, N = 26, LARG = .795, ALTO = 2.2, MAXIMO = 1.48;
// folha de vidro com moldura de alumínio e barra de empurrar dos dois lados; x de 0 (dobradiça) a LARG
function folhas() {
  const B = [], cx = (a, b, c, d, z, cor) => { const g = new THREE.BoxGeometry(b - a, d - c, z * 2).translate((a + b) / 2, (c + d) / 2, 0), n = g.attributes.position.count, k = new THREE.Color(cor), C = new Float32Array(n * 3); for (let i = 0; i < n; i++) k.toArray(C, i * 3); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); B.push(g); return g; }, A = 0xb9bdc1, E = 0x8f9498;
  cx(.008, .07, .012, ALTO, .022, A); cx(LARG - .062, LARG - .004, .012, ALTO, .022, A); cx(.07, LARG - .062, ALTO - .085, ALTO, .022, A); cx(.07, LARG - .062, .012, .2, .022, A); cx(.07, LARG - .062, .2, .206, .026, E); cx(LARG - .004, LARG, .03, ALTO - .02, .008, 0x1c1e20);
  for (const s of [-1, 1]) { const b = new THREE.CylinderGeometry(.015, .015, LARG - .2, 12).rotateZ(Math.PI / 2).translate(LARG / 2, 1.04, s * .068), pe = [.13, LARG - .13].map(x => new THREE.CylinderGeometry(.01, .01, .05, 8).rotateX(Math.PI / 2).translate(x, 1.04, s * .045)); for (const g of [b, ...pe]) { const n = g.attributes.position.count, C = new Float32Array(n * 3).fill(.78); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); B.push(g); } for (const y of [.25, 1.1, 1.95]) cx(-.004, .012, y, y + .1, .03, E); }
  return [mergeGeometries(B), new THREE.BoxGeometry(LARG - .132, ALTO - .285, .008).translate(LARG / 2 + .004, .2 + (ALTO - .285) / 2, 0)];
}
export function criarPortas({ cena, J, corpo, pegada, casa, vidro, povo, multidao, som, olhos }) {
  const [gm, gv] = folhas(), metal = new THREE.InstancedMesh(gm, new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .85, roughness: .34, envMapIntensity: 1.1 }), N * 2), glass = new THREE.InstancedMesh(gv, vidro, N * 2); metal.castShadow = true; for (const m of [metal, glass]) { m.frustumCulled = false; m.count = 0; cena.add(m); }
  const todas = new Map(), nova = (x, y, z, a, e, meio, fs) => ({ x, y, z, s: Math.sin(a), c: Math.cos(a), e, meio, fs, lado: 0, toque: 0 }), folha = (l, len) => ({ l, len, ang: 0, v: 0 });
  // a da casa: uma folha só, dobradiça à esquerda de quem entra
  const pc = casa.mundo(2.25, casa.F0), daCasa = nova(pc.x ?? pc[0], casa.Y, pc.z ?? pc[1], casa.a, 1, .5, [folha(-1, .98)]); daCasa.casa = true;
  const mao = { Right: { w: 0, P: new V(), q: new Q() }, Left: { w: 0, P: new V(), q: new Q() } }, M4 = new THREE.Matrix4(), M5 = new THREE.Matrix4(), q = new Q(), p = new V(), t = new V(), e1 = new V(1, 1, 1), up = new V(0, 1, 0), F = new V(), pn = new V(), Sd = new V(); let perto = [], tb = 0, medidas = null, idm = '';
  const loc = (d, x, z) => { const X = x - d.x, Z = z - d.z; return [X * d.c - Z * d.s, X * d.s + Z * d.c]; };
  // quanto a folha precisa estar aberta para um corpo redondo caber ali. s: +1 entrando (vem de z>0), -1 saindo
  const corpoPede = (d, f, lx, lz, s, r) => { const dx = d.meio + f.l * -lx, fu = -s * lz, D = Math.hypot(dx, fu); if (fu < -r || D - r > f.len || D < .02) return 0; return Math.min(MAXIMO, Math.max(0, Math.atan2(fu, Math.max(dx, .02)) + Math.asin(Math.min(1, r / D)))); };
  const eu = { mao, todas, get perto() { return perto; }, daCasa, passo(dt) {
    while (PORTAS.length) { const a = PORTAS.pop(), k = Math.round(a[0] * 4) + ',' + Math.round(a[2] * 4); if (!todas.has(k)) todas.set(k, nova(a[0], a[1], a[2], a[3], a[4], .8, [folha(-1, LARG), folha(1, LARG)])); }
    if ((tb -= dt) < 0) { tb = .25; const L = []; for (const d of todas.values()) { const k = Math.hypot(d.x - J.p.x, d.z - J.p.z); if (k < 95) { d.k = k; L.push(d); } } L.sort((a, b) => a.k - b.k); perto = L.slice(0, N); daCasa.k = Math.hypot(daCasa.x - J.p.x, daCasa.z - J.p.z); if (daCasa.k < 60) perto.push(daCasa); }
    const pe = !J.noCarro && !J.leva && !(J.ac && /cai|derrub|morre|levanta|dirig/.test(J.ac.n || '')), alvo = { Right: null, Left: null }; let n = 0;
    for (const d of perto) {
      const Lp = []; let eup = null; if (d.k < 30) { const poe = (x, z, y, r, eh) => { if (Math.abs(x - d.x) > 1.9 || Math.abs(z - d.z) > 1.9 || Math.abs(y - d.y) > 1.2) return; const [lx, lz] = loc(d, x, z); if (Math.abs(lx) > d.meio + .25 || Math.abs(lz) > 1.35) return; const o = { lx, lz, r }; if (eh) eup = o; Lp.push(o); };
        if (!J.noCarro) poe(J.p.x, J.p.z, J.y, .27, true); for (const g of povo.gente) if (!g.fora) poe(g.J.p.x, g.J.p.z, g.J.y, .25); for (const g of multidao.gente) if (g.est !== 'fora') poe(g.x, g.z, g.y ?? d.y, .24); }
      // o lado de onde veio o primeiro que chegou manda até a porta ficar livre
      if (!Lp.length) { if (d.fs.every(f => Math.abs(f.ang) < .12)) d.lado = 0; } else if (!d.lado) d.lado = (eup || Lp[0]).lz > 0 ? 1 : -1;
      const s = d.lado || 1, pede = d.fs.map(() => 0); for (const o of Lp) d.fs.forEach((f, i) => { pede[i] = Math.max(pede[i], corpoPede(d, f, o.lx, o.lz, s, o.r)); });
      if (eup && pe) { const vz = -(J.v.x * d.s + J.v.z * d.c) * s, fu = -s * eup.lz, vem = vz > .25 || fu > -.5 && vz > -.2;
        if (vem && fu < .2 && fu > -1 - lim(vz, 0, 6) * .1) { const ocupa = J.arma !== 'nada', longa = J.arma === 'rifle', um = d.fs.length === 1, meio = Math.abs(eup.lx) < .24 && !um;
          d.fs.forEach((f, i) => { // qual mão: a do lado da folha; com a pistola na direita, só a esquerda; com arma longa vai de ombro
            let l = um ? (f.l * s < 0 ? 'Right' : 'Left') : f.l * s > 0 ? 'Right' : 'Left'; if (!um && !meio && f.l * eup.lx < 0) return; if (longa) return; if (ocupa) { if (meio && l === 'Right') return; l = 'Left'; }
            const br = lim(fu + .56, 0, .62), dx = lim(d.meio - f.l * eup.lx - (l === 'Right' ? 1 : -1) * s * f.l * (um ? .16 : .05), .3, f.len - .12), R0 = Math.hypot(dx, br); if (fu > -.56 && R0 < f.len + .02 && fu < .3) pede[i] = Math.max(pede[i], Math.min(MAXIMO, Math.atan2(br, dx)));
            const A = Math.max(f.ang * s, pede[i]), rr = Math.min(f.len - .1, Math.max(.34, um ? Math.hypot(dx, 0) : dx)); alvo[l] = { d, f, A, rr, s, l }; }); } }
      // folha: mola que fecha, amortecida; quem está na frente segura
      d.fs.forEach((f, i) => { let a = f.ang, v = f.v; v += (-a * 10 - v * (d.casa ? 5.2 : 3.9)) * dt; a += v * dt; if (pede[i] > .001) { const r = pede[i]; if (a * s < r) { const g = Math.min(r - a * s, 9 * dt); a += g * s; v = Math.max(v * s, Math.min(g / Math.max(dt, .004) * .55, 3.2)) * s; } } if (Math.abs(a) > MAXIMO + .05) { a = Math.sign(a) * (MAXIMO + .05); v *= -.2; } if (d.casa && a * s < 0) { a = 0; v = 0; }
        if (Math.abs(f.ang) < .05 && Math.abs(a) >= .05 && pede[i] && d.k < 12) som(1); else if (Math.abs(f.ang) >= .03 && Math.abs(a) < .03 && Math.abs(v) < 1.2 && !pede[i] && d.k < 12 && !f.bateu) { som(.6); f.bateu = 1; } if (Math.abs(a) > .2) f.bateu = 0; if (Math.abs(a) < .002 && Math.abs(v) < .01) a = v = 0; f.ang = a; f.v = v;
        if (!d.casa && n < N * 2) { const ry = Math.atan2(d.s, d.c); // a folha da direita é a mesma, virada de costas
          p.set(d.x + f.l * d.meio * d.c, d.y, d.z - f.l * d.meio * d.s); q.setFromAxisAngle(up, ry + (f.l > 0 ? Math.PI - a : a)); M4.compose(p, q, t.set(1, d.e, 1)); metal.setMatrixAt(n, M4); glass.setMatrixAt(n++, M4); } });
      if (d.casa) { casa.porta.ang = d.fs[0].ang; casa.porta.livre = !!eup; }
    }
    metal.count = glass.count = n; metal.instanceMatrix.needsUpdate = glass.instanceMatrix.needsUpdate = true;
    // ---- a mão
    for (const l of ['Right', 'Left']) { const h = mao[l], A = alvo[l]; h.w += ((A ? 1 : 0) - h.w) * (1 - Math.exp(-dt * (A ? 15 : 9))); if (!A && h.w < .01) { h.w = 0; continue; }
      const o = corpo.o, H = o[l + 'Hand']; if (pegada.id !== idm) { idm = pegada.id; medidas = { Right: pegada.mao('Right'), Left: pegada.mao('Left') }; } const m = medidas[l]; if (!m) continue;
      if (A) { const { d, f, s } = A, a = f.ang, hx = f.l * d.meio, cx = hx - f.l * Math.cos(a) * A.rr, cz = -Math.sin(a) * A.rr, nx = f.l * Math.sin(a), nz = -Math.cos(a); // direção em que se empurra, já girada com a folha
        const X = s * nx, Z = s * nz, fora = d.casa ? .034 : .03, alt = (d.casa ? 1.2 : 1.24) + (J.frente ? .2 : 0); /* em primeira pessoa a mão sobe, para aparecer */ p.set(cx, 0, cz); pn.set(X * d.c + Z * d.s, 0, -X * d.s + Z * d.c).normalize();
        h.P.set(d.x + p.x * d.c + p.z * d.s, d.y + alt, d.z - p.x * d.s + p.z * d.c).addScaledVector(pn, -fora);
        // dedos para cima, um pouco para a frente e para dentro, como quem empurra de verdade
        F.copy(up).addScaledVector(t.crossVectors(up, pn), l === 'Right' ? .28 : -.28).normalize(); F.addScaledVector(pn, -F.dot(pn)).normalize(); Sd.copy(l === 'Right' ? t.crossVectors(F, pn) : t.crossVectors(pn, F)); M4.makeBasis(F, Sd, t.crossVectors(F, Sd)); M5.makeBasis(m.F, m.S, new V().crossVectors(m.F, m.S)); h.q.setFromRotationMatrix(M4.multiply(M5.transpose())); h.P.addScaledVector(F, -.07); }
      const w = h.w * h.w * (3 - 2 * h.w); corpo.mundo(); corpo.alcanca(o[l + 'Arm'], o[l + 'ForeArm'], H, h.P, w, up); H.getWorldQuaternion(q); corpo.giraMundo(H, q.clone().slerp(h.q, w).multiply(q.clone().invert()));
      for (const n in m.dedos) m.dedos[n].forEach((j, i) => j.b.quaternion.slerp(j.q, w * (i ? .8 : .95))); H.updateMatrixWorld(true); }
  } }; return eu;
}
