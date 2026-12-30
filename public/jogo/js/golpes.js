// Peso dos golpes: sangue, manchas no chão, empurrão, recuo de quem bate, tranco no tempo e na câmera.
import * as THREE from 'three';
import { tela } from './texturas.js';
import { noChao, ORDEM } from './efeitos.js';

export function criarGolpes({ cena, J, frota, piso }) {
  const N = 40, R = Math.random, o = { trava: 0, treme: 0, tomba: 0, lado: 1, rx: 0, rz: 0, inc: 0, ix: 0, iz: 0 };
  const tex = tela(128, 128, g => { g.fillStyle = '#5c0808'; const b = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }; for (let i = 0; i < 9; i++) { const a = i * .7, d = 6 + (i * 37 % 13); b(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, 13 + i * 5 % 8); } for (let i = 0; i < 26; i++) { const a = i * 2.4, d = 32 + (i * 53 % 28); b(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, 1.2 + (i * 7 % 5) * .8); } });
  const chao = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: tex, transparent: true, opacity: .85, depthWrite: false, roughness: .25, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 }), N), O = new THREE.Object3D(); chao.frustumCulled = false; noChao(chao, ORDEM.mancha); chao.receiveShadow = true; O.scale.setScalar(0); O.updateMatrix(); for (let i = 0; i < N; i++) chao.setMatrixAt(i, O.matrix); chao.visible = false; cena.add(chao);
  const l = [...Array(N)].map(() => ({ t: 99 })); let k = 0; const DURA = 45;
  // mancha que abre no chão; espera = quanto demora para a gota cair
  o.mancha = (x, z, y, tam, espera = .3, abre = .12) => { l[k] = { x, z, y: piso(x, z, y) + .022, tam, t: -espera, abre, a: R() * 6.3 }; k = (k + 1) % N; };
  const corpos = []; o.poca = p => corpos.push({ p, t: 1.5 }); // espera o corpo parar e abre a poça debaixo dele
  // jorro na direção do golpe. forca 1 = soco, 2 = bala
  o.sangue = (P, dx, dz, forca = 1) => {
    const n = Math.round(9 + forca * 4); for (let i = 0; i < n; i++) { const v = (1 + R() * 2.4) * (.6 + forca * .4); frota.solta(P.x, P.y, P.z, dx * v + (R() - .5) * 1.6, .5 + R() * 1.9, dz * v + (R() - .5) * 1.6, 10, .75, [.5, .015, .015, .95], 11 + R() * 12, 0); }
    frota.solta(P.x, P.y, P.z, dx * .9, .3, dz * .9, 1.5, .28, [.6, .02, .02, .7], 40, 190); if (forca > 1.4) frota.solta(P.x, P.y, P.z, -dx * .5, .3, -dz * .5, 1.5, .22, [.55, .03, .03, .4], 26, 120);
    for (let i = 0; i < (forca > 1.4 ? 3 : 1); i++) { const d = .5 + R() * (.5 + forca * .5); o.mancha(P.x + dx * d + (R() - .5) * .4, P.z + dz * d + (R() - .5) * .4, P.y, .16 + R() * .16 * forca, .3 + R() * .12); }
  };
  // recuo: desloca o jogador sem brigar com o andar dele
  o.recua = (x, z) => { o.rx += x; o.rz += z; }; // m/s
  o.inclina = (x, z, q) => { o.ix = x; o.iz = z; o.inc = q; }; // corpo do jogador tomba para (x, z)
  o.tranco = (treme, tomba = 0, trava = 0) => { o.treme = Math.max(o.treme, treme); if (tomba) { o.lado = -o.lado; o.tomba = tomba * o.lado; } o.trava = Math.max(o.trava, trava); };
  o.tempo = dt => { if (o.trava <= 0) return dt; o.trava -= dt; return dt * .07; }; // no contato tudo segura por um instante
  o.mexe = dt => { const x = o.rx * dt, z = o.rz * dt, q = Math.exp(-8 * dt); o.rx *= q; o.rz *= q; return [x, z]; };
  o.atualizar = (dt, grupo) => {
    { const q = Math.exp(-3 * dt); o.rx *= q; o.rz *= q; } o.tomba *= Math.exp(-11 * dt); if (o.inc) { o.inc *= Math.exp(-7 * dt); if (o.inc < .004) o.inc = 0; grupo.rotation.order = 'YXZ'; const s = Math.sin(J.a), c = Math.cos(J.a); grupo.rotation.x = o.inc * (o.ix * s + o.iz * c); grupo.rotation.z = -o.inc * (o.ix * c - o.iz * s); }
    for (let i = corpos.length; i--;) { const c = corpos[i]; if ((c.t -= dt) > 0) continue; corpos.splice(i, 1); if (c.p.morto) { const v = c.p.o.Torso.getWorldPosition(new THREE.Vector3()); o.mancha(v.x, v.z, v.y, 1.25, 0, 5); } }
    let m = false, tem = false; l.forEach((q, i) => { if (q.t > DURA) return; q.t += dt; tem = true; if (q.t < 0) return; const e = Math.min(1, q.t / q.abre), f = Math.min(1, (DURA - q.t) / 6); if (e < 1 || f < 1 || !q.feito) { O.position.set(q.x, q.y, q.z); O.rotation.set(0, q.a, 0); O.scale.setScalar(Math.max(0, q.tam * (.25 + .75 * Math.sqrt(e)) * f)); O.updateMatrix(); chao.setMatrixAt(i, O.matrix); q.feito = e >= 1; m = true; } }); chao.visible = tem; if (m) chao.instanceMatrix.needsUpdate = true;
  };
  o.limpar = () => { o.trava = o.treme = o.tomba = o.rx = o.rz = o.inc = 0; };
  return o;
}
