// Ossos de apoio: seguram o volume das juntas quando elas dobram (ombro, cotovelo, punho, quadril, joelho).
// Ficam fora do esqueleto animado: são calculados no instante de desenhar, a partir dos ossos de verdade,
// então valem para qualquer animação, para a queda com física e para as roupas presas no mesmo corpo.
import * as THREE from 'three';

// [pai, filho, até onde vai a mistura em volta da junta (m), quanto a junta empurra para fora ao dobrar (m)]
const JUNTAS = [['Shoulder', 'UpperArm', 0, .012], ['UpperArm', 'LowerArm', .05, .012], ['Hips', 'UpperLeg', 0, .075], ['UpperLeg', 'LowerLeg', .085, .016]];
const S = THREE.MathUtils.smoothstep, lim = THREE.MathUtils.clamp;
const prontos = new WeakMap();

// Quem é cada osso de apoio, na ordem em que entram depois dos ossos de verdade
function lista(nomes) {
  const L = [], ix = n => nomes.indexOf(n); for (const s of ['L', 'R']) {
    for (const [p, f, raio, sai] of JUNTAS) { let a = ix(p + s); if (a < 0) a = ix(p); const b = ix(f + s); if (a >= 0 && b >= 0) L.push({ tipo: 'meio', a, b, raio, sai, s }); }
    const u = ix('UpperArm' + s), l = ix('LowerArm' + s), w = ix('Wrist' + s) >= 0 ? ix('Wrist' + s) : ix('Palm' + s), o = ix('Shoulder' + s);
    if (w >= 0) L.push({ tipo: 'torce', a: l, b: w, k: .5, s }, { tipo: 'torce', a: l, b: w, k: 1, s }); if (o >= 0) L.push({ tipo: 'destorce', a: o, b: u, c: l, k: .7, s });
  } return L;
}

// Reparte o peso de cada ponto da pele entre os ossos de verdade e os de apoio (uma vez só por corpo)
function repartir(geo, nomes, base, L) {
  const si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight, chave = si; if (prontos.has(chave)) return prontos.get(chave);
  const N = si.count, P = geo.attributes.position, I = new Uint16Array(N * 4), W = new Float32Array(N * 4), nb = nomes.length, w = new Float64Array(nb + L.length), v = new THREE.Vector3(), d = new THREE.Vector3(), liga = base.liga;
  for (let i = 0; i < N; i++) {
    w.fill(0); for (let j = 0; j < 4; j++) w[si.getComponent(i, j)] += sw.getComponent(i, j); v.fromBufferAttribute(P, i).applyMatrix4(liga);
    L.forEach((o, q) => {
      const h = nb + q, ja = base.p[o.a], jb = base.p[o.b];
      if (o.tipo === 'meio') {
        const t = w[o.a] + w[o.b]; if (t < 1e-3) return; if (o.raio) { // joelho e cotovelo: mistura refeita pela distância até a junta
          d.copy(jb).sub(ja).normalize(); const x = v.clone().sub(jb).dot(d), k = lim(x / (o.raio * base.m) * .5 + .5, 0, 1); w[o.b] = t * k; w[o.a] = t - w[o.b];
        } const m = Math.min(w[o.a], w[o.b]) * 2; w[h] += m; w[o.a] -= m / 2; w[o.b] -= m / 2;
      } else if (o.tipo === 'torce') { d.copy(jb).sub(ja); const c = d.length(), u = v.clone().sub(ja).dot(d) / c / c, k = o.k === .5 ? 1 - Math.abs(lim(u, 0, 1) * 2 - 1) : S(u, .5, 1); const t = base.antes?.[o.a] ?? w[o.a]; if (o.k === .5) base.antes = { [o.a]: w[o.a] }; const m = Math.min(w[o.a], t * k); w[h] += m; w[o.a] -= m; if (o.k === 1) base.antes = null;
      } else { const c = base.p[o.c]; d.copy(c).sub(jb); const e = d.length(), u = v.clone().sub(jb).dot(d) / e / e, m = w[o.b] * (1 - S(u, .1, .75)); w[h] += m; w[o.b] -= m; }
    });
    let s = 0; for (let j = 0; j < 4; j++) { let k = 0; for (let q = 1; q < w.length; q++) if (w[q] > w[k]) k = q; I[i * 4 + j] = w[k] > 0 ? k : 0; W[i * 4 + j] = w[k]; s += w[k]; w[k] = 0; } for (let j = 0; j < 4; j++) W[i * 4 + j] /= s || 1;
  }
  const r = [new THREE.BufferAttribute(I, 4), new THREE.BufferAttribute(W, 4)]; prontos.set(chave, r); return r;
}

const A = new THREE.Matrix4(), B = new THREE.Matrix4(), M = new THREE.Matrix4(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qc = new THREE.Quaternion(), va = new THREE.Vector3(), vb = new THREE.Vector3(), vc = new THREE.Vector3(), e = new THREE.Vector3(), z = new THREE.Vector3();

export function porApoio(malha, malhas = [malha]) {
  const sk = malha.skeleton, nomes = sk.bones.map(b => b.name), nb = nomes.length; const L = lista(nomes); if (!L.length) return;
  const inv = sk.boneInverses, p = inv.map(m => new THREE.Vector3().setFromMatrixPosition(M.copy(m).invert())), alto = Math.max(...p.map(v => v.y)) - Math.min(...p.map(v => v.y)), base = { p, liga: malha.bindMatrix, m: alto / 1.6 };
  for (const o of L) { o.osso = new THREE.Bone(); o.osso.name = 'apoio'; o.osso.matrixAutoUpdate = false; o.j = p[o.b].clone(); o.eixo = (o.tipo === 'destorce' ? p[o.c].clone().sub(p[o.b]) : p[o.b].clone().sub(p[o.a])).normalize(); }
  for (const o of L) if (o.tipo === 'meio') { const f = L.find(q => q.tipo === 'meio' && q.a === o.b); o.ponta = f ? p[f.b] : null; if (!o.ponta) { const n = nomes[o.b].slice(0, -1), g = { LowerArm: ['Wrist', 'Palm'], LowerLeg: ['Foot'], UpperArm: ['LowerArm'], UpperLeg: ['LowerLeg'] }[n]; o.ponta = p[nomes.indexOf(g.map(x => x + o.s).find(x => nomes.includes(x)))]; } o.dir = o.ponta.clone().sub(o.j).normalize(); o.vem = /Hips/.test(nomes[o.a]) ? o.dir.clone() : o.j.clone().sub(p[o.a]).normalize(); o.ombro = nomes[o.a].startsWith('Shoulder'); }
  for (const m of malhas) { if (!m) continue; const [si, sw] = repartir(m.geometry, nomes, base, L); m.geometry.setAttribute('skinIndex', si); m.geometry.setAttribute('skinWeight', sw); }
  const novo = new THREE.Skeleton([...sk.bones, ...L.map(o => o.osso)], [...inv, ...L.map(() => new THREE.Matrix4())]), atualiza = THREE.Skeleton.prototype.update;
  novo.apoio = true; novo.update = function () {
    if (this.apoio !== false) for (const o of L) {
      const Wa = this.bones[o.a].matrixWorld, Wb = this.bones[o.b].matrixWorld; A.multiplyMatrices(Wa, inv[o.a]); B.multiplyMatrices(Wb, inv[o.b]); A.decompose(va, qa, e); B.decompose(vb, qb, e); z.copy(o.j).applyMatrix4(B);
      if (o.tipo === 'meio') {
        const ang = qa.angleTo(qb); qc.copy(qa).slerp(qb, .5); // empurra para fora da dobra
        va.copy(o.vem).applyQuaternion(qa); vb.copy(o.dir).applyQuaternion(qb); vc.copy(va).sub(vb); const c = vc.length(); if (c > .02 && !o.ombro) { vc.multiplyScalar(1 / c); const f = Math.min(1.25, 2 * Math.asin(Math.min(1, c / 2)) / 1.5708); z.addScaledVector(vc, o.sai * base.m * e.x * f * f * (o.raio ? 1 : .9)); }
      } else { // separa a torção em volta do eixo do osso
        qc.copy(qa).invert().multiply(qb); const t = qc.x * o.eixo.x + qc.y * o.eixo.y + qc.z * o.eixo.z; let g = 2 * Math.atan2(t, qc.w); g = Math.atan2(Math.sin(g), Math.cos(g));
        if (o.tipo === 'torce') { z.copy(p[o.a]).applyMatrix4(A); vc.copy(o.eixo); qc.copy(qa).multiply(qb.setFromAxisAngle(vc, g * o.k)); M.compose(z, qc, e).multiply(B.makeTranslation(-p[o.a].x, -p[o.a].y, -p[o.a].z)); o.osso.matrixWorld.copy(M); continue; }
        qc.copy(qb).multiply(qa.setFromAxisAngle(o.eixo, -g * o.k));
      }
      M.compose(z, qc, e).multiply(B.makeTranslation(-o.j.x, -o.j.y, -o.j.z)); o.osso.matrixWorld.copy(M);
    }
    atualiza.call(this);
  };
  novo.juntar = m => { const [si, sw] = repartir(m.geometry, nomes, base, L); m.geometry.setAttribute('skinIndex', si); m.geometry.setAttribute('skinWeight', sw); m.bind(novo, m.bindMatrix); };
  for (const m of malhas) if (m) m.bind(novo, m.bindMatrix); return novo;
}
