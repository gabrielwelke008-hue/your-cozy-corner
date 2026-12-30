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
  const cigarro = () => { const g = new THREE.Group(), c = (l, r, mat, y) => por(g, new THREE.CylinderGeometry(r, r, l, 10), mat, y); c(.052, .0045, m(0xf6f3ea, .8), .012); c(.024, .0047, m(0xc98a4b, .8), -.026); c(.006, .0047, m(0x4a1a0a, .8, 0, { emissive: 0xff4a10, emissiveIntensity: 1.6 }), .041); return sombra(g); }; // filtro embaixo, brasa em cima
  const isqueiro = () => { const g = new THREE.Group(); por(g, new THREE.BoxGeometry(.013, .055, .024), m(0x2f6fa8, .35)); por(g, new THREE.BoxGeometry(.013, .014, .022), m(0xb9bec4, .3, .8), .034); const f = por(g, new THREE.SphereGeometry(.007, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffc24a, toneMapped: false }), .055); f.scale.y = 2.2; g.userData.fogo = f; return sombra(g); };
  const pos = o => o.getWorldPosition(new V()), prega = (g, osso, p, quat) => { g.position.copy(p); g.quaternion.copy(quat); cena.add(g); g.updateMatrixWorld(true); corpo.o[osso].attach(g); g.visible = false; return g; }, dir = (x, y, z) => new THREE.Quaternion().setFromUnitVectors(new V(0, 1, 0), new V(x, y, z).normalize());
  const reto = new THREE.Quaternion(), orelha = s => new THREE.Quaternion().setFromEuler(new THREE.Euler(-.45, s > 0 ? 0 : Math.PI, 0));
  const O = { celular: encaixa(celular(), 'celular', 150, 'Right', orelha(1)), celularE: encaixa(celular(), 'conversa', 60, 'Left', orelha(-1)), copo: encaixa(copo(), 'volta', 30, 'Left', reto), garrafa: encaixa(garrafa(), 'bebe', 100, 'Right', reto) };
  // mandando mensagem: o aparelho fica entre as duas mãos, com a tela virada para o rosto
  { pose('mensagem', 200); const y = new V(0, .62, .78), x = new V(0, .78, -.62), z = new V().crossVectors(x, y); O.mensagem = prega(celular(), 'RightHand', palma(corpo.o, 'Left').add(palma(corpo.o, 'Right')).multiplyScalar(.5).add(new V(0, .035, .02)), new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z))); }
  // cigarro: entre o indicador e o médio quando a mão está na boca; e um segundo, preso na boca, para a hora de acender
  { pose('fuma', 132); const a = pos(corpo.o.RightHandIndex3).add(pos(corpo.o.RightHandMiddle3)).multiplyScalar(.5), d = dir(-.25, -.12, 1); O.cigarro = prega(cigarro(), 'RightHand', a.clone().add(new V(-.01, 0, .02)), d); pose('fuma', 100); const h = corpo.o.Head, b = h.localToWorld(new V(0, .008, .125)); O.boca = prega(cigarro(), 'Head', b, dir(0, -.15, 1).premultiply(new THREE.Quaternion())); O.isqueiro = prega(isqueiro(), 'LeftHand', palma(corpo.o, 'Left', .09, .03), reto); }
  const chao = cigarro(); chao.visible = false; cena.add(chao); let cai = null;
  corpo.pernas.l.clear(); corpo.tronco.l.clear(); corpo.ult = corpo.ultH = null;
  const naMesa = garrafa(); naMesa.position.copy(mundo.cadeira.garrafa); cena.add(naMesa);
  // qual: { celular | celularE | copo | garrafa: true }
  const ponta = (g, y) => g.localToWorld(new V(0, y, 0));
  return { O, naMesa, brasa: () => ponta(O.boca.visible ? O.boca : O.cigarro, .046), labio: () => corpo.o.Head.localToWorld(new V(0, .008, .16)),
    larga(para) { const g = O.cigarro.visible ? O.cigarro : O.boca; cai = { de: g.getWorldPosition(new V()), para: para.clone().setY(para.y + .006), q: g.getWorldQuaternion(new THREE.Quaternion()), t: 0 }; chao.visible = true; chao.scale.set(1, 1, 1); chao.position.copy(cai.de); chao.quaternion.copy(cai.q); }, // joga no chão
    passo(dt) { if (!cai) return; cai.t += dt; const u = Math.min(1, cai.t / .36); chao.position.lerpVectors(cai.de, cai.para, u); chao.position.y = cai.de.y + (cai.para.y - cai.de.y) * u * u; chao.quaternion.copy(cai.q).slerp(dir(1, 0, .4), u); if (cai.pisa && cai.t > cai.pisa) chao.scale.set(1.5, .8, .5); if (cai.t > 7) { chao.visible = false; cai = null; } },
    set pisa(t) { if (cai) cai.pisa = t; },
    fogo(v) { O.isqueiro.userData.fogo.visible = v; }, mostra(qual) { for (const n in O) O[n].visible = !!qual[n]; naMesa.visible = !qual.garrafa; } };
}
