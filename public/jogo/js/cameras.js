// Câmeras de segurança: cada uma tem alcance, ângulo, qualidade e pode ser quebrada a tiro.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CONFIG as C } from './config.js';
import { sorteio } from './texturas.js';
import { enxerga, linhaLivre, observar } from './sentidos.js';

export function criarCameras(cena, mundo, { eventos, central, descrever }) {
  const lista = [], R = sorteio(91), add = (tipo, x, z, y, a, alcance, meio, qualidade, sala = null) => lista.push({ id: lista.length, tipo, x, z, y, a, alcance, meio, qualidade, sala, ok: R() > .06 });
  for (const z of mundo.zonas) {
    if (z.tipo === 'posto') { add('posto', z.x - 9, z.z - 4.6, 4.7, .9, 30, .8, .9); add('posto', z.x + 9, z.z + 4.6, 4.7, .9 - Math.PI, 30, .8, .9); }
    else if (z.porta) { const a = z.s > 0 ? 0 : Math.PI; if (z.tipo === 'armas' || R() < .45) add('comercial', z.x + z.s * 2.6, z.frente + z.s * .28, 3.35, a, 20, .85, .75); add('comercial', z.x - z.s * 3.4, z.frente - z.s * 1, 2.8, a + Math.PI, 12, 1.5, .95, z); }
  }
  for (const l of mundo.lojas) if (!l.entra && l.s && R() < .16) add('residencial', l.x + l.s * 2.8, l.z - l.s * 1.32, 3.4, l.s > 0 ? 0 : Math.PI, 16, .75, .55);
  const P = C.mundo.passo, N = C.mundo.raioQuadras, g = C.mundo.quadra / 2 - .7; for (let i = -N; i <= N; i++) for (let j = -N; j <= N; j++) if (R() < .4 && !(i === 0 && j === 0)) add('pública', i * P + g, j * P + g, 5.2, Math.PI / 4, 38, .95, .65);
  const cor = (geo, c) => { geo = geo.toNonIndexed(); const k = new THREE.Color(c), n = geo.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); return geo; }, bx = (w, h, d, x, y, z, c) => cor(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c);
  const M = new THREE.InstancedMesh(mergeGeometries([bx(.16, .15, .36, 0, 0, .1, 0xd9dadd), bx(.12, .11, .04, 0, 0, .3, 0x101216), bx(.05, .05, .2, 0, .02, -.16, 0x55565a)]), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5 }), lista.length), Lz = new THREE.InstancedMesh(new THREE.BoxGeometry(.03, .03, .02), new THREE.MeshBasicMaterial(), lista.length), PO = new THREE.InstancedMesh(new THREE.CylinderGeometry(.05, .07, 5.2, 6).translate(0, -2.6, -.12), new THREE.MeshStandardMaterial({ color: 0x4b4844, roughness: .6 }), lista.length), O = new THREE.Object3D(), k = new THREE.Color(); O.rotation.order = 'YXZ'; let np = 0;
  function por(c) { O.position.set(c.x, c.y, c.z); O.rotation.set(c.ok ? .38 : 1.1, c.a, c.ok ? 0 : .5); O.updateMatrix(); M.setMatrixAt(c.id, O.matrix); O.translateZ(.33); O.translateX(.05); O.updateMatrix(); Lz.setMatrixAt(c.id, O.matrix); Lz.setColorAt(c.id, k.setRGB(c.ok ? 5 : 0, 0, 0)); M.instanceMatrix.needsUpdate = Lz.instanceMatrix.needsUpdate = Lz.instanceColor.needsUpdate = true; }
  for (const c of lista) { por(c); if (c.tipo === 'pública') { O.position.set(c.x, c.y, c.z); O.rotation.set(0, c.a, 0); O.updateMatrix(); PO.setMatrixAt(np++, O.matrix); } } PO.count = np; for (const m of [M, Lz, PO]) { m.computeBoundingSphere(); cena.add(m); }

  let J = null, t = 0;
  // Uma câmera de dentro da loja só pega quem está dentro; a da rua não atravessa parede
  const pega = (c, x, z) => c.ok && (c.sala ? J.dentro?.zona === c.sala : !J.dentro && enxerga(c, x, z, c.alcance * (J?.visivel ?? 1), c.meio));
  eventos.ouvir('*', e => { if (!e.crime || !e.oc || !J) return; for (const c of lista) { if (Math.abs(c.x - e.x) > 40 || Math.abs(c.z - e.z) > 40 || e.oc.gravacoes.some(g => g.camera === c.id) || !pega(c, J.x, J.z)) continue; e.oc.gravacoes.push({ camera: c.id, tipo: c.tipo, hora: central.t, fatos: observar(descrever(), Math.hypot(c.x - J.x, c.z - J.z) * .55, 1, c.qualidade), usada: false }); } });
  return { lista, pega: (c, j = J) => { J = j; return pega(c, j.x, j.z); },
    // tiro passou por alguma câmera?
    atingir(o, d, alc) { for (const c of lista) { if (!c.ok || Math.abs(c.x - o.x) > alc + 1 || Math.abs(c.z - o.z) > alc + 1) continue; const dx = c.x - o.x, dy = c.y - o.y, dz = c.z - o.z, k = dx * d.x + dy * d.y + dz * d.z; if (k < 0 || k > alc + .7) continue; if (Math.hypot(dx - d.x * k, dy - d.y * k, dz - d.z * k) < .27) { c.ok = false; por(c); return c; } } return null; },
    // Imagem gravada vira informação quando a polícia já sabe da ocorrência e vai buscar
    recolher(oc) { let n = 0; for (const g of oc.gravacoes) if (!g.usada) { g.usada = true; if (Object.keys(g.fatos).length) { central.relatar(oc, g.fatos, 'camera', g.camera); n++; } } return n; },
    atualizar(dt, j) { J = j; if ((t -= dt) > 0) return; t = .5; if (central.nivel < 3) return; for (const c of lista) if (c.tipo === 'pública' && Math.abs(c.x - j.x) < 38 && Math.abs(c.z - j.z) < 38 && pega(c, j.x, j.z)) { const d = Math.hypot(c.x - j.x, c.z - j.z); if (central.reconhece(descrever(), d * .8) >= .5) central.avistar(j, descrever(), 'camera', d); } } };
}
