// Pistola e rifle simples. Na mão direita das animações, o cano aponta para +y e o topo da arma para +x.
import * as THREE from 'three';
export function criarArmas(corpo) {
  const m = (c, r = .45, k = .7) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: k }), pr = m(0x23262a), cz = m(0x4a4f55, .35), md = m(0x7a4d2c, .7, 0), B = (g, w, h, l, x, y, z, a, inc = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, l), a); o.position.set(x, y, z); o.rotation.x = inc; o.castShadow = true; g.add(o); return o; }, C = (g, r, l, y, z, a) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, 12), a); o.rotation.x = Math.PI / 2; o.position.set(0, y, z); o.castShadow = true; g.add(o); };
  const pistola = new THREE.Group(), rifle = new THREE.Group(); // cano em +z, topo em +y, punho na origem
  B(pistola, .028, .034, .19, 0, .062, .045, cz); B(pistola, .026, .022, .16, 0, .036, .04, pr); B(pistola, .028, .11, .045, 0, -.02, -.02, pr, .22); C(pistola, .008, .02, .066, .145, pr); pistola.userData.boca = new THREE.Vector3(0, .066, .16);
  B(rifle, .045, .075, .3, 0, .06, .05, pr); B(rifle, .042, .055, .24, 0, .06, .31, md); C(rifle, .011, .3, .07, .56, cz); C(rifle, .017, .05, .07, .72, pr); B(rifle, .035, .1, .042, 0, -.02, -.01, md, .25); B(rifle, .03, .17, .055, 0, -.05, .14, pr, -.22); B(rifle, .038, .085, .24, 0, .035, -.23, md, .1); B(rifle, .02, .03, .2, 0, .115, .06, cz); B(rifle, .008, .04, .012, 0, .1, .6, pr); rifle.userData.boca = new THREE.Vector3(0, .07, .76);
  const mao = corpo.o.RightHand, A = { pistola, rifle }; for (const n in A) { const g = A[n], s = new THREE.Group(); s.add(g); s.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0))); s.position.set(-.035, .085, .03); s.visible = false; mao.add(s); g.userData.suporte = s; }
  return A;
}
