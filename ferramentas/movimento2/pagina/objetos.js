// Objetos que a pessoa usa: celular, copo, garrafa. Cada um é encaixado na palma da mão usando um quadro da própria animação.
import * as THREE from 'three';
const V = THREE.Vector3;
export function criarObjetos(cena, corpo, mundo) {
  const m = (c, r = .5, k = 0, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: k, ...o }), sombra = g => { g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g; }, por = (g, geo, mat, y = 0) => { const o = new THREE.Mesh(geo, mat); o.position.y = y; g.add(o); return o; };
  const celular = () => { const g = new THREE.Group(); por(g, new THREE.BoxGeometry(.011, .15, .074), m(0x1b1f24, .35, .4)); const t = por(g, new THREE.PlaneGeometry(.068, .142), m(0x9fd0e6, .3, 0, { emissive: 0x3a6f88 })); t.rotation.y = Math.PI / 2; t.position.x = .006; return sombra(g); };
  const copo = () => { const g = new THREE.Group(); por(g, new THREE.CylinderGeometry(.04, .031, .12, 18), m(0xc23b2e, .55)); por(g, new THREE.CylinderGeometry(.0405, .0405, .008, 18), m(0xf4efe6), .058); return sombra(g); };
  const garrafa = () => { const g = new THREE.Group(), v = m(0x3f6b2c, .2, .1); por(g, new THREE.CylinderGeometry(.031, .031, .14, 18), v); por(g, new THREE.CylinderGeometry(.013, .031, .05, 18), v, .095); por(g, new THREE.CylinderGeometry(.012, .012, .05, 14), v, .145); por(g, new THREE.CylinderGeometry(.0316, .0316, .06, 18), m(0xe9d9a8, .7), -.01); return sombra(g); };
  const pose = (n, f) => { const c = corpo.D.clipes[n], t = f / (c.fps || 30); for (const k of [corpo.pernas, corpo.tronco]) { k.l.clear(); k.pede({ [n]: [1, t] }, 1, 0); } corpo.g.position.set(0, 0, 0); corpo.g.rotation.set(0, 0, 0); corpo.inc.rotation.set(0, 0, 0); corpo.posar(0); corpo.mundo(); };
  const palma = (o, l, f = .085, d = .035) => o[l + 'Hand'].localToWorld(new V(0, f, d));
  const encaixa = (g, n, f, lado, quat, aj = [0, 0, 0]) => { pose(n, f); g.position.copy(palma(corpo.o, lado)).add(new V(...aj)); g.quaternion.copy(quat); cena.add(g); g.updateMatrixWorld(true); corpo.o[lado + 'Hand'].attach(g); g.visible = false; return g; };
  const reto = new THREE.Quaternion(), orelha = s => new THREE.Quaternion().setFromEuler(new THREE.Euler(-.45, s > 0 ? 0 : Math.PI, 0));
  const O = { celular: encaixa(celular(), 'celular', 150, 'Right', orelha(1)), celularE: encaixa(celular(), 'conversa', 60, 'Left', orelha(-1)), copo: encaixa(copo(), 'volta', 30, 'Left', reto), garrafa: encaixa(garrafa(), 'bebe', 100, 'Right', reto) };
  corpo.pernas.l.clear(); corpo.tronco.l.clear(); corpo.ult = corpo.ultH = null;
  const naMesa = garrafa(); naMesa.position.copy(mundo.cadeira.garrafa); cena.add(naMesa);
  // qual: { celular | celularE | copo | garrafa: true }
  return { O, naMesa, mostra(qual) { for (const n in O) O[n].visible = !!qual[n]; naMesa.visible = !qual.garrafa; } };
}
