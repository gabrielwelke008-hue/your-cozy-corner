// Espingarda calibre 12: usa as animações de arma longa. J.arma continua 'rifle'; S.longa diz qual das duas está na mão.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export const PENTE = { rifle: 30, doze: 6 };
export function criarDoze(armas) {
  const m = (c, r, k) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: k }), aco = m(0x24272b, .36, .8), md = m(0x6d4226, .55, 0), bo = m(0x141517, .85, .05), J = l => mergeGeometries(l.map(g => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); return g; }));
  const cl = (r, l, y, z, r2 = r) => new THREE.CylinderGeometry(r2, r, l, 18).rotateX(Math.PI / 2).translate(0, y, z), cx = (w, h, l, x, y, z, i = 0) => new THREE.BoxGeometry(w, h, l).rotateX(i).translate(x, y, z);
  const perfil = (p, w, b) => new THREE.ExtrudeGeometry(new THREE.Shape(p.map(q => new THREE.Vector2(...q))), { depth: w - 2 * b, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 2 }).translate(0, 0, -(w - 2 * b) / 2).rotateY(-Math.PI / 2);
  const g = armas.rifle, fz = [...g.children], D = new THREE.Group(), bomba = new THREE.Group();
  const anel = new THREE.TorusGeometry(.024, .003, 6, 14).rotateY(Math.PI / 2).translate(0, .005, -.025);
  const pecas = [[J([perfil([[-.1, .03], [-.115, .075], [-.09, .096], [.17, .096], [.18, .03]], .036, .005), cl(.0125, .56, .078, .44), cl(.0145, .035, .078, .7), cl(.0115, .43, .049, .385), cl(.0135, .025, .049, .6), cx(.012, .035, .018, 0, .064, .59), cx(.006, .012, .006, 0, .096, .7), anel]), aco], [J([cx(.003, .018, .075, -.0185, .068, .05), cx(.006, .024, .006, 0, .014, -.03, .2), cx(.036, .11, .014, 0, .006, -.36, .05), cl(.0085, .004, .078, .719)]), bo], [perfil([[-.09, .075], [-.09, .03], [-.13, .008], [-.18, .012], [-.35, -.045], [-.355, .058], [-.19, .066]], .038, .01), md]];
  const mesh = (geo, a, p = D) => { const o = new THREE.Mesh(geo, a); o.castShadow = o.receiveShadow = true; p.add(o); return o; }; for (const [a, b] of pecas) mesh(a, b); const L = [cl(.0225, .2, .05, .285)]; for (let i = 0; i < 11; i++) L.push(cl(.0245, .006, .05, .203 + i * .0165)); mesh(J(L), md, bomba); D.add(bomba); g.add(D);
  g.userData.bomba = bomba; const bo1 = g.userData.boca.clone(), bo2 = new THREE.Vector3(0, .078, .73); let tb = 9;
  const eu = { qual: 'rifle', pecas: { rifle: fz, doze: [...D.children.filter(o => o.isMesh), ...bomba.children] }, usa(k) { eu.qual = k; const d = k === 'doze'; for (const o of fz) o.visible = !d; D.visible = d; g.userData.boca.copy(d ? bo2 : bo1); }, bombeia() { tb = -.22; }, passo(dt) { tb += dt; bomba.position.z = tb > 0 && tb < .36 ? -Math.sin(tb / .36 * Math.PI) * .085 : 0; } }; eu.usa('rifle'); return eu;
}
