// Árvores de copa: oiti (sombra larga), ipê amarelo, ipê rosa e arbustos. Só muda a cor e o porte: a copa é uma malha só.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CONFIG as C } from './config.js';
import { sorteio, ramo, petalas } from './texturas.js';
import { translucida, ORDEM } from './efeitos.js';

// cor da copa, porte, achatamento e cor das pétalas no chão
const ESPECIES = { oiti: { cor: [0x4f6b2c, 0x5f7a34, 0x6f7d38], porte: 1.08, alt: .92 }, ipe: { cor: [0xf2b21c, 0xf6c437], porte: .95, alt: 1, chao: 0xf0b428 }, rosa: { cor: [0xd977a6, 0xc864a0], porte: .95, alt: 1, chao: 0xd97fae }, arbusto: { cor: [0x4a6a2c, 0x67803a, 0x7a7a34], porte: .3, alt: .8 } };

function copa() { // cartões de folhagem em volta de cinco tufos, com a luz de uma bola cheia
  const R = sorteio(21), N = C.qualidade.amostras > 2 ? 11 : 7, L = [];
  const tufos = [[0, 5.5, 0, 1.45], [1.25, 4.6, .35, 1.2], [-1.05, 4.7, .75, 1.2], [-.35, 4.45, -1.25, 1.2], [.55, 4.5, 1.3, 1.05]];
  for (const [x, y, z, r] of tufos) for (let i = 0; i < N; i++) {
    const h = 1 - 2 * (i + .5) / N, a = i * 2.4 + x * 3, q = Math.sqrt(1 - h * h), d = new THREE.Vector3(Math.cos(a) * q, h, Math.sin(a) * q), g = new THREE.PlaneGeometry(r * 1.75, r * 1.75), o = new THREE.Object3D();
    o.position.set(x, y, z).addScaledVector(d, r * .55); o.lookAt(o.position.clone().add(d)); o.rotateZ(R() * 6.3); o.rotateX((R() - .5) * .9); o.updateMatrix(); g.applyMatrix4(o.matrix);
    const p = g.attributes.position, n = g.attributes.normal, c = []; for (let k = 0; k < p.count; k++) { const v = new THREE.Vector3(p.getX(k), (p.getY(k) - 4.6) * 1.2, p.getZ(k)), l = v.length(); v.normalize(); n.setXYZ(k, v.x, v.y * .8 + .3, v.z); const s = Math.min(1.1, .42 + l * .16 + Math.max(0, v.y) * .3); c.push(s, s, s); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); L.push(g);
  }
  return mergeGeometries(L);
}
function tronco() {
  const galho = (a, b, r0, r1) => { const d = new THREE.Vector3().subVectors(b, a), g = new THREE.CylinderGeometry(r1, r0, d.length(), 6, 1, true); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())); const m = a.clone().add(b).multiplyScalar(.5); return g.translate(m.x, m.y, m.z); }, v = (x, y, z) => new THREE.Vector3(x, y, z);
  return mergeGeometries([galho(v(0, -.2, 0), v(.06, .5, 0), .34, .21), galho(v(.06, .45, 0), v(0, 2.7, .05), .21, .16), galho(v(0, 2.6, .05), v(1.15, 4.4, .3), .13, .06), galho(v(0, 2.5, .05), v(-1, 4.5, .7), .13, .06), galho(v(0, 2.7, .05), v(-.2, 4.9, -.7), .13, .05)]);
}

// pos: [x, z, setor, y, espécie]. Devolve as malhas, para esconder as distantes.
export function plantar(cena, pos, dirSol, solido) {
  const R = sorteio(77), o = new THREE.Object3D(), cor = new THREE.Color(), malhas = [], grupos = {}, gc = copa(), gt = tronco(), gp = new THREE.PlaneGeometry(6.4, 6.4).rotateX(-Math.PI / 2);
  const mc = new THREE.MeshStandardMaterial({ map: ramo(), alphaTest: .42, side: THREE.DoubleSide, roughness: 1, vertexColors: true, envMapIntensity: .5 }), mt = new THREE.MeshStandardMaterial({ color: 0x6b5140, roughness: 1 }), mp = new THREE.MeshStandardMaterial({ map: petalas(), alphaTest: .4, roughness: 1, polygonOffset: true, polygonOffsetFactor: -3 }); translucida(mc, dirSol);
  for (const p of pos) (grupos[p[2]] ??= []).push(p);
  for (const l of Object.values(grupos)) {
    const alt = l.filter(p => p[4] !== 'arbusto'), flor = l.filter(p => ESPECIES[p[4]].chao), I = [new THREE.InstancedMesh(gc, mc, l.length)]; if (alt.length) I.push(new THREE.InstancedMesh(gt, mt, alt.length)); const chao = flor.length ? new THREE.InstancedMesh(gp, mp, flor.length) : null; let t = 0, f = 0;
    l.forEach(([x, z, , y, tipo], i) => {
      const E = ESPECIES[tipo], arb = tipo === 'arbusto', s = E.porte * (.88 + R() * .3); o.position.set(x, arb ? y - 3.3 * s * E.alt : y, z); o.rotation.y = R() * 6.3; o.scale.set(s, s * E.alt, s); o.updateMatrix();
      I[0].setMatrixAt(i, o.matrix); I[0].setColorAt(i, cor.set(E.cor[Math.floor(R() * E.cor.length)]).multiplyScalar(E.chao ? 1.1 : arb ? .85 : 1.4)); if (arb) return;
      I[1].setMatrixAt(t++, o.matrix); solido(x, z, .5, .5, 5); if (E.chao) { o.position.y = y + .03; o.scale.setScalar(s * .9); o.updateMatrix(); chao.setMatrixAt(f, o.matrix); chao.setColorAt(f++, cor.set(E.chao)); }
    });
    if (chao) { chao.renderOrder = ORDEM.chao + 1; I.push(chao); } for (const m of I) { m.castShadow = m !== chao; m.receiveShadow = m !== I[0]; m.computeBoundingSphere(); cena.add(m); malhas.push(m); }
  }
  return malhas;
}
